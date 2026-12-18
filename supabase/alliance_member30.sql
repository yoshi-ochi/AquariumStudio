-- 同盟のメンバーの上限を、同盟レベルによらず30人にする。SQL Editor で Run。何度実行しても安全。
-- （前は 10 + レベル×5 人。アプリの creatureData.js の ALLIANCE_MEMBERS と同じ値にする。すでに30人を超えている同盟があっても脱退はさせず、新しい加入だけを止める）
create or replace function public.join_alliance(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_count int;
begin
  if auth.uid() is null then raise exception 'ログインが必要です'; end if;
  if my_alliance() is not null then raise exception 'すでに同盟に入っています'; end if;
  perform 1 from alliances where id = p_id for update; -- 同時の加入で上限を超えないように、同盟の行をロックする
  if not found then raise exception '同盟が見つかりません'; end if;
  select count(*) into v_count from alliance_members where alliance_id = p_id;
  if v_count >= 30 then raise exception 'この同盟は満員です'; end if;
  insert into alliance_members (user_id, alliance_id) values (auth.uid(), p_id);
end $$;
