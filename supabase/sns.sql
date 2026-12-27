-- SNS の承認制の予約投稿（Instagram・Threads）。SQL Editor で Run。何度実行しても安全。
-- 先に admin_config.sql（admins / is_admin）を実行しておくこと。手順の全体は docs/sns/auto-post.md。
--
-- 流れ：Claude が npm run sns:add で下書き（draft）を入れる → 管理者ツールの「SNS予約」で本人が1件ずつ承認（approved）
--       → 毎分の sns_tick が、承認済みで時刻が来た予約があるときだけ Edge Function sns-publish を呼ぶ → 投稿（posted）・素材を削除。
-- 承認できるのは管理者アカウントでログインした本人の操作だけ（下のトリガーで強制。service_role の鍵や道具では承認できない）。

-- 投稿先のアカウント（言語ごと）。username は、ユーザーがアカウントを作ったあと管理者ツールの「SNS予約」で入れる。
-- 空のあいだは、そのアカウントの予約は承認できない（下のトリガー）。鍵は1本で全部のアカウントに使える（docs/sns/auto-post.md）
create table if not exists public.sns_accounts (
  key text primary key check (key ~ '^[A-Za-z-]+$'), -- ja / en / ko / zh-TW …（src/i18n の言語と同じ名前）
  label text not null,
  username text check (username ~ '^[a-z0-9._]{1,30}$'), -- @ なしの Instagram のユーザー名
  sort int not null default 0,
  updated_at timestamptz not null default now()
);
insert into public.sns_accounts (key, label, username, sort) values
  ('ja', '日本語', 'aqu.sta_aquarium', 0), ('en', '英語', null, 1), ('ko', '韓国語', null, 2), ('zh-TW', '台湾', null, 3),
  ('zh-HK', '香港', null, 4), ('zh-CN', '簡体字', null, 5), ('es', 'スペイン語', null, 6), ('th', 'タイ語', null, 7)
on conflict (key) do nothing;
create unique index if not exists sns_accounts_username on public.sns_accounts (username);
alter table public.sns_accounts enable row level security;
drop policy if exists "sns accounts admin" on public.sns_accounts;
create policy "sns accounts admin" on public.sns_accounts for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.sns_accounts from anon, authenticated;
grant select on public.sns_accounts to authenticated;
grant update (username, updated_at) on public.sns_accounts to authenticated;
grant select on public.sns_accounts to service_role;

create table if not exists public.sns_posts (
  id uuid primary key default gen_random_uuid(),
  source_key text unique,                  -- 下書きの出どころ（docs/sns/posts/<名前>.json の名前#番号）。入れ直しの判定用
  platform text not null check (platform in ('instagram', 'threads')),
  kind text not null,                      -- instagram: reel / image / carousel / story、threads: text / image / video / carousel
  caption text not null default '',        -- Instagram のキャプション、Threads の本文
  media jsonb not null default '[]'::jsonb, -- [{ path, type: image|video, bytes }]（ストレージ sns-media のパス）
  cover_path text,                         -- リールの表紙（任意）
  options jsonb not null default '{}'::jsonb, -- share_to_feed・topic_tag・link_attachment など
  scheduled_at timestamptz not null,
  status text not null default 'draft' check (status in ('draft', 'approved', 'processing', 'posted', 'failed', 'canceled')),
  approved_at timestamptz,
  approved_by uuid references public.profiles on delete set null,
  progress jsonb not null default '{}'::jsonb, -- 投稿の途中経過（コンテナの ID など。Function だけが書く）
  next_check_at timestamptz,               -- 次に Function が見る時刻（処理中・上限待ち）
  attempts int not null default 0,
  result_id text,                          -- 投稿された投稿の ID
  permalink text,
  error text,
  posted_at timestamptz,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.sns_posts add column if not exists account text not null default 'ja' references public.sns_accounts (key);
create index if not exists sns_posts_due on public.sns_posts (status, scheduled_at);

-- 承認の守り：承認は管理者本人だけ。承認後に中身が変わったら下書きに戻す。投稿の段階は決まった順にしか進めない
create or replace function public.sns_posts_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  changed boolean;
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    if new.status <> 'draft' or new.approved_at is not null or new.approved_by is not null then
      raise exception '予約は下書き（draft）として入れてください。承認は管理者ツールで行います';
    end if;
    new.progress := '{}'::jsonb;
    return new;
  end if;

  changed := (new.account, new.platform, new.kind, new.caption, new.media, new.cover_path, new.options, new.scheduled_at)
    is distinct from (old.account, old.platform, old.kind, old.caption, old.media, old.cover_path, old.options, old.scheduled_at);

  if old.status in ('processing', 'posted') and changed then
    raise exception '投稿を始めた予約は変更できません';
  end if;
  if old.status = 'posted' and new.status <> 'posted' then
    raise exception '投稿済みの予約は戻せません';
  end if;

  if new.status = 'approved' and old.status <> 'approved' then
    -- 承認：管理者アカウントでログインした本人だけ（service_role・匿名では auth.uid() が無く is_admin() が偽になる）
    if not public.is_admin() then
      raise exception '承認できるのは管理者ツールにログインした管理者だけです';
    end if;
    if old.status not in ('draft', 'failed') then
      raise exception '下書きか失敗した予約だけ承認できます';
    end if;
    if not exists (select 1 from sns_accounts a where a.key = new.account and a.username is not null) then
      raise exception '投稿先のアカウント（%）のユーザー名が入っていません', new.account;
    end if;
    new.approved_at := now();
    new.approved_by := auth.uid();
    new.progress := '{}'::jsonb;
    new.next_check_at := null;
    new.attempts := 0;
    new.error := null;
    return new;
  end if;

  if new.status = 'approved' and old.status = 'approved' and changed then
    -- 承認したあとに中身（文面・素材・時刻）が変わった：承認を取り消す
    new.status := 'draft';
  end if;

  if new.status = 'processing' and old.status <> 'processing' then
    if old.status <> 'approved' or old.approved_by is null then
      raise exception '承認済みの予約だけ投稿を始められます';
    end if;
  elsif new.status = 'posted' and old.status <> 'posted' then
    if old.status <> 'processing' then
      raise exception '投稿中の予約だけ投稿済みにできます';
    end if;
  elsif new.status = 'failed' and old.status <> 'failed' then
    if old.status not in ('approved', 'processing') then
      raise exception '承認済みか投稿中の予約だけ失敗にできます';
    end if;
  elsif new.status in ('draft', 'canceled') and new.status <> old.status then
    if old.status = 'processing' then
      raise exception '投稿中の予約は取り消せません';
    end if;
  end if;

  if new.status in ('draft', 'canceled') then
    new.approved_at := null;
    new.approved_by := null;
  else
    -- 承認の記録は承認の操作でしか変えられない
    new.approved_at := old.approved_at;
    new.approved_by := old.approved_by;
  end if;
  return new;
end;
$$;

drop trigger if exists sns_posts_guard on public.sns_posts;
create trigger sns_posts_guard before insert or update on public.sns_posts for each row execute function public.sns_posts_guard();

alter table public.sns_posts enable row level security;
drop policy if exists "sns admin" on public.sns_posts;
create policy "sns admin" on public.sns_posts for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.sns_posts from anon;
grant select, insert, update, delete on public.sns_posts to authenticated;
grant select, insert, update, delete on public.sns_posts to service_role; -- 下書きを入れる道具（npm run sns:add）と Edge Function

-- Meta の鍵（60日で切れる長期トークン）。Edge Function が週1回更新して書き戻す。読み書きできるのは service_role だけ
create table if not exists public.sns_tokens (
  platform text primary key check (platform in ('instagram', 'threads')),
  access_token text not null,
  account_id text,                         -- Instagram のプロアカウント ID・Threads のユーザー ID
  username text,
  seed text,                               -- Secrets に入れた元の鍵の指紋（鍵を入れ替えたら気づくため）
  expires_at timestamptz,
  refreshed_at timestamptz not null default now()
);
-- 鍵の行はアカウントごと（1本の鍵でも、投稿先の ID がアカウントで違うため）
alter table public.sns_tokens add column if not exists account text not null default 'ja' references public.sns_accounts (key);
do $$
begin
  if (select count(*) from pg_index i, unnest(i.indkey) k where i.indrelid = 'public.sns_tokens'::regclass and i.indisprimary) = 1 then
    alter table public.sns_tokens drop constraint sns_tokens_pkey;
    alter table public.sns_tokens add primary key (platform, account);
  end if;
end;
$$;
alter table public.sns_tokens enable row level security;
revoke all on public.sns_tokens from anon, authenticated;
grant select, insert, update, delete on public.sns_tokens to service_role;

-- 素材の置き場（非公開）。投稿の直前に期限つき URL を出して Meta に取りに来させ、投稿後に消す。1ファイル 50MB まで
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sns-media', 'sns-media', false, 52428800, array['video/mp4', 'video/quicktime', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

drop policy if exists "sns-media admin read" on storage.objects;
create policy "sns-media admin read" on storage.objects for select to authenticated using (bucket_id = 'sns-media' and public.is_admin());
drop policy if exists "sns-media admin delete" on storage.objects;
create policy "sns-media admin delete" on storage.objects for delete to authenticated using (bucket_id = 'sns-media' and public.is_admin());

-- 定期実行。Edge Function の URL と合言葉は Vault に入れる（docs/sns/auto-post.md の手順。値は git に入れない）：
--   select vault.create_secret('https://<プロジェクト>.supabase.co', 'sns_project_url');
--   select vault.create_secret('<合言葉>', 'sns_cron_secret');   -- Edge Functions の Secrets の SNS_CRON_SECRET と同じ値
--   select vault.create_secret('<anon の公開キー>', 'sns_anon_key'); -- .env.local の VITE_SUPABASE_ANON_KEY と同じ値
create extension if not exists pg_cron;
create extension if not exists pg_net;

create or replace function public.sns_call(mode text) returns void
language plpgsql security definer set search_path = public as $$
declare
  base text := (select decrypted_secret from vault.decrypted_secrets where name = 'sns_project_url');
  secret text := (select decrypted_secret from vault.decrypted_secrets where name = 'sns_cron_secret');
  -- 公開キー（anon）。Supabase の入口が apikey ヘッダーを求めるため付ける（秘密ではない）
  anon text := (select decrypted_secret from vault.decrypted_secrets where name = 'sns_anon_key');
begin
  if base is null or secret is null then
    raise warning 'Vault に sns_project_url と sns_cron_secret がありません（docs/sns/auto-post.md）';
    return;
  end if;
  perform net.http_post(
    -- URL はホストまでに揃える（/rest/v1/ などが付いていても届くように）
    url := regexp_replace(base, '^(https?://[^/]+).*$', '\1') || '/functions/v1/sns-publish',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-sns-secret', secret) || coalesce(jsonb_build_object('apikey', anon), '{}'::jsonb),
    body := jsonb_build_object('mode', mode),
    timeout_milliseconds := 60000
  );
end;
$$;
revoke all on function public.sns_call(text) from public, anon, authenticated;

-- 毎分：承認済みで時刻が来た予約か、処理中で確認の時刻が来た予約があるときだけ Function を呼ぶ（ふだんは DB の中で終わる）
create or replace function public.sns_tick() returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (
    select 1 from sns_posts
    where (status = 'approved' and scheduled_at <= now() and (next_check_at is null or next_check_at <= now()))
       or (status = 'processing' and (next_check_at is null or next_check_at <= now()))
  ) then
    perform public.sns_call('publish');
  end if;
end;
$$;
revoke all on function public.sns_tick() from public, anon, authenticated;

select cron.unschedule(jobname) from cron.job where jobname in ('sns-tick', 'sns-refresh', 'sns-cleanup');
select cron.schedule('sns-tick', '* * * * *', 'select public.sns_tick()');
-- 週1回（月曜 3:00 UTC）：鍵を更新して書き戻す
select cron.schedule('sns-refresh', '0 3 * * 1', $$select public.sns_call('refresh')$$);
-- 毎日：定期実行の履歴を3日分だけ残す（DB を太らせない）
select cron.schedule('sns-cleanup', '30 3 * * *', $$delete from cron.job_run_details where end_time < now() - interval '3 days'$$);
