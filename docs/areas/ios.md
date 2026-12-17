# アプリ化（iOS）

最終更新：2026-12-17

## いまの状態
- コード側は入っている：Capacitor 8（`capacitor.config.json`、appId `com.aquariumstudio.akusuta`）、RevenueCat の購入（`src/online/purchases.js`）、付与のサーバー処理（`supabase/iap.sql`、`supabase/functions/revenuecat`）。
- Windows だけでビルドできるよう、Codemagic の設定（`codemagic.yaml`、ワークフロー「iOS TestFlight」）がある。
- アイコンは専用の絵（1024px）が入っている。起動画面は、アプリの最初の画面（`#splash`）と同じ紺のグラデーション（`tools/ios-splash.mjs` で生成、画面いっぱいに引き伸ばす）。WebView の地の色も同じ紺（`capacitor.config.json` の `backgroundColor`）。実機ではまだ確かめていない。
- プライバシーマニフェスト（`ios/App/App/PrivacyInfo.xcprivacy`）がある。申告は、追跡なし／集めるデータ＝メールアドレス・ユーザーID（表示名・フレンドコード）・ゲームの進行・購入履歴・正確な位置／おおよその位置（水族館スタンプ）（どれも本人にひも付く・用途はアプリの機能）・製品の操作（ログインの記録。本人にひも付く・用途は分析。管理者ツールの「ログイン」で集計）／UserDefaults（CA92.1）。Codemagic のビルドではまだ確かめていない。
- 描画（WebGL）が切られたときは読み込み直して復帰する（`src/core/contextGuard.js`）。読み込み直してすぐまた切られたら、2回目で画質を「省エネ」に下げ、3回目は知らせを出して止まる。画質は メニュー → 画質 で 標準／省エネ を選べる（`src/core/quality.js`。省エネ＝ピクセル比 1・影 1.5 秒ごと・30 コマ/秒）。ブラウザでは確かめた。実機は未確認。
- 外部サービス（2026-12-02 時点）：Apple Developer Program・有料アプリ契約は有効。App Store Connect のアプリ登録・RevenueCat・Codemagic の連携は済みで、TestFlight へのビルドは通っている。
- App Store：1.1.1（ビルド 14、main の e68f391＝#332 まで）を 2026-12-17 に公開した（審査を通ったあと手動で公開。新機能の文は環境保護区のフィールド・運営のお知らせ・一括移築・改修工事など）。出し方は `docs/iphone-release.md` の手順6。次の版は 1.2.0（`MARKETING_VERSION` は上げ済み。ライブアップデートが入る最初の版）。旧館長パス `aquastu.pass30`（READY_TO_SUBMIT のまま）は返金用なので提出に足さない。
- 課金：TestFlight（Sandbox）で、ダイヤの購入・調査隊の解放・「購入を復元」が通ることを実機で確かめた（2026-12-02）。以前「RevenueCat を準備しています…」で止まっていた原因は、Capacitor のプラグインを async 関数の戻り値にしていたこと（下の決まりごと）。
- 購入・復元の間は、画面全体を待ち画面に切り替える（`src/ui/purchaseWait.js`・`purchaseWait.css`。起動画面と同じ紺に泡とダイヤ、段階の点「準備→商品→支払い→反映」）。できなかったときは見出し・原因・「閉じる」を出したまま待つ。買えたら閉じて獲得アイテム一覧を出す。ブラウザで確かめた。実機は次のビルドで確かめる。
- Web版でショップの購入ボタンを押すと、同じ海の画面で「Web版では購入できません」と出し、App Store のアプリ版へ案内する（`showAppOnly`）。App Store のリンクは `src/online/appLinks.js` の `APP_STORE_URL`（`appStoreUrl(source)` で `utm_source` を付ける）。
- iPhone の Safari で開いたときだけ（`isIOSWeb`）、ログイン画面と共有ページ `share.html` に App Store へのリンクを出す。プライバシーポリシーの末尾にもリンクがある。
- 配信コンテンツ（`docs/remote-content.md`）：アプリは起動時に `https://yoshi-ochi.github.io/AquariumStudio/content/` を見て、入っていない生き物（トレースした体の種）を取り寄せる。この仕組みが入ったビルドを1回審査に出せば、以後の新種はマージだけで届く。実機では未確認。
- 水族館スタンプの位置情報：Info.plist に利用目的（`NSLocationWhenInUseUsageDescription`）を入れた。端末の言語で出す文は `ja.lproj`／`en.lproj` の `InfoPlist.strings`（Info.plist の文は予備。変えるときは3つそろえる）。取得は WebView の `navigator.geolocation`（`src/stamps/stampBook.js`。プラグインなし）。実機では未確認。
- Google・Apple でのログイン（#163 で main に入った、`docs/social-login.md`）をアプリにも入れた：`@capacitor-community/apple-sign-in`・`@capacitor/browser`、`App.entitlements`（Sign in with Apple）、Info.plist の URL スキーム `com.aquariumstudio.akusuta`。実機では未確認。
- ログインせずに始める（ゲスト）：アプリ版のログイン画面の一番下（`src/ui/loginGate.js`、`online.guest()` で Supabase の匿名アカウント）。ゲストのユーザー設定には「ゲストで遊んでいます」の注意と、メールアドレス・Apple・Google の登録（`accountView.js`）、「ログイン画面に戻る」（＝ゲストのアカウントを削除）が出る。ショップにも、ゲストのままだと消したら戻せない注意を出す。見た目はプレビューで確かめた。匿名ログインそのもの（Supabase の設定が要る）と実機は未確認。
- 館長パスは非更新サブスクリプション `aquastu.pass.30days` に移した（`STORE_IDS`・`supabase/iap.sql`。旧 `aquastu.pass30` は返金のためだけに受け付ける）。ショップに「自動更新はありません」と出す。
- ライブアップデート（OTA）：`@capawesome/capacitor-live-update`（MIT）を自前の配信で使う。main へのマージで `deploy.yml` がアプリ用ビルドを `/AquariumStudio/ota/` に zip と `ota/latest.json` で置き、アプリは起動後に裏で見て、新しければ取って SHA-256 を確かめ、次の起動で切り替える（`src/app/liveUpdate.js`）。壊れた版は戻す（20 秒以内に起動を知らせない／3回続けて準備まで届かない／起動に失敗）。配る相手は `tools/ota/native.json` の `minNativeVersion`（1.2.0）以上。起動画面の右上は端末の版で、OTA の版なら `Ver. 1.2.0 (abc1234)`。#341 で main に入り、本番に `ota/latest.json` が出ている（2026-12-17、zip の SHA-256 一致を確認）。GitHub の Variables の `REVENUECAT_IOS_KEY` と Codemagic の Webhook は設定済み。いま公開中の 1.1.1 にはプラグインが無いので何も届かない。実機は未確認。
- 英語化（#335）：Info.plist に `CFBundleLocalizations`（ja・en）を足し、`CFBundleDevelopmentRegion` を `en` にした（日本語・英語以外の端末は英語になり、Web版の「対応していない言語は英語」と同じ）。`InfoPlist.strings`（ja・en）は `project.pbxproj` に variant group で登録し、`knownRegions` に `ja` を足した。1.2.0 に入る。ホーム画面の名前（`CFBundleDisplayName`）は英語でも「アクスタ」のまま。実機では未確認。
- `codemagic.yaml` に `ios-release`：`v*` タグの push で TestFlight → 審査に提出 → 通ったら自動で公開（`release_notes.json` が新機能の文）。手で動かす `ios-testflight` は TestFlight まで。どちらも main への push では動かない。
- TestFlight のアプリは常に Sandbox で動く。自分の Apple アカウントのまま買えば請求されない（Sandbox アカウントへのサインインは不要。デベロッパモードが要るので Mac なしでは使いにくい）。

## 次にやること（`docs/iphone-release.md` の「まだのこと」）
- 英語化（#335。決まりは `docs/spec.md` の「言語」）：`Info.plist` に `CFBundleLocalizations`（ja・en）を足し、位置情報の説明（`NSLocationWhenInUseUsageDescription`）の英語を `en.lproj/InfoPlist.strings` に置く。これが無いと、アプリの中の画面が端末の言語を英語と判定しない見込み（実機で `navigator.languages` を確かめる）。出すときは `MARKETING_VERSION` を 1.2.0 に上げる。App Store Connect の英語の掲載文（`docs/appstore-listing.md` に用意する）と海外の地域への配信はユーザー。課金の画面の文（`src/online/purchases.js`）も英語になった。
- 1.2.0 を出す（`docs/iphone-release.md` の手順6・7）：GitHub の Variables に `OTA_HOLD_NATIVE=1.2.0`（審査中は配らない）→ App Store Connect に 1.2.0 の版を作る → `release_notes.json` を確かめて `v1.2.0` タグを push → 公開されたら `OTA_HOLD_NATIVE` を消す。TestFlight で、右上の版・マージ後に2回開き直して `(sha)` が付くか・機内モードで起動できるか、を確かめる。
- 英語の端末で英語になるか（1.2.0 の TestFlight で）：iPhone の 設定 → アプリ → アクスタ → 言語 を English にして（端末全体を変えなくてよい）開き直し、①最初の画面から英語で出る（ゲームは保存した言語 → `?lang=` → 端末の言語の順で決めるので、メニューの「言語 / Language」で日本語を選んだことがあれば先に English を選び直す。選んだ言語は端末に残る）②水族館スタンプの位置の許可の確認が英語の文で出る、を確かめる。日本語に戻して①②が日本語に戻ることも見る。英語にならなければ、WKWebView の `navigator.languages` が端末の言語を返していない（Safari の Web インスペクタには Mac が要るので、ならないときは `src/i18n/i18n.js` の判定にネイティブの言語（`@capacitor/device` の `getLanguageCode` など）を足すか決める）。
- 大型流木セット（`aquastu.unlock.bigwood`）：買っても アイテム → 所持品 に出なかった（所持品がガチャの景品しか並べていなかった）。購入後の確認も流木を見ておらず「反映に時間がかかっています」になっていた。直したので、次のビルドで 購入 → 獲得アイテム一覧 → 所持品 に5形、を確かめる。
- ウミウシ館（¥480、非消耗型 `aquastu.unlock.slugstage`。Issue #159）：App Store Connect・RevenueCat の登録と `supabase/iap.sql` の実行は済み（2026-12-03）。TestFlight で購入と「購入を復元」を確かめる。
- 次の Codemagic のビルドの前に、App ID の Sign In with Apple を ON にする（`docs/social-login.md`）。署名のエラーが出たら古いプロファイルを消してビルドし直す。
- 次の Codemagic のビルドで確かめる：Apple のシートでのログイン・Google の Safari からアプリへ戻ること・連携・アカウント削除（Apple の取り消し）／購入・復元の待ち画面（App Store の購入の画面と重なって見えるか、閉じ方）／手で編集した所（`PrivacyInfo.xcprivacy` の登録、`LaunchScreen.storyboard`）が通るか／起動から最初の画面まで白く光らずにつながるか／裏に回して戻ったときに描画が戻るか／「省エネ」で発熱が減るか／水族館スタンプで位置の許可の確認が出て現在地が取れるか／ログイン画面とユーザー設定の「プライバシーポリシー」が Safari で開くか（以前は `capacitor://` の相対リンクで開けなかった、#198）（確認が2回出るなら `@capacitor/geolocation` に替えるか決める）
- プライバシーの申告（App Store Connect の「Appのプライバシー」。マニフェストと同じ内容にする。位置情報＝正確・おおよその両方、製品の操作＝アナリティクス、追跡なし。項目は `docs/iphone-release.md` の「まだのこと」）。ポリシーの URL は `https://yoshi-ochi.github.io/AquariumStudio/privacy.html`（main へのマージ後に入れる）
- 次の版を出すとき：先に `MARKETING_VERSION` を上げ、`release_notes.json` を書き、`v<版>` のタグを push する（タグと版が違うと止まる）。2027年4月から、送るビルドは iOS 27 SDK 以降が必要（`codemagic.yaml` は `xcode: latest`）。
- 審査の前にユーザーがやること（この PR のマージの前後）：本番の SQL Editor で `supabase/iap.sql` を実行し直す（マージの前）／Supabase の **Allow anonymous sign-ins** をオン／App Store Connect に非更新サブスクリプション `aquastu.pass.30days`（¥720、表示名・説明・審査用画像は `docs/appstore-listing.md`）を作り、RevenueCat の Products にも足す。旧 `aquastu.pass30` は版に付けない
- 次のビルドで確かめる：ログインせずに始める → 遊ぶ → ダイヤを買う → ユーザー設定で Apple を登録 → ログアウトして Apple でログインし直して同じ水族館に入れるか／館長パス（新しい ID）の購入と期限の表示

## 決まりごと
- 有償ダイヤは端末で増やさない。付与は必ずサーバー（RevenueCat Webhook → Edge Function → `iap_apply`）。
- 商品 ID は `src/management/walletData.js` の `STORE_IDS` と App Store Connect で同じにする。App Store の商品 ID は種類を変えられず、消しても作り直せない。
- アプリ版はログインなしでも始められる（ゲスト＝匿名アカウント。5.1.1(v)）。ログインはメールとパスワード・Google・Apple。Google を出すので Apple も必ず出す（審査ガイドライン 4.8）。アカウント削除では Apple の連携も取り消す（5.1.1(v)）。
- 共有の閲覧ページ（`share.html`）はアプリに入れない（`vite.config.js` の `--mode app`）。
- Capacitor のプラグイン（`registerPlugin` の戻り値）を、async 関数の戻り値や `resolve()` の値にしない。`then` を持つように見えるので、Promise がそれを呼んで止まる。`{ RC }` のように包むか、プロパティに置く。
- 起動画面の右上の版は、Web版は `MARKETING_VERSION`（`vite.config.js`）、アプリは端末の版（OTA の版ならコミットの短い ID を添える）。
- OTA で出すのは、遊びの調整・不具合の修正・画面の改善だけ（利用許諾契約 3.3.1(B)、審査ガイドライン 2.5.2）。新しい機能・大きな変更・課金・ログイン・集めるデータの変更は、審査を通す版で出す。プラグインや Info.plist などを変えたら `MARKETING_VERSION` を上げて `npm run ota:native`（しないと CI が OTA を出さない）。画面に「更新」「ダウンロード」と出さない。プラグインは zip を取るとき端末の識別子（identifierForVendor）を `X-Capawesome-Device-Id` で GitHub Pages に送るが、こちらは記録も読みもしないので申告の対象にしていない。
- App Store で版を出したら、次のビルドの前に `MARKETING_VERSION`（`project.pbxproj` の2か所）を App Store Connect の次の版と同じにする。公開済みの版の番号では TestFlight に送れない。
- Mac が無いので、ビルドの失敗は Codemagic のログを見て直す。鍵や証明書の値はチャットに書かない。
- Xcode に入れるファイルを足すときは `ios/App/App.xcodeproj/project.pbxproj` を手で編集する（`cap sync` はこのファイルを書き換えない）。
- `src/style.css` の `#splash` の背景を変えたら、`tools/ios-splash.mjs` の色を合わせて `npm run app:splash` を実行し、`LaunchScreen.storyboard` と `capacitor.config.json` の地の色も合わせる。
- 集めるデータを変えたら、`PrivacyInfo.xcprivacy`・App Store Connect の申告・`public/privacy.html` の3つをそろえる。同盟の立地は利用者が地図で選ぶ場所で、端末の位置情報ではないので「ゲームの進行」に入れている。水族館スタンプは緯度・経度を送らないが、来館した館と日付がセーブデータで送られ施設の座標から居場所が分かるので、位置情報（正確・おおよそ）として申告する。

## 関連ファイル
- 手順書：`docs/iphone-release.md`
- 課金の設計：`docs/monetization.md`（段階7）
- ビルド：`package.json` の `app:build`・`app:ios`・`app:splash`・`ota:native`・`ota:pack`、`codemagic.yaml`、`release_notes.json`、`ios/`
- ライブアップデート：`src/app/`（判定は `liveUpdateRules.js`、モックは `liveUpdateMock.js`）、`tools/ota/`、`.github/workflows/deploy.yml`

## 起動
- `npx vite build --mode app` のあと `app-preview`（5177）で、アプリ用ビルドをブラウザで確かめる。OTA の流れは `node tools/ota/pack.mjs --out dist-app/ota-test` のあと `/?ota-mock&ota-seq=0`（手順は `liveUpdateMock.js` の先頭）。
- 実機での確認は TestFlight（ユーザーの iPhone）。
