-- Sign in with Apple の更新トークンの預け先（アカウント削除のときに Apple の連携を取り消すため）。
-- schema.sql の実行後に SQL Editor で Run。何度実行しても安全。
-- 読み書きは Edge Function apple-auth（サービスロール）だけ。利用者からは見えない（RLS を有効にして、ポリシーを作らない）。
-- アカウントを消すと（delete_my_account）連鎖して消える。
create table if not exists public.apple_tokens (
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text not null, -- アプリ＝バンドルID、Web＝Services ID（取り消しはトークンを出したほうの ID で行う）
  refresh_token text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, client_id)
);

alter table public.apple_tokens enable row level security;
revoke all on public.apple_tokens from public, anon, authenticated;
grant all on public.apple_tokens to service_role;
