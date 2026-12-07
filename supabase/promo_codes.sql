-- 配布コード（SNS のプレゼントなど）。コードを使うと、色違いのカラー（entitlements.product = 'color_…'）をアカウントに記録する。
-- SQL Editor で Run。何度実行しても安全。先に wallet.sql（entitlements）と admin_config.sql（is_admin）を実行しておくこと。
-- 付与はサーバーだけ（redeem_promo_code）。1アカウント1コード1回・期限・回数の上限はここで判定する。
-- 色違いは図鑑・目標・採取地の達成に数えない（端末側は在庫の生き物を増やさず、見た目だけを変える）。

create table if not exists public.promo_codes (
  code text primary key check (code ~ '^[A-Z0-9-]{4,32}$'),
  product text not null check (product ~ '^color_[a-z0-9_]+$'),
  max_uses integer not null default 1000 check (max_uses > 0),
  uses integer not null default 0,
  expires_at timestamptz not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.promo_redemptions (
  code text not null references public.promo_codes on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (code, user_id)
);

alter table public.promo_codes enable row level security;
alter table public.promo_redemptions enable row level security;
-- 読むのは管理者だけ（コードの一覧を利用者に見せない）。書き込みは関数だけ
drop policy if exists "promo_codes read admin" on public.promo_codes;
create policy "promo_codes read admin" on public.promo_codes for select to authenticated using (public.is_admin());
drop policy if exists "promo_redemptions read admin" on public.promo_redemptions;
create policy "promo_redemptions read admin" on public.promo_redemptions for select to authenticated using (public.is_admin());
revoke all on public.promo_codes, public.promo_redemptions from anon, authenticated;
grant select on public.promo_codes, public.promo_redemptions to authenticated;

/** コードを使う。成功すると付与した product を返す。失敗は例外（文言は画面にそのまま出す） */
create or replace function public.redeem_promo_code(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_row public.promo_codes;
begin
  if v_uid is null then raise exception 'ログインが必要です'; end if;
  select * into v_row from promo_codes where code = v_code for update;
  if not found then raise exception 'コードが見つかりません'; end if;
  if v_row.expires_at < now() then raise exception 'このコードの期限は終わりました'; end if;
  if exists (select 1 from promo_redemptions where code = v_code and user_id = v_uid) then raise exception 'このコードは使用済みです'; end if;
  if v_row.uses >= v_row.max_uses then raise exception 'このコードは配布の上限に達しました'; end if;
  insert into promo_redemptions (code, user_id) values (v_code, v_uid);
  update promo_codes set uses = uses + 1 where code = v_code;
  insert into entitlements (user_id, product, count) values (v_uid, v_row.product, 1)
    on conflict (user_id, product) do update set updated_at = now();
  return v_row.product;
end $$;
revoke all on function public.redeem_promo_code(text) from public, anon;
grant execute on function public.redeem_promo_code(text) to authenticated;

/** 管理者：コードを発行する（同じコードは上書き。使われた回数はそのまま） */
create or replace function public.admin_promo_upsert(p_code text, p_product text, p_max integer, p_expires timestamptz, p_note text default '') returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '管理者だけが使えます' using errcode = '42501'; end if;
  insert into promo_codes (code, product, max_uses, expires_at, note)
    values (upper(btrim(p_code)), p_product, p_max, p_expires, left(coalesce(p_note, ''), 80))
    on conflict (code) do update set product = excluded.product, max_uses = excluded.max_uses, expires_at = excluded.expires_at, note = excluded.note;
end $$;
revoke all on function public.admin_promo_upsert(text, text, integer, timestamptz, text) from public, anon;
grant execute on function public.admin_promo_upsert(text, text, integer, timestamptz, text) to authenticated;
