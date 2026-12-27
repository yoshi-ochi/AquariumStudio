# SNS

最終更新：2026-12-27

## いまの状態
| SNS | アカウント | 投稿のしかた | 資料 |
|---|---|---|---|
| Instagram・Threads | @aqu.sta_aquarium（運用中） | Claude が下書き → ユーザーが「SNS予約」で承認 → Supabase（pg_cron ＋ `sns-publish`）が投稿 | `docs/sns/auto-post.md` |
| X | @natureadvdev（運用中） | Claude が動画と文を用意 → ユーザーが手動で投稿 | `docs/sns/x.md` |
| TikTok・YouTube ショート | まだない（2026-12-14 に始めると決めた） | 最初は手動 | `docs/sns/short-video.md` |
| 海外の Instagram（英・韓・台・港・西・泰） | 運用中（2026-12-27 から。6アカウントとも接続済み） | 日本語と同じ承認制の予約投稿（鍵は言語ごと） | `docs/sns/overseas.md` |

- 表示名「アクスタ｜水族館づくりゲーム」。アイコンは `docs/sns/headers/profile_icon_1024.png`。文面は `docs/sns/profiles.md`。
- **日本語の予約は 2026-12-27 にすべて取り消した**（ユーザーの指示で一旦。Instagram 43件・Threads 23件）。素材（約790MB）は置き場に残してあり、`sns_posts` の status を draft に戻せば再開できる。下の「下書きで入れた」「承認待ち」はこの取り消しの前の状態。
- 生き物の話のシリーズ（Instagram リール＋Threads の画像）：Day 1〜12 は投稿済み（〜2026-12-18）。Day 13（モンハナシャコ・ハナイカ・ニシキテグリ、12/19 10:00）と Day 14（リーフィー・ウィーディー・タツノオトシゴ、12/20 10:00）はユーザーの承認済みで、自動で投稿される。台本と裏取りは `docs/sns/reel-NN.md`、道具は `tools/reel/reelNN.js`。Day 15〜17（深海の3種・大河の3魚・黒い水槽のクラゲ3種。`docs/sns/reel-16.md`、道具は `reel16.js`〜`reel18.js`・`reelTrio.js`）は予約に下書きで入れた（12/22〜24 10:00。承認待ち）。
- Day 18〜40（展示水槽をガラスの外と中から映す。1 Day＝3種、2026-12-25〜2027-01-16 の10:00）は下書きとして予約に入れた（承認待ち）。台本・裏取り・道具は `docs/sns/exhibit-series.md`。
- コメントの要望の回 ①「海牛類4種」は投稿済み（2026-12-18。`docs/sns/request-01.md`、道具は `request01.js`・`requestEdit.py`・`flagMap.py`・`commentCard.py`）。コメントした人の名前が入るスクショとカードは git に入れない。
- お知らせ「ウミウシモード」（2026-12-20 作成。`docs/sns/slug-01.md`、道具は `tools/reel/slugMode.js`）：16種を1種ずつアップで映し、最後に本番の55種を並べる30秒。課金であることは出さない（ユーザーの指示）。予約に下書きで入れた（Instagram リールと Threads の画像、12/21 10:00。承認待ち）。
- PR 動画20本（45秒ずつ。2026-12-25 作成。企画・バズ調査・作り方は `docs/sns/pr20.md`、道具は `tools/pr20/`）：予約に下書きで入れた（Instagram リール、12/26〜2027-01-14 の 19:00。承認待ち）。動画は本体フォルダの `docs/sns/pr20/`。
- 漁法のアニメ ① サンマの棒受け網は投稿済み（2026-12-17。`docs/sns/gear-01.md`、道具は `gearReel.js`・`gearRecord.mjs`・`gearEdit.py`・`waveSound.py`）。
- プレー画面の動画2本（2026-12-07）と「館内を歩く紹介」（X 用の 4:5。Instagram は 2026-12-15 に投稿済み、X も1本目として投稿済み）も出した。
- コメントの依頼：投稿に付いたコメントを管理者ツールの「コメントの依頼」に取り込み、状況（未対応・対応中・対応済み・見送り）とメモを付ける（#395。読むだけ）。鍵の権限・SQL・Function は本番に入り、3時間ごとに取り込んでいる（2026-12-20 に確認。仕組みは `docs/sns/auto-post.md` の「コメントの取り込み」）。選んだコメントは Instagram と同じ見た目のカードにして、リールに重ねる画像で保存できる（使い方は `docs/sns/request-01.md` の「コメントのカード」）。
- 動画・音・写真は git 管理外。本体のフォルダの `docs/sns/` に全部ある（2026-12-18 に各ワークツリーから集めた）。

## 次にやること
- ユーザー：Instagram（Threads にも出るか確かめる）と X のアイコンを `profile_icon_1024.png`（2026-12-27 にチンアナゴへ替えた）に設定し直す。替えるまで、管理者ツールのコメントカードのアイコンと実際のアカウントが食い違う。
- （取り消し中。再開するとき）ユーザー：「SNS予約」で PR 動画20本（`pr20`）を確かめて承認する（1日1本 19:00。同じ日の 10:00 のリールと重なる日がある）。
- （取り消し中。再開するとき）ユーザー：「SNS予約」でお知らせ「ウミウシモード」（`slug-01`）の動画と文面を確かめて承認する（時刻もそこで変えられる）。
- （取り消し中。再開するとき）ユーザー：「SNS予約」で Day 15〜17 と Day 18〜40 の動画と文面を確かめて承認する（Day 18 は12/25 10:00 に設定。過ぎていたら時刻を直す）。
- Instagram・Threads：Day 41 から続ける（Day 18〜40 は下書き済み）。プレー画面の続き（エサやり・掃除、水槽を買って置く、ガチャ、図鑑）。
- 漁法のアニメの続き（まき網・定置網・一本釣りなど。漁法 id を替える）。要望の回の続き（`request01.js` を手本に）。コメントした人への返信をするかはユーザーが決める。
- X：2本目の題材を決める。表示名・自己紹介・ヘッダーはユーザーが決める。
- その他：ユーザーが TikTok のアカウントと YouTube のチャンネルを作る。最初の1本は非公開で上げ、文字の位置と音をスマホで確かめる。
- 海外の Instagram：1本目（`1205_empty-tank`）は6言語とも投稿済みだが表紙が無いので出し直す（元の投稿はユーザーが削除した。表紙つきの6件は 12/28 の下書き＝`docs/sns/posts/overseas-1205-again.json`）。2・3本目（`1206_clownfish`・`1207_tang-and-idol`）は 12/29・12/30 の下書き（表紙つき。時刻はどれも各国の朝 10:00、1日1本。ユーザーの承認待ち）。残り19本は文面と表紙を作った（予約にはまだ入れていない）。置き場は約855MBで上限（900MB）が近いので、日本語の取り消し分の素材を消すか、数日ずつ入れる。
- コメントの依頼：溜まったコメントを管理者ツールで仕分ける。種類の推定（`src/admin/commentData.js`）が外れるものが多ければ調整する。
- Threads の鍵の期限が「不明」のまま。週1の更新で記録されるかを見る（短い鍵だった場合は `THREADS_APP_SECRET` を入れて鍵を入れ直す）。

## 決まりごと
- コンセプト：ゲームの公式であり、かつ「水産系の大学院生が作っている」ことを出す（詳しくは `docs/sns/profiles.md` の「コンセプト」）。「ひとりで作っている」「個人開発」とは書かない。大学名・研究室・研究の中身・本名はユーザーが決めるまで出さない。
- 出すもの：Instagram はリール（毎日1本）とストーリーズ、Threads は開発日記・お知らせ・`#マイ水槽` の紹介（1日1〜3回）。
- ハッシュタグ：Instagram は1投稿5個まで。`#アクスタ` を先頭に、`#マイ水槽` `#水族館` `#アクアリウム` `#indiegame` と生き物の名前から選ぶ。
- 生き物を追加する動画（「新しい仲間」のシリーズ・リクエストの回）では、コメントで欲しい生き物を募集していることを伝える：動画の終わりの字幕と声「ほしい生き物、コメントで募集中」、表紙の題の下の枠（`cover.py` の `--note`）、投稿文の1行（2026-12-18 ユーザーの指示。文面は `docs/sns/reel-14.md`）。
- リールは縦 9:16（1080×1920）。文字は中央寄り（上220px・下420px は隠れるので置かない）。声はずんだもん（編集の決まりは `docs/sns/reel-edit.md`）。最初は光が集まって生き物が生まれる場面で入る。飼育員が出る場面などゲームに無い演出は、投稿文にそう書く。MP4 は `-movflags +faststart` で作る。
- リンクには SNS ごとの `utm_source` を付ける（貼る URL は `docs/sns/profiles.md`。`npm run sns:add` の点検は付いていないゲームの URL を通さない）。どこから何回来たかは管理者ツールの「アクセス」タブの「来た元」で見る。
- 投稿は「Claude が用意し、ユーザーの承認で仕組みが投稿する」。Claude は承認しない・承認の画面を操作しない・アカウントの設定を変えない。鍵はチャットにも git にも入れない。
- ゲームの画面にない機能や、未公開の生き物を「遊べる」と書かない。
- お金のかかる機能（ウミウシ館・ウミウシモードなど）を知らせる投稿には、「無料で遊べます」を並べて書かない（その機能も無料と読める）。
- PR 用動画の撮影の決まりは `docs/sns/pr-video.md`（全 SNS 共通）。水槽・展示・館内の紹介は俯瞰で撮らず、来館者が館内を歩いて見て回る視点で撮る。
- iPhone 版の App Store リンクを `docs/sns/profiles.md` に追加済み。Instagram・Threads のプロフィール（2つ目のリンクと自己紹介）はユーザーが手で直す。

## 関連ファイル
- 設定と台本：`docs/sns/profiles.md`、`docs/sns/pr-video.md`、`docs/sns/x.md`（X）、`docs/sns/reel-01.md`・`reel-02.md`・`reel-03.md`・`reel-05.md`・`reel-06.md`・`reel-09.md`・`reel-12.md`・`reel-14.md`・`reel-16.md`・`gear-01.md`（漁法のアニメ）・`request-01.md`（コメントの要望）・`slug-01.md`（お知らせ：ウミウシモード）・`pr20.md`（PR 動画20本）、予約の下書き `docs/sns/posts/`
- 予約投稿：`docs/sns/auto-post.md`、`supabase/sns.sql`、`supabase/functions/sns-publish/`、`src/admin/adminSns.js`、`tools/sns/add.mjs`
- コメントの依頼：`supabase/sns_comments.sql`、`supabase/functions/sns-publish/comments.ts`、`src/admin/adminComments.js`・`commentData.js`・`commentCard.js`・`commentCardPanel.js`（カード）
- 素材：`docs/sns/headers/`、`docs/sns/icon-candidates/`（動画と音は git 管理外）
- 撮影の道具：`tools/reel/`（リール `reel01.js`〜`reel18.js`・3種の共通の組み立て `reelTrio.js`・展示水槽の `reelExhibit.js`/`exhibitLayouts.js`/`reel19.js`〜`reel41.js`/`exhibitDays.json`/`exhibitBuild.mjs`、実画面の録画 `playRecord.mjs`、漁法のアニメ `gearReel.js`・`gearRecord.mjs`・`gearEdit.py`・波の音 `waveSound.py`、コメントのカード `commentCard.py`、ウミウシを1種ずつアップで映す `slugMode.js`）、`tools/pr20/`（PR 動画20本。ヘッドレスの Chrome で1コマずつ描き、声と音まで付ける）、`tools/adVideo/recordAd.js`、`tools/showcase/buildShowcase.js`

## 起動
- `dev`（5173）か `dev-reel`（5178）を開き、ブラウザのコンソールから撮影の道具を読み込む（使い方は各ファイルの先頭）。
- 予約の確認は `admin`（5181）の「SNS予約」タブ（管理者ログインが要る）。
