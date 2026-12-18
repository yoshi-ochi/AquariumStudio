# SNS

最終更新：2026-12-18

## いまの状態
- 運用中の SNS は Instagram と Threads。2026-12-14 に SNS のセッションを「Instagram・Threads」「X（Twitter）」「その他の SNS」の3つに分けた。X は `@natureadvdev` を作った（ユーザー）。動画は Instagram・Threads とは別に X 用に作り、投稿は手動（予約の仕組みは使わない。運用と仕様は `docs/sns/x.md`）。その他の SNS は、アカウントも投稿の仕組みもまだない（始めるかどうか・どれを使うかはユーザーが決める）。
- 表示名「アクスタ｜水族館づくりゲーム」。アイコンは夜の紺の円形水槽（`docs/sns/headers/profile_icon_1024.png`）。設定の文面は `docs/sns/profiles.md`。
- 最初のリール「空っぽの水槽に、3匹がやってくる」は台本（`docs/sns/reel-01.md`）と動画・表紙（`docs/sns/reel-01/`、git 管理外）まで出来ている。投稿したかどうかは未確認。
- リールのコマは `tools/reel/reel01.js` で作る（開発サーバーのブラウザで撮り、ffmpeg で MP4 にする）。
- 承認制の予約投稿を作った（#132・#133。定期実行の呼び出しに公開キーを付ける修正あり。仕組みと最初の設定は `docs/sns/auto-post.md`）。Claude が `npm run sns:add` で下書きを入れ、ユーザーが管理者ツールの「SNS予約」で承認したものだけが Supabase（pg_cron + Edge Function `sns-publish`）から投稿される。本番の Supabase に SQL・Vault・Function・Secrets を入れ、Instagram（統合ログイン）と Threads の両方につながった（2026-11-29、@aqu.sta_aquarium）。Threads は承認制の自動投稿が本番で通った（2026-12-04、最初のリールと同日の文）。Instagram のリールは撮り直し（凹型レイアウト・赤いアカヤギ・上部照明・水紋・ずんだもんの声＋曲）を下書きに入れ、承認待ち。Threads の画像つき投稿は投稿済み（2026-12-05、URL なし）。Web版の URL は返信で足す：予約に `reply_to` を足した（`docs/sns/posts/reel-01-reply.json`）。Function は置き直し済み。Instagram のリールと Threads の URL の投稿も出た（2026-12-05）。

- 生き物の話のシリーズ（入りは光が集まって生まれる場面）：Day 1 カクレクマノミ（`docs/sns/reel-02.md`）、Day 2 ナンヨウハギ・ツノダシ、Day 3 オニイトマキエイ・サンマ・マンボウ（`docs/sns/reel-03.md`）は投稿済み（12/6〜12/8、Instagram・Threads）。道具は `tools/reel/reelStage.js`・`reelActor.js` と回ごとの `reel03.js`〜`reel05.js`。
- Day 4 リュウグウノツカイ・シーラカンス（立ち泳ぎと逆立ち。台本と裏取りは `docs/sns/reel-05.md`）は投稿済み（2026-12-09）。
- プレー画面の動画2本は投稿済み（2026-12-07。`tools/reel/playRecord.mjs`・`playStage.js`・`playLayout.js`・`playEdit.py`。手順は `docs/sns/reel-03.md`）。① は実際の地図・出港・漁の画面のあと、飼育員が魚を運び入れて水槽へ。② は操作画面を映さず、飼育員が手で石と海藻を入れるプロモーション用の演出。チュートリアル風の説明・手順の題・タップの印は付けない。飼育員の場面はゲームにない演出で、投稿文にそう書く。
- Day 5 バショウカジキ・クロマグロ・シイラ、Day 6 アカシュモクザメ・ジンベエザメ・コバンザメ、Day 7 ニシキフウライウオ・カミソリウオ（台本と裏取りは `docs/sns/reel-06.md`）は投稿済み（2026-12-11〜12-13）。
- Day 8 モンガラカワハギ・ムラサメモンガラ・ゴマモンガラは投稿済み（2026-12-14）。Day 9 ピラルク・ポルカドットスティングレイ・ピラニア（アマゾン川のレイアウト）、Day 10 ヤマメ・アマゴ・オイカワ（渓流のレイアウト）は承認済み（12/15・12/16 の各 10:00。台本と裏取りは `docs/sns/reel-09.md`、道具は `reel09.js`〜`reel11.js`）。
- Day 11 ミズクラゲ・サカサクラゲ・カツオノエボシ、Day 12 カブトガニ・オウムガイ・ポリプテルス（恐竜より古いルーツの3種）は投稿済み（2026-12-17・12-18）。Instagram リールと Threads の画像（台本と裏取りは `docs/sns/reel-12.md`、道具は `reel12.js`・`reel13.js`）。撮影用の開発サーバーは `dev-reel`（5178）。ほかのセッションが 5178 を使っているときは中身が同じ `dev-offline-alt`（5176）で撮る。
- Day 13 モンハナシャコ・ハナイカ・ニシキテグリ（凸型のサンゴ礁）、Day 14 リーフィーシードラゴン・ウィーディーシードラゴン・タツノオトシゴ（新しいレイアウト「海藻の森」）は撮影済みで、予約に下書きで入れた（12/19・12/20 の各 10:00。承認待ち。Instagram リールと Threads の画像）。台本と裏取りは `docs/sns/reel-14.md`、道具は `reel14.js`・`reel15.js`。Day 13 のハナイカは作り直したモデル（#372。2026-12-18 に本番へ入った）で撮り直してある。この回から、終わりの字幕・表紙・投稿文で「ほしい生き物、コメントで募集中」と伝える（下の「決まりごと」）。撮影は `dev-offline-alt`（5176）。
- 漁法のアニメーションのリール（PR 用）を始めた。① サンマの棒受け網（36秒。冒頭に山場 → 地図・出港の実画面 → 6作業を全面で → サンマ×4 の受け取り。台本は `docs/sns/gear-01.md`）は投稿済み（2026-12-17。Instagram リール 14:00、Threads の画像 15:00）。漁の場面は `tools/reel/gearReel.js` がゲームの `FishingScene` を1コマずつ進めて撮る。音は泡の音ではなく波の音（`tools/reel/waveSound.py` で合成）。
- コメントの要望から生き物を追加するリール ①「海牛類4種」（アメリカマナティー・ジュゴン・アマゾンマナティー・アフリカマナティー）は撮影済み（2026-12-17。4種が PR #354 で main にマージされたあと。31秒・声と曲入り。動画と表紙は `docs/sns/request-01/`、台本と撮り方は `docs/sns/request-01.md`）。投稿済み（2026-12-18。Instagram リールと Threads の画像。`docs/sns/posts/request-01.json`）。入りは生き物の話のシリーズと同じ「光が集まって生まれる」、はじめの3秒だけコメントのカードを出し（`tools/reel/commentCard.py`。実際のスクショから行を切り出す。名前つきはユーザーの判断。スクショとカードは git に入れない）、終わりに簡易世界地図に採取地の旗が立つ場面（`tools/reel/flagMap.py`・`flagMapLand.mjs`）をはさむ（つなぎは `tools/reel/requestEdit.py`）。道具は `tools/reel/request01.js`。撮影用の開発サーバーは、5178・5176 がほかのセッションで埋まっていたので `dev-offline`（5174）を使った。
- その他の SNS：TikTok と YouTube ショートの両方を始めると決めた（2026-12-14）。アカウントはまだない。仕様・自動投稿ができるか・決めることは `docs/sns/short-video.md`、貼る URL（`utm_source=tiktok`・`youtube`）は `docs/sns/profiles.md`。
- 海外向けの英語の Instagram を準備中（アカウントはまだない。作るのはユーザー）。プロフィール・リンク（`utm_source=instagram_en`）・ハッシュタグの方針・最初の投稿2本の案は `docs/sns/instagram-en.md`。ゲームの英語版が本番に出てから始める。

## 次にやること
- その他の SNS：ユーザーが TikTok のアカウントと YouTube のチャンネルを作る。最初の1本は非公開で上げ、文字の位置と音をスマホで確かめる（`docs/sns/short-video.md`）。
- 英語の Instagram：ゲームの英語版が本番に出たら、1本目（`reel-01` の英語の文字・声なし版）を書き出してユーザーに見せる。予約の仕組みは日本語のアカウント1つ分なので、それまでは手で投稿する。
- Instagram のハッシュタグは 2025年12月から1投稿5個まで（`docs/sns/instagram-en.md`）。日本語の投稿文の「10個前後」（`sns-post` Skill）を5個に直す。
- 海牛類4種のリール（投稿済み）：コメントした人への返信をするかはユーザーが決める（`docs/sns/request-01.md` の末尾）。次のリクエストの回を作るなら、同じ道具（`request01.js` を手本）で。
- 漁法のリールの続きはほかの漁法（まき網・定置網・一本釣りなど。`gearReel.js`・`gearRecord.mjs` の漁法 id を替える）。
- Threads の鍵の期限が「不明」のまま。週1の更新で記録されるかを見る（短い鍵だった場合は `THREADS_APP_SECRET` を入れて鍵を入れ直す）。
- X：動画は 4:5（1080×1350）。1本目「館内を歩く紹介」（43秒・水の音つき）は撮影用の館で撮り、ユーザーの確認が済んだ（館・撮影のルール・水槽の中の作り込み・音は `docs/sns/x.md`）。投稿はユーザーが手動でする（本文と、URL を付ける1つ目の返信は用意済み）。表示名・自己紹介・ヘッダーはユーザーが決める。同じ動画を Instagram（リール）と Threads（動画）にも予約に下書きで入れた（12/16 19:00・承認待ち。管理者ツールの「SNS予約」でユーザーが承認する）。
- Day 13・14 は、管理者ツールの「SNS予約」でユーザーが動画と文面を確かめて承認する。
- 生き物の話は Day 15 から続ける（候補：小さなウミウシ3種〈ホホベニモウミウシ・イチゴミルクウミウシ・パンダツノウミウシ〉、ラッコとゴマフアザラシ、駿河湾の深海〈ミツクリザメ・ラブカ・メンダコ〉）。プレー画面は続き（エサやり・掃除、水槽を買って置く、ガチャ、図鑑）を作れる。

## 決まりごと
- コンセプト：ゲームの公式であり、かつ「水産系の大学院生が作っている」ことを出す（詳しくは `docs/sns/profiles.md` の「コンセプト」）。「ひとりで作っている」「個人開発」とは書かない。大学名・研究室・研究の中身・本名はユーザーが決めるまで出さない。
- 出すもの：Instagram はリール（毎日1本）とストーリーズ、Threads は開発日記・お知らせ・`#マイ水槽` の紹介（1日1〜3回）。
- ハッシュタグ：`#アクスタ` `#マイ水槽` `#水族館` `#アクアリウム` `#indiegame`。
- 生き物を追加する動画（「新しい仲間」のシリーズ・リクエストの回）では、コメントで欲しい生き物を募集していることを伝える：動画の終わりの字幕と声「ほしい生き物、コメントで募集中」、表紙の題の下の枠（`cover.py` の `--note`）、投稿文の1行（2026-12-18 ユーザーの指示。文面は `docs/sns/reel-14.md`）。
- リールは縦 9:16（1080×1920）。文字は中央寄り（上220px・下420px は隠れるので置かない）。声はずんだもん（編集の決まりは `docs/sns/reel-edit.md`）。MP4 は `-movflags +faststart` で作る。
- リンクには SNS ごとの `utm_source` を付ける（貼る URL は `docs/sns/profiles.md`。`npm run sns:add` の点検は付いていないゲームの URL を通さない）。どこから何回来たかは管理者ツールの「アクセス」タブの「来た元」で見る。
- 投稿は「Claude が用意し、ユーザーの承認で仕組みが投稿する」。Claude は承認しない・承認の画面を操作しない・アカウントの設定を変えない。鍵はチャットにも git にも入れない。
- ゲームの画面にない機能や、未公開の生き物を「遊べる」と書かない。
- PR 用動画の撮影の決まりは `docs/sns/pr-video.md`（全 SNS 共通）。水槽・展示・館内の紹介は俯瞰で撮らず、来館者が館内を歩いて見て回る視点で撮る。
- iPhone 版の App Store リンクを `docs/sns/profiles.md` に追加済み。Instagram・Threads のプロフィール（2つ目のリンクと自己紹介）はユーザーが手で直す。

## 関連ファイル
- 設定と台本：`docs/sns/profiles.md`、`docs/sns/pr-video.md`、`docs/sns/x.md`（X）、`docs/sns/reel-01.md`・`reel-02.md`・`reel-03.md`・`reel-05.md`・`reel-06.md`・`reel-09.md`・`reel-12.md`・`reel-14.md`・`gear-01.md`（漁法のアニメ）・`request-01.md`（コメントの要望）、予約の下書き `docs/sns/posts/`
- 予約投稿：`docs/sns/auto-post.md`、`supabase/sns.sql`、`supabase/functions/sns-publish/`、`src/admin/adminSns.js`、`tools/sns/add.mjs`
- 素材：`docs/sns/headers/`、`docs/sns/icon-candidates/`（動画と音は git 管理外）
- 撮影の道具：`tools/reel/`（リール `reel01.js`〜`reel15.js`、実画面の録画 `playRecord.mjs`、漁法のアニメ `gearReel.js`・`gearRecord.mjs`・`gearEdit.py`・波の音 `waveSound.py`、コメントのカード `commentCard.py`）、`tools/adVideo/recordAd.js`、`tools/showcase/buildShowcase.js`

## 起動
- `dev`（5173）か `dev-reel`（5178）を開き、ブラウザのコンソールから撮影の道具を読み込む（使い方は各ファイルの先頭）。
- 予約の確認は `admin`（5181）の「SNS予約」タブ（管理者ログインが要る）。
