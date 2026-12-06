-- Web版のページを開いた回数（日ごとの合計だけ。1回ずつの記録・IP・端末の ID は持たない）。管理者ツールの「アクセス」タブで見る。
-- SQL Editor で Run。何度実行しても安全。先に admin_config.sql（admins / is_admin）を実行しておくこと。
-- 書き込みは log_page_view だけ（ログイン前でも呼べる）。読み取りは管理者だけ（is_admin()）。
-- ログインなしで呼べるので、いたずらで回数を増やされることはありうる（目安の数として見る）。

create table if not exists public.page_views (
  day date not null,                       -- 日本時間の日付
  page text not null check (page in ('game', 'share')), -- game：本体（index.html）、share：共有された水槽（share.html）
  source text not null default 'direct',   -- 来た元：参照元のドメイン（instagram.com など）・URL の utm_source・direct（直接）・internal（同じサイト内）・other
  count int not null default 0,
  primary key (day, page, source)
);

alter table public.page_views enable row level security;
drop policy if exists "page_views read admin" on public.page_views;
create policy "page_views read admin" on public.page_views for select to authenticated using (public.is_admin());
-- 直接の書き込みは許さない（log_page_view だけが数を増やす）
revoke all on public.page_views from anon, authenticated;
grant select on public.page_views to authenticated;

/** 開いた回数を1つ増やす。来た元の形が変なものは other、1日の来た元の種類が200を超えたら other にまとめる */
create or replace function public.log_page_view(p_page text, p_source text default 'direct') returns void
language plpgsql security definer set search_path = public as $$
declare
  v_day date := (now() at time zone 'Asia/Tokyo')::date;
  v_src text := lower(coalesce(p_source, ''));
begin
  if p_page not in ('game', 'share') then return; end if;
  if v_src = '' then v_src := 'direct'; end if;
  if v_src !~ '^[a-z0-9][a-z0-9._-]{0,62}$' then v_src := 'other'; end if;
  if not exists (select 1 from page_views where day = v_day and page = p_page and source = v_src)
     and (select count(*) from page_views where day = v_day) >= 200 then
    v_src := 'other';
  end if;
  insert into page_views (day, page, source, count) values (v_day, p_page, v_src, 1)
  on conflict (day, page, source) do update set count = page_views.count + 1;
end $$;

/** 管理者用の集計：ページごとの合計（全期間・直近 p_days 日・今日）、日ごとの回数、直近の来た元の上位 */
create or replace function public.admin_page_view_stats(p_days int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_today date := (now() at time zone 'Asia/Tokyo')::date;
  v_from date := v_today - (greatest(p_days, 1) - 1);
begin
  if not public.is_admin() then raise exception '管理者だけが見られます'; end if;
  return jsonb_build_object(
    'since', (select min(day) from page_views),
    'totals', coalesce((
      select jsonb_agg(jsonb_build_object('page', page, 'count', n, 'period', p, 'today', t) order by page)
      from (
        select page, sum(count) n, sum(count) filter (where day >= v_from) p, sum(count) filter (where day = v_today) t
        from page_views group by page
      ) x
    ), '[]'::jsonb),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('day', day, 'page', page, 'count', n) order by day, page)
      from (select day, page, sum(count) n from page_views where day >= v_from group by 1, 2) x
    ), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(jsonb_build_object('source', source, 'game', g, 'share', s, 'count', n) order by n desc)
      from (
        select source, sum(count) filter (where page = 'game') g, sum(count) filter (where page = 'share') s, sum(count) n
        from page_views where day >= v_from group by source order by n desc limit 20
      ) x
    ), '[]'::jsonb)
  );
end $$;

revoke all on function public.log_page_view(text, text) from public;
grant execute on function public.log_page_view(text, text) to anon, authenticated;
revoke all on function public.admin_page_view_stats(int) from public, anon;
grant execute on function public.admin_page_view_stats(int) to authenticated;
