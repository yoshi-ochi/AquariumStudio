# アプリ化（iOS）

最終更新：2026-11-29

## いまの状態
- コード側は入っている：Capacitor 8（`capacitor.config.json`、appId `com.aquariumstudio.akusuta`）、RevenueCat の購入（`src/online/purchases.js`）、付与のサーバー処理（`supabase/iap.sql`、`supabase/functions/revenuecat`）。
- Windows だけでビルドできるよう、Codemagic の設定（`codemagic.yaml`、ワークフロー「iOS TestFlight」）がある。
- アイコンは専用の絵（1024px）が入っている。起動画面は、アプリの最初の画面（`#splash`）と同じ紺のグラデーション（`tools/ios-splash.mjs` で生成、画面いっぱいに引き伸ばす）。WebView の地の色も同じ紺（`capacitor.config.json` の `backgroundColor`）。実機ではまだ確かめていない。
- プライバシーマニフェスト（`ios/App/App/PrivacyInfo.xcprivacy`）がある。申告は、追跡なし／集めるデータ＝メールアドレス・ユーザーID（表示名・フレンドコード）・ゲームの進行・購入履歴（どれも本人にひも付く・用途はアプリの機能）／UserDefaults（CA92.1）。Codemagic のビルドではまだ確かめていない。
- 描画（WebGL）が切られたときは読み込み直して復帰する（`src/core/contextGuard.js`）。読み込み直してすぐまた切られたら、2回目で画質を「省エネ」に下げ、3回目は知らせを出して止まる。画質は メニュー → 画質 で 標準／省エネ を選べる（`src/core/quality.js`。省エネ＝ピクセル比 1・影 1.5 秒ごと・30 コマ/秒）。ブラウザでは確かめた。実機は未確認。
- 外部サービス（2026-11-29 時点）：Apple Developer Program は加入済み。有料アプリ契約は銀行口座の処理と納税フォームの提出待ちで、有効になるまで課金は Sandbox でも試せない。App Store Connect のアプリ登録・RevenueCat・Codemagic の連携は済みで、TestFlight へのビルドは通っている。
- ビルド時間の節約のため、課金の設定が済むまで Codemagic は回さない（ユーザーの方針）。それまでの変更は、次のビルドでまとめて実機で確かめる。

## 次にやること（`docs/iphone-release.md` の「まだのこと」）
- 次の Codemagic のビルドでまとめて確かめる：手で編集した所（`PrivacyInfo.xcprivacy` の登録、`LaunchScreen.storyboard`）が通るか／起動から最初の画面まで白く光らずにつながるか／裏に回して戻ったときに描画が戻るか／「省エネ」で発熱が減るか
- プライバシーの申告（App Store Connect の「Appのプライバシー」。マニフェストと同じ内容にする）
- 審査用のデモアカウントを作り、審査メモを貼る（ユーザーの作業。手順と英語の下書きは `docs/iphone-release.md` の手順5）
- 審査で指摘されるかもしれない点を決める（`docs/iphone-release.md` の手順5）：ログインの必須（5.1.1(v)）、館長パスが消耗型、プライバシーポリシーの不足（Issue #123）
- TestFlight での実機確認（課金は Sandbox テスター。有料アプリ契約が有効になってから）

## 決まりごと
- 有償ダイヤは端末で増やさない。付与は必ずサーバー（RevenueCat Webhook → Edge Function → `iap_apply`）。
- 商品 ID は `src/management/walletData.js` の `STORE_IDS` と App Store Connect で同じにする。App Store の商品 ID は種類を変えられず、消しても作り直せない。
- アプリ版のログインはメールとパスワードだけ（外部ログインを出さないので Sign in with Apple の義務がかからない）。
- 共有の閲覧ページ（`share.html`）はアプリに入れない（`vite.config.js` の `--mode app`）。
- Mac が無いので、ビルドの失敗は Codemagic のログを見て直す。鍵や証明書の値はチャットに書かない。
- Xcode に入れるファイルを足すときは `ios/App/App.xcodeproj/project.pbxproj` を手で編集する（`cap sync` はこのファイルを書き換えない）。
- `src/style.css` の `#splash` の背景を変えたら、`tools/ios-splash.mjs` の色を合わせて `npm run app:splash` を実行し、`LaunchScreen.storyboard` と `capacitor.config.json` の地の色も合わせる。
- 集めるデータを変えたら、`PrivacyInfo.xcprivacy`・App Store Connect の申告・`public/privacy.html` の3つをそろえる。同盟の立地は利用者が地図で選ぶ場所で、端末の位置情報ではないので「ゲームの進行」に入れている。

## 関連ファイル
- 手順書：`docs/iphone-release.md`
- 課金の設計：`docs/monetization.md`（段階7）
- ビルド：`package.json` の `app:build`・`app:ios`・`app:splash`、`codemagic.yaml`、`ios/`

## 起動
- `npx vite build --mode app` のあと `app-preview`（5177）で、アプリ用ビルドをブラウザで確かめる。
- 実機での確認は TestFlight（ユーザーの iPhone）。
