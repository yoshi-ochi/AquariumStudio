# 管理者ツールの「売上」タブ（App Store の課金）

App Store Connect の日次の「売上とトレンド」レポートを毎日取り込み、合計・日ごと・商品別・国別を見る。読めるのは管理者だけ。

## 仕組み
- 流れ：毎日 2:10 と 8:10（pg_cron の `apple-sales`）と「今すぐ取り込む」→ Edge Function `apple-sales` → 表 `apple_sales`（`supabase/apple_sales.sql`）→ `admin_sales_stats` の集計 → `src/admin/adminSales.js`。
- 前日ぶんは太平洋時間の朝8時ごろに出る。取り込んでいない日だけを取りに行くので、止まっていた間の分も次の回で埋まる（最初の回は 2026-11-27 から）。Apple が日次レポートを残すのは1年。
- レポートが無い日は「遅れ」か「売上なし」か分からないので、3日たつまでは毎回見に行き、そのあと売上なしと決める。
- 数えるのは、親アプリの SKU が `akusuta` の課金だけ（同じ開発者のほかのアプリ・無料のダウンロード・購入の復元は除く）。TestFlight の購入はレポートに入らない。
- 返金は Units と Customer Price が両方マイナスで届くので、価格を正にそろえてから掛ける。
- 円は取り込んだ日の為替（open.er-api.com。出典の表示が利用の条件なので、画面のリンクを消さない）で換算した目安。取れなかった行は次の回に換算し、それまで合計に入れない。
- 日付は Apple の集計日。日本の購入は日本時間の日付になる（2026-12-15〜24 の本番の記録と、件数・金額が日ごとに一致）。
- レポートに購入者の情報は無い。だれが買ったかは `iap_events`（RevenueCat）の側。

## 使い始めるとき（ユーザー。1回だけ）
SNS の予約投稿の準備（`docs/sns/auto-post.md` の手順5・7）が済んでいること。定期実行の Vault の値と `SNS_CRON_SECRET` を共用する。
1. **鍵を作る**：App Store Connect →「ユーザとアクセス」→「統合」→「App Store Connect API」→ チームキーを、アクセス「Sales and Reports」で作る。`.p8` は1回しかダウンロードできない。Issuer ID とキー ID も控える。
2. **ベンダー番号を見る**：App Store Connect →「支払いと財務報告」の左上の数字。
3. **Secrets に入れる**：Supabase → Edge Functions → Secrets に `ASC_KEY_ID`・`ASC_ISSUER_ID`・`ASC_PRIVATE_KEY`（`.p8` をメモ帳で開いた中身を全部）・`ASC_VENDOR_NUMBER`。鍵は git にもチャットにも貼らない。
4. **SQL を入れる**：SQL Editor で `supabase/apple_sales.sql` を Run。
5. **Function を置く**：`npx supabase functions deploy apple-sales --no-verify-jwt --project-ref <プロジェクト>`（ダッシュボードなら名前 `apple-sales`、`supabase/functions/apple-sales/` の3つのファイルを貼り、「Verify JWT」をオフ）。
6. **確かめる**：管理者ツールの「売上」→「今すぐ取り込む」。何日ぶん・何行と出れば完了。App Store Connect の「売上とトレンド」と件数を見比べる。

## 困ったとき
理由は「最後の取り込み」に出る（定期実行の失敗も）。
- `Apple 401`：キー ID・Issuer ID・`.p8` の組み合わせが違う。`Apple 403`：鍵のロールが足りない。
- `Apple 400` で vendor number と出る：ベンダー番号の間違い。
- 「最後の取り込み」が前日より古い：定期実行が動いていない。`select * from cron.job_run_details order by start_time desc limit 5;` を見る。
