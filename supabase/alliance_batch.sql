-- 同盟まわりの通信をまとめる（API のリクエスト数＝ログの量を減らす）。
-- alliance.sql・joint_all_members.sql の後に SQL Editor で Run。何度実行しても安全。
-- 適用前でもクライアントは従来の通信（1件ずつ）で動く。

-- 自分の同盟・メンバー・合同調査・自分の出資と受け取りを1回で返す。未加入なら null。
-- 合同調査は、資金集め中・調査中のすべて（400件まで）と、最近30日に完了した新しい順300件。
-- 読める範囲は従来どおり RLS で決まる（security invoker）。
create or replace function public.alliance_state() returns jsonb
language sql stable security invoker set search_path = public as $$
  with me as (
    select alliance_id, joined_at from alliance_members where user_id = auth.uid() limit 1
  ), runs as (
    (select r.* from joint_runs r, me
      where r.alliance_id = me.alliance_id and (r.done_at is null or r.done_at > now()) limit 400)
    union all
    (select r.* from joint_runs r, me
      where r.alliance_id = me.alliance_id and r.done_at <= now() and r.done_at > now() - interval '30 days'
      order by r.done_at desc limit 300)
  )
  select jsonb_build_object(
    'alliance', (select to_jsonb(a) from alliances a where a.id = me.alliance_id),
    'joined_at', me.joined_at,
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'lat', p.lat, 'lon', p.lon))
      from alliance_members m join profiles p on p.id = m.user_id where m.alliance_id = me.alliance_id), '[]'::jsonb),
    'runs', coalesce((
      select jsonb_agg(to_jsonb(runs) order by (runs.done_at is null or runs.done_at > now()) desc, runs.done_at desc)
      from runs), '[]'::jsonb),
    'contribs', coalesce((
      select jsonb_agg(jsonb_build_object('run_id', c.run_id, 'amount', c.amount, 'claimed', c.claimed))
      from joint_contribs c where c.user_id = auth.uid() and c.run_id in (select id from runs)), '[]'::jsonb)
  ) from me;
$$;

-- 完了した合同調査の成果をまとめて受け取る。受け取れた回の id を返す（条件は claim_joint と同じ。1回ずつ判定する）。
create or replace function public.claim_joint_many(p_runs uuid[]) returns uuid[]
language plpgsql security invoker set search_path = public as $$
declare v_id uuid; v_out uuid[] := '{}';
begin
  if auth.uid() is null or p_runs is null then return v_out; end if;
  if coalesce(array_length(p_runs, 1), 0) > 500 then raise exception '一度に受け取れるのは500件までです'; end if;
  foreach v_id in array p_runs loop
    if claim_joint(v_id) then v_out := v_out || v_id; end if;
  end loop;
  return v_out;
end $$;

revoke all on function public.alliance_state(), public.claim_joint_many(uuid[]) from public, anon;
grant execute on function public.alliance_state(), public.claim_joint_many(uuid[]) to authenticated;
