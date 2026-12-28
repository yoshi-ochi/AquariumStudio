# iPhone アプリ版とApp内課金の手順

コード側（Capacitor・RevenueCat・付与のサーバー処理）は入っています。
ここに書いたのは、アカウントや外部サービスの設定など、手作業が必要なところです。

## 0. 必要なもの
- Apple Developer Program（年 $99）
- Mac と Xcode（ビルドと App Store への提出に必要。Windows ではビルドできない）。Mac が無ければ Codemagic などのクラウドビルド
- RevenueCat のアカウント（無料枠あり）

## 1. Supabase（付与のしくみ）
1. SQL Editor で `supabase/iap.sql` を実行する
   - `wallet.sql`・`gacha.sql` で作ったテーブルの読み取り権限もここで付く（付けないと、ログインした人が自分の有償ダイヤを読めない）
2. Edge Functions → 新しい関数 `revenuecat` を作り、`supabase/functions/revenuecat/index.ts` を貼り付けて Deploy する
   - 「Verify JWT」はオフにする
3. Edge Functions → Secrets に `REVENUECAT_WEBHOOK_AUTH` を追加する
   - 中身は長いランダムな文字列。手順3の RevenueCat の設定と同じ値にする

## 2. App Store Connect（商品）
1. アプリを登録する。バンドルIDは `capacitor.config.json` の `appId`（`com.aquariumstudio.akusuta`）。変えるときは両方を変える
2. App内課金の商品を作る。IDは `src/management/walletData.js` の `STORE_IDS` と同じにする

| 商品ID | 種類 | 値段 |
|---|---|---|
| aquastu.dia300 | 消耗型 | ¥160 |
| aquastu.dia900 | 消耗型 | ¥480 |
| aquastu.dia1900 | 消耗型 | ¥980 |
| aquastu.dia3200 | 消耗型 | ¥1,600 |
| aquastu.dia6200 | 消耗型 | ¥3,000 |
| aquastu.dia10500 | 消耗型 | ¥4,900 |
| aquastu.dia22000 | 消耗型 | ¥10,000 |
| aquastu.pass.30days | 非更新サブスクリプション（期限はゲームのサーバーで管理） | ¥720 |
| aquastu.unlock.team1 | 非消耗型 | ¥480 |
| aquastu.unlock.team2 | 非消耗型 | ¥480 |
| aquastu.unlock.bigwood | 非消耗型 | ¥480 |
| aquastu.unlock.slugstage | 非消耗型（ウミウシ館） | ¥480 |

※ `aquastu.pass30`（消耗型）は、期間で切れる商品は非更新サブスクリプションにするため使わない。`aquastu.team1`・`aquastu.team2`・`aquastu.bigwood` は最初に消耗型で作ってしまったので使わない（App Store の商品IDは種類を変えられず、消しても同じIDを作り直せない）。送信前なら App Store Connect で削除しておく

3. 有料アプリ契約・銀行口座・税務情報を済ませる（これが無いと課金をテストできない）

## 3. RevenueCat
1. プロジェクトを作り、App Store のアプリをつなぐ（App Store Connect の「App内課金の共有シークレット」または In-App Purchase Key）
2. Products に手順2の商品IDを全部登録する。消耗型の残高はこのゲームのサーバーで管理するので、Entitlements と Offerings は無くてよい
3. API keys の Apple 用の公開キー（`appl_` で始まる）を `.env.local` の `VITE_REVENUECAT_IOS_KEY` に入れる
4. Integrations → Webhooks
   - URL：`https://<プロジェクト>.supabase.co/functions/v1/revenuecat`
   - Authorization header：手順1の `REVENUECAT_WEBHOOK_AUTH` と同じ値
   - 「Send test event」を押し、200 が返ることを確かめる（テストは何も付与しない）

## 4a. Windows だけの場合：Codemagic でビルドして TestFlight で試す
Mac が無くても、クラウドの Mac（Codemagic）でビルドし、iPhone の TestFlight アプリから入れて試せる。設定は `codemagic.yaml`。
Apple Developer Program の登録が「保留中」の間はできない（App Store Connect に入れるようになってから）。

1. **アプリの ID を登録**：developer.apple.com → Certificates, Identifiers & Profiles → Identifiers → ＋ → App IDs
   - Bundle ID は `com.aquariumstudio.akusuta`（Explicit）。Capabilities の「In-App Purchase」はオンのまま
2. **App Store Connect にアプリを作る**：マイApp → ＋ → 新規App（プラットフォーム iOS・言語 日本語・Bundle ID は手順1のもの）
   - できたアプリの「App情報」にある **Apple ID（数字）** を控える → 手順4の `APP_STORE_APPLE_ID`
3. **App Store Connect の API キーを作る**：ユーザとアクセス → 統合 → App Store Connect API → チームキー → ＋
   - アクセスは「App Manager」。作ったら **Issuer ID・キーID** を控え、**.p8 ファイル** をダウンロード（1回しかダウンロードできない）
4. **Codemagic**（codemagic.io）に GitHub でサインアップし、このリポジトリ（AquariumStudio）を追加する
   - Team settings → Team integrations → Developer Portal → Manage keys → Add key
     - 名前は **`aquastu_asc`**（codemagic.yaml と同じ）。手順3の Issuer ID・キーID・.p8 を入れる
   - アプリの Environment variables に、グループ名 **`app_env`** で次を追加（Secure にチェック）
     - `VITE_SUPABASE_URL`・`VITE_SUPABASE_ANON_KEY`（`.env.local` と同じ値）
     - `VITE_REVENUECAT_IOS_KEY`（手順3の RevenueCat の Apple 用公開キー。`appl_` で始まる。空や別のキーだとビルドの最初の段「App内課金のキーを確かめる」で止まる）
     - `APP_STORE_APPLE_ID`（手順2の数字）
5. Codemagic で **Start new build** → ブランチ main・ワークフロー「iOS TestFlight」
   - 署名には Codemagic の Code signing identities に保存したプロファイル `akusuta_appstore` を使う。App ID の機能（Sign In with Apple など）を変えたら、Apple Developer でプロファイルを Edit → Save で作り直し、Codemagic の分も差し替える（`docs/social-login.md`）
   - 15〜25分ほどで TestFlight に届く（Apple の処理にさらに数分〜数十分）
6. **TestFlight で試す**：App Store Connect → アプリ → TestFlight → 内部テスト → グループを作って自分を追加
   - iPhone に「TestFlight」アプリを入れ、届いた招待から「アクスタ」を入れる
   - 課金は TestFlight のアプリでそのまま試せる（TestFlight のアプリは常に Sandbox で動き、自分の Apple アカウントで買っても請求されない）
   - 非消耗型（調査隊・大型流木・ウミウシ館）は一度買うと同じアカウントでは買い直せない。2回目からは「購入を復元」で確かめる
   - 購入履歴を消すなどの Sandbox の操作は、設定 →「デベロッパ」の Sandbox アカウントで行う（デベロッパモードが要る）

無料枠は月500分ほど（1回のビルドで約20分）。ビルドが失敗したら、Codemagic のログ（または artifacts の xcodebuild のログ）を見せてもらえれば直します。

## 4. ビルドと実機での確認（Mac がある場合）
```
npm install
npm run app:build      # dist-app を作り、ios/ へコピーする
npm run app:ios        # Xcode が開く
```
1. Xcode で Signing の Team を選び、実機かシミュレーターで起動する
2. App Store Connect の Sandbox テスターで購入を試す
   - ダイヤを買うと、数秒後に有償ダイヤが増える（Webhook → Supabase）
   - 「購入を復元」で、調査隊・大型流木が戻る
3. Supabase の `iap_events` テーブルに、受け取った知らせが記録される

## アプリ版での違い（コードで対応済み）
- ログインはメールとパスワード・Apple（標準のシート）・Google（アプリ内 Safari から URL スキームで戻る）。Google を出すので Sign in with Apple も出す（審査ガイドライン 4.8）。設定は `docs/social-login.md`
- アカウント削除では、Apple の連携も取り消す（Edge Function `apple-auth`）
- 登録確認・パスワード再設定のメールのリンクは公開版のページへ戻る。確認が済んだらアプリでログインする
- ショップは App Store の値段を表示し、「購入を復元」ボタンを出す
- 付与はすべてサーバー（RevenueCat の Webhook）で行う。端末の改造で有償ダイヤを増やすことはできない

## 5. 審査に出す（デモアカウントと審査メモ）
ログインしないと遊べないアプリなので、審査の人が入れるアカウントを渡す（審査ガイドライン 2.1）。
スクリーンショット・説明文・キーワード・App内課金の表示名と審査用画像は `docs/appstore-listing.md`（画像は `store/appstore/`）。

ゲスト（ログインせずに始める）の新規は 2026-12 に廃止した。ガイドライン 5.1.1(v) は、アカウントが重要な機能でないアプリにログインなしで使えることを求めるので、審査メモでアカウントを使う機能を説明する。

### ログインの設定（ユーザーの作業）
- Supabase → Authentication → Sign In / Providers → **Allow anonymous sign-ins** はオフのまま（2026-12-26 にオフにした）
- 「Manual linking」はオンのまま（前からのゲストが Apple・Google を登録するのに使う）

### デモアカウントを作る（ユーザーの作業）
1. 公開版（https://yoshi-ochi.github.io/AquariumStudio/）で「新規登録」する。メールアドレスは自分で受け取れるもの（Gmail なら `自分の名前+review@gmail.com` の形でも届く）
2. 届いた確認メールのリンクを開き、ログインできることを確かめる
3. チュートリアルを最後まで進め、水槽を2〜3基置いておく（入ってすぐ中身が見えるように）
4. App Store Connect → アプリ → 配信 → 「App Reviewに関する情報」
   - 「サインインが必要です」にチェックし、ユーザ名（メールアドレス）とパスワードを入れる
   - パスワードはこの欄にだけ入れる（チャット・資料・リポジトリには書かない）
   - 連絡先情報（名前・電話番号・メールアドレス）も入れる
5. 審査のたびに、提出の前にこのアカウントでログインできることを確かめる（審査の人がアカウント削除を試して消えていることがある）

### 審査メモ（「メモ」の欄に貼る。英語）
```
Aquarium Studio ("Akusuta") is a 3D aquarium building and management game.

SIGN-IN
- An account is required because the game is built around account-based features: friends and visiting their aquariums, alliances with joint surveys, rankings, and cloud saves shared between the iPhone app and the web version.
- Players can sign in with an email address, Sign in with Apple, or Google.
- Please use the demo account in the Sign-In Information above (email and password, no two-factor authentication).

IN-APP PURCHASES
- Tap the diamond counter at the top of the screen to open the shop.
- "ダイヤ" (Diamonds) tab: consumable diamond packs under "ダイヤを買う". "購入を復元" (Restore Purchases) is at the end of the pack list.
- "アイテム" (Items) tab: "館長パス" (Director Pass, 30 days, non-renewing subscription; the expiry date is managed by our server and shown in the shop), "調査隊の永久解放" (extra survey team, permanent), "大型流木セット" (large driftwood set) and "ウミウシ館" (Sea Slug Hall, permanent).
- Purchases are granted by our server a few seconds after the payment completes.

RANDOM ITEMS (GACHA)
- Tap the egg button ("ガチャ") in the side buttons of the main screen, then tap one of the machines in the list.
- Tap "詳細（出る確率）" on each machine's page to see the odds of every item before purchasing.

USER-GENERATED CONTENT (BEST SHOT, new in 1.2.2)
- Tap the walking-person icon ("館内を歩く") at the top left of the main screen, then the camera icon ("撮影"), to record a 5-second in-game video. Players can post one video per day. Only in-game footage recorded by the app can be posted; there is no camera, photo library, caption or comment.
- Posts are listed in Event > "ベストショット". Players must agree to the posting rules before their first post.
- Report: open a post, tap the menu button and choose "この投稿を通報". A post reported by 3 players is hidden automatically, and we review every report within 24 hours and remove violating posts and users.
- Block: the same menu has "この人をブロック". Blocked players can be managed in "ユーザー設定".
- Contact information is shown in the posting rules and the privacy policy.

NOTIFICATIONS (new in 1.2.2)
- Local notifications only (breeding care, babies grown, long construction finished, offline income full). No push server is used. They are optional and can be turned off in the settings.

LOCATION (AQUARIUM STAMPS)
- Map > "スタンプ": players who actually visit one of 37 real aquariums in Japan can press "現在地でスタンプを押す" to get a stamp.
- Location is requested only when this button is tapped, used once on the device to check whether the player is at an aquarium, and the coordinates are never sent or stored. Only the aquarium and the date are saved.
- Outside an aquarium the app shows the nearest aquarium and its distance. The feature is optional and the rest of the game works without location permission.

ACCOUNT DELETION
- Tap the profile icon at the top left to open the menu, then "ユーザー設定" > "名前・ログイン方法・削除". Scroll to "アカウント削除", type "削除" in the box, and tap "アカウントを削除".
- The privacy policy can be opened from the login screen and from the bottom of "ユーザー設定".
- Please do not delete the demo account. To test deletion, create a new account in the app.
```

### 出す前の点検（2026-12-04 にコードで確かめた結果）
- アプリの中からアカウントを消せる：あり（`src/ui/accountView.js` の「アカウント削除」）
- ガチャの提供割合を買う前に見られる：あり（`src/ui/gachaView.js` の「詳細（出る確率）」。どのガチャにもある）
- Google を出すなら Sign in with Apple も出す：両方出る（`src/ui/loginGate.js`。Supabase で両方を有効にしておく）
- 削除で Sign in with Apple の連携を取り消す：あり（`src/online/socialAuth.js` の `revokeApple`）
- 「購入を復元」：あり（`src/ui/storeView.js`）
- アプリ内から外部の課金へ誘導しない：誘導なし（App Store のアプリ版への案内は Web 版にだけ出る）

- ログインなしで遊べる：なし（2026-12 に廃止）。指摘される可能性があり、そのときはアカウントを使う機能を説明するか、ゲストを戻す（5.1.1(v)）
- 期間で切れる商品は非更新サブスクリプション：館長パスは `aquastu.pass.30days`（非更新サブスクリプション）。ショップに「自動更新はありません」と期限を出す

## 6. アップデートを出す（2回目以降）
審査を通す版（ネイティブを変えたとき・新しい機能や大きな変更）の出し方。遊びの調整・不具合の修正・画面の改善だけなら、手順7のライブアップデートで main へのマージだけで届く。

### タグで出す（`codemagic.yaml` の `ios-release`）
1. `ios/App/App.xcodeproj/project.pbxproj` の `MARKETING_VERSION`（2か所）を上げる。公開済みの版と同じだと送信で失敗する。プラグインや Info.plist なども変えたなら `npm run ota:native` も実行する
2. `release_notes.json`（ルート）の `ja` の `text` に「このバージョンの新機能」を書く（TestFlight の「テスト内容」にも同じ文が入る。`<` `>` は使えない。「★」なども避ける）
3. main に入れたら、そのコミットに `v<版>` のタグを付けて push する（例：`git tag v1.2.0 origin/main` → `git push origin v1.2.0`）。タグと `MARKETING_VERSION` が違うとビルドの最初で止まる
4. Codemagic が TestFlight へ送り、そのまま審査に提出する（`submit_to_app_store`）。通ったら自動で公開される（`release_type: AFTER_APPROVAL`）。審査中の版には OTA を配らないよう、GitHub の Variables の `OTA_HOLD_NATIVE` にその版（例 `1.2.0`）を入れる。公開されたら消し、`gh workflow run deploy.yml --ref main` で配信をやり直す（消すだけでは、次のマージまで届かない）
- 最初に使う前に（ユーザーの作業）：Codemagic のアプリ設定 → Webhooks で、このリポジトリの Webhook を有効にする（タグの push を受けるため）。API キーは App Manager で足りる
- 先に App Store Connect に同じ番号の版を作っておく（`asc versions create --app 6840069551 --version <版> --copy-metadata-from <前の版> --release-type AFTER_APPROVAL`。版が無いときに Codemagic が作るかは未確認）。デモアカウントと審査メモは前の版から引き継がれる（1.2.0 で確認）。「このバージョンの新機能」は前の版の文が入ることがあるので、`release_notes.json` の文に直す。英語の「新機能」は `release_notes.json` に無いので、`asc localizations update --locale en-US --whats-new` で版ごとに入れる
- 外部テストの審査（`submit_to_testflight`）は使わない。テスト情報（フィードバック用のメール・連絡先）が未入力だと失敗し、審査への提出まで止まる（1.2.0 で起きた）。内部テストはアップロードだけで届く
- 提出まで進まなかったときは、Codemagic のビルドの「App Store Connect」の後処理のログを見て、下の「手で出す」の手順3で出す。新しい App内課金は自動では提出に足されないので、あるときも手で出す

### 手で出す（これまでの方法）
1. `MARKETING_VERSION` を上げて main に入れ、App Store Connect に同じ番号の版を作る（ユーザーの作業）
2. Codemagic で main を `ios-testflight` でビルド（`codemagic` スキル）→ TestFlight で確かめる
3. `asc` で、版にビルドを付ける → 「このバージョンの新機能」を入れる → `asc validate` → `asc review submit`。デモアカウントと審査メモは前の版から引き継がれる。新しい App内課金があれば提出に足す
4. 公開は手動（releaseType MANUAL）。審査に通ったら `asc versions release --version-id … --confirm`

## 7. ライブアップデート（OTA。審査なしで Web の部分を替える）
アプリの中身（`dist-app`）だけを、main へのマージで届ける。プラグインは `@capawesome/capacitor-live-update`（MIT）を、クラウドを使わず GitHub Pages から配る形で使う（`src/app/liveUpdate.js`）。

### 何を OTA で出し、何を審査に出すか
- OTA で出してよい：遊びの調整（数値・確率の表示を含む）、不具合の修正、画面の見た目や文言の改善、生き物や内装の追加（新種はもともと `content/` から届く）
- 審査を通す：新しい機能や遊び方の追加、アプリの目的が変わる変更、課金（商品・値段の出し方・購入の流れ）、ログイン、集めるデータの変更（`PrivacyInfo.xcprivacy` と申告）、プラグイン・Info.plist・権限の追加
- 根拠：利用許諾契約 3.3.1(B)（アプリの主な目的を変えない、解釈されるコードのダウンロードは可）、審査ガイドライン 2.5.2・2.5.19（隠し機能や、審査で見せていない機能を後から出すことの禁止）。画面に「更新」「ダウンロード」とは出さない（起動の画面で「データを読み込み中…」とだけ出す）

### 仕組み
- main へのマージで `deploy.yml` が `npx vite build --mode app` → `tools/ota/pack.mjs` で `/AquariumStudio/ota/<版>.zip` と `latest.json`（版・URL・SHA-256・`minNativeVersion`・`hold`）を置く
- アプリは起動直後に `ready()`（20 秒以内に来なければプラグインが同梱の版へ戻す）。続けて、起動の画面で `latest.json` を見て、新しく（コミットの時刻で比べる）、端末の版が `minNativeVersion` 以上で、`hold` に入っていなければ zip を取り、SHA-256 を確かめてその場で切り替える（読み込み直す）
- 待つ上限（`liveUpdateRules.js` の `launchWait`）：確かめるのは3秒、取るのは20秒まで（5秒たって20秒で終わりそうにない速さなら待たない）。超えたら今の版で始め、取り終えたら次の起動の版にする。遊んでいる間に出た版も、裏で取って次の起動で切り替える（途中では切り替えない）。同じ版への起動時の切り替えは1回だけ
- 壊れた版：時間切れで戻された版・3回続けて準備まで届かなかった版・起動に失敗した版は、同梱の版に戻して二度と取らない。App Store から新しいアプリを入れると、Capacitor が同梱の版に戻す
- 最初の起動は必ず同梱の版。電波が無くても同梱の版か前に取った版で遊べる
- 差分：下の「差分」
- ネイティブの部分（プラグイン・`capacitor.config.json`・Info.plist・権限・プライバシーマニフェスト）の指紋を `tools/ota/native.json` に記録している。変えたら `MARKETING_VERSION` を上げて `npm run ota:native` を実行する（`minNativeVersion` がその版になり、古いアプリには配らない）。忘れると CI は OTA を出さない（Web版の公開は続く）

### 差分（変わったファイルだけ取る）
- アプリ用ビルドは、全ファイルの SHA-256 の一覧 `capawesome-live-update-manifest.json` を必ず持つ（`tools/ota/manifest.mjs`）。アプリは動いている版の一覧と新しい一覧を比べ、同じ中身はプラグインが手元から写し、違うものだけを取る。一覧が無い版（1.2.2 の同梱の版）・250ファイルより多い・zip の7割以上・取るのに失敗、のどれかなら zip を丸ごと取る（`liveUpdateRules.js` の `diffPlan`）
- プラグインは `<URL>?href=<ファイル>` の形で取りに来る。GitHub Pages は読めないので、Worker（`worker/src/ota.js`）が `ota/files/<版>/` のファイルを中継する。文字のファイルは圧縮済みで置き、`X-Checksum` で中身を確かめさせる。Pages には最新の版しか無いので、取っている途中で次のマージが公開されると失敗し、次の起動で取り直す
- 始める順：`npm run share:deploy` で Worker を公開 → GitHub の Variables の `OTA_FILES_BASE` に Worker の URL（`SHARE_BASE` と同じ）→ 次のマージから効く。やめるときは `OTA_FILES_BASE` を消して配信をやり直す
- Worker の無料枠は1日10万回（共有・ベストショットと合算）。更新1回で1台あたり「変わったファイルの数＋1〜2回」使う

### 設定（ユーザーの作業・最初に1回）
- GitHub → Settings → Secrets and variables → Actions → Variables に `REVENUECAT_IOS_KEY`（RevenueCat の Apple 用公開キー。Codemagic の `app_env` と同じ値）と `SHARE_BASE`（`codemagic.yaml` の `VITE_SHARE_BASE` と同じ値）。どちらかが無いと OTA を出さない
- 止めたいとき：Variables の `OTA_PAUSED` を `1`（次のマージから `latest.json` を置かない。取った版はそのまま）。審査中の版を外すとき：`OTA_HOLD_NATIVE` に版（カンマ区切り）
- 戻したいとき：main で元に戻すコミットを入れてマージする（新しい版として配られる）

### TestFlight で確かめる（1.2.0 のビルドで1回）
1. TestFlight で 1.2.0 を入れて開く。起動画面の右上が「Ver. 1.2.0」
2. 何か小さな変更を main にマージし、Actions の「Deploy to GitHub Pages」が終わるのを待つ（`https://yoshi-ochi.github.io/AquariumStudio/ota/latest.json` が新しい `id` になる）
3. アプリを上にスワイプして閉じてから開き直す → 起動の画面で「データを読み込み中…」と出たあと、最初から読み込み直して、右上が「Ver. 1.2.0 (<コミットの短い ID>)」になり、変更が入っている
4. 機内モードにして閉じて開き直す → 同じ版で遊べる
5. 課金（ダイヤの購入・「購入を復元」）とログインが、OTA の版でも通る
6. （できれば）TestFlight で次のビルドを入れると、OTA の版が外れて右上が同梱の版（`(…)` なし）に戻る（ビルド番号が変わるため）

## まだのこと
- プライバシーの申告（App Store Connect の「Appのプライバシー」）。`ios/App/App/PrivacyInfo.xcprivacy` と同じ内容にする
  - 追跡：しない
  - 連絡先情報 → メールアドレス／ID → ユーザID／ユーザコンテンツ → ゲームプレイコンテンツ／購入 → 購入履歴／位置情報 → 正確な位置情報・おおよその位置情報（水族館スタンプ）／使用状況データ → 製品の操作（ログインの記録）
  - どれも「ユーザに関連付けられる」。用途は「アプリの機能」、製品の操作だけ「アナリティクス」。購入履歴は RevenueCat の案内に従い「アナリティクス」も選ぶ
  - 1.2.2（ベストショット）からは、ユーザコンテンツ → 写真またはビデオ（投稿した動画・写真）・そのほかのユーザコンテンツ（いいね・通報・ブロック）も足す。「ユーザに関連付けられる」、用途は「アプリの機能」。`PrivacyInfo.xcprivacy` も同じ版で変える
  - Google・Apple から受け取る名前とプロフィール画像はサーバーに残さない（`supabase/strip_profile.sql`）ので申告しない
  - 位置情報：緯度・経度は端末の中で判定に使うだけで送らないが、来館した館と日付がセーブデータで送られ、施設の座標から居場所が分かるので、正確・おおよその両方を申告する（安全側）。利用目的の文は `Info.plist` の `NSLocationWhenInUseUsageDescription`（端末の言語で出す文は `ja.lproj`／`en.lproj` の `InfoPlist.strings`。変えるときは3つそろえる）
- 審査用のデモアカウントを作り、審査メモを貼る（手順5。ユーザーの作業）
- App Store の URL は `src/online/appLinks.js` の `APP_STORE_URL`（設定済み：id6840069551）
- プライバシーポリシーの URL を App Store Connect に入れる：「アプリのプライバシー」の「プライバシーポリシー」の「編集」→ `https://yoshi-ochi.github.io/AquariumStudio/privacy.html`（購入履歴・RevenueCat・アカウント削除の記載は #123 で足した）
