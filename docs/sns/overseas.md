# 海外の Instagram（言語ごとのアカウント）

投稿済みのリールの多言語版（声つき）を、言語ごとのアカウントに予約投稿する。仕組みは日本語と同じ（`docs/sns/auto-post.md`）：Claude が下書き → ユーザーが承認 → 時刻どおりに自動で投稿。
アカウントの作成・プロフィール・パスワード・鍵はユーザーが扱う。鍵はチャットにも git にも入れない。

## 対象の言語
- 英語・韓国語・台湾・香港・スペイン語・タイ語の6つ。アカウントは作成済み（2026-12-27、ユーザー）。
- 簡体字のアカウントは作らない（2026-12-27 ユーザーの決定）。ゲームの簡体字表示と動画（`voice/zh-CN/`）はそのまま残す。

## 使い始める手順（ユーザー）
順番を守る。1と2の前に3〜4をすると、いま動いている日本語の投稿が止まることがある（古い Function は、鍵にアカウントが複数あると選べない）。
1. **SQL**（2026-12-27 に本番へ入れた）：Supabase の SQL Editor で `supabase/sns.sql` を Run（入っている予約と鍵はそのまま残る）。
2. **Function を置き直す**（2026-12-27 に済み。日本語は接続済みのまま）：`npx supabase functions deploy sns-publish --no-verify-jwt --project-ref <プロジェクト>` → 管理者ツールの「SNS予約」→「確かめる」で日本語が接続済みのままか見る。
3. **アカウントを作る**（6言語とも作成済み。プロアカウントで公開になっているかを確かめる）：Instagram アプリ → プロフィール → 上のユーザー名 →「アカウントを追加」→ 新しいアカウント。下の表のユーザー名・表示名・自己紹介・リンクを貼る。アイコンは `docs/sns/headers/profile_icon_1024.png`。「プロアカウントに切り替える」（カテゴリはゲーム）、公開のまま、2段階認証をオン。
4. **鍵を作る**（2026-12-27 に済み。7アカウントとも Meta のアプリに追加済み）：developers.facebook.com → 日本語で使っているアプリ → ユースケース「Instagram API」→「API setup with Unified login」→「アクセストークンを生成」の表で、言語ごとの行の「トークンを生成」を押す。**1回に選べるのは1アカウントだけ**（2026-12-27 にユーザーが確認）。権限は `instagram_basic`・`instagram_content_publish`・`instagram_manage_comments`、期限は「なし」。
   - この表の鍵は1アカウント専用（2026-12-27 に韓国語の鍵で `me/assigned_instagram_accounts` を引き、韓国語だけ出た）。**鍵は言語ごとに分ける**：Supabase の Secrets に `IG_ACCESS_TOKEN_EN`・`_KO`・`_ZH_TW`・`_ZH_HK`・`_ES`・`_TH` を足す。日本語の `IG_ACCESS_TOKEN` は触らない。
5. **ユーザー名を入れる**（2026-12-27 に済み。6つとも接続済み）：管理者ツールの「SNS予約」→「海外のアカウント」に入れて保存 →「確かめる」で「接続済み」と出れば完了。
6. **テスト**（2026-12-27 に6言語とも投稿できた）：1つの言語で1件だけ承認し、時刻どおりに出るかを見てから残りを承認する。

アプリの審査は、自分のアカウントだけに投稿するなら要らない（公式の Instagram Platform「Overview」）。ビジネスポートフォリオに入れられるアカウント数の上限と、アプリに同時にログインできる数（5個という記事が多い）は、公式の記載を確かめられていない。

## プロフィール
ユーザー名は候補（空きは Instagram で確かめる）。違う名前にしてもよい（手順5で入れた名前が使われる）。

### 英語（`en`）
- ユーザー名：`aquariumstudio.en`　表示名：`Aquarium Studio | Aquarium Game`
- 自己紹介：
```
Build your own 3D aquarium 🐠
Real sea creatures to collect, made by a fisheries-science grad student.
Free to play on the web ↓
```
- リンク：`https://yoshi-ochi.github.io/AquariumStudio/?lang=en&utm_source=instagram_en&utm_medium=social&utm_campaign=profile`
- App Store：`https://apps.apple.com/us/app/id6840069551?utm_source=instagram_en&utm_medium=social&utm_campaign=profile`

### 韓国語（`ko`）
- ユーザー名：`aquariumstudio.ko`　表示名：`Aquarium Studio | 수족관 만들기 게임`
- 自己紹介：
```
나만의 3D 수족관을 만들어 보세요 🐠
수산 계열 대학원생이 만드는 수족관 게임 공식 계정.
웹에서 무료로 플레이 ↓
```
- リンク：`https://yoshi-ochi.github.io/AquariumStudio/?lang=ko&utm_source=instagram_ko&utm_medium=social&utm_campaign=profile`
- App Store：`https://apps.apple.com/kr/app/id6840069551?utm_source=instagram_ko&utm_medium=social&utm_campaign=profile`

### 台湾（`zh-TW`）
- ユーザー名：`aquariumstudio.tw`　表示名：`Aquarium Studio｜水族館建造遊戲`
- 自己紹介：
```
打造屬於你的 3D 水族館 🐠
水產相關研究所的研究生製作，遊戲官方帳號。
網頁版免費玩 ↓
```
- リンク：`https://yoshi-ochi.github.io/AquariumStudio/?lang=zh-TW&utm_source=instagram_tw&utm_medium=social&utm_campaign=profile`
- App Store：`https://apps.apple.com/tw/app/id6840069551?utm_source=instagram_tw&utm_medium=social&utm_campaign=profile`

### 香港（`zh-HK`）
- ユーザー名：`aquariumstudio.hk`　表示名：`Aquarium Studio｜水族館建造遊戲`
- 自己紹介：
```
打造屬於你的 3D 水族館 🐠
水產相關學科的研究生製作，遊戲官方帳號。
網頁版免費玩 ↓
```
- リンク：`https://yoshi-ochi.github.io/AquariumStudio/?lang=zh-HK&utm_source=instagram_hk&utm_medium=social&utm_campaign=profile`
- App Store：`https://apps.apple.com/hk/app/id6840069551?utm_source=instagram_hk&utm_medium=social&utm_campaign=profile`

### スペイン語（`es`）
- ユーザー名：`aquariumstudio.es`　表示名：`Aquarium Studio | Juego de acuarios`
- 自己紹介：
```
Construye tu propio acuario en 3D 🐠
Cuenta oficial del juego, hecho desde un posgrado en ciencias pesqueras.
Gratis en la web ↓
```
- リンク：`https://yoshi-ochi.github.io/AquariumStudio/?lang=es&utm_source=instagram_es&utm_medium=social&utm_campaign=profile`
- App Store：`https://apps.apple.com/mx/app/id6840069551?utm_source=instagram_es&utm_medium=social&utm_campaign=profile`

### タイ語（`th`）
- ユーザー名：`aquariumstudio.th`　表示名：`Aquarium Studio | เกมสร้างอควาเรียม`
- 自己紹介：
```
สร้างอควาเรียม 3 มิติของคุณเอง 🐠
เกมโดยนักศึกษาบัณฑิตศึกษาด้านประมง
เล่นฟรีบนเว็บ ↓
```
- リンク：`https://yoshi-ochi.github.io/AquariumStudio/?lang=th&utm_source=instagram_th&utm_medium=social&utm_campaign=profile`
- App Store：`https://apps.apple.com/th/app/id6840069551?utm_source=instagram_th&utm_medium=social&utm_campaign=profile`

## 投稿を入れる（Claude）
1. 文面を `docs/sns/overseas-captions.json` に足す（必ず最後に。途中に入れると予約の番号がずれる）。元は投稿済みの日本語の文面。生き物の名前はゲームの訳（`src/i18n/<言語>/`）と同じにし、日本の地名は動画の字幕と同じ場所に合わせる。ハッシュタグは5個。
2. 表紙：同じ JSON の `cover`（秒・Day・題）を書き、`node tools/sns/overseasCover.mjs`（`D:/AquariumStudio_reels/cover/<言語>/`。見た目は日本語の `tools/reel/cover.py` と同じ。書き方は道具の先頭）。**リールの表紙は投稿したあと API では変えられない**ので、必ず先に作る。直すときは Instagram アプリの「…」→「編集」→「カバー」。
3. `node tools/sns/overseas.mjs --start <初日> --only <作った言語>`：動画を軽くした写し（`D:/AquariumStudio_reels/light/`。約半分の大きさ）と `docs/sns/posts/overseas.json` を作る（表紙が無ければ止まる。`posted: true` の行は残る）。1日1本、各地の 19:00（英語は米国東部、スペイン語はメキシコの冬の時刻）。
4. `npm run sns:add -- docs/sns/posts/overseas.json --days 5 --check` → `--check` を外して入れる。続きは数日おきに同じ行で入れる（入っているものは変えない）。
- 素材の置き場は Supabase の無料プランで全部1GB。2026-12-27 の時点で、日本語の下書き66件だけで約786MB 使っている。6言語の1日分は約40MB なので、900MB を超える前に `sns:add` が止まる。投稿が済むと素材は消えて空く。
- ウミウシモードの動画（`1220b`）には「無料」と書かない（有料の機能）。漁の2本は、ゲームに無い演出であることを書く。

## 次にやること
- ユーザー：表紙の無い1本目（6件）を Instagram で削除してから、出し直しの6件（`docs/sns/posts/overseas-1205-again.json`）と12件の下書きを承認する。残り19本の文面と表紙を見る。
- Claude：確認がもらえたら、残り19本を予約に入れる（置き場を空けてから、数日分ずつ）。
