# 海外向け Instagram（英語）

日本語のアカウントとは別に、英語で発信するアカウント。**ゲームの英語版が本番に出てから投稿を始める**（英語で遊べないうちは「遊べる」と書かない）。
アカウントの作成・プロフィールの入力・パスワードはユーザーが行う。Claude は文面を用意するだけ。

## 始める前に（ユーザーの作業）
1. ゲームの英語表示が本番（Web）に入ったのを確かめる。
2. App Store Connect で英語の掲載文を入れ、海外の地域への配信を有効にする（App Store のリンクを貼るのはそのあと）。
3. Instagram でアカウントを作る（プロアカウント・カテゴリは「ゲーム」か「ビデオゲーム」）。日本語のアカウントの「アカウントセンター」につなぐと切り替えが楽。
4. 予約投稿の仕組み（`docs/sns/auto-post.md`）は今は日本語のアカウント1つ分だけ。英語のアカウントは手で投稿するか、仕組みを2つ目のアカウントに広げる（開発の作業。広げるまでは手動）。

## ユーザー名の候補
`@aquariumstudio.game`・`@aquariumstudio_official`・`@aquastu.en`（空きはユーザーが Instagram で確かめる）。

## プロフィール
- 表示名（検索に出る）：`Aquarium Studio | Aquarium Builder Game`
- 自己紹介（150字まで。いまの案は 128字）：
```
Build your own 3D aquarium 🐠
260+ real sea creatures to collect, made by a fisheries-science grad student.
Free on web & iPhone ↓
```
- 「260+」は本番の種の数（2026-12-17 時点で 263種。`CREATURES` の数）。変わったら直す。
- 日本語のアカウントと同じく「ひとりで作っている」「indie solo dev」とは書かない。大学名・本名は出さない。

## リンク（`utm_source=instagram_en`）
英語のアカウントから来た人は、管理者ツールの「アクセス」の「来た元」に `instagram_en` で出る。`lang=en` は英語表示で開くための印（英語版が入ると効く）。
- プロフィール：`https://yoshi-ochi.github.io/AquariumStudio/?lang=en&utm_source=instagram_en&utm_medium=social&utm_campaign=profile`
- ストーリーズのリンクスタンプ：`https://yoshi-ochi.github.io/AquariumStudio/?lang=en&utm_source=instagram_en&utm_medium=social&utm_campaign=story`
- 2つ目のリンク（App Store、表示名「iPhone app」）：`https://apps.apple.com/us/app/id6840069551?utm_source=instagram_en&utm_medium=social&utm_campaign=profile`（米国のストアで配信してから貼る）

## ハッシュタグの方針
- Instagram は 2025年12月から **1投稿5個まで**（Social Media Today「Instagram Implements New Limits on Hashtag Use」2025-12-18、Business Today 2025-12-19）。
- 5個の内訳：固定1（`#aquariumstudio`）＋遊ぶ人向け1〜2＋生き物・水槽1〜2＋インディー・モバイル0〜1。
  - 遊ぶ人向け：`#cozygames` `#cozygaming` `#simulationgame` `#tycoongame`
  - 生き物・水槽：`#aquariumgame` `#marinebiology` `#sealife` `#fishkeeping`、生き物の回はその種の英名（`#clownfish` `#whaleshark` など）
  - インディー・モバイル：`#indiegame` `#mobilegame`
- `#gaming` `#ocean` `#fish` `#cute` のような大きすぎるタグは使わない（すぐ埋もれる）。投稿前に Instagram の検索で件数を見て、数万〜数十万件のものを選ぶ。
- 発見のされ方はタグよりキャプション本文と画面の文字が中心。1行目に「aquarium game」「clownfish」など探されそうな言葉を入れる。

## 文の決まり
- 1行目で内容を言い切る → 2〜3行の説明 → 「Free to play on web — link in bio」→ 問いかけ1つ → タグ5個。
- 絵文字は1投稿に1〜2個。誇張しない。生き物の話は図鑑の解説（`note`）と確かめた資料だけを元にする。
- 生き物の英名はゲームの英語版の名前と同じものを使う（ゲームとずれないように）。
- 動画は日本語の文字と声（ずんだもん）を外し、英語の文字に差し替えたものを使う（音は水の音と曲だけ）。

## 最初の投稿の案
### 1本目：リール「An empty tank, then three fish arrive」
日本語の最初のリール（`docs/sns/reel-01.md`）の絵をそのまま使い、画面の文字を英語に、声なしで書き出し直す（道具は `tools/reel/reel01.js`。動画は `docs/sns/reel-01-en/`、git 管理外）。

| 秒 | 画面の文字 |
|---|---|
| 0〜2 | Starting with an empty tank |
| 2〜4 | Three fish from Okinawa |
| 4〜8 | Ocellaris clownfish / Palette surgeonfish / Moorish idol（ゲームの英名に合わせる） |
| 8〜11 | Stack the rocks |
| 11〜13 | Give them a home |
| 13〜17 | Then the corals |
| 17〜20 | Build your own aquarium. Aquarium Studio |

キャプション：
```
An empty tank, then three fish arrive 🐠

Ocellaris clownfish, palette surgeonfish and a moorish idol.
Stack the rocks, add an anemone, plant the corals —
and the tank slowly comes to life.

Aquarium Studio is a 3D aquarium-building game.
Free to play on web — link in bio.

Which fish would you put in first?

#aquariumstudio #cozygames #aquariumgame #clownfish #indiegame
```

### 2本目：リール「Walk through the aquarium」
X 用に作った「館内を歩く紹介」（`docs/sns/x.md`、4:5・水の音つき）を英語の文字で書き出し直す。Instagram のリールは 9:16 なので、上下に余白を足すか 9:16 で撮り直す。
```
Take a walk through an aquarium I built in Aquarium Studio.

Tunnels, a mountain stream, the Amazon —
every tank and every creature placed by hand.

Free to play on web — link in bio.
What kind of tank should I build next?

#aquariumstudio #cozygaming #simulationgame #aquariumgame #mobilegame
```

### 3本目以降
日本語の「生き物の話」シリーズ（Day 1〜）の絵を英語の文字で出し直す。1日1本から始め、反応を見て増やす。

## 次にやること
- 英語版の本番公開を待つ（開発領域。Issue は多言語化の Issue）。
- 公開後、1本目の英語版の動画を書き出してユーザーに見せる → 手で投稿（予約の仕組みを広げるまで）。
