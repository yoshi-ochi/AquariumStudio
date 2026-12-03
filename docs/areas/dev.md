# 開発（Web本体・管理者ツール・サーバー）

最終更新：2026-12-02

## いまの状態
- 本番：https://yoshi-ochi.github.io/AquariumStudio/ （管理者ツールは `/admin/`）。main へのマージで GitHub Actions が公開する。
- 未マージの PR：なし。
- 画面の見直し（#173 で本番に入った。決まりは `docs/spec.md` の「アイテム」「画面の共通」）：図鑑の詳細の並びとスタンプ式ロードマップ（`src/breeding/breedStamps.js`）、アイテムを 所持品・生物・ショップ に（`src/ui/stockView.js`・`src/ui/creatureView.js`。水槽の購入と建造はショップの中、外注は廃止）、レア度順、タブの1行化と固定、目標カードは中身だけ、訪問の読み込み画面（最低3秒）、出資の動き。実際の出資・訪問と iPhone 実機は未確認。
- 水槽建造の 50cm 目盛りと交点への吸着（1.2秒でフリー、`src/ui/buildGrid.js`）、イルカプール（生物選択のブロック・背景をグレー1色・客席下のアクリルと観覧の部屋、`src/building/poolRoom.js`）は #174 で本番に入った。ちらつきが消えたかは、ちらつきの出ていた端末で要確認。観覧の部屋は見た目だけ（歩いて入れない）。
- ユーザーアイコンのメニュー（切り替えは全選択肢を並べる・「ユーザー設定」）、同盟水族館の「同盟」「フレンド」タブとメンバーの行からのフレンド申請、繁殖できる種のアイコン、初獲得の NEW、掃除の知らせ1通は #171 で本番に入った（決まりは `docs/spec.md`）。フレンドの実際の申請・承認・訪問は未確認（オフラインでは試せない）。まとめて掃除は今までどおり水族館レベル3から。
- Google・Apple でのログイン（#163 で本番に入った。`docs/social-login.md`）：Web はもとから Google が有効で、Apple は Supabase の設定待ち。アプリにも出すようにした（Apple は標準のシート、Google はアプリ内 Safari → ディープリンク）。アカウント設定に「ログイン方法」（連携）。削除の前に Apple の連携を取り消す（Edge Function `apple-auth`・`supabase/apple_tokens.sql`。本番への適用はユーザー）。外部サービスの設定は済み（2026-12-03）。Web で、メールのアカウントに Apple を連携 → `apple-auth` の store・revoke がどちらも 200（削除の前に取り消し）まで確かめた。Google の連携と、アプリの全部は未確認。
- ウミウシ館（#160 で本番に入った。決まりは `docs/spec.md` の「ウミウシ館」）：ウミウシ（クリオネを除く）は通常の調査隊で捕れず、¥480 で解放するウミウシ館（`src/building/slugHall.js`）とウミウシモードの調査隊（`src/expedition/slugMode.js`）でだけ捕れる。プレビュー（オフライン・テスト購入）で、解放・建物の表示・建て増し・水槽の制限・ウミウシモードの採取を確かめた。iPhone 実機での購入と、ログインしたままの権利の読み込みは未確認。
- ガチャ（卵・内装・ふ化）と調査隊・合同調査の受け取りは、開封の演出・採取の様子の再生のあとに獲得アイテム一覧で見せ、ガチャやメールの画面には結果を置かない（#137）。「！」は押したときだけ一覧を動かす。図鑑のジャンルタブは灰色のシルエット。調査隊のまとめて受け取りは操作で確かめていない（オフラインでは帰還した隊を作れなかった）。
- ガチャの演出（`src/ui/gachaMotion.js`）、図鑑のジャンルタブ（`src/game/zukanGenres.js`）、画面外のバッジの「！」（`src/ui/badgeHint.js`）は #135 で本番に入った。決まりは `docs/spec.md`。卵ガチャ（機械が準備中）を実際に引くのと、iPhone 実機（オス・メス記号が切れる件）は未確認。
- コインとダイヤのアイコンは塗りの1種類。獲得の通知は「獲得アイテム一覧」（`src/ui/rewardReveal.js`、#131 で本番に入った。決まりは `docs/spec.md`）。プレビューで操作して確認したのは、ログインボーナス・両替・テスト購入・内装ガチャ・スマホ幅の表示。卵ガチャ（機械が準備中）・ふ化・メールの受け取り・目標の報酬は、同じ画面に見本のデータを流して確認しただけ。iPhone 実機は未確認。
- 岩の切り口の断面（#110）は本番に入った。iPhone 実機は未確認。流木・サンゴなど閉じていない形は塗りの改善だけで、両方のガラスを突き抜けるほど大きく置くと穴が残る。
- CI はデプロイだけ（テストやチェックは走らない）。確認は手元のビルドとプレビューで行う。
- `dev-offline`（5174）がほかのセッションで使われているときは `dev-offline-alt`（5176）で起動する。
- 管理者ツール「モデル待ち」タブ：リストに無い種を和名だけで仮登録できる（入力のたびに、既存の種・追加予定種・仮登録との重複を知らせる。#115 でマージ済み）。SQL の変更は無い。情報の補完は `docs/species-add.md`（`npm run species:add`）。
- 管理者ツールの「魚種」「モデル待ち」タブは、分類のタブ（魚類・ウミウシ・クラゲ…）で絞り込める。分類の定義はモデル確認ビューアーと共有（`src/expedition/speciesCategories.js`、タブの部品は `src/admin/categoryTabs.js`）。和名だけの仮登録は体形が未定なので「すべて」にだけ出る。
- 学名の形のチェック（`src/admin/intakeNames.js` の `validSci`）は、和名のある未記載種を番号つきの形（`Costasiella sp. 5` など）で通す。番号なしの sp. は総称として通さない。
- 管理者ツールに「SNS予約」タブ（`src/admin/adminSns.js`）。中身は SNS 領域（`docs/areas/sns.md`）。
- ショップの購入：アプリ版は購入・復元の間、全画面の待ち画面（`src/ui/purchaseWait.js`）を出す。Web版は購入ボタンを押せるようにし、押すと同じ画面で「Web版では購入できません」とアプリ版へ案内する（リンクは `src/online/appLinks.js`、公開まで空）。どちらも iOS 領域の変更（詳しくは `docs/areas/ios.md`）。
- 画質の設定（メニュー → 画質。［標準］［省エネ］を並べて選ぶ、端末ごとに覚える）と、描画（WebGL）が切られたときの復帰がある（`src/core/quality.js`・`src/core/contextGuard.js`・`src/ui/renderSettings.js`）。iPhone 実機は未確認。
- 苔の殻の重ね描き（シェルテクスチャ）は試作だけ（`tools/moss-lab/`、起動名 `moss-lab`、#147）。本体（`src/`）には入っていない。岩と同じ形を最大32枚重ね、断面は実行時に手続きで作る。画面上の厚み（ピクセル）で 0・4・8・16・32 層を切り替え、遠景は岩肌に塗った苔の色だけ。殻の材質は `userData.extend` に載せてあり、`tankClip.js` を変えずに壁でのクリップが付く（試作の「水槽の壁で切る」で確認済み）。

## 次にやること
- Google・Apple ログイン：Web で Google の連携を使い捨てのアカウントで試す。アプリ（Apple のシート・Google の Safari からの戻り・連携・削除）は次の TestFlight で。Apple の Secret Key（JWT）の期限は 2027-06-01 ごろ（`npm run apple:secret` で作り直す）。
- ウミウシ館：アプリ版で売るには、本番の SQL Editor で `supabase/iap.sql` を実行し直し、App Store Connect と RevenueCat に `aquastu.unlock.slugstage`（非消耗型 ¥480）を登録する（ユーザーの作業。手順は `docs/areas/ios.md`）。そのあと TestFlight で購入と「購入を復元」を確かめる。
- 苔の殻：**陸の苔だけ「いずれ使うかもしれない」候補として保留**（2026-12-01 ユーザー判断。使う時期は未定。陸のある水槽・両生類の水槽を作るときに検討）。水中の苔・サンゴ・石灰藻・珪藻には使わない。入れるときの案は、(1) `tools/moss-lab/` の `shellMoss.js`・`mossSlices.js`・`shellLod.js` を本体（src の下に苔用のフォルダを新しく作る）へ移す、(2) `QUALITY` に層の上限を足す（パソコン 32・スマホ 16・省エネ 0）、(3) 岩と流木のパネルに「苔の量」を足す（保存は量と seed だけ）。iPhone 実機での重さは未計測（入れる前に測る）。
- 獲得アイテム一覧・ガチャの演出を本番と iPhone 実機で確かめる（卵ガチャ・ふ化・目標の報酬・オス・メス記号）。対象外にした通知（食堂での提供の売上、設定の知らせ、エラーや操作の結果のトースト）をどうするかは、ユーザーに確認する。
- #110 を iPhone 実機で確かめる。リール動画を撮り直すと、岩の切り口がきれいになる。
- 自前サーバー化は調査だけ済み（結論：Supabase を Docker で自前運用するのが現実的。着手はしていない）。

## 決まりごと
- 1つの作業は Issue → ブランチ → PR。ブランチは `feat/…`・`fix/…`・`chore/…`、コミットは Conventional Commits。
- 既存の仕組みを作り変えない。1ファイル300行を目安に分ける。
- 画面に出る変更はプレビュー（`dev`）で確かめ、確かめられなかったことは PR に書く。
- Supabase の SQL は `supabase/` に置き、本番への適用はユーザーが SQL Editor で行う（適用が要ることを PR に書く）。
- Worker を変えたら `npm run share:deploy`、閲覧ページは main へのマージで反映。

## 関連ファイル
- 入口：`index.html`、`src/main.js`、`share.html`、`admin/index.html`
- フォルダの地図と機能の決まり：`docs/spec.md`
- 通貨・課金：`docs/monetization.md`
- デプロイ：`.github/workflows/deploy.yml`、`vite.config.js`
- 開発用の道具：`tools/showcase/buildShowcase.js`（見本の水族館）、`tools/thumbs/`（サムネイルの焼き込み）、`tools/moss-lab/`（苔の殻の試作）

## 起動
- `dev`（Web アプリ・5173）、`dev-offline`（Supabase なし・5174）、`admin`（管理者ツール・5181）
- 本番の確認は `prod-web`・`prod-admin`
