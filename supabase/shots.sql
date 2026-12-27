-- 今日のベストショット（1）：表・投稿・一覧・いいね。SQL Editor で shots.sql → shots_safety.sql → shots_rank.sql の順に Run。何度実行しても安全。
-- schema.sql・alliance.sql・admin_config.sql のあとに実行する。決まりは docs/best-shot.md。
-- 動画と画像は Cloudflare R2（worker/）にあり、ここには記録だけを置く。表は直接読み書きさせず、下の関数だけを通す。

-- ---- 表 ----------------------------------------------------------------------
create table if not exists public.shots (
  id uuid primary key default gen_random_uuid(), -- 動画・画像の URL の番号。送信のたびに作り直す（shot_begin）
  user_id uuid not null references public.profiles on delete cascade,
  day date not null, -- 日本時間の日付
  scope text not null check (scope in ('world', 'ally')),
  alliance_id uuid references public.alliances on delete set null, -- 同盟内の投稿だけ：投稿したときの同盟
  kind text not null check (kind in ('video', 'photo')),
  level smallint not null default 1 check (level between 1 and 999), -- 館のレベル（端末の申告。表示だけに使う）
  pose real[] not null check (cardinality(pose) = 6), -- 撮った場所：階・x・z・向き・上下の向き・画角
  state text not null default 'pending', -- pending 送信中・live 公開中・ended 期間が終わって動画を消した（いいねの数だけ週間・月間に使う）
    -- withdrawn 本人が取り下げた（その日の1本に数えず、投稿し直せる）・deleted 運営が消した、または隠れている間に本人が消した（その日はもう投稿できない）
  hidden boolean not null default false, -- 通報か管理者が隠した
  cleared boolean not null default false, -- 管理者が「問題なし」にした（通報で再び隠れない）
  likes integer not null default 0, -- 表示する数
  points integer not null default 0, -- 順位に使う数
  reports integer not null default 0,
  tries smallint not null default 1, -- その日に送信を始めた回数
  started_at timestamptz not null default now(),
  created_at timestamptz not null default now() -- 公開した時刻
);
alter table public.shots add column if not exists keep_until date; -- 3位までに入った投稿を残す日（shot_finalize が入れる）。null はまだ期間の途中
alter table public.shots drop constraint if exists shots_state_check;
alter table public.shots add constraint shots_state_check check (state in ('pending', 'live', 'ended', 'withdrawn', 'deleted'));
-- 1人1日1本。取り下げた投稿は数えない（記録は残し、送信の回数に数える）
create unique index if not exists shots_one_a_day on public.shots (user_id, day) where state <> 'withdrawn';
alter table public.shots drop constraint if exists shots_user_id_day_key;
create index if not exists shots_world_new on public.shots (created_at desc) where state = 'live' and scope = 'world' and not hidden;
create index if not exists shots_world_day on public.shots (day, likes desc) where state = 'live' and scope = 'world' and not hidden;
create index if not exists shots_ally_new on public.shots (alliance_id, created_at desc) where state = 'live' and scope = 'ally';
create index if not exists shots_reported on public.shots (reports desc, created_at desc) where reports > 0;

create table if not exists public.shot_likes (
  shot_id uuid not null references public.shots on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  ranked boolean not null, -- 順位に数えたか
  created_at timestamptz not null default now(),
  primary key (shot_id, user_id)
);
create index if not exists shot_likes_user on public.shot_likes (user_id, created_at);

-- 投稿の決まりへの同意と、投稿の停止
create table if not exists public.shot_users (
  user_id uuid primary key references public.profiles on delete cascade,
  agreed_at timestamptz,
  banned boolean not null default false
);

create table if not exists public.shot_blocks (
  blocker uuid not null references public.profiles on delete cascade,
  blocked uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create index if not exists shot_blocks_blocked on public.shot_blocks (blocked);

create table if not exists public.shot_reports (
  shot_id uuid not null references public.shots on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  reason text not null check (reason in ('sexual', 'violence', 'hate', 'name', 'other')),
  created_at timestamptz not null default now(),
  primary key (shot_id, user_id)
);
create index if not exists shot_reports_user on public.shot_reports (user_id, created_at);

-- 確定した順位と報酬。period は日・週（月曜）・月（1日）の始まり
create table if not exists public.shot_ranks (
  kind text not null check (kind in ('day', 'week', 'month')),
  period date not null,
  user_id uuid not null references public.profiles on delete cascade,
  rank integer, -- null は参加（日間だけ）
  points integer not null,
  shot_id uuid references public.shots on delete set null, -- いちばん多く集めた投稿
  dia integer not null,
  boost integer not null default 0, -- 加速（分）
  revoked boolean not null default false,
  token uuid, -- 受け取りの合い言葉
  claimed_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (kind, period, user_id)
);
create index if not exists shot_ranks_user on public.shot_ranks (user_id, created_at);
create index if not exists shot_ranks_shot on public.shot_ranks (shot_id);

create table if not exists public.shot_finals (
  kind text not null,
  period date not null,
  done_at timestamptz not null default now(),
  primary key (kind, period)
);

do $$
declare t text;
begin
  foreach t in array array['shots', 'shot_likes', 'shot_users', 'shot_blocks', 'shot_reports', 'shot_ranks', 'shot_finals'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- ---- 共通 --------------------------------------------------------------------
create or replace function public.shot_today() returns date
language sql stable set search_path = public as $$
  select (now() at time zone 'Asia/Tokyo')::date;
$$;

-- ログインしている人の id。p_member：前からのゲスト（匿名）を断る
create or replace function public.shot_uid(p_member boolean default false) returns uuid
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'ログインが必要です'; end if;
  if p_member and coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'ゲストは見ることだけできます。アカウントを登録してください';
  end if;
  return auth.uid();
end $$;

create or replace function public.shot_is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from shot_blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a));
$$;

-- p_me がその投稿を見られるか
create or replace function public.shot_visible(s public.shots, p_me uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select s.state = 'live' and not s.hidden
    and (s.scope = 'world' or s.user_id = p_me
      or coalesce(s.alliance_id = (select alliance_id from alliance_members where user_id = p_me), false))
    and not shot_is_blocked(p_me, s.user_id);
$$;

-- ---- 投稿（Worker が、投稿する人の鍵で2回呼ぶ） ------------------------------
-- 1回目：投稿してよいかを確かめ、番号を返す。公開するまでは、その日の1本を使ったことにしない。
-- やり直すたびに番号を作り直す（前の送信が遅れて届いても、公開した動画が差し替わらない）
create or replace function public.shot_begin(p_scope text, p_kind text, p_level integer, p_pose real[], p_agree boolean default false) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  me uuid := shot_uid(true);
  d date := shot_today();
  v_ally uuid;
  v_id uuid;
  v_tries integer;
begin
  if p_scope is null or p_scope not in ('world', 'ally') or p_kind is null or p_kind not in ('video', 'photo')
    or p_level is null or p_level not between 1 and 999
    or p_pose is null or array_ndims(p_pose) <> 1 or cardinality(p_pose) <> 6
    or exists (select 1 from unnest(p_pose) v where v is null or not (v between -100000 and 100000)) then
    raise exception '投稿の内容が正しくありません';
  end if;
  insert into shot_users (user_id, agreed_at) values (me, case when p_agree then now() end)
    on conflict (user_id) do update set agreed_at = coalesce(shot_users.agreed_at, excluded.agreed_at);
  if (select banned from shot_users where user_id = me) then raise exception '投稿が止められています。お問い合わせください'; end if;
  if (select agreed_at from shot_users where user_id = me) is null then raise exception '投稿の決まりへの同意が必要です'; end if;
  if p_scope = 'ally' then
    v_ally := my_alliance();
    if v_ally is null then raise exception '同盟に入っていません'; end if;
  end if;

  -- 送信は、取り下げた分も合わせて1日10回まで（同じ人の同時の送信で超えないように、順番に通す）
  perform pg_advisory_xact_lock(hashtextextended('shot_post:' || me::text, 0));
  if exists (select 1 from shots where user_id = me and day = d and state not in ('pending', 'withdrawn')) then
    raise exception '今日はもう投稿しました';
  end if;
  select coalesce(sum(tries), 0) into v_tries from shots where user_id = me and day = d;
  if v_tries >= 10 then raise exception '送信の回数が多すぎます。明日またお試しください'; end if;

  insert into shots as s (user_id, day, scope, alliance_id, kind, level, pose) values (me, d, p_scope, v_ally, p_kind, p_level, p_pose)
  on conflict (user_id, day) where state <> 'withdrawn' do update
    set id = gen_random_uuid(), scope = excluded.scope, alliance_id = excluded.alliance_id, kind = excluded.kind,
      level = excluded.level, pose = excluded.pose, tries = s.tries + 1, started_at = now()
    where s.state = 'pending'
  returning id into v_id;
  if v_id is null then raise exception '今日はもう投稿しました'; end if; -- 確かめたあとに、前の送信が公開された
  return v_id;
end $$;

-- 2回目：動画と画像を保存できたので公開する。同じ番号で呼び直してもよい
create or replace function public.shot_publish(p_id uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := shot_uid(true);
begin
  update shots set state = 'live', created_at = now()
    where id = p_id and user_id = me and state = 'pending' and started_at > now() - interval '15 minutes';
  if not found and not exists (select 1 from shots where id = p_id and user_id = me and state = 'live') then
    raise exception '投稿をやり直してください';
  end if;
  return p_id;
end $$;

-- 投稿を取り下げる（本人）。動画と画像は Worker が続けて消す。もう消してあっても true（やり直せるように）。
-- 隠れている投稿は deleted にする（取り下げと投稿し直しで、確認を避けられないように）
create or replace function public.shot_delete(p_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare me uuid := shot_uid();
begin
  update shots set state = case when state = 'withdrawn' or (state in ('pending', 'live') and not hidden) then 'withdrawn' else 'deleted' end
    where id = p_id and user_id = me;
  return found;
end $$;

-- 自分の投稿を全部消し、番号を返す（アカウント削除の前に Worker が呼ぶ）
create or replace function public.shot_delete_all() returns uuid[]
language plpgsql security definer set search_path = public as $$
declare
  me uuid := shot_uid();
  v_ids uuid[];
begin
  with x as (update shots set state = case state when 'withdrawn' then state else 'deleted' end where user_id = me returning id)
  select coalesce(array_agg(id), '{}') into v_ids from x;
  return v_ids;
end $$;

-- ---- 一覧 --------------------------------------------------------------------
-- 自分のようす：今日の投稿・同意・停止・受け取れる報酬の数・最後の受け取りの合い言葉
create or replace function public.shot_me() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'day', shot_today(),
    'today', (select jsonb_build_object('id', id, 'state', state, 'hidden', hidden, 'likes', likes) from shots
      where user_id = auth.uid() and day = shot_today() and state not in ('pending', 'withdrawn')),
    'agreed', coalesce((select agreed_at is not null from shot_users where user_id = auth.uid()), false),
    'banned', coalesce((select banned from shot_users where user_id = auth.uid()), false),
    'claimable', (select count(*) from shot_ranks where user_id = auth.uid() and claimed_at is null and not revoked and created_at > now() - interval '30 days'),
    'last_token', (select token from shot_ranks where user_id = auth.uid() and token is not null order by claimed_at desc limit 1)
  );
$$;

-- 期間の途中の投稿だけを出す（終わった期間の3位までは shot_archive）。
-- p_tab：world・ally、p_sort：new（新着。続きは p_before に前の最後の at）・hot（今日の人気。続きは p_offset）
-- 最初の30件のときだけ、自分のようす（me）も返す（通信を1回で済ませる）
create or replace function public.shot_list(p_tab text, p_sort text default 'new', p_before timestamptz default null, p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := shot_uid();
  v_ally uuid := my_alliance();
  v_hot boolean := p_sort = 'hot';
  v_offset integer := case when p_sort = 'hot' then least(greatest(coalesce(p_offset, 0), 0), 300) else 0 end;
  v_rows jsonb;
begin
  if p_tab = 'world' then
    select jsonb_agg(to_jsonb(x)) into v_rows from (
      select s.id, s.kind, s.scope, s.user_id, p.name, s.level, s.likes, s.day, s.created_at as at, s.pose,
        exists (select 1 from shot_likes l where l.shot_id = s.id and l.user_id = me) as liked
      from shots s join profiles p on p.id = s.user_id
      where s.state = 'live' and s.keep_until is null and s.scope = 'world' and not s.hidden
        and (not v_hot or s.day = shot_today()) and (v_hot or p_before is null or s.created_at < p_before)
        and not exists (select 1 from shot_blocks b where (b.blocker = me and b.blocked = s.user_id) or (b.blocker = s.user_id and b.blocked = me))
      order by case when v_hot then s.likes end desc nulls last, s.created_at desc
      limit 30 offset v_offset) x;
  elsif p_tab = 'ally' then
    -- いまの同盟の仲間のワールドの投稿と、いまの同盟の中だけの投稿
    select jsonb_agg(to_jsonb(x)) into v_rows from (
      select s.id, s.kind, s.scope, s.user_id, p.name, s.level, s.likes, s.day, s.created_at as at, s.pose,
        exists (select 1 from shot_likes l where l.shot_id = s.id and l.user_id = me) as liked
      from shots s join profiles p on p.id = s.user_id
      where v_ally is not null and s.state = 'live' and s.keep_until is null and not s.hidden
        and ((s.scope = 'ally' and s.alliance_id = v_ally)
          or (s.scope = 'world' and s.user_id in (select user_id from alliance_members where alliance_id = v_ally)))
        and (not v_hot or s.day = shot_today()) and (v_hot or p_before is null or s.created_at < p_before)
        and not exists (select 1 from shot_blocks b where (b.blocker = me and b.blocked = s.user_id) or (b.blocker = s.user_id and b.blocked = me))
      order by case when v_hot then s.likes end desc nulls last, s.created_at desc
      limit 30 offset v_offset) x;
  else
    raise exception '一覧の指定が正しくありません';
  end if;
  return jsonb_build_object('rows', coalesce(v_rows, '[]'::jsonb), 'more', coalesce(jsonb_array_length(v_rows), 0) = 30)
    || case when p_before is null and v_offset = 0 then jsonb_build_object('me', shot_me()) else '{}'::jsonb end;
end $$;

-- ---- いいね ------------------------------------------------------------------
-- 押した分（p_on）と取り消した分（p_off）をまとめて受け取り、いまの数を返す。1日100件を超えた分は押さなかったことにする（limited）。
-- 順位に数えるのは、投稿の翌日の24時までに、作ってから24時間たったアカウントが、ワールドの投稿に押した分。
-- 締め切りのあとに取り消しても、順位に使う数は減らさない（日間と週間・月間の数がずれないように）
create or replace function public.shot_like(p_on uuid[] default '{}', p_off uuid[] default '{}') returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := shot_uid(true);
  v_on uuid[] := coalesce(p_on, '{}');
  v_off uuid[] := coalesce(p_off, '{}');
  v_aged boolean;
  v_used integer;
  v_ranked boolean;
  v_open boolean;
  v_limited boolean := false;
  v_out jsonb := '{}'::jsonb;
  s shots;
begin
  if cardinality(v_on) + cardinality(v_off) > 200 then raise exception '一度に送れるいいねは200件までです'; end if;
  perform pg_advisory_xact_lock(hashtextextended('shot_like:' || me::text, 0)); -- 同じ人の同時の送信で、1日の上限を超えないように
  select created_at < now() - interval '24 hours' into v_aged from profiles where id = me;
  select count(*) into v_used from shot_likes where user_id = me and created_at >= shot_today()::timestamp at time zone 'Asia/Tokyo';
  for s in select * from shots where id = any(v_on || v_off) order by id for update loop
    if not shot_visible(s, me) or s.user_id = me then continue; end if;
    v_open := shot_today() <= s.day + 1;
    if s.id = any(v_off) then
      delete from shot_likes where shot_id = s.id and user_id = me returning ranked into v_ranked;
      if found then
        update shots set likes = greatest(likes - 1, 0), points = greatest(points - case when v_ranked and v_open then 1 else 0 end, 0)
          where id = s.id returning likes into s.likes;
      end if;
    elsif not exists (select 1 from shot_likes where shot_id = s.id and user_id = me) then
      if v_used >= 100 then
        v_limited := true;
      else
        v_ranked := v_open and s.scope = 'world' and coalesce(v_aged, false);
        insert into shot_likes (shot_id, user_id, ranked) values (s.id, me, v_ranked);
        update shots set likes = likes + 1, points = points + case when v_ranked then 1 else 0 end where id = s.id returning likes into s.likes;
        v_used := v_used + 1;
      end if;
    end if;
    v_out := v_out || jsonb_build_object(s.id::text, jsonb_build_object('likes', s.likes,
      'liked', exists (select 1 from shot_likes where shot_id = s.id and user_id = me)));
  end loop;
  return jsonb_build_object('posts', v_out, 'limited', v_limited);
end $$;

-- ---- 権限 --------------------------------------------------------------------
revoke all on function public.shot_today() from public, anon, authenticated;
revoke all on function public.shot_uid(boolean) from public, anon, authenticated;
revoke all on function public.shot_is_blocked(uuid, uuid) from public, anon, authenticated;
revoke all on function public.shot_visible(public.shots, uuid) from public, anon, authenticated;
revoke all on function public.shot_begin(text, text, integer, real[], boolean) from public, anon;
revoke all on function public.shot_publish(uuid) from public, anon;
revoke all on function public.shot_delete(uuid) from public, anon;
revoke all on function public.shot_delete_all() from public, anon;
revoke all on function public.shot_me() from public, anon;
revoke all on function public.shot_list(text, text, timestamptz, integer) from public, anon;
revoke all on function public.shot_like(uuid[], uuid[]) from public, anon;
grant execute on function public.shot_begin(text, text, integer, real[], boolean) to authenticated;
grant execute on function public.shot_publish(uuid) to authenticated;
grant execute on function public.shot_delete(uuid) to authenticated;
grant execute on function public.shot_delete_all() to authenticated;
grant execute on function public.shot_me() to authenticated;
grant execute on function public.shot_list(text, text, timestamptz, integer) to authenticated;
grant execute on function public.shot_like(uuid[], uuid[]) to authenticated;
