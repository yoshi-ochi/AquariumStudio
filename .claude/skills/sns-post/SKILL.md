---
name: sns-post
description: AquariumStudio（アクスタ）の SNS 運用。Instagram リール・ストーリーズ・Threads・X・TikTok・YouTube ショートの投稿文、リール動画の台本と撮影、プロフィール、投稿の計画、承認制の予約投稿（npm run sns:add）で使う。「リールを作って」「投稿文を書いて」「SNSの企画」「予約に入れて」で使う。返答は日本語。
---

# SNS の手順

最初に `docs/areas/sns.md` だけ読む。設定の文面は `docs/sns/profiles.md`、リールの台本の手本は `docs/sns/reel-01.md`（必要なときだけ読む）。

## 0. 前提
- セッションは3つ。自分の SNS の資料だけを足して読む：
  | セッション | 状態 | 足して読む資料 |
  |---|---|---|
  | Instagram・Threads | 運用中（承認制の予約投稿）。海外の言語別アカウント（6言語）も運用中 | `docs/sns/auto-post.md`、海外は `docs/sns/overseas.md` |
  | X（Twitter） | 運用中（`@natureadvdev`。投稿はユーザーが手動） | `docs/sns/x.md` |
  | その他（TikTok・YouTube ショート） | 始めると決めた。アカウントはまだない | `docs/sns/short-video.md` |
- PR 用の動画を撮る前に `docs/sns/pr-video.md` を読む。水槽・展示・館内の紹介は俯瞰で撮らず、館内を歩いて見て回る視点で撮る。
- **投稿は「Claude が用意し、ユーザーの承認で仕組みが投稿する」。** Claude は文面・台本・素材を作り、予約に下書きとして入れるまで。承認・承認の画面（管理者ツールの「SNS予約」）の操作・返信・アカウントの設定変更はしない。テストの投稿もユーザーの承認で出す。
- 鍵（トークン・秘密鍵・service_role）はチャットにも git にも書かない。仕組みと最初の設定は `docs/sns/auto-post.md`。
- 書いてよいのは、本番で実際に遊べる内容だけ。未公開の生き物や機能は「予定」と書く。数字（種の数など）は `docs/areas/model.md` かコードで確かめる。

## 1. リールを作る
1. 台本を `docs/sns/reel-NN.md` に書く（いちばん新しい台本と同じ形：形・出る生き物・音・構成の表・投稿文・Threads の文・表紙）。
   動画を作るときは `docs/sns/reel-edit.md`（声・音・画・書き出しの決まり）を守る。
   - 縦 9:16（1080×1920）。最初の2秒で何の動画かわかる絵にする。最後が最初につながると繰り返し見られる。
   - 文字は短く中央寄り（上220px・下420px は置かない）。声はずんだもん（`docs/sns/reel-edit.md`）。英語版は文字だけで声なし。
   - MP4 は H.264・AAC、`-movflags +faststart`（Threads の必須条件）。50MB 以下。
2. 撮影の道具は `tools/reel/reelNN.js`（いちばん新しい `reelNN.js` を手本に、置く物・魚・カメラの動きを表で持つ）。
3. `node tools/reel/capture.mjs <道具>.js <出力>` でコマを撮る（画面を出さない Chrome。先に `--still` で構図を確かめる）。使えないときは `preview_start {name: "dev-reel"}`（5178。使われていれば `dev-offline-alt`）で開き、コンソールから撮る → ffmpeg で MP4 にまとめる。
4. 動画・音は git に入れない（`docs/sns/reel-NN/` に置く。`.gitignore` 済み）。台本と道具だけコミットする。
5. 生き物を追加する動画（「新しい仲間」・リクエストの回）は、コメントで欲しい生き物を募集していることを入れる：終わりの字幕と声「ほしい生き物、コメントで募集中」、表紙（`tools/reel/cover.py` の `--note`）、投稿文の1行。
6. 出来た動画をユーザーに見せ、確認をもらう。

## 2. 投稿文を書く
- 立ち位置：ゲームの公式で、作っているのは水産系の大学院生（`docs/sns/profiles.md` の「コンセプト」）。作っている本人の声で書き、「ひとりで作っている」「個人開発」とは書かず、大学名・研究室・研究の中身・本名は出さない。
- Instagram：1行目で内容を言い切る → 2〜4行の説明 → 「Web版は無料で遊べます（プロフィールのリンクから）」→ コメントを誘う問いかけ1つ → ハッシュタグ（`#アクスタ` を先頭に、生き物の名前を足す。**5個まで**。2025年12月からの Instagram の上限）。
- Threads：2〜3行の話し言葉。開発日記・館長のつぶやき・お知らせ・`#マイ水槽` の紹介。リンクは `utm_source=threads` のもの。
- 新種の紹介は、公開日（`src/expedition/speciesReleases.js`）と図鑑の解説（`note`）を元にする。作り話の生態を書かない。
- 絵文字は1投稿に1〜2個まで。誇張（「神ゲー」など）や他社作品の名前は使わない。

## 3. 予約に入れる
1. `docs/sns/posts/<名前>.json` に書く。1つの投稿が1件（Instagram と Threads は別の件。承認も別）。
   `{ "posts": [ { "platform": "instagram", "kind": "reel", "at": "2026-12-01T19:00+09:00", "media": ["docs/sns/reel-02/reel-02.mp4"], "cover": "docs/sns/reel-02/cover.jpg", "caption": "…" }, { "platform": "threads", "kind": "text", "at": "…", "caption": "…", "options": { "topic_tag": "アクスタ" } } ] }`
   - kind：Instagram は reel / image / carousel / story、Threads は text / image / video / carousel。Instagram の画像は JPEG だけ。
   - 海外のアカウント：`"account": "en"` のように投稿先を書く（書かなければ日本語）。海外版リールは `docs/sns/overseas.md` の手順（`tools/sns/overseas.mjs`）で作る。
   - options：`share_to_feed`（リールをフィードにも出す。既定 true）、`thumb_offset`、Threads の `topic_tag`・`link_attachment`（文章だけ）・`reply_to`（投稿済みの予約への返信。`<ファイル名>#<番号>`、例 `reel-01#3`。権限 `threads_manage_replies` と Function の置き直しが要る）。
2. `npm run sns:add -- docs/sns/posts/<名前>.json --check` で点検 → `--check` を外して入れる（素材は git 管理外のまま、ストレージに上がる）。
3. ユーザーに「管理者ツールの SNS予約 で承認してください」と伝える。結果は `npm run sns:add -- --list`。
4. 入れ直すと、まだ投稿していない予約は上書きされる（承認は外れる）。

## 4. 計画
- Instagram はリール毎日1本・ストーリーズ毎日、Threads は1日1〜3回。1週間分をまとめて表にする（日付・種類・題材・素材の有無）。
- 題材の元：新しく公開した種、ユーザーの水槽（共有機能）、開発の裏話、季節の生き物。

## 5. 仕上げ
- `npm run docs:check` → `docs/areas/sns.md` の「いまの状態」「次にやること」を書き換える（作った台本・予約に入れたか・投稿済みかどうか）。
- 台本・道具・`docs/sns/posts/` をコミット → push → PR。マージはユーザーの確認後。
