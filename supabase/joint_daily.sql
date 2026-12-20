-- 合同調査：全部の成果を1回でまとめて受け取る・同盟ごとに1日300回まで・同盟の読み直しを軽くする。
-- alliance.sql・joint_all_members.sql・joint_carryover.sql・alliance_batch.sql・alliance_level10.sql の後に SQL Editor で Run。何度実行しても安全。
-- 前の版のアプリが呼ぶ関数（alliance_state・fund_joint・claim_joint・claim_joint_many）は、名前・引数・戻り値の形を変えない。
-- 適用前でも、新しいアプリは従来の通信で動く。
-- ※ このあとに alliance.sql・joint_all_members.sql・joint_carryover.sql・alliance_batch.sql を実行し直したら、このファイルも実行し直す。

-- ---- 索引（同盟ごとに、完了の日時で引く） ----------------------------------------
create index if not exists joint_runs_alliance_done on public.joint_runs (alliance_id, done_at);

-- 行ごとに my_alliance() を呼ばず、1回の問い合わせで1度だけ呼ぶ（読める範囲は同じ）
drop policy if exists "runs read" on public.joint_runs;
create policy "runs read" on public.joint_runs for select to authenticated using (alliance_id = (select public.my_alliance()));
drop policy if exists "contribs read" on public.joint_contribs;
create policy "contribs read" on public.joint_contribs for select to authenticated
  using (exists (select 1 from public.joint_runs r where r.id = run_id and r.alliance_id = (select public.my_alliance())));

-- ---- どこまで受け取ったか（1人1行） ----------------------------------------------
-- まとめて受け取ると、調査ごとの行は作らず、この日時までを受け取り済みにする。
-- token：受け取りの合い言葉（アプリがセーブに持つ）。返事が届かなかったときに同じ token で呼ぶと、同じ成果をもう一度返す
create table if not exists public.joint_claims (
  user_id uuid primary key references public.profiles on delete cascade,
  alliance_id uuid not null references public.alliances on delete cascade,
  token uuid not null,
  claim_from timestamptz not null,
  claimed_until timestamptz not null
);
create index if not exists joint_claims_alliance on public.joint_claims (alliance_id);
alter table public.joint_claims enable row level security; -- 方針を作らない＝直接は読めず書けない
revoke all on public.joint_claims from anon, authenticated;

-- ---- 1日の上限 -------------------------------------------------------------------
-- 同盟ごとに、始まった（目標額に達した）回を、3つの調査を合わせて数える。1日の区切りは日本時間の0時
create or replace function public.joint_daily_limit() returns int language sql immutable as $$ select 300 $$;

create or replace function public.joint_started_today(p_ally uuid) returns int
language sql stable security definer set search_path = public as $$
  with d as (select date_trunc('day', now() at time zone 'Asia/Tokyo') at time zone 'Asia/Tokyo' as t0)
  select count(*)::int from joint_runs r, d
    where r.alliance_id = p_ally and r.done_at >= d.t0
      and r.done_at - make_interval(hours => (joint_project(r.project)).hours) >= d.t0;
$$;

-- 出資：目標額を超えた分は次の回に繰り越す。同じ調査は同時に99回まで、始められるのは同盟で1日300回まで。
-- 戻り値は実際に受け付けた金額（受け付けられない分は、アプリが返金する）
create or replace function public.fund_joint(p_project text, p_amount bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_ally uuid := my_alliance();
  v_p record;
  v_xp bigint;
  v_run joint_runs;
  v_left bigint := p_amount;
  v_total bigint := 0;
  v_take bigint;
  v_running int;
  v_today int;
begin
  if v_ally is null then raise exception '同盟に入っていません'; end if;
  if p_amount <= 0 or p_amount > 100000000 then raise exception '出資額が正しくありません'; end if;
  select * into v_p from joint_project(p_project);
  -- 同盟の行をロックして、同時の出資を1件ずつ処理する（下の回数は、ロックのあとに数える）
  select xp into v_xp from alliances where id = v_ally for update;
  if alliance_level(v_xp) < v_p.need_level then raise exception '同盟レベルが足りません'; end if;
  select count(*) into v_running from joint_runs
    where alliance_id = v_ally and project = p_project and done_at > now();
  v_today := joint_started_today(v_ally);

  while v_left > 0 and v_running < 99 and v_today < joint_daily_limit() loop
    insert into joint_runs (alliance_id, project) values (v_ally, p_project) on conflict do nothing;
    select * into v_run from joint_runs
      where alliance_id = v_ally and project = p_project and done_at is null for update;
    v_take := least(v_left, v_p.cost - v_run.funded);
    if v_run.funded + v_take >= v_p.cost then
      v_running := v_running + 1;
      v_today := v_today + 1;
    end if;
    update joint_runs set funded = funded + v_take,
      done_at = case when funded + v_take >= v_p.cost then now() + make_interval(hours => v_p.hours) end
      where id = v_run.id;
    insert into joint_contribs (run_id, user_id, amount) values (v_run.id, auth.uid(), v_take)
      on conflict (run_id, user_id) do update set amount = joint_contribs.amount + excluded.amount;
    v_left := v_left - v_take;
    v_total := v_total + v_take;
  end loop;

  if v_total > 0 then update alliances set xp = xp + floor(v_total / 100000) where id = v_ally; end if;
  return v_total;
end $$;

-- ---- 受け取り --------------------------------------------------------------------
-- 自分が受け取れる回（p_from より後、p_until まで）。前の版で1回ずつ受け取った回は除く。アプリからは呼べない
create or replace function public.joint_unclaimed(p_user uuid, p_ally uuid, p_from timestamptz, p_until timestamptz)
returns table (id uuid, project text, done_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.project, r.done_at from joint_runs r
    where r.alliance_id = p_ally and r.done_at > p_from and r.done_at <= p_until
      and not exists (select 1 from joint_contribs c where c.run_id = r.id and c.user_id = p_user and c.claimed);
$$;

-- 受け取れる回の始まり：加入した日時・まとめて受け取った日時・30日前のうち、いちばん新しいもの
create or replace function public.joint_claim_from(p_user uuid, p_ally uuid, p_joined timestamptz) returns timestamptz
language sql stable security definer set search_path = public as $$
  select greatest(p_joined, now() - interval '30 days',
    (select c.claimed_until from joint_claims c where c.user_id = p_user and c.alliance_id = p_ally));
$$;

-- 1回ずつの受け取り（前の版のアプリ用）。条件は前と同じで、まとめて受け取った回は受け取れない
create or replace function public.claim_joint(p_run uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_run joint_runs; v_joined timestamptz;
begin
  if auth.uid() is null then return false; end if;
  select * into v_run from joint_runs where id = p_run;
  if v_run.done_at is null or v_run.done_at > now() then return false; end if;
  -- まとめての受け取りと同時に呼ばれても、どちらか一方だけが受け取れるようにする
  select joined_at into v_joined from alliance_members where user_id = auth.uid() and alliance_id = v_run.alliance_id for update;
  if v_joined is null or v_joined > v_run.done_at then return false; end if;
  if exists (select 1 from joint_claims where user_id = auth.uid() and alliance_id = v_run.alliance_id and claimed_until >= v_run.done_at) then return false; end if;
  insert into joint_contribs (run_id, user_id, amount, claimed) values (p_run, auth.uid(), 0, true)
    on conflict (run_id, user_id) do update set claimed = true where joint_contribs.claimed = false;
  return found;
end $$;

-- 同盟の今のようす（新しいアプリ用）。回を1件ずつ返さず、調査ごとの数にまとめる。未加入なら null。
-- last_token は最後のまとめての受け取りの合い言葉（アプリが持つ token と同じなら、返事が届いていない成果がある）。
-- running は [完了の日時（秒）, 回数] の並び。完了までの時間が過ぎた分は、アプリが受け取れる数に足す
create or replace function public.alliance_sync() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_me alliance_members;
  v_from timestamptz;
begin
  select * into v_me from alliance_members where user_id = auth.uid();
  if v_me.alliance_id is null then return null; end if;
  v_from := joint_claim_from(v_me.user_id, v_me.alliance_id, v_me.joined_at);
  return jsonb_build_object(
    'alliance', (select jsonb_build_object('id', a.id, 'name', a.name, 'owner', a.owner, 'xp', a.xp) from alliances a where a.id = v_me.alliance_id),
    'members', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'lat', p.lat, 'lon', p.lon)), '[]'::jsonb)
      from alliance_members m join profiles p on p.id = m.user_id where m.alliance_id = v_me.alliance_id),
    'funded', (select coalesce(jsonb_object_agg(r.project, r.funded), '{}'::jsonb)
      from joint_runs r where r.alliance_id = v_me.alliance_id and r.done_at is null),
    'running', (select coalesce(jsonb_object_agg(x.project, x.list), '{}'::jsonb) from (
      select g.project, jsonb_agg(jsonb_build_array(extract(epoch from g.done_at), g.n) order by g.done_at) as list
      from (select r.project, r.done_at, count(*) as n from joint_runs r
        where r.alliance_id = v_me.alliance_id and r.done_at > now() group by 1, 2) g group by g.project) x),
    'claimable', (select coalesce(jsonb_object_agg(x.project, x.n), '{}'::jsonb) from (
      select u.project, count(*) as n from joint_unclaimed(v_me.user_id, v_me.alliance_id, v_from, now()) u group by 1) x),
    'today', joint_started_today(v_me.alliance_id),
    'limit', joint_daily_limit(),
    'last_token', (select c.token from joint_claims c where c.user_id = v_me.user_id and c.alliance_id = v_me.alliance_id),
    'now', extract(epoch from now())
  );
end $$;

-- 出資して、そのあとのようすも1回で返す：{ taken, state }
create or replace function public.fund_joint_sync(p_project text, p_amount bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_taken bigint := fund_joint(p_project, p_amount);
begin
  return jsonb_build_object('taken', v_taken, 'state', alliance_sync());
end $$;

-- 受け取れる成果を全部受け取る：{ runs: { 調査: [回の id, …] }, state }。未加入なら null。
-- 同じ token でもう一度呼ぶと、前に返した分（と、そのあとに完了した分）を返す。アプリは成果を反映したら token を作り直し、
-- 成果と新しい token を同じセーブに入れる（返事が届かなかった・保存の前に閉じたときも、取りこぼしも二重の受け取りも起きない）
create or replace function public.claim_joint_all(p_token uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_me alliance_members;
  v_last joint_claims;
  v_from timestamptz;
  v_until timestamptz;
  v_runs jsonb;
begin
  if p_token is null then raise exception '受け取りの指定が正しくありません'; end if;
  -- 2つの端末から同時に呼ばれても1件ずつ処理する
  select * into v_me from alliance_members where user_id = auth.uid() for update;
  if v_me.alliance_id is null then return null; end if;
  select * into v_last from joint_claims where user_id = v_me.user_id and alliance_id = v_me.alliance_id;
  if v_last.token = p_token then
    v_from := greatest(v_last.claim_from, v_me.joined_at);
  else
    v_from := joint_claim_from(v_me.user_id, v_me.alliance_id, v_me.joined_at);
  end if;
  v_until := greatest(now(), v_last.claimed_until);
  select coalesce(jsonb_object_agg(x.project, x.ids), '{}'::jsonb) into v_runs from (
    select u.project, jsonb_agg(u.id order by u.done_at, u.id) as ids
    from joint_unclaimed(v_me.user_id, v_me.alliance_id, v_from, v_until) u group by 1) x;
  insert into joint_claims (user_id, alliance_id, token, claim_from, claimed_until)
    values (v_me.user_id, v_me.alliance_id, p_token, v_from, v_until)
    on conflict (user_id) do update set alliance_id = excluded.alliance_id, token = excluded.token,
      claim_from = excluded.claim_from, claimed_until = excluded.claimed_until;
  return jsonb_build_object('runs', v_runs, 'state', alliance_sync());
end $$;

-- ---- 前の版のアプリ用の読み直し（戻り値の形は同じ） ------------------------------
-- 完了した回は、まだ受け取っていない新しい順300件だけを返す（前は受け取り済みも返していた）。
-- 受け取り済みの回が混ざらないので、contribs（受け取り済みの判定だけに使う）は空でよい
create or replace function public.alliance_state() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_me alliance_members;
  v_from timestamptz;
begin
  select * into v_me from alliance_members where user_id = auth.uid();
  if v_me.alliance_id is null then return null; end if;
  v_from := joint_claim_from(v_me.user_id, v_me.alliance_id, v_me.joined_at);
  return jsonb_build_object(
    'alliance', (select to_jsonb(a) from alliances a where a.id = v_me.alliance_id),
    'joined_at', v_me.joined_at,
    'members', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'lat', p.lat, 'lon', p.lon)), '[]'::jsonb)
      from alliance_members m join profiles p on p.id = m.user_id where m.alliance_id = v_me.alliance_id),
    'runs', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'project', r.project, 'funded', r.funded, 'done_at', r.done_at)), '[]'::jsonb) from (
      (select x.id, x.project, x.funded, x.done_at from joint_runs x where x.alliance_id = v_me.alliance_id and x.done_at is null)
      union all
      (select x.id, x.project, x.funded, x.done_at from joint_runs x where x.alliance_id = v_me.alliance_id and x.done_at > now() limit 400)
      union all
      (select u.id, u.project, 0::bigint, u.done_at from joint_unclaimed(v_me.user_id, v_me.alliance_id, v_from, now()) u order by u.done_at desc limit 300)) r),
    'contribs', '[]'::jsonb
  );
end $$;

-- ---- 権限 ------------------------------------------------------------------------
revoke all on function public.joint_daily_limit(), public.joint_started_today(uuid),
  public.joint_unclaimed(uuid, uuid, timestamptz, timestamptz), public.joint_claim_from(uuid, uuid, timestamptz) from public, anon, authenticated;
revoke all on function public.alliance_state(), public.alliance_sync(), public.fund_joint(text, bigint), public.fund_joint_sync(text, bigint),
  public.claim_joint(uuid), public.claim_joint_all(uuid) from public, anon;
grant execute on function public.alliance_state(), public.alliance_sync(), public.fund_joint(text, bigint), public.fund_joint_sync(text, bigint),
  public.claim_joint(uuid), public.claim_joint_all(uuid) to authenticated;
