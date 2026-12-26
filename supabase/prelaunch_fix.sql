-- 公開前の修正（2026-12-26）。本番の SQL Editor に全部貼り付けて Run。何度実行しても安全。
-- schema.sql・share.sql・ranking.sql・iap.sql の直した部分だけを集めたもの（schema.sql を流し直すと default_name.sql の関数が戻るため）。

begin;

-- 1. フレンド：更新できる列を status だけにする
revoke update on public.friendships from authenticated;
grant update (status) on public.friendships to authenticated;

-- 2. 共有した水槽：見られた記録では連投の制限を動かさない・3件共有中でも更新できるようにする
create or replace function public.shared_tanks_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare last_at timestamptz;
begin
  select max(updated_at) into last_at from shared_tanks where owner = new.owner;
  if last_at is not null and last_at > now() - interval '60 seconds' and not exists (select 1 from admins where user_id = new.owner) then
    raise exception 'share_too_fast';
  end if;
  if tg_op = 'INSERT' then
    -- 同じ水槽の更新（upsert）も先に INSERT としてここを通るので、自分の行は数えない
    if (select count(*) from shared_tanks where owner = new.owner and tank_uid <> new.tank_uid) >= 3 then raise exception 'share_limit'; end if;
    delete from shared_tanks where last_viewed_at < now() - interval '90 days';
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists shared_tanks_guard on public.shared_tanks;
-- 閲覧の記録（views・last_viewed_at だけの更新）では動かさない。動かすと、見られるたびに1分間だれも開けなくなる
create trigger shared_tanks_guard before insert or update of id, owner, tank_uid, title, owner_name, data, has_image, created_at, updated_at on public.shared_tanks for each row execute function public.shared_tanks_guard();

-- 3. ランキング：種数の上限を 500 → 5000
create or replace function public.submit_score(p_score integer, p_species integer) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'ログインが必要です'; end if;
  if p_species < 0 or p_species > 5000 or p_score < 0 or p_score > p_species * 9990 then
    raise exception '点数が正しくありません';
  end if;
  insert into rankings (user_id, score, species, updated_at) values (auth.uid(), p_score, p_species, now())
  on conflict (user_id) do update set score = excluded.score, species = excluded.species, updated_at = now();
end $$;

-- 4. 購入の復元で別のアカウントへ移った買い切りの解放を移す（Edge Function revenuecat が呼ぶ。関数の Deploy はこの後）
/**
 * 購入の移動（RevenueCat の TRANSFER。別のアカウントで「購入を復元」したとき）。買い切りの解放（調査隊・大型流木・ウミウシ館）を
 * p_from から p_to へ移す。有償ダイヤと館長パスは、買ったアカウントに残す。同じ p_event_id は1回だけ
 */
create or replace function public.iap_transfer(p_event_id text, p_from uuid[], p_to uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_items text[];
  v_user uuid;
  v_n integer;
begin
  if p_to is null or not exists (select 1 from auth.users where id = p_to) then return 'no user'; end if;
  insert into public.iap_events (id, user_id, product, kind) values (p_event_id, p_to, 'transfer', 'transfer') on conflict (id) do nothing;
  if not found then return 'duplicate'; end if;

  with moved as (
    update public.entitlements set count = 0, updated_at = now()
      where user_id = any(p_from) and user_id <> p_to and count > 0 and product in ('team1', 'team2', 'bigwoodSet', 'slugStage')
      returning product
  ) select coalesce(array_agg(distinct product), '{}') into v_items from moved;

  insert into public.entitlements (user_id, product, count) select p_to, x, 1 from unnest(v_items) x
    on conflict (user_id, product) do update set count = 1, updated_at = now();
  -- 調査隊の合計（team）を、渡した側と受け取った側の両方で数え直す
  if v_items && array['team1', 'team2'] then
    for v_user in select distinct x from unnest(p_from || p_to) x join auth.users u on u.id = x loop
      select count(*) filter (where count > 0) into v_n from public.entitlements where user_id = v_user and product in ('team1', 'team2');
      perform public.iap_set_count(v_user, 'team', v_n);
    end loop;
  end if;
  update public.iap_events set result = 'transfer ' || array_to_string(v_items, ',') where id = p_event_id;
  return 'transfer ' || array_to_string(v_items, ',');
end $$;

revoke all on function public.iap_transfer(text, uuid[], uuid) from public, anon, authenticated;
grant execute on function public.iap_transfer(text, uuid[], uuid) to service_role;

commit;
