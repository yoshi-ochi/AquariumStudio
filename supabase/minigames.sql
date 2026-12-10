-- ミニゲームの日ごとのランキングと、その報酬の受け取りの記録。SQL Editor で Run。何度実行しても安全。
-- 決まりは docs/spec.md の「ミニゲーム」。1日の区切りは日本時間の0時（端末の時刻帯によらず全員で同じ日を競う）。
-- 点数は端末で計算し、submit_minigame でだけ書き込める（1日1ゲーム3回まで・点数の上限はゲームごと）。
-- ランキングの報酬（無償ダイヤ・アイテム）は端末で渡す。サーバーは順位を決めて、同じ日・同じゲームを2回受け取らせない。

create table if not exists public.minigame_scores (
  day date not null,
  game text not null,
  user_id uuid not null references public.profiles on delete cascade,
  score integer not null default 0 check (score >= 0),
  plays integer not null default 0 check (plays >= 0),
  updated_at timestamptz not null default now(),
  primary key (day, game, user_id)
);
create index if not exists minigame_scores_rank on public.minigame_scores (day, game, score desc);
create index if not exists minigame_scores_user on public.minigame_scores (user_id, day);

create table if not exists public.minigame_claims (
  user_id uuid not null references public.profiles on delete cascade,
  day date not null,
  game text not null,
  rank integer not null,
  players integer not null,
  claimed_at timestamptz not null default now(),
  primary key (user_id, day, game)
);

-- 直接は読み書きさせない（ランキングは下の関数で、表示名と点数だけを返す）
alter table public.minigame_scores enable row level security;
alter table public.minigame_claims enable row level security;

create or replace function public.mg_today() returns date
language sql stable set search_path = public as $$
  select (now() at time zone 'Asia/Tokyo')::date;
$$;

-- 点数の上限（src/minigames/minigameData.js の max と同じ）
create or replace function public.mg_max(p_game text) returns integer
language sql immutable set search_path = public as $$
  select case p_game
    when 'dolphin' then 500000
    when 'toami' then 5000
    when 'amiage' then 5000000
    when 'katsuo' then 30000
    when 'rov' then 100000
  end;
$$;

-- 本番の1回の点数を送る。その日の最高点を残し、回数を数える。戻り値はその日の最高点
create or replace function public.submit_minigame(p_game text, p_score integer) returns integer
language plpgsql security definer set search_path = public as $$
declare
  d date := mg_today();
  r minigame_scores;
begin
  if auth.uid() is null then raise exception 'ログインが必要です'; end if;
  if mg_max(p_game) is null then raise exception 'ミニゲームが正しくありません'; end if;
  if p_score is null or p_score < 0 or p_score > mg_max(p_game) then raise exception '点数が正しくありません'; end if;
  select * into r from minigame_scores where day = d and game = p_game and user_id = auth.uid() for update;
  if found and r.plays >= 3 then raise exception '今日の本番は3回までです'; end if;
  insert into minigame_scores (day, game, user_id, score, plays, updated_at) values (d, p_game, auth.uid(), p_score, 1, now())
  on conflict (day, game, user_id) do update
    set score = greatest(minigame_scores.score, excluded.score), plays = minigame_scores.plays + 1, updated_at = now()
  returning score into p_score;
  return p_score;
end $$;

-- その日のゲームの上位50人と、自分の順位・参加人数
create or replace function public.minigame_ranking(p_game text, p_day date default null) returns jsonb
language sql stable security definer set search_path = public as $$
  with d as (select coalesce(p_day, mg_today()) as day),
  ranked as (
    select rank() over (order by s.score desc) as pos, s.user_id, s.score
    from minigame_scores s, d where s.day = d.day and s.game = p_game and s.plays > 0
  )
  select jsonb_build_object(
    'rows', coalesce((select jsonb_agg(jsonb_build_object('pos', r.pos, 'user_id', r.user_id, 'name', p.name, 'score', r.score) order by r.pos, p.name)
      from (select * from ranked order by pos limit 50) r join profiles p on p.id = r.user_id), '[]'::jsonb),
    'me', (select jsonb_build_object('pos', pos, 'score', score) from ranked where user_id = auth.uid()),
    'players', (select count(*) from ranked)
  );
$$;

-- 終わった日（7日前まで）のランキングの報酬を受け取る。まだ受け取っていない日・ゲームの順位を記録して返す
create or replace function public.claim_minigame_rewards()
returns table (day date, game text, rank integer, players integer, score integer)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  if auth.uid() is null then raise exception 'ログインが必要です'; end if;
  return query
  with mine as (
    select s.day, s.game from minigame_scores s
    where s.user_id = auth.uid() and s.plays > 0 and s.day < mg_today() and s.day >= mg_today() - 7
      and not exists (select 1 from minigame_claims c where c.user_id = auth.uid() and c.day = s.day and c.game = s.game)
  ),
  ranked as (
    select s.day, s.game, s.user_id, s.score,
      (rank() over (partition by s.day, s.game order by s.score desc))::integer as pos,
      (count(*) over (partition by s.day, s.game))::integer as n
    from minigame_scores s join mine m on m.day = s.day and m.game = s.game
    where s.plays > 0
  ),
  ins as (
    insert into minigame_claims (user_id, day, game, rank, players)
    select auth.uid(), r.day, r.game, r.pos, r.n from ranked r where r.user_id = auth.uid()
    on conflict do nothing
    returning minigame_claims.day, minigame_claims.game, minigame_claims.rank, minigame_claims.players
  )
  select i.day, i.game, i.rank, i.players, r.score from ins i join ranked r on r.day = i.day and r.game = i.game and r.user_id = auth.uid()
  order by i.day, i.game;
end $$;

revoke all on function public.mg_today() from public, anon;
revoke all on function public.mg_max(text) from public, anon;
revoke all on function public.submit_minigame(text, integer) from public, anon;
revoke all on function public.minigame_ranking(text, date) from public, anon;
revoke all on function public.claim_minigame_rewards() from public, anon;
grant execute on function public.mg_today() to authenticated;
grant execute on function public.mg_max(text) to authenticated;
grant execute on function public.submit_minigame(text, integer) to authenticated;
grant execute on function public.minigame_ranking(text, date) to authenticated;
grant execute on function public.claim_minigame_rewards() to authenticated;

-- 古い記録の掃除（30日より前）。管理者が必要なときに実行する： select public.minigame_cleanup();
create or replace function public.minigame_cleanup() returns void
language sql security definer set search_path = public as $$
  delete from minigame_scores where day < mg_today() - 30;
  delete from minigame_claims where day < mg_today() - 30;
$$;
revoke all on function public.minigame_cleanup() from public, anon, authenticated;
