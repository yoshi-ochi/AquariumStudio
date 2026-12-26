-- 今日のベストショット（3）：順位の確定・報酬・定期処理。shots.sql・shots_safety.sql のあとに SQL Editor で Run。何度実行しても安全。
-- 決まりは docs/best-shot.md の「順位」「報酬」。報酬は無償ダイヤと加速アイテムで、サーバーは順位と量を決め、端末で足す。
create extension if not exists pg_cron;

-- 期間の始まり（日・月曜・1日）
create or replace function public.shot_period(p_kind text, p_day date) returns date
language sql immutable set search_path = public as $$
  select case p_kind when 'day' then p_day when 'week' then date_trunc('week', p_day)::date when 'month' then date_trunc('month', p_day)::date end;
$$;
-- 期間の終わりの日
create or replace function public.shot_period_end(p_kind text, p_start date) returns date
language sql immutable set search_path = public as $$
  select case p_kind when 'day' then p_start when 'week' then p_start + 6 when 'month' then (p_start + interval '1 month')::date - 1 end;
$$;

-- 報酬の量。p_rank が null は参加
create or replace function public.shot_reward(p_kind text, p_rank integer, out dia integer, out boost integer)
language sql immutable set search_path = public as $$
  select case p_kind
      when 'day' then case when p_rank = 1 then 300 when p_rank <= 3 then 150 when p_rank <= 10 then 80 when p_rank <= 20 then 40 else 15 end
      when 'week' then case when p_rank = 1 then 1000 when p_rank <= 3 then 500 when p_rank <= 10 then 250 when p_rank <= 20 then 120 else 0 end
      when 'month' then case when p_rank = 1 then 3000 when p_rank <= 3 then 1500 when p_rank <= 10 then 800 when p_rank <= 20 then 400 else 0 end
    end,
    case when p_kind = 'day' and p_rank = 1 then 60 when p_kind = 'day' and p_rank <= 3 then 5 else 0 end;
$$;

-- 期間の順位（いまの数から計算）。1人の点数は、日間は1本・週間は上位3本・月間は上位10本の合計。同じ点数は同じ順位。
-- 動画を消した投稿（ended）の点数も数える。shot_id は、動画が残っている中でいちばん多く集めた投稿（無ければ null）
create or replace function public.shot_board(p_kind text, p_start date) returns table (user_id uuid, points integer, pos integer, shot_id uuid)
language sql stable security definer set search_path = public as $$
  with s as (
    select x.user_id, x.id, x.points, x.state, row_number() over (partition by x.user_id order by x.points desc, x.created_at) as n
    from shots x
    where x.day between p_start and shot_period_end(p_kind, p_start)
      and x.scope = 'world' and x.state in ('live', 'ended') and not x.hidden and x.points > 0
  )
  select s.user_id, sum(s.points)::integer, (rank() over (order by sum(s.points) desc))::integer, (array_agg(s.id order by s.n) filter (where s.state = 'live'))[1]
  from s where s.n <= case p_kind when 'day' then 1 when 'week' then 3 else 10 end
  group by s.user_id;
$$;

-- 締め切り（期間の終わりの翌日の24時）を過ぎて、まだ確定していない期間を全部確定する。
-- 3位まで（同じ順位を含む）の投稿は30日残し、日間が確定した日のほかの投稿は動画を消す（ended。中身は Worker が shot_dead で調べて消す）。
-- 定期処理が止まっていた日の分も、あとから確定する（日間12日前・週間5週前・月間2か月前まで）
create or replace function public.shot_finalize() returns integer
language plpgsql security definer set search_path = public as $$
declare
  t date := shot_today();
  r record;
  n integer := 0;
begin
  for r in
    select k.kind, k.start from (
      select 'day' as kind, t - i as start from generate_series(2, 12) i
      union all select 'week', shot_period('week', t) - 7 * i from generate_series(1, 5) i
      union all select 'month', (shot_period('month', t) - make_interval(months => i))::date from generate_series(1, 2) i
    ) k
    where shot_period_end(k.kind, k.start) + 2 <= t
      and not exists (select 1 from shot_finals f where f.kind = k.kind and f.period = k.start)
    order by array_position(array['day', 'week', 'month'], k.kind), k.start -- 日間を先に（残す投稿が決まってから、週間・月間の投稿を選ぶ）
  loop
    insert into shot_finals (kind, period) values (r.kind, r.start) on conflict do nothing;
    if not found then continue; end if; -- 同時に動いたもう一方が確定した
    insert into shot_ranks (kind, period, user_id, rank, points, shot_id, dia, boost)
      select r.kind, r.start, b.user_id, b.pos, b.points, b.shot_id, w.dia, w.boost
      from shot_board(r.kind, r.start) b, shot_reward(r.kind, b.pos) w
      where b.pos <= 20
      on conflict do nothing;
    if r.kind = 'day' then
      -- 参加：その日に投稿して（公開範囲によらない）、20位までに入らなかった人
      insert into shot_ranks (kind, period, user_id, rank, points, shot_id, dia, boost)
        select 'day', r.start, s.user_id, null, s.points, s.id, w.dia, w.boost
        from shots s, shot_reward('day', null) w
        where s.day = r.start and s.state = 'live' and not s.hidden
        on conflict do nothing;
    end if;
    update shots s set keep_until = greatest(s.keep_until, t + 30)
      from shot_ranks k where k.kind = r.kind and k.period = r.start and k.rank <= 3 and s.id = k.shot_id;
    if r.kind = 'day' then
      update shots set state = 'ended' where day = r.start and state = 'live' and keep_until is null;
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;

-- 期間の上位20位までと自分の順位。p_day を省くと今の期間。確定した期間は記録から、まだの期間はいまの数から返す
create or replace function public.shot_ranking(p_kind text, p_day date default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := shot_uid();
  v_start date := shot_period(p_kind, coalesce(p_day, shot_today()));
  v_final boolean;
  v_rows jsonb;
  v_me jsonb;
begin
  if v_start is null then raise exception 'ランキングの指定が正しくありません'; end if;
  v_final := exists (select 1 from shot_finals where kind = p_kind and period = v_start);
  -- 投稿は、いま見られるものだけ番号を付ける（消した・隠れた・ブロックした人の投稿は順位と名前だけ）
  select jsonb_agg(jsonb_build_object('pos', b.pos, 'user_id', b.user_id, 'name', p.name, 'points', b.points,
      'shot', case when s.id is not null and shot_visible(s, me) then jsonb_build_object('id', s.id, 'kind', s.kind, 'level', s.level, 'likes', s.likes, 'day', s.day, 'at', s.created_at, 'pose', s.pose,
        'liked', exists (select 1 from shot_likes l where l.shot_id = s.id and l.user_id = me)) end) order by b.pos, p.name)
    into v_rows
  from (
    select r.user_id, r.points, r.rank as pos, r.shot_id from shot_ranks r where v_final and r.kind = p_kind and r.period = v_start and r.rank is not null
    union all
    select * from (select b.user_id, b.points, b.pos, b.shot_id from shot_board(p_kind, v_start) b where not v_final and b.pos <= 20) y
  ) b join profiles p on p.id = b.user_id left join shots s on s.id = b.shot_id;
  if v_final then
    select jsonb_build_object('pos', r.rank, 'points', r.points) into v_me from shot_ranks r
      where r.kind = p_kind and r.period = v_start and r.user_id = me and r.rank is not null;
  end if;
  if v_me is null then
    select jsonb_build_object('pos', b.pos, 'points', b.points) into v_me from shot_board(p_kind, v_start) b where b.user_id = me;
  end if;
  return jsonb_build_object('kind', p_kind, 'start', v_start, 'end', shot_period_end(p_kind, v_start), 'final', v_final,
    'rows', coalesce(v_rows, '[]'::jsonb), 'me', v_me);
end $$;

-- アーカイブ：確定から30日以内の期間の、3位までの投稿。新しい順に10期間ずつ（続きは p_before に前の最後の start）
create or replace function public.shot_archive(p_kind text default 'day', p_before date default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := shot_uid();
  v jsonb;
begin
  if p_kind is null or p_kind not in ('day', 'week', 'month') then raise exception 'ランキングの指定が正しくありません'; end if;
  select jsonb_agg(jsonb_build_object('start', f.period, 'end', shot_period_end(p_kind, f.period), 'rows', x.rows) order by f.period desc) into v
  from (
    select period from shot_finals z where kind = p_kind and done_at > now() - interval '30 days' and (p_before is null or period < p_before)
      and exists (select 1 from shot_ranks where kind = p_kind and period = z.period and rank <= 3)
    order by period desc limit 10
  ) f cross join lateral (
    -- 消した・隠れた・ブロックした人の投稿は、順位と名前だけ
    select jsonb_agg(jsonb_build_object('pos', r.rank, 'user_id', r.user_id, 'name', p.name, 'points', r.points,
        'shot', case when s.id is not null and shot_visible(s, me) then jsonb_build_object('id', s.id, 'kind', s.kind, 'level', s.level, 'likes', s.likes, 'day', s.day, 'at', s.created_at, 'pose', s.pose,
          'liked', exists (select 1 from shot_likes l where l.shot_id = s.id and l.user_id = me)) end) order by r.rank, p.name) as rows
    from shot_ranks r join profiles p on p.id = r.user_id left join shots s on s.id = r.shot_id
    where r.kind = p_kind and r.period = f.period and r.rank <= 3
  ) x;
  return coalesce(v, '[]'::jsonb);
end $$;

-- 確定から30日以内の報酬を全部受け取る。p_token：受け取りの合い言葉（アプリがセーブに持つ）。
-- 返事が届かなかったときに同じ合い言葉で呼ぶと、前に返した分をもう一度返す。アプリは報酬を足したら合い言葉を作り直し、同じセーブに入れる
create or replace function public.shot_claim(p_token uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := shot_uid();
  v jsonb;
begin
  if p_token is null then raise exception '受け取りの指定が正しくありません'; end if;
  update shot_ranks set token = p_token, claimed_at = now()
    where user_id = me and claimed_at is null and not revoked and created_at > now() - interval '30 days';
  select jsonb_agg(jsonb_build_object('kind', r.kind, 'start', r.period, 'rank', r.rank, 'points', r.points, 'dia', r.dia, 'boost', r.boost) order by r.period, r.kind)
    into v from shot_ranks r where r.user_id = me and r.token = p_token;
  return coalesce(v, '[]'::jsonb);
end $$;

-- 渡された番号のうち、動画と画像がもう要らないもの（Worker が毎日 R2 の中身を渡して聞き、消す）。
-- 鍵の要らない関数だが、番号を知っている相手にしか答えないので、消えた投稿の番号は漏れない
create or replace function public.shot_dead(p_ids uuid[]) returns uuid[]
language plpgsql stable security definer set search_path = public as $$
begin
  if p_ids is null or cardinality(p_ids) > 1000 then raise exception '一度に調べられるのは1000件までです'; end if;
  return array(select i from unnest(p_ids) i where not exists (select 1 from shots where id = i and state in ('pending', 'live')));
end $$;

-- 古い記録の掃除：残す日を過ぎた3位までの投稿（と、確定できないまま残った投稿）の動画を消す。
-- 記録は、投稿が70日（月間の確定まで点数が要る。いいね・通報も一緒に消える）、公開しなかった送信は翌日、順位は100日
create or replace function public.shot_cleanup() returns void
language sql security definer set search_path = public as $$
  update shots set state = 'ended' where state = 'live' and (keep_until < shot_today() or (keep_until is null and day < shot_today() - 12));
  delete from shots where day < shot_today() - 70 or (state = 'pending' and day < shot_today() - 1);
  delete from shot_ranks where created_at < now() - interval '100 days';
  delete from shot_finals where done_at < now() - interval '100 days';
$$;

-- ---- 権限 --------------------------------------------------------------------
revoke all on function public.shot_period(text, date) from public, anon, authenticated;
revoke all on function public.shot_period_end(text, date) from public, anon, authenticated;
revoke all on function public.shot_reward(text, integer) from public, anon, authenticated;
revoke all on function public.shot_board(text, date) from public, anon, authenticated;
revoke all on function public.shot_finalize() from public, anon, authenticated;
revoke all on function public.shot_cleanup() from public, anon, authenticated;
revoke all on function public.shot_ranking(text, date) from public, anon;
revoke all on function public.shot_claim(uuid) from public, anon;
revoke all on function public.shot_archive(text, date) from public, anon;
revoke all on function public.shot_dead(uuid[]) from public;
grant execute on function public.shot_ranking(text, date) to authenticated;
grant execute on function public.shot_claim(uuid) to authenticated;
grant execute on function public.shot_archive(text, date) to authenticated;
grant execute on function public.shot_dead(uuid[]) to anon, authenticated;

-- ---- 定期処理（時刻は UTC。15:05 = 日本時間 0:05） ----------------------------
-- 確定は1日に2回呼ぶ（1回目が失敗しても30分後に補う。確定ずみの期間は何もしない）
select cron.unschedule(jobname) from cron.job where jobname in ('shot-finalize', 'shot-cleanup');
select cron.schedule('shot-finalize', '5,35 15 * * *', 'select public.shot_finalize()');
select cron.schedule('shot-cleanup', '50 15 * * *', 'select public.shot_cleanup()');
