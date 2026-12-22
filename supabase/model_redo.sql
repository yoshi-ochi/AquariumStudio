-- モデル再生成待ちの一覧（管理者ツールの「モデル一覧」タブ）。SQL Editor で Run。何度実行しても安全。
-- 先に admin_config.sql（admins / is_admin）を実行しておくこと。
-- 管理者ツールで「作り直したい」と選んだ種を入れる。Claude は PC で npm run model:redo で読み、作り直したら --done で消す。

create table if not exists public.model_redo (
  id text primary key,                 -- 種の id（creatureData.js）
  name text not null,                  -- 和名
  memo text not null default '',       -- どう直したいか（顔・色・姿勢など）
  requested_at timestamptz not null default now(),
  requested_by uuid references public.profiles on delete set null
);

alter table public.model_redo enable row level security;
drop policy if exists "redo admin" on public.model_redo;
create policy "redo admin" on public.model_redo for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.model_redo to authenticated;
grant select, insert, update, delete on public.model_redo to service_role; -- PC での読み込み（npm run model:redo）
