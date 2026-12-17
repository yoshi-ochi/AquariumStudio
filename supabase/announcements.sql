-- 運営からのお知らせ（ゲームのメールの「システム」タブに届く）。管理者ツールの「お知らせ」タブで書く。
-- SQL Editor で Run。何度実行しても安全。先に admin_config.sql（is_admin）を実行しておくこと。
-- 利用者について新しく集めるデータは無い（読むだけ。届いたかどうかは端末のセーブに残す）。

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

alter table public.announcements enable row level security;
-- 利用者（ゲスト・ログインなしも）は、掲載期間中のものだけ読める。管理者は全部読める。書き込みは関数だけ
drop policy if exists "announcements read live" on public.announcements;
create policy "announcements read live" on public.announcements for select to anon, authenticated
  using (starts_at <= now() and (ends_at is null or ends_at > now()));
drop policy if exists "announcements read admin" on public.announcements;
create policy "announcements read admin" on public.announcements for select to authenticated using (public.is_admin());
revoke all on public.announcements from anon, authenticated;
grant select on public.announcements to anon, authenticated;

/** 管理者：お知らせを書く（p_id を渡すと書き直す）。書いたお知らせの id を返す。p_title_en・p_body_en は英語（空なら無し） */
-- 英語の欄を足す前の形（引数5つ）を消す。残すと名前付きの呼び出しがどちらを指すか決まらない
drop function if exists public.admin_announce_upsert(bigint, text, text, timestamptz, timestamptz);
create or replace function public.admin_announce_upsert(p_id bigint, p_title text, p_body text, p_starts timestamptz, p_ends timestamptz default null, p_title_en text default null, p_body_en text default null) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_id bigint;
  v_te text := nullif(btrim(coalesce(p_title_en, '')), '');
  v_be text := nullif(btrim(coalesce(p_body_en, '')), '');
begin
  if not public.is_admin() then raise exception '管理者だけが使えます' using errcode = '42501'; end if;
  if p_ends is not null and p_ends <= coalesce(p_starts, now()) then raise exception '終わりは始まりより後にしてください'; end if;
  if p_id is null then
    insert into announcements (title, body, title_en, body_en, starts_at, ends_at) values (btrim(p_title), btrim(p_body), v_te, v_be, coalesce(p_starts, now()), p_ends) returning id into v_id;
  else
    update announcements set title = btrim(p_title), body = btrim(p_body), title_en = v_te, body_en = v_be, starts_at = coalesce(p_starts, starts_at), ends_at = p_ends where id = p_id returning id into v_id;
    if v_id is null then raise exception 'お知らせが見つかりません'; end if;
  end if;
  return v_id;
end $$;
revoke all on function public.admin_announce_upsert(bigint, text, text, timestamptz, timestamptz, text, text) from public, anon;
grant execute on function public.admin_announce_upsert(bigint, text, text, timestamptz, timestamptz, text, text) to authenticated;

/** 管理者：お知らせを消す（届いたメールは利用者の端末に残る） */
create or replace function public.admin_announce_delete(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '管理者だけが使えます' using errcode = '42501'; end if;
  delete from announcements where id = p_id;
end $$;
revoke all on function public.admin_announce_delete(bigint) from public, anon;
grant execute on function public.admin_announce_delete(bigint) to authenticated;
