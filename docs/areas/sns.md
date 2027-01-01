# SNS

最終更新：2027-01-01

## いまの状態
| SNS | アカウント | 投稿のしかた | 資料 |
|---|---|---|---|
| Instagram・Threads | @aqu.sta_aquarium（運用中） | Claude が下書き → ユーザーが「SNS予約」で承認（言語を選んで一括でもできる） → Supabase（pg_cron ＋ `sns-publish`）が投稿 | `docs/sns/auto-post.md` |
| X | @natureadvdev（運用中） | Claude が動画と文を用意 → ユーザーが手動で投稿 | `docs/sns/x.md` |
| TikTok・YouTube ショート | まだない（2026-12-14 に始めると決めた） | 最初は手動 | `docs/sns/short-video.md` |
| 海外の Instagram（英・韓・台・港・西・泰） | 作成済み（2026-12-27。まだ自動投稿につないでいない） | 日本語と同じ承認制の予約投稿（言語別に対応済み。SQL と Function は本番に未適用） | `docs/sns/overseas.md` |

- 表示名「アクスタ｜水族館づくりゲーム」。アイコンは `docs/sns/headers/profile_icon_1024.png`。文面は `docs/sns/profiles.md`。
- 生き物の話のシリーズ（Instagram リール＋Threads の画像）：Day 1〜14・17・18 は投稿済み（〜2026-12-31）。Day 15・16 は Threads だけ投稿済みで、Instagram の予約は記録が残っていない（投稿したかはユーザーに確かめる）。台本と裏取りは `docs/sns/reel-NN.md`、道具は `tools/reel/reelNN.js`（3種の共通は `reelTrio.js`）。Day 18 は「ペンギンの、いちばん」（コウテイ・コガタ・ジェンツー。`docs/sns/penguin-01.md`）。Day 19「海獣の、すごい3種」（1/1 10:00。`docs/sns/whale-01.md`）は承認済み。
- Day 20「くっつく魚と、歩く魚」（1/2 10:00）と Day 21「南の海の、小さな3種」（1/3 10:00）は予約済み・承認待ち（`docs/sns/day-20.md`）。
- 「水辺の動物が、追加されました」第1〜3弾（各3種。`docs/sns/waterside.md`）は投稿済み（2026-12-31）。連続シリーズには数えない。
- 特別編「鳥類が、追加されました」第1〜6弾（各3種。`docs/sns/birds.md`）は予約済み・承認待ち（1/2〜1/4 の 10:00 と 19:00。1日2本はユーザーの指示）。連続シリーズには数えない。
- お正月の特別編「ひつじ年の、葉っぱのヒツジ」（ウミウシ3種。1/1 0:00。`docs/sns/newyear-01.md`）は承認済み。連続シリーズ（Day）には数えない。
- 展示水槽のシリーズ（以前の Day 18〜40）と PR 動画20本は、予約を 2026-12-27 にすべて取り消した。台本と道具は残してある（`docs/sns/exhibit-series.md`・`docs/sns/pr20.md`）。使い直すときは、Day の番号と採取地（`methodsAt`）を見直す。
- コメントの要望の回（題の頭に【リクエスト】を付け、連続シリーズの Day には数えない。2026-12-31 ユーザーの指示）：②「フサギンポとアブラボウズ」（`docs/sns/request-02.md`）は投稿済み（2026-12-31）、③「ミズヒキイカとコウモリダコ」（1/1 8:45。`docs/sns/request-03.md`）は承認済み。①「海牛類4種」は投稿済み（2026-12-18。`docs/sns/request-01.md`、道具は `request01.js`・`requestEdit.py`・`flagMap.py`・`commentCard.py`）。コメントした人の名前が入るスクショとカードは git に入れない。
- お知らせ「ウミウシモード」（2026-12-20 作成。`docs/sns/slug-01.md`、道具は `tools/reel/slugMode.js`）：16種を1種ずつアップで映し、最後に本番の55種を並べる30秒。課金であることは出さない（ユーザーの指示）。投稿済み（2026-12-20）。
- 漁法のアニメ ① サンマの棒受け網は投稿済み（2026-12-17。`docs/sns/gear-01.md`、道具は `gearReel.js`・`gearRecord.mjs`・`gearEdit.py`・`waveSound.py`）。
- プレー画面の動画2本（2026-12-07）と「館内を歩く紹介」（X 用の 4:5。Instagram は 2026-12-15 に投稿済み、X も1本目として投稿済み）も出した。
- コメントの依頼：投稿に付いたコメントを管理者ツールの「コメントの依頼」に取り込み、状況（未対応・対応中・対応済み・見送り）とメモを付ける（#395。読むだけ）。鍵の権限・SQL・Function は本番に入り、3時間ごとに取り込んでいる（2026-12-20 に確認。仕組みは `docs/sns/auto-post.md` の「コメントの取り込み」）。選んだコメントは Instagram と同じ見た目のカードにして、リールに重ねる画像で保存できる（使い方は `docs/sns/request-01.md` の「コメントのカード」）。
- 動画・音・写真は git 管理外。本体のフォルダの `docs/sns/` に全部ある（2026-12-18 に各ワークツリーから集めた）。

## 次にやること
- ユーザー：Instagram（Threads にも出るか確かめる）と X のアイコンを `profile_icon_1024.png`（2026-12-27 にチンアナゴへ替えた）に設定し直す。替えるまで、管理者ツールのコメントカードのアイコンと実際のアカウントが食い違う。
- Instagram・Threads：Day 22 から続ける（Day 20・21 と鳥類の6弾は、ユーザーの承認待ち）。題材の候補はコメントの要望（シュモクザメ・トビエイの仲間、ムカシトカゲ、メダカなど。未公開の種はモデルが先）と、プレー画面の続き（エサやり・掃除、水槽を買って置く、ガチャ、図鑑）。
- 漁法のアニメの続き（まき網・定置網・一本釣りなど。漁法 id を替える）。要望の回の続き（`request01.js` を手本に）。コメントした人への返信をするかはユーザーが決める。
- X：2本目の題材を決める。表示名・自己紹介・ヘッダーはユーザーが決める。
- その他：ユーザーが TikTok のアカウントと YouTube のチャンネルを作る。最初の1本は非公開で上げ、文字の位置と音をスマホで確かめる。
- 海外の Instagram：`docs/sns/overseas.md` の「使い始める手順」（SQL・Function・アカウント作成は済み。残りは 鍵 → ユーザー名 → 試し投稿）。文面は最初の3本×6言語まで（残り19本はユーザーが文面の形を確かめてから）。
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
- 設定と台本：`docs/sns/profiles.md`、`docs/sns/pr-video.md`、`docs/sns/x.md`（X）、`docs/sns/reel-01.md`・`reel-02.md`・`reel-03.md`・`reel-05.md`・`reel-06.md`・`reel-09.md`・`reel-12.md`・`reel-14.md`・`reel-16.md`・`gear-01.md`（漁法のアニメ）・`request-01.md`・`request-02.md`（コメントの要望）、`newyear-01.md`（お正月の特別編）・`penguin-01.md`（ペンギン）・`birds.md`（鳥類の特別編）・`day-20.md`（Day 20・21）・`slug-01.md`（お知らせ：ウミウシモード）・`pr20.md`（PR 動画20本）、予約の下書き `docs/sns/posts/`
- 予約投稿：`docs/sns/auto-post.md`、`supabase/sns.sql`、`supabase/functions/sns-publish/`、`src/admin/adminSns.js`、`tools/sns/add.mjs`
- コメントの依頼：`supabase/sns_comments.sql`、`supabase/functions/sns-publish/comments.ts`、`src/admin/adminComments.js`・`commentData.js`・`commentCard.js`・`commentCardPanel.js`（カード）
- 素材：`docs/sns/headers/`、`docs/sns/icon-candidates/`（動画と音は git 管理外）
- 撮影の道具：`tools/reel/`（コマを画面を出さない Chrome で撮る `capture.mjs`、リール `reel01.js`〜`reel18.js`・3種の共通の組み立て `reelTrio.js`・展示水槽の `reelExhibit.js`/`exhibitLayouts.js`/`reel19.js`〜`reel41.js`/`exhibitDays.json`/`exhibitBuild.mjs`、実画面の録画 `playRecord.mjs`、漁法のアニメ `gearReel.js`・`gearRecord.mjs`・`gearEdit.py`・波の音 `waveSound.py`、コメントのカード `commentCard.py`、ウミウシを1種ずつアップで映す `slugMode.js`）、`tools/pr20/`（PR 動画20本と、保護区の海で撮る Day の回 `films/series.js`、飛ぶ鳥の回 `films/birds.js`、小さな魚の回 `films/days.js`。ヘッドレスの Chrome で1コマずつ描き、声と音まで付ける）、`tools/adVideo/recordAd.js`、`tools/showcase/buildShowcase.js`

## 起動
- `dev`（5173）か `dev-reel`（5178）を開き、ブラウザのコンソールから撮影の道具を読み込む（使い方は各ファイルの先頭）。
- 予約の確認は `admin`（5181）の「SNS予約」タブ（管理者ログインが要る）。
