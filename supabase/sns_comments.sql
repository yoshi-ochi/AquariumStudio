-- Instagram の投稿に付いたコメントの取り込みと、依頼の処理状況。SQL Editor で Run。何度実行しても安全。
-- 先に sns.sql（sns_call・鍵の表）を実行しておくこと。手順は docs/sns/auto-post.md の「コメントの取り込み」。
--
-- 流れ：3時間ごと（と管理者ツールの「今すぐ取り込む」）に Edge Function sns-publish の mode: comments がコメントを読み、
--       sns_comments_sync で入れる → 管理者ツールの「コメントの依頼」で種類・状況・メモを付ける。
-- 読むだけ。返信・非表示・削除はしない。読めるのは管理者だけで、管理者が変えられるのも種類・状況・メモだけ。

create table if not exists public.sns_comments (
  id text primary key,                     -- Instagram のコメントの ID（同じコメントは二重に入らない）
  media_id text not null,
  permalink text,                          -- 元の投稿の URL
  media_caption text not null default '',  -- 元の投稿の文面の先頭（どの投稿かの目印）
  parent_id text,                          -- 返信のとき、元のコメントの ID
  username text not null default '',
  body text not null default '',
  like_count int not null default 0,
  is_own boolean not null default false,   -- 自分のアカウントのコメント（依頼の一覧には出さない）
  commented_at timestamptz not null,
  gone_at timestamptz,                     -- Instagram で消えたと分かった時刻。投稿者名と本文は消す
  -- ここから下は管理者が付ける
  kind text check (kind in ('species', 'bug', 'idea', 'none')), -- null は未確認（画面では言葉からの推定を出す）
  status text not null default 'open' check (status in ('open', 'doing', 'done', 'declined')),
  note text not null default '' check (length(note) <= 2000),
  status_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists sns_comments_at on public.sns_comments (commented_at desc);
create index if not exists sns_comments_media on public.sns_comments (media_id);

create or replace function public.sns_comments_touch() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.status is distinct from old.status then new.status_at := now(); end if;
  return new;
end;
$$;
drop trigger if exists sns_comments_touch on public.sns_comments;
create trigger sns_comments_touch before update on public.sns_comments for each row execute function public.sns_comments_touch();

-- 最後の取り込みの結果（1行だけ）。定期実行の失敗に管理者ツールで気づくため
create table if not exists public.sns_comment_sync (
  id int primary key default 1 check (id = 1),
  ran_at timestamptz not null,
  ok boolean not null,
  message text not null default ''
);

alter table public.sns_comments enable row level security;
alter table public.sns_comment_sync enable row level security;
revoke all on public.sns_comments, public.sns_comment_sync from anon, authenticated;
grant select, update (kind, status, note) on public.sns_comments to authenticated;
grant select on public.sns_comment_sync to authenticated;
grant select, insert, update, delete on public.sns_comments, public.sns_comment_sync to service_role;

drop policy if exists "sns comments admin read" on public.sns_comments;
create policy "sns comments admin read" on public.sns_comments for select to authenticated using (public.is_admin());
drop policy if exists "sns comments admin update" on public.sns_comments;
create policy "sns comments admin update" on public.sns_comments for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "sns comment sync admin read" on public.sns_comment_sync;
create policy "sns comment sync admin read" on public.sns_comment_sync for select to authenticated using (public.is_admin());

-- 取り込んだコメントをまとめて入れる（Edge Function だけが呼ぶ）。種類・状況・メモには触らない。
--   p_rows：コメントの配列、p_checked：最後のページまで読めた投稿の ID、p_all_media：投稿の一覧を全部読めたときの ID（読み切れないときは null）
-- Instagram から消えたコメントは、手を付けていなければ行ごと消し、付けていれば投稿者名と本文だけ消して状況とメモを残す。
create or replace function public.sns_comments_sync(p_rows jsonb, p_checked text[], p_all_media text[]) returns jsonb
language plpgsql set search_path = public as $$
declare
  ids text[] := coalesce((select array_agg(r->>'id') from jsonb_array_elements(p_rows) r), '{}');
  n_before int := (select count(*) from sns_comments where id = any(ids));
  n_gone int;
  lost text[];
begin
  insert into sns_comments as c (id, media_id, permalink, media_caption, parent_id, username, body, like_count, is_own, commented_at)
  select distinct on (r.id) r.id, r.media_id, r.permalink, coalesce(r.media_caption, ''), r.parent_id, coalesce(r.username, ''), coalesce(r.body, ''),
         coalesce(r.like_count, 0), coalesce(r.is_own, false), r.commented_at
    from jsonb_to_recordset(p_rows) as r(id text, media_id text, permalink text, media_caption text, parent_id text, username text, body text,
                                         like_count int, is_own boolean, commented_at timestamptz)
  on conflict (id) do update set permalink = excluded.permalink, media_caption = excluded.media_caption, username = excluded.username,
    body = excluded.body, like_count = excluded.like_count, is_own = excluded.is_own, gone_at = null;

  lost := coalesce((select array_agg(id) from sns_comments
    where gone_at is null and not (id = any(ids))
      and (media_id = any(p_checked) or (p_all_media is not null and not (media_id = any(p_all_media))))), '{}');
  n_gone := cardinality(lost);
  delete from sns_comments where id = any(lost) and kind is null and status = 'open' and note = '';
  update sns_comments set username = '', body = '', like_count = 0, gone_at = now() where id = any(lost);

  return jsonb_build_object('found', cardinality(ids), 'added', cardinality(ids) - n_before, 'gone', n_gone);
end;
$$;
revoke all on function public.sns_comments_sync(jsonb, text[], text[]) from public, anon, authenticated;
grant execute on function public.sns_comments_sync(jsonb, text[], text[]) to service_role;

-- 3時間ごとに取り込む
create extension if not exists pg_cron;
select cron.unschedule(jobname) from cron.job where jobname = 'sns-comments';
select cron.schedule('sns-comments', '23 */3 * * *', $$select public.sns_call('comments')$$);
