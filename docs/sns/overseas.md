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

## 動画を作る（2027-01-01 から。Day 18 以降の回）
1. 字幕なしの元を撮る：`tools/pr20/run.mjs` の `/rec/<id>` に `{"bare":true}`、または `node tools/reel/capture.mjs <回>.js <出力> --bare` → `D:/AquariumStudio_reels/master/<動画>.mp4`。**ほかの重い作業と同時に撮らない**（メモリが足りないと、途中で黙って止まる）。
2. 台本 `docs/sns/overseas-lines.txt` に、時刻・字幕・読みを6言語で書く（書き方はファイルの先頭）。時刻は日本語の動画と同じ。
3. `node tools/sns/overseasReel.mjs voice <動画>` で声が時間に収まるか → `sheet` で全言語の字幕を1枚に並べて目で確かめる → `build` で `voice/<言語>/` に書き出す（字幕＋Google Cloud TTS の声＋日本語の動画の環境音＋曲。1本約30秒）。
- リクエストの回のコメントは、名前を出さずに訳し、「日本語から翻訳」と添えたカードで出す。

### 未年（ひつじどし）の見せ方（2027年。次の干支の回でも同じ考え方で決める）
| 投稿先 | 見せ方 | 出す日 | 理由 |
|---|---|---|---|
| 英・西 | 干支に触れず「海にヒツジがいる」（leaf sheep / oveja de mar） | すぐ | 1月1日に干支の話はしない。2027年は Goat / Cabra と訳すほうが多く、羊とも合わない。leaf sheep は The Guardian の読者投票で2026年の「今年の無脊椎動物」になった名前 |
| タイ | 同じ（แกะทะเล） | すぐ | タイの未年（ปีมะแม）は山羊で、羊（แกะ）ではない |
| 韓国 | 「2027년은 양의 해」 | すぐ | 1月1日から「양의 해」と言う習慣がある（旧正月は2月7日） |
| 台湾・香港 | 「羊年快樂」 | すぐ | 羊年は旧正月（2月6日）からだが、ほかの言語と同時に出すとユーザーが決めた（2027-01-01） |

## 投稿を入れる（Claude）
1. 文面を `docs/sns/overseas-captions.json` に足す（必ず最後に。途中に入れると予約の番号がずれる）。元は投稿済みの日本語の文面。生き物の名前はゲームの訳（`src/i18n/<言語>/`）と同じにし、日本の地名は動画の字幕と同じ場所に合わせる。ハッシュタグは5個。
2. 表紙：同じ JSON の `cover`（秒・Day・題）を書き、`node tools/sns/overseasCover.mjs`（`D:/AquariumStudio_reels/cover/<言語>/`。見た目は日本語の `tools/reel/cover.py` と同じ。書き方は道具の先頭）。**リールの表紙は投稿したあと API では変えられない**ので、必ず先に作る。直すときは Instagram アプリの「…」→「編集」→「カバー」。
3. `node tools/sns/overseas.mjs --start <初日> --only <作った言語>`：動画を軽くした写し（`D:/AquariumStudio_reels/light/`。約半分の大きさ）と `docs/sns/posts/overseas.json` を作る（表紙が無ければ止まる。`posted: true` の行は残る）。1日1本、各地の朝 10:00（英語は米国東部、スペイン語はメキシコの冬の時刻）。
   日時を決めて出す動画は、文面に `at` を書いて `node tools/sns/overseas.mjs --dated`（→ `docs/sns/posts/overseas-dated.json`）。1日1本の順番には入らない。
4. `npm run sns:add -- docs/sns/posts/overseas.json --days 5 --check` → `--check` を外して入れる。続きは数日おきに同じ行で入れる（入っているものは変えない）。
- 素材の置き場は Supabase の無料プランで全部1GB。900MB を超える前に `sns:add` が止まる。投稿が済むと素材は消えて空く。 取り消した予約の素材は残る。`reel-19`〜`41`（約345MB）は動画が手元に見当たらないので、消す前に控えを取る。PR 動画20本の分は 2027-01-01 に消した。
- ウミウシモードの動画（`1220b`）には「無料」と書かない（有料の機能）。漁の2本は、ゲームに無い演出であることを書く。

## 次にやること
- ユーザー：台湾・香港の `0101_request-deep-sea`（`overseas-dated#45`・`#46`）を「SNS予約」で承認する。ほかの46件は 2027-01-01 に投稿済み。「まとめて承認」（アカウントを1つ選ぶと出る）は時刻がこれからの予約だけが対象なので、すぐ出したいときは全件を30分ほど先の同じ時刻にそろえる（過ぎた時刻だと1件ずつの承認になる）。投稿の時刻は、ユーザーの指定がなければ Claude が分けたり遅らせたりしない。
- 以前に作った残り19本（文面・表紙・動画とも出来ている）は、予約にまだ入れていない。入れるかはユーザーが決める。
