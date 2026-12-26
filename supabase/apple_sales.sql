-- App Store の課金の売上（日次の「売上とトレンド」レポート）。管理者ツールの「売上」タブで集計を見る。
-- SQL Editor で Run。何度実行しても安全。先に admin_config.sql（is_admin）と sns.sql（pg_cron・pg_net・Vault の3つの値）を実行しておくこと。
-- 書き込みは Edge Function apple-sales（service_role）だけ。読み取りは管理者だけ。購入者の情報は Apple のレポートに無いので、ここにも無い。

-- レポートの1行＝その日の「商品 × 国 × 価格」。返金は units がマイナス
create table if not exists public.apple_sales (
  day date not null,                -- Apple の集計日（日本時間の日付とは数時間ずれる）
  line int not null,
  sku text not null,                -- 商品ID（src/management/walletData.js の STORE_IDS）
  country text not null,
  units int not null,
  price numeric not null,           -- 1件の税込価格（正の数。通貨は price_currency）
  price_currency text not null,
  proceeds numeric not null,        -- 1件の手取り（正の数。通貨は proceeds_currency）
  proceeds_currency text not null,
  sales_jpy numeric,                -- units × price の円換算（取り込んだ日の為替）。為替が取れるまで null
  proceeds_jpy numeric,
  primary key (day, line)
);
-- 取り込みの済んだ日（売上が無かった日も入る）。無い日だけを取りに行く
create table if not exists public.apple_sales_days (
  day date primary key,
  fetched_at timestamptz not null default now()
);
-- 最後の取り込みの結果（1行だけ）。定期実行の失敗も画面に出すため
create table if not exists public.apple_sales_sync (
  id int primary key default 1 check (id = 1),
  ran_at timestamptz not null default now(),
  ok boolean not null,
  message text not null default ''
);

alter table public.apple_sales enable row level security;
alter table public.apple_sales_days enable row level security;
alter table public.apple_sales_sync enable row level security;
-- 画面は admin_sales_stats の集計だけを見る（表は直接読ませない）
revoke all on public.apple_sales, public.apple_sales_days, public.apple_sales_sync from anon, authenticated;
grant select, insert, update, delete on public.apple_sales, public.apple_sales_days, public.apple_sales_sync to service_role;

/** 1日ぶんを入れ替える（Edge Function だけが呼ぶ）。行と「済んだ日」を同時に入れるので、途中で落ちても半端に残らない */
create or replace function public.apple_sales_store(p_day date, p_rows jsonb) returns void
language plpgsql set search_path = public as $$
begin
  delete from apple_sales where day = p_day;
  insert into apple_sales (day, line, sku, country, units, price, price_currency, proceeds, proceeds_currency)
  select p_day, t.n, t.r->>'sku', t.r->>'country', (t.r->>'units')::int,
         abs((t.r->>'price')::numeric), t.r->>'price_currency', abs((t.r->>'proceeds')::numeric), t.r->>'proceeds_currency'
    from jsonb_array_elements(p_rows) with ordinality as t(r, n);
  insert into apple_sales_days (day) values (p_day) on conflict (day) do update set fetched_at = now();
end $$;

/** 取り込みの締め：まだ円にしていない行を換算し、結果を残す。p_rates は { 通貨: 1単位が何円か }（取れなければ {}） */
create or replace function public.apple_sales_finish(p_rates jsonb, p_ok boolean, p_message text) returns void
language plpgsql set search_path = public as $$
declare
  v_rates jsonb := coalesce(p_rates, '{}'::jsonb) || '{"JPY": 1}'::jsonb;
begin
  update apple_sales set sales_jpy = units * price * (v_rates->>price_currency)::numeric
    where sales_jpy is null and v_rates ? price_currency;
  update apple_sales set proceeds_jpy = units * proceeds * (v_rates->>proceeds_currency)::numeric
    where proceeds_jpy is null and v_rates ? proceeds_currency;
  insert into apple_sales_sync (id, ran_at, ok, message) values (1, now(), p_ok, left(p_message, 500))
    on conflict (id) do update set ran_at = excluded.ran_at, ok = excluded.ok, message = excluded.message;
end $$;

revoke all on function public.apple_sales_store(date, jsonb) from public, anon, authenticated;
revoke all on function public.apple_sales_finish(jsonb, boolean, text) from public, anon, authenticated;
grant execute on function public.apple_sales_store(date, jsonb) to service_role;
grant execute on function public.apple_sales_finish(jsonb, boolean, text) to service_role;

/** 管理者用の集計：合計（全期間・今月・直近 p_days 日）、日ごと、商品別、国別。units は返金を引いた数、refunds は返金の数 */
create or replace function public.admin_sales_stats(p_days int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_today date := (now() at time zone 'Asia/Tokyo')::date;
  v_from date := v_today - (greatest(p_days, 1) - 1);
begin
  if not public.is_admin() then raise exception '管理者だけが見られます'; end if;
  return jsonb_build_object(
    'since', (select min(day) from apple_sales_days),
    'until', (select max(day) from apple_sales_days),
    'sync', (select jsonb_build_object('at', ran_at, 'ok', ok, 'message', message) from apple_sales_sync),
    'unconverted', (select count(*) from apple_sales where sales_jpy is null or proceeds_jpy is null),
    'totals', (
      select jsonb_object_agg(p.key, (
        select jsonb_build_object('sales', coalesce(round(sum(sales_jpy)), 0), 'proceeds', coalesce(round(sum(proceeds_jpy)), 0),
                                  'units', coalesce(sum(units), 0), 'refunds', coalesce(-sum(units) filter (where units < 0), 0))
        from apple_sales where day >= p.since
      ))
      from (values ('all', '-infinity'::date), ('month', date_trunc('month', v_today)::date), ('period', v_from)) as p(key, since)
    ),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('day', day, 'sales', s, 'units', u) order by day)
      from (select day, round(coalesce(sum(sales_jpy), 0)) s, sum(units) u from apple_sales where day >= v_from group by day) x
    ), '[]'::jsonb),
    'products', coalesce((
      select jsonb_agg(jsonb_build_object('sku', sku, 'units', u, 'sales', s, 'proceeds', p) order by s desc, sku)
      from (select sku, sum(units) u, round(coalesce(sum(sales_jpy), 0)) s, round(coalesce(sum(proceeds_jpy), 0)) p from apple_sales group by sku) x
    ), '[]'::jsonb),
    'countries', coalesce((
      select jsonb_agg(jsonb_build_object('country', country, 'units', u, 'sales', s, 'proceeds', p) order by s desc, country)
      from (select country, sum(units) u, round(coalesce(sum(sales_jpy), 0)) s, round(coalesce(sum(proceeds_jpy), 0)) p from apple_sales group by country) x
    ), '[]'::jsonb)
  );
end $$;
revoke all on function public.admin_sales_stats(int) from public, anon;
grant execute on function public.admin_sales_stats(int) to authenticated;

-- 定期実行。URL と合言葉は SNS の予約投稿と同じ Vault の値を使う（docs/sns/auto-post.md の手順5。新しく入れるものは無い）
create or replace function public.apple_sales_call() returns void
language plpgsql security definer set search_path = public as $$
declare
  base text := (select decrypted_secret from vault.decrypted_secrets where name = 'sns_project_url');
  secret text := (select decrypted_secret from vault.decrypted_secrets where name = 'sns_cron_secret');
  anon text := (select decrypted_secret from vault.decrypted_secrets where name = 'sns_anon_key');
begin
  if base is null or secret is null then
    raise warning 'Vault に sns_project_url と sns_cron_secret がありません（docs/sns/auto-post.md）';
    return;
  end if;
  perform net.http_post(
    url := regexp_replace(base, '^(https?://[^/]+).*$', '\1') || '/functions/v1/apple-sales',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-sns-secret', secret) || coalesce(jsonb_build_object('apikey', anon), '{}'::jsonb),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
end $$;
revoke all on function public.apple_sales_call() from public, anon, authenticated;

-- 前日ぶんは太平洋時間の朝8時（日本時間の翌0〜1時）ごろに出る。日本時間の 2:10 に取り、遅れた日のために 8:10 にもう一度見る
select cron.unschedule(jobname) from cron.job where jobname = 'apple-sales';
select cron.schedule('apple-sales', '10 17,23 * * *', 'select public.apple_sales_call()');
