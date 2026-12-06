# SNS

最終更新：2026-12-06

## いまの状態
- 使う SNS は Instagram と Threads の2つだけ（X・TikTok・YouTube は使わない）。
- 表示名「アクスタ｜水族館づくりゲーム」。アイコンは夜の紺の円形水槽（`docs/sns/headers/profile_icon_1024.png`）。設定の文面は `docs/sns/profiles.md`。
- 最初のリール「空っぽの水槽に、3匹がやってくる」は台本（`docs/sns/reel-01.md`）と動画・表紙（`docs/sns/reel-01/`、git 管理外）まで出来ている。投稿したかどうかは未確認。
- リールのコマは `tools/reel/reel01.js` で作る（開発サーバーのブラウザで撮り、ffmpeg で MP4 にする）。
- 承認制の予約投稿を作った（#132・#133。定期実行の呼び出しに公開キーを付ける修正あり。仕組みと最初の設定は `docs/sns/auto-post.md`）。Claude が `npm run sns:add` で下書きを入れ、ユーザーが管理者ツールの「SNS予約」で承認したものだけが Supabase（pg_cron + Edge Function `sns-publish`）から投稿される。本番の Supabase に SQL・Vault・Function・Secrets を入れ、Instagram（統合ログイン）と Threads の両方につながった（2026-11-29、@aqu.sta_aquarium）。Threads は承認制の自動投稿が本番で通った（2026-12-04、最初のリールと同日の文）。Instagram のリールは撮り直し（凹型レイアウト・赤いアカヤギ・上部照明・水紋・ずんだもんの声＋曲）を下書きに入れ、承認待ち。Threads の画像つき投稿は投稿済み（2026-12-05、URL なし）。Web版の URL は返信で足す：予約に `reply_to` を足した（`docs/sns/posts/reel-01-reply.json`）。Function は置き直し済み。Instagram のリールと Threads の URL の投稿も出た（2026-12-05）。

- 2本目のリール「新しい仲間：カクレクマノミ」（生き物の話のシリーズ。はじめに光が集まって生まれる場面）を撮った（台本 `docs/sns/reel-02.md`、道具 `tools/reel/reel02.js`・`reelBirth.js`）。表紙と Threads 用の画像も作り、下書き（`docs/sns/posts/reel-02.json`）を予約に入れた（承認待ち）。

## 次にやること
- 2本目のリール（Instagram・Threads）を承認して出す。
- 最初のリール（Instagram・承認待ち）を承認し、自動投稿が通るか確かめる。PR #139（定期実行の apikey・URL の直し）をマージする（本番の DB には SQL Editor で入れ済み）。
- Threads の鍵の期限が「不明」のまま。週1の更新で記録されるかを見る（短い鍵だった場合は `THREADS_APP_SECRET` を入れて鍵を入れ直す）。
- PR #110（岩の切り口）は本番に入ったので、リールを撮り直す（岩の切り口がきれいになる）。
- 撮り直したリールと同じ日の Threads を `docs/sns/posts/` に書いて予約に入れる（文面は `docs/sns/reel-01.md`）。
- 3本目以降は生き物の話のシリーズを続ける（ナンヨウハギ・ツノダシなど。入りは `reelBirth.js`）。

## 決まりごと
- コンセプト：ゲームの公式であり、かつ「水産系の大学院生が作っている」ことを出す（詳しくは `docs/sns/profiles.md` の「コンセプト」）。「ひとりで作っている」「個人開発」とは書かない。大学名・研究室・研究の中身・本名はユーザーが決めるまで出さない。
- 出すもの：Instagram はリール（毎日1本）とストーリーズ、Threads は開発日記・お知らせ・`#マイ水槽` の紹介（1日1〜3回）。
- ハッシュタグ：`#アクスタ` `#マイ水槽` `#水族館` `#アクアリウム` `#indiegame`。
- リールは縦 9:16（1080×1920）。文字は中央寄り（上220px・下420px は隠れるので置かない）。声はずんだもん（編集の決まりは `docs/sns/reel-edit.md`）。MP4 は `-movflags +faststart` で作る。
- リンクには SNS ごとの `utm_source` を付ける（貼る URL は `docs/sns/profiles.md`。`npm run sns:add` の点検は付いていないゲームの URL を通さない）。どこから何回来たかは管理者ツールの「アクセス」タブの「来た元」で見る。
- 投稿は「Claude が用意し、ユーザーの承認で仕組みが投稿する」。Claude は承認しない・承認の画面を操作しない・アカウントの設定を変えない。鍵はチャットにも git にも入れない。
- ゲームの画面にない機能や、未公開の生き物を「遊べる」と書かない。
- iPhone 版が出たら、リンクと自己紹介を変える（`docs/sns/profiles.md` の末尾）。

## 関連ファイル
- 設定と台本：`docs/sns/profiles.md`、`docs/sns/reel-01.md`、予約の下書き `docs/sns/posts/`
- 予約投稿：`docs/sns/auto-post.md`、`supabase/sns.sql`、`supabase/functions/sns-publish/`、`src/admin/adminSns.js`、`tools/sns/add.mjs`
- 素材：`docs/sns/headers/`、`docs/sns/icon-candidates/`（動画と音は git 管理外）
- 撮影の道具：`tools/reel/reel01.js`、`tools/adVideo/recordAd.js`、`tools/showcase/buildShowcase.js`

## 起動
- `dev`（5173）を開き、ブラウザのコンソールから撮影の道具を読み込む（使い方は各ファイルの先頭）。
- 予約の確認は `admin`（5181）の「SNS予約」タブ（管理者ログインが要る）。
