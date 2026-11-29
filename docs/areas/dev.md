# 開発（Web本体・管理者ツール・サーバー）

最終更新：2026-11-29

## いまの状態
- 本番：https://yoshi-ochi.github.io/AquariumStudio/ （管理者ツールは `/admin/`）。main へのマージで GitHub Actions が公開する。
- 未マージの PR
  - ガチャとまとめて受け取りを、開封の演出のあとの獲得アイテム一覧に戻し、画面内の結果のブロック・一覧を消す。「！」は押したときだけ一覧を動かし、移った先の種のタップで詳細がその場に開く。図鑑のジャンルタブを灰色のシルエットに（ブランチ `fix/reward-popup`）。ビルド成功。プレビュー（スマホ幅）で内装ガチャ10連・「！」の移動と詳細・シルエットを確認。調査隊のまとめて受け取りは操作で確かめていない（帰還した隊を作れなかった）。
- ガチャの演出（`src/ui/gachaMotion.js`）、図鑑のジャンルタブ（`src/game/zukanGenres.js`）、画面外のバッジの「！」（`src/ui/badgeHint.js`）は #135 で本番に入った。決まりは `docs/spec.md`。卵ガチャ（機械が準備中）を実際に引くのと、iPhone 実機（オス・メス記号が切れる件）は未確認。
- コインとダイヤのアイコンは塗りの1種類。獲得の通知は「獲得アイテム一覧」（`src/ui/rewardReveal.js`、#131 で本番に入った。決まりは `docs/spec.md`）。プレビューで操作して確認したのは、ログインボーナス・両替・テスト購入・内装ガチャ・スマホ幅の表示。卵ガチャ（機械が準備中）・ふ化・メールの受け取り・目標の報酬は、同じ画面に見本のデータを流して確認しただけ。iPhone 実機は未確認。
- 岩の切り口の断面（#110）は本番に入った。iPhone 実機は未確認。流木・サンゴなど閉じていない形は塗りの改善だけで、両方のガラスを突き抜けるほど大きく置くと穴が残る。
- CI はデプロイだけ（テストやチェックは走らない）。確認は手元のビルドとプレビューで行う。
- `dev-offline`（5174）がほかのセッションで使われているときは `dev-offline-alt`（5176）で起動する。
- 管理者ツール「モデル待ち」タブ：リストに無い種を和名だけで仮登録できる（入力のたびに、既存の種・追加予定種・仮登録との重複を知らせる。#115 でマージ済み）。SQL の変更は無い。情報の補完は `docs/species-add.md`（`npm run species:add`）。
- 管理者ツールの「魚種」「モデル待ち」タブは、分類のタブ（魚類・ウミウシ・クラゲ…）で絞り込める。分類の定義はモデル確認ビューアーと共有（`src/expedition/speciesCategories.js`、タブの部品は `src/admin/categoryTabs.js`）。和名だけの仮登録は体形が未定なので「すべて」にだけ出る。
- 学名の形のチェック（`src/admin/intakeNames.js` の `validSci`）は、和名のある未記載種を番号つきの形（`Costasiella sp. 5` など）で通す。番号なしの sp. は総称として通さない。
- 管理者ツールに「SNS予約」タブ（`src/admin/adminSns.js`）。中身は SNS 領域（`docs/areas/sns.md`）。
- 画質の設定（メニュー → 画質。標準／省エネ、端末ごとに覚える）と、描画（WebGL）が切られたときの復帰がある（`src/core/quality.js`・`src/core/contextGuard.js`・`src/ui/renderSettings.js`）。iPhone 実機は未確認。

## 次にやること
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
- 開発用の道具：`tools/showcase/buildShowcase.js`（見本の水族館）、`tools/thumbs/`（サムネイルの焼き込み）

## 起動
- `dev`（Web アプリ・5173）、`dev-offline`（Supabase なし・5174）、`admin`（管理者ツール・5181）
- 本番の確認は `prod-web`・`prod-admin`
