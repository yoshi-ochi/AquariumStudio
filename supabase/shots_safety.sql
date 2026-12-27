-- 今日のベストショット（2）：通報・ブロック・管理者の操作。shots.sql のあとに SQL Editor で Run。何度実行しても安全。
-- 決まりは docs/best-shot.md の「安全」。通報した人・ブロックした人は、相手に知らせない。

-- ---- 通報 --------------------------------------------------------------------
-- 1つの投稿に1人1回、1日30件まで。3人から通報されたら自動で隠し、管理者の確認を待つ（「問題なし」にした投稿は隠さない）
create or replace function public.shot_report(p_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := shot_uid();
  s shots;
begin
  if p_reason is null or p_reason not in ('sexual', 'violence', 'hate', 'name', 'other') then raise exception '通報の理由が正しくありません'; end if;
  select * into s from shots where id = p_id for update;
  if not found or not shot_visible(s, me) or s.user_id = me then return; end if; -- もう見られない投稿には何もしない
  if (select count(*) from shot_reports where user_id = me and created_at >= shot_today()::timestamp at time zone 'Asia/Tokyo') >= 30 then
    raise exception '通報は1日30件までです';
  end if;
  insert into shot_reports (shot_id, user_id, reason) values (p_id, me, p_reason) on conflict do nothing;
  if found then
    update shots set reports = reports + 1, hidden = hidden or (reports + 1 >= 3 and not cleared) where id = p_id;
  end if;
end $$;

-- ---- ブロック（たがいに投稿が見えなくなる） ----------------------------------
create or replace function public.shot_block(p_user uuid, p_on boolean default true) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := shot_uid();
begin
  if p_user is null or p_user = me then raise exception 'ブロックする相手が正しくありません'; end if;
  if not p_on then
    delete from shot_blocks where blocker = me and blocked = p_user;
    return;
  end if;
  if not exists (select 1 from profiles where id = p_user) then return; end if;
  if (select count(*) from shot_blocks where blocker = me) >= 500 then raise exception 'ブロックできるのは500人までです'; end if;
  insert into shot_blocks (blocker, blocked) values (me, p_user) on conflict do nothing;
end $$;

-- 自分がブロックした人（解除の画面用）
create or replace function public.shot_blocked() returns table (user_id uuid, name text, at timestamptz)
language sql stable security definer set search_path = public as $$
  select b.blocked, p.name, b.created_at from shot_blocks b join profiles p on p.id = b.blocked
  where b.blocker = auth.uid() order by b.created_at desc;
$$;

-- ---- 管理者 ------------------------------------------------------------------
-- p_filter：reported（通報あり。確認していないものを上に）・hidden（隠れているもの）・all（新着）
create or replace function public.shot_admin_list(p_filter text default 'reported', p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
begin
  if not is_admin() then raise exception '管理者だけが使えます'; end if;
  select jsonb_agg(to_jsonb(x)) into v from (
    select s.id, s.kind, s.scope, s.user_id, p.name, s.level, s.day, s.created_at as at, s.likes, s.points, s.state, s.hidden, s.cleared, s.reports,
      (select jsonb_object_agg(r.reason, r.n) from (select reason, count(*) as n from shot_reports where shot_id = s.id group by reason) r) as reasons,
      (select min(created_at) from shot_reports where shot_id = s.id) as reported_at,
      coalesce((select banned from shot_users u where u.user_id = s.user_id), false) as banned
    from shots s join profiles p on p.id = s.user_id
    where s.state = 'live' and case p_filter when 'reported' then s.reports > 0 when 'hidden' then s.hidden else true end
    order by case when p_filter = 'reported' then not s.cleared else false end desc,
      case when p_filter = 'reported' then s.reports else 0 end desc, s.created_at desc
    limit 50 offset greatest(coalesce(p_offset, 0), 0)) x;
  return coalesce(v, '[]'::jsonb);
end $$;

-- hide（隠す）・show（問題なし。通報で再び隠れない）・delete（消す。動画と画像は Worker が続けて消す）。
-- 隠す・消すと、その投稿の日・週・月のまだ受け取っていない報酬を取り消す。show で戻す
create or replace function public.shot_admin_set(p_id uuid, p_action text) returns boolean
language plpgsql security definer set search_path = public as $$
declare s shots;
begin
  if not is_admin() then raise exception '管理者だけが使えます'; end if;
  if p_action is null or p_action not in ('hide', 'show', 'delete') then raise exception '操作が正しくありません'; end if;
  update shots set
    hidden = case p_action when 'hide' then true when 'show' then false else hidden end,
    cleared = case p_action when 'hide' then false when 'show' then true else cleared end,
    state = case when p_action = 'delete' and state <> 'withdrawn' then 'deleted' else state end
  where id = p_id returning * into s;
  if not found then return false; end if;
  update shot_ranks set revoked = p_action <> 'show'
  where user_id = s.user_id and claimed_at is null
    and ((kind = 'day' and period = s.day)
      or (s.scope = 'world' and s.points > 0 and ((kind = 'week' and period = date_trunc('week', s.day)::date) or (kind = 'month' and period = date_trunc('month', s.day)::date))));
  return true;
end $$;

-- 投稿の停止・解除（見る・いいねはできる。出ている投稿はそのまま）
create or replace function public.shot_admin_ban(p_user uuid, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception '管理者だけが使えます'; end if;
  insert into shot_users (user_id, banned) values (p_user, p_on) on conflict (user_id) do update set banned = excluded.banned;
end $$;

-- ---- 権限 --------------------------------------------------------------------
revoke all on function public.shot_report(uuid, text) from public, anon;
revoke all on function public.shot_block(uuid, boolean) from public, anon;
revoke all on function public.shot_blocked() from public, anon;
revoke all on function public.shot_admin_list(text, integer) from public, anon;
revoke all on function public.shot_admin_set(uuid, text) from public, anon;
revoke all on function public.shot_admin_ban(uuid, boolean) from public, anon;
grant execute on function public.shot_report(uuid, text) to authenticated;
grant execute on function public.shot_block(uuid, boolean) to authenticated;
grant execute on function public.shot_blocked() to authenticated;
grant execute on function public.shot_admin_list(text, integer) to authenticated;
grant execute on function public.shot_admin_set(uuid, text) to authenticated;
grant execute on function public.shot_admin_ban(uuid, boolean) to authenticated;
