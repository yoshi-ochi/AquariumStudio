# アプリ化（iOS）

最終更新：2026-12-27

## いまの状態
- **App Store**：1.2.2 まで公開済み（2026-12-28 に確認）。出し方は `docs/iphone-release.md` の手順6。次に審査を通す版は、先に `MARKETING_VERSION` を上げる。OTA の下限 `minNativeVersion` は 1.2.2。
- **ストアの掲載**：日本語と英語（English (U.S.)。1.2.1 から）。英語のアプリ名は「Aquarium Studio - Akusuta」（「Aquarium Studio」はほかの開発者が使用中）。App内課金12商品の英語の商品名は、商品ごとの版2に入れ、2026-12-19 に審査へ提出した（通るまでは日本語だけが出る）。
- **作り**：Capacitor 8（`capacitor.config.json`、appId `com.aquariumstudio.akusuta`）。Codemagic の `ios-testflight`（手で動かす。TestFlight まで）と `ios-release`（`v*` のタグで TestFlight → 審査に提出 → 通ったら自動で公開）。main への push では動かない。
- **ライブアップデート（OTA）**：`@capawesome/capacitor-live-update` を自前の配信で使う。main へのマージで `deploy.yml` が `/AquariumStudio/ota/` に zip と `ota/latest.json` を置き、アプリは起動の画面で最新と比べ、古ければ取って SHA-256 を確かめ、その場で切り替える（電波が無い・遅いときは今の版で始め、次の起動で切り替える。`src/app/liveUpdate.js`）。壊れた版は戻す（20秒以内に起動を知らせない／3回続けて準備まで届かない／起動に失敗）。1.2.2 の実機で届くのを確かめた（2026-12-28）。
- **差分の更新**：変わったファイルだけを Worker の `/ota/` から取る。だめなら zip（約22MB）を丸ごと取る。一覧が無い 1.2.2 の同梱の版からの1回目は zip。GitHub の Variables の `OTA_FILES_BASE`（Worker の URL）が無ければ zip だけ。仕組みと公開の順は `docs/iphone-release.md` の「差分」。実機は未確認。
- **配信コンテンツ**（`docs/remote-content.md`）：輪郭で作った新種は、マージだけでアプリに届く。実機は未確認。
- **課金**：別のアカウントで復元すると、買い切りの解放だけを移す（`iap_transfer`。ダイヤとパスは元に残る。実機は未確認）。ダイヤ・調査隊の解放・「購入を復元」は TestFlight の実機で確かめた（2026-12-02）。館長パスは `aquastu.pass.30days`（非更新サブスクリプションのつもり。RevenueCat ではその種類だが、App Store Connect の API では非消耗型と出る。#386。旧 `aquastu.pass30` は返金用に受け付けるだけ。審査の提出に足さない）。購入・復元の間は全画面の待ち画面（`src/ui/purchaseWait.js`）。
- **ログイン**：メール・Google・Apple（`docs/social-login.md`）。ゲスト（Supabase の匿名アカウント）は 2026-12 に新規を廃止。前からのゲスト（12/26 に15人、うち課金1人）は続けて遊べ、1日1回、登録を案内する（`src/ui/guestNotice.js`）。Supabase の匿名ログインは 2026-12-26 にオフにした（戻さない。理由は `docs/dev-notes.md`）。
- **位置情報**（水族館スタンプ）：WebView の `navigator.geolocation`（`src/stamps/stampBook.js`）。利用目的の文は Info.plist と8つの `InfoPlist.strings`（ja・en・ko・zh-Hant・zh-HK・zh-Hans・es・th）の9か所をそろえる。
- **プライバシー**：`PrivacyInfo.xcprivacy`。追跡なし。メールアドレス・ユーザーID・ゲームの進行・購入履歴・写真またはビデオ・そのほかのユーザコンテンツ・位置（正確／おおよそ）はアプリの機能、製品の操作は分析。UserDefaults は CA92.1。
- **通知**：`@capacitor/local-notifications`（端末の中の予約だけ。プッシュ通知の権限・鍵は不要、集めるデータも増えない）。1.2.2 から。マージすると OTA の下限も 1.2.2 になり、1.2.1 以前には届かなくなる。決まりは `docs/spec.md` の「通知」。
- **ベストショット**（#572）：1.2.2 から出す。集めるデータが増えるので、マニフェストに「写真またはビデオ」「そのほかのユーザコンテンツ」を足した。1.2.1 以前には OTA が届かない（下限が 1.2.2）ので、古い版には出ない。投稿の送り先 `VITE_SHARE_BASE` は、`codemagic.yaml` と `deploy.yml` の OTA の両方に要る（OTA で抜けると、更新したアプリで「準備中」と出る。無ければ OTA を出さない。1.2.1 までのビルドには入っておらず、水槽の共有は公開ページの直接の URL になっていた）。iPhone 実機では未確認。
- **アイコン**：チンアナゴとニシキアナゴ（2026-12-27。ゲームのモデルを `tools/icon-lab/` で描いた。Web の `public/` の3枚も同じ絵）。OTA では替わらず、1.2.2 のビルドから出る。
- **描画が切られたとき**は読み込み直して復帰する（`src/core/contextGuard.js`。2回目で省エネ、3回目で止める）。
- **Web版からの案内**：購入ボタンは「Web版では購入できません」と App Store へ（`src/online/appLinks.js`）。iPhone の Safari では、ログイン画面と共有ページにもリンクを出す。
- TestFlight のアプリは常に Sandbox。自分の Apple アカウントのまま買えば請求されない。

## 次にやること
ユーザーの作業・判断：
- 多言語のアプリ版（1.2.2）：ストアの韓国語・繁體中文・简体中文・スペイン語（メキシコ）・タイ語の掲載文は 1.2.2 の版に入れる（画像は英語版）。App内課金の商品名の5言語は未入力。
- 1.2.2 の次の版：韓・中（繁・簡）・西・泰のストアの名前と、ホーム画面の名前（日本語以外は「AquaStudio」）を入れる。文は `docs/appstore-listing.md` の「アプリの名前」。ネイティブの変更なので、`MARKETING_VERSION` を上げて `npm run ota:native` をしてから、その版と一緒にマージする（先に入れると公開中の版への OTA が止まる）。
- 復元の移動（SQL と Edge Function は 2026-12-26 に本番へ入れた）：TestFlight で、あるアカウントで買い切りを買う → ログアウトして別のアカウントで「購入を復元」し、解放が移るか確かめる。
- App内課金の版2（英語の商品名。12商品）の審査の結果を確かめる。
- 館長パスを30日後に買い直せるか確かめ、商品を作り直すか決める（#386）。
- 次の審査：公開されたら `OTA_HOLD_NATIVE` を消し、`gh workflow run deploy.yml --ref main` で配信をやり直す（消すだけでは次のマージまで届かない。1.2.2 で抜けた）。
- 配信先は27地域（日・米・加・韓・台・香港・マカオ・マレーシア・シンガポール・インドネシア・フィリピン・タイ・豪・NZ・中南米13）。館長パスも同じ。2026-12-23に追加した19地域は反映を確かめる。現地代理人などが要る EU・英・エクアドル・ペルー・ウルグアイは足さない。インドネシアは法令上 IGRS レーティングと PSE 登録が要る（未対応。続けるか判断する）。
- App Store Connect の「Appのプライバシー」を、上のマニフェストと同じ内容にする（1.2.2 の提出の前に「写真またはビデオ」「そのほかのユーザコンテンツ」を足す）。

TestFlight か公開版の iPhone で確かめる：
- OTA：差分で届くか（差分の入った版に1度更新したあとの、次のマージで。右上の `(sha)` が変わる）・更新したあと機内モードで起動できるか。
- 英語（1.2.1）：iPhone の 設定 → アプリ → アクスタ → 言語 を English にして、最初の画面と位置の許可の確認が英語で出るか（出なければ `src/i18n/i18n.js` の判定にネイティブの言語を足す）。
- ログイン：Apple のシート、Google の Safari からの戻り、連携、アカウント削除。署名のエラーが出たら、App ID の Sign In with Apple を確かめ、古いプロファイルを消してビルドし直す（`docs/social-login.md`）。
- 前からのゲストに登録の案内が出るか。Apple を登録 → ログアウトして Apple で入り直し、同じ水族館に入れるか。館長パス（新しい ID）の購入と期限の表示。
- ウミウシ館（`aquastu.unlock.slugstage`）の購入と復元。大型流木セット（`aquastu.unlock.bigwood`）の購入 → 獲得アイテム一覧 → 所持品。購入の待ち画面の重なりと閉じ方。
- ミニゲーム5種：閉じるボタンとゲームの上部の表示が、時計・カメラの穴と重ならず押せるか（縦と横）。網あげ拍子は、途中で着信・イヤホンの抜き差しがあっても続けられるか。
- ベストショット（1.2.2）：館内を歩く → 撮影 → 5秒の動画ができるか（iOS 16.4 未満は写真）、投稿・一覧での再生・通報・ブロック、投稿の決まりのページが開くか。
- 通知（1.2.2）：繁殖か長い工事を始めると案内 → iPhone の確認が出るか、アプリを閉じて届くか、終了したアプリをタップして開いたとき繁殖施設・メールが開くか、設定でオフにすると届かないか。8時間以上裏に置いて戻ると「おかえりなさい、館長」が出るか。
- 新しいアイコン（1.2.2）：ホーム画面・設定・通知で、頭が切れず見分けられるか（ダーク・色合いの表示も）。
- 起動から最初の画面まで白く光らないか、裏から戻ったときの描画、「省エネ」の発熱、水族館スタンプの位置の許可（確認が2回出るなら `@capacitor/geolocation` に替えるか決める）、プライバシーポリシーが開くか。

そのほか：
- 2027年4月から、送るビルドは iOS 27 SDK 以降が必要（`codemagic.yaml` は `xcode: latest`）。

## 決まりごと
- 有償ダイヤは端末で増やさない。付与は必ずサーバー（RevenueCat Webhook → Edge Function → `iap_apply`）。
- 商品 ID は `src/management/walletData.js` の `STORE_IDS` と App Store Connect で同じにする。App Store の商品 ID は種類を変えられず、消しても作り直せない。
- アプリ版も、始めるにはログインが要る（ゲストの新規は廃止）。審査では、フレンド・同盟・ランキング・クラウド保存でアカウントを使うゲームだと説明する（5.1.1(v)）。ログインはメールとパスワード・Google・Apple。Google を出すので Apple も必ず出す（審査ガイドライン 4.8）。アカウント削除では Apple の連携も取り消す（5.1.1(v)）。
- 共有の閲覧ページ（`share.html`）はアプリに入れない（`vite.config.js` の `--mode app`）。
- Capacitor のプラグイン（`registerPlugin` の戻り値）を、async 関数の戻り値や `resolve()` の値にしない。`then` を持つように見えるので、Promise がそれを呼んで止まる。`{ RC }` のように包むか、プロパティに置く。
- 起動画面の右上の版は、Web版は `MARKETING_VERSION`（`vite.config.js`）、アプリは端末の版（OTA の版ならコミットの短い ID を添える）。
- OTA で出すのは、遊びの調整・不具合の修正・画面の改善だけ（利用許諾契約 3.3.1(B)、審査ガイドライン 2.5.2）。新しい機能・大きな変更・課金・ログイン・集めるデータの変更は、審査を通す版で出す。プラグインや Info.plist などを変えたら `MARKETING_VERSION` を上げて `npm run ota:native`（しないと CI が OTA を出さない）。画面に「更新」「ダウンロード」と出さない。プラグインは zip を取るとき端末の識別子（identifierForVendor）を `X-Capawesome-Device-Id` で GitHub Pages と自前の Worker に送るが、こちらは記録も読みもしないので申告の対象にしていない。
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
