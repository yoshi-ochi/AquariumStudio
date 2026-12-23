# AquariumStudio（アクスタ）共通ルール

3D水族館の建設・経営シミュレーション。Three.js + Vite（ES Modules）、Supabase、iPhone 版は Capacitor。
このファイルは全セッションで毎回読まれるので、短く保つ（60行以内）。詳しいことは `docs/` に置く。

## 最初にやること（トークン節約）
1. 自分のセッションの領域を下の表から1つ選び、その「読む資料」だけを読む。ほかの領域の資料や仕様書の全文は、必要になるまで読まない。
2. 手順は Skill に書いてある（必要なときだけ読み込まれる）。同じ内容をここや資料に書き写さない。
3. 着手前に `git status -sb` でブランチを確かめる。ほかの作業の未コミットがあれば、触らずに報告する。

| 領域 | 読む資料 | Skill |
|---|---|---|
| 開発（Web本体・管理者ツール・サーバー） | `docs/areas/dev.md` | `dev-flow` |
| アプリ化（iOS） | `docs/areas/ios.md` | `ios-release` |
| モデル作成（魚類） | `docs/areas/model.md` | `fish-model` |
| モデル作成（ウミウシ） | `docs/areas/model.md` | `slug-model` |
| モデル作成（それ以外） | `docs/areas/model.md` | `creature-model` |
| SNS（Instagram・Threads／X／TikTok・YouTube） | `docs/areas/sns.md` | `sns-post` |

モデル作成は「画像登録型」と「参照なし型」の2方式。依頼の文から種ごとに決める（`docs/model/modes.md`）。

仕様書と資料の索引は `docs/README.md`（一元管理の入口）。

## 返答
- 日本語で短く。前置き・挨拶・謝罪・長い解説は書かない。
- 既存ファイルは全体を出さず、変更点だけ示す。

## コード
- ロジック・データ定義・UI・3Dシーンを別ファイルに分ける。1ファイル300行を目安に分割する。
- 指示がない限り、動いている既存のロジックやファイル構成を作り変えない。
- エラーは原因を特定してから最小限に直す（理由は1〜2行）。
- 変更後は `npm run build` を通し、画面に出る変更はプレビューで確かめる（起動名は `docs/README.md`）。
- プレビューは確認が済んだら、返答を終える前に閉じる：タブは `tabs_close`、自分が起動したサーバーは `preview_stop`（Bash で起動したものはそのプロセスを止める）。開いたままの3D画面は、メモリを使い続けてアプリごと固まる（RAM 8GB）。
- 残してよいのは、ユーザーが「開いて」「見せて」と頼んだ画面だけ（残したことを返答に書く）。ほかのセッションが起動したサーバーは止めず、不要そうなら報告する。

## 資料の更新（PR のたびに）
- PR を作る前に `npm run docs:check` を実行する。触った領域の `docs/areas/<領域>.md` が古ければ知らせてくれる。
- 資料は「いまの状態」「次にやること」を書き換える（書き足して履歴にしない。履歴は git と PR に残る）。1項目は短く、仕組みの詳細は `docs/dev-notes.md`・`docs/model/` の該当する節へ。
- 仕様が変わったら `docs/spec.md` の該当する節も同じ PR で直す。

## 全領域で守ること
- ゲーム内のお金は「コイン」（`src/ui/currency.js` の `coin` / `coinText`）。「¥」は実際の課金の値段だけ。
- 画面に出す文は `t('日本語')`（`src/i18n/i18n.js`）で包み、`npm run i18n:check` で英語・韓国語・繁体字・スペイン語・タイ語の訳を足す（決まりは `docs/spec.md` の「言語」）。
- 有償ダイヤは端末で増やさない。付与は必ずサーバー（RevenueCat Webhook → `supabase/functions/revenuecat` → `iap_apply`）。
- 卵ガチャ限定種は図鑑・目標の発見数と採取地の達成報酬に数えない（コンプガチャ規制）。
- ガラスは `THREE.DoubleSide` と `depthWrite: false`。水槽内の物は水槽のローカル座標の子にする。
- ドロップシャドウ（`box-shadow` など）は使わない。
- 利用者について集めるデータを増やしたら、`public/privacy.html`・`ios/App/App/PrivacyInfo.xcprivacy`・App Store Connect の申告（ユーザーの作業）を同じ PR でそろえる。
- 利用者の記録は管理者だけが読める（RLS と RPC で `is_admin()`）。管理者ツールにもメールアドレスは出さず、表示名かユーザー ID の短縮にする。
- ゲームの URL を外（SNS・App Store・宣伝）に貼るときは `utm_source` を付ける（URL は `docs/sns/profiles.md`）。
- main へのマージで本番（GitHub Pages）に公開される。マージはユーザーの確認を取ってから。SQL を足した PR は、本番に適用されたのを確かめてからマージする。
