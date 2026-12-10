-- ログインの記録（起動してログイン済みでゲームに入るたびに1行）。管理者ツールの「ログイン」タブで集計を見る。
-- SQL Editor で Run。何度実行しても安全。先に admin_config.sql（admins / is_admin）を実行しておくこと。
-- 書き込みは本人だけ（log_login が auth.uid() で入れる）。読み取りは管理者だけ（is_admin()）。1年より古い行は消す。

create table if not exists public.login_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles on delete cascade,
  platform text not null check (platform in ('web', 'ios', 'android')),
  kind text not null default 'resume' check (kind in ('signin', 'resume')), -- signin：ID・パスワードなどで入った、resume：保存済みのログイン状態で起動した
  created_at timestamptz not null default now()
);
create index if not exists login_events_created on public.login_events (created_at desc);
create index if not exists login_events_user on public.login_events (user_id);

alter table public.login_events enable row level security;
drop policy if exists "login_events read admin" on public.login_events;
create policy "login_events read admin" on public.login_events for select to authenticated using (public.is_admin());
-- 直接の書き込みは許さない（log_login だけが本人の行を入れる）
revoke all on public.login_events from anon, authenticated;
grant select on public.login_events to authenticated;

/** 本人のログインを1行記録する。同じ端末の種類で1分以内の重複（再読み込みの連打など）は数えない */
create or replace function public.log_login(p_platform text, p_kind text default 'resume') returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'ログインしていません'; end if;
  if p_platform not in ('web', 'ios', 'android') then raise exception 'platform が不正です'; end if;
  if p_kind not in ('signin', 'resume') then raise exception 'kind が不正です'; end if;
  if exists (select 1 from login_events where user_id = v_uid and platform = p_platform and created_at > now() - interval '1 minute') then
    return;
  end if;
  insert into login_events (user_id, platform, kind) values (v_uid, p_platform, p_kind);
  delete from login_events where created_at < now() - interval '1 year';
end $$;

/** 管理者用の集計：端末の種類ごとの合計・ユニークユーザー数、日ごとの回数（日本時間・直近 p_days 日）、最近の一覧 */
create or replace function public.admin_login_stats(p_days int default 30, p_recent int default 50) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_from date := (now() at time zone 'Asia/Tokyo')::date - (greatest(p_days, 1) - 1);
begin
  if not public.is_admin() then raise exception '管理者だけが見られます'; end if;
  return jsonb_build_object(
    'since', (select min(created_at) from login_events),
    'totals', coalesce((
      select jsonb_agg(jsonb_build_object('platform', platform, 'count', n, 'users', u, 'signin', s) order by platform)
      from (select platform, count(*) n, count(distinct user_id) u, count(*) filter (where kind = 'signin') s from login_events group by platform) t
    ), '[]'::jsonb),
    'users', (select count(distinct user_id) from login_events),
    'users_period', (select count(distinct user_id) from login_events where (created_at at time zone 'Asia/Tokyo')::date >= v_from),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('day', d, 'platform', platform, 'count', n, 'users', u) order by d, platform)
      from (
        select (created_at at time zone 'Asia/Tokyo')::date d, platform, count(*) n, count(distinct user_id) u
        from login_events where (created_at at time zone 'Asia/Tokyo')::date >= v_from group by 1, 2
      ) t
    ), '[]'::jsonb),
    'daily_users', coalesce((
      select jsonb_agg(jsonb_build_object('day', d, 'users', u) order by d)
      from (
        select (created_at at time zone 'Asia/Tokyo')::date d, count(distinct user_id) u
        from login_events where (created_at at time zone 'Asia/Tokyo')::date >= v_from group by 1
      ) t
    ), '[]'::jsonb),
    'recent', coalesce((
      select jsonb_agg(jsonb_build_object('at', e.created_at, 'platform', e.platform, 'kind', e.kind, 'name', p.name, 'uid', left(e.user_id::text, 8)) order by e.created_at desc)
      from (select * from login_events order by created_at desc limit least(greatest(p_recent, 0), 200)) e
      left join profiles p on p.id = e.user_id
    ), '[]'::jsonb)
  );
end $$;

revoke all on function public.log_login(text, text) from public, anon;
grant execute on function public.log_login(text, text) to authenticated;
revoke all on function public.admin_login_stats(int, int) from public, anon;
grant execute on function public.admin_login_stats(int, int) to authenticated;
