-- 運営からのお知らせ（ゲームのメールの「システム」タブに届く）。管理者ツールの「お知らせ」タブで書く。
-- SQL Editor で Run。何度実行しても安全。先に admin_config.sql（is_admin）を実行しておくこと。
-- お知らせに無償ダイヤを付けられる（gems）。受け取った記録（announcement_claims）だけサーバーに残す。届いたかどうかは端末のセーブに残す。

create table if not exists public.announcements (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 1 and 60),
  body text not null check (char_length(body) between 1 and 2000),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists announcements_starts_idx on public.announcements (starts_at desc);
-- 英語の件名・本文（任意。空なら英語の画面にも日本語を出す。#335）
alter table public.announcements add column if not exists title_en text check (title_en is null or char_length(title_en) between 1 and 80);
alter table public.announcements add column if not exists body_en text check (body_en is null or char_length(body_en) between 1 and 3000);

-- そのほかの言語の件名・本文（任意）：{ "zh": { "title": …, "body": … }, "ko": { … } }
alter table public.announcements add column if not exists i18n jsonb not null default '{}'::jsonb check (jsonb_typeof(i18n) = 'object' and char_length(i18n::text) <= 20000);

-- 添付する無償ダイヤ（0 なら無し）
alter table public.announcements add column if not exists gems integer not null default 0 check (gems between 0 and 10000);

-- 添付のダイヤを受け取った記録（1人1回）。書き込みは関数だけ
create table if not exists public.announcement_claims (
  announcement_id bigint not null references public.announcements on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (announcement_id, user_id)
);
alter table public.announcement_claims enable row level security;
drop policy if exists "announcement_claims read admin" on public.announcement_claims;
create policy "announcement_claims read admin" on public.announcement_claims for select to authenticated using (public.is_admin());
revoke all on public.announcement_claims from anon, authenticated;
grant select on public.announcement_claims to authenticated;

alter table public.announcements enable row level security;
-- 利用者（ゲスト・ログインなしも）は、掲載期間中のものだけ読める。管理者は全部読める。書き込みは関数だけ
drop policy if exists "announcements read live" on public.announcements;
create policy "announcements read live" on public.announcements for select to anon, authenticated
  using (starts_at <= now() and (ends_at is null or ends_at > now()));
drop policy if exists "announcements read admin" on public.announcements;
create policy "announcements read admin" on public.announcements for select to authenticated using (public.is_admin());
revoke all on public.announcements from anon, authenticated;
grant select on public.announcements to anon, authenticated;

/** 管理者：お知らせを書く（p_id を渡すと書き直す）。書いたお知らせの id を返す。p_title_en・p_body_en は英語（空なら無し）。p_i18n はそのほかの言語（渡さなければ変えない）。p_gems は添付の無償ダイヤ */
-- 英語の欄を足す前の形（引数5つ）を消す。残すと名前付きの呼び出しがどちらを指すか決まらない
drop function if exists public.admin_announce_upsert(bigint, text, text, timestamptz, timestamptz);
drop function if exists public.admin_announce_upsert(bigint, text, text, timestamptz, timestamptz, text, text);
drop function if exists public.admin_announce_upsert(bigint, text, text, timestamptz, timestamptz, text, text, integer);
create or replace function public.admin_announce_upsert(p_id bigint, p_title text, p_body text, p_starts timestamptz, p_ends timestamptz default null, p_title_en text default null, p_body_en text default null, p_gems integer default 0, p_i18n jsonb default null) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_id bigint;
  v_te text := nullif(btrim(coalesce(p_title_en, '')), '');
  v_be text := nullif(btrim(coalesce(p_body_en, '')), '');
begin
  if not public.is_admin() then raise exception '管理者だけが使えます' using errcode = '42501'; end if;
  if p_ends is not null and p_ends <= coalesce(p_starts, now()) then raise exception '終わりは始まりより後にしてください'; end if;
  if p_id is null then
    insert into announcements (title, body, title_en, body_en, i18n, starts_at, ends_at, gems) values (btrim(p_title), btrim(p_body), v_te, v_be, coalesce(p_i18n, '{}'::jsonb), coalesce(p_starts, now()), p_ends, coalesce(p_gems, 0)) returning id into v_id;
  else
    update announcements set title = btrim(p_title), body = btrim(p_body), title_en = v_te, body_en = v_be, i18n = coalesce(p_i18n, i18n), starts_at = coalesce(p_starts, starts_at), ends_at = p_ends, gems = coalesce(p_gems, 0) where id = p_id returning id into v_id;
    if v_id is null then raise exception 'お知らせが見つかりません'; end if;
  end if;
  return v_id;
end $$;
revoke all on function public.admin_announce_upsert(bigint, text, text, timestamptz, timestamptz, text, text, integer, jsonb) from public, anon;
grant execute on function public.admin_announce_upsert(bigint, text, text, timestamptz, timestamptz, text, text, integer, jsonb) to authenticated;

/** 管理者：お知らせを消す（届いたメールは利用者の端末に残る） */
create or replace function public.admin_announce_delete(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '管理者だけが使えます' using errcode = '42501'; end if;
  delete from announcements where id = p_id;
end $$;
revoke all on function public.admin_announce_delete(bigint) from public, anon;
grant execute on function public.admin_announce_delete(bigint) to authenticated;

/** 本人がお知らせの添付ダイヤを受け取る。掲載期間中に1人1回。渡す数を返す（受け取り済みなら 0）。足すのは端末の無償ダイヤ */
create or replace function public.claim_announcement_gems(p_id bigint) returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_gems integer;
begin
  if v_uid is null then raise exception 'ログインが必要です'; end if;
  select gems into v_gems from announcements where id = p_id and starts_at <= now() and (ends_at is null or ends_at > now());
  if coalesce(v_gems, 0) <= 0 then raise exception 'このプレゼントの受け取り期限は終わりました'; end if;
  insert into announcement_claims (announcement_id, user_id) values (p_id, v_uid) on conflict do nothing;
  if not found then return 0; end if;
  return v_gems;
end $$;
revoke all on function public.claim_announcement_gems(bigint) from public, anon;
grant execute on function public.claim_announcement_gems(bigint) to authenticated;
