---
name: ios-release
description: AquariumStudio を iPhone アプリ（Capacitor）として出すときの手順。TestFlight・Codemagic・App Store 審査・ライブアップデート（OTA）・App内課金（RevenueCat）・アイコンや起動画面・プライバシー申告で使う。返答は日本語。
---

# アプリ化（iOS）の手順

最初に `docs/areas/ios.md` だけ読む。外部サービスの画面での手順が要るときだけ `docs/iphone-release.md` の該当する節を読む。

## 0. 前提
- Mac は無い。ビルドは Codemagic（`codemagic.yaml`）、実機確認はユーザーの iPhone の TestFlight。
- App Store Connect の状況は Skill `app-store-connect`（`asc`）、ビルドは Skill `codemagic` で見る。読み取りは確認なしでよい。**審査提出・公開・タグの push・商品や価格の変更は、ユーザーの了承を得てから。**
- Apple Developer・RevenueCat の画面操作と、契約・税・鍵の入力はユーザーが行う。
- 鍵・証明書・パスワードはチャットに書かせない（Codemagic や Supabase の Secrets に直接入れてもらう）。

## 1. コードを変えるとき
1. `git status -sb` → `git switch -c feat/ios-<短い名前> origin/main`。
2. アプリだけの分岐は `--mode app`（`vite.config.js`）と Capacitor の判定で行い、Web 版の動きを変えない。
3. 確認：`npx vite build --mode app` → `preview_start {name: "app-preview"}`（5177）で画面を確かめる（ほかのビルドと重ねない）。Web 版のビルドは PR の GitHub のチェックで確かめる。
4. `ios/` の中を手で直したら、`npm run app:build`（`cap sync`）で上書きされないか確かめる。

## 2. 課金（変えてはいけない所）
- 有償ダイヤの付与はサーバーだけ（RevenueCat Webhook → `supabase/functions/revenuecat` → `iap_apply`）。端末で増やすコードを書かない。
- 商品 ID は `src/management/walletData.js` の `STORE_IDS` と App Store Connect で同じ。ID は後から種類を変えられない。
- 値段の表示は App Store が返す値段を使う。ゲーム内のお金は「コイン」。

## 3. 審査に向けた点検（出す前に毎回）
- アイコン（1024px・透過なし）と起動画面が `ios/App/App/Assets.xcassets` に入っている。
- プライバシー：App Store Connect の「Appのプライバシー」と `PrivacyInfo.xcprivacy`（集めるデータ＝メールアドレス・ゲームの進行・購入履歴）。
- アカウントを作れるアプリは、アプリの中からアカウントを消せること（`supabase/delete_account.sql` と画面の入口）。
- 審査用のデモアカウントと、課金を試す手順を審査メモに書く。
- ガチャは提供割合を表示する（卵ガチャ・内装ガチャ）。
- ログインは メール・Google・Apple（ゲストの新規は 2026-12 に廃止）。Google を出すので Apple も必ず出す（4.8）。アカウント削除で Apple の連携も取り消す（`docs/social-login.md`）。アプリ内から外部の課金へ誘導しない。
- 審査ガイドラインは変わるので、提出の前に Apple の最新のページを確かめる（記憶で断言しない）。

## 4. 出し方は2通り
| 変えたもの | 出し方 |
|---|---|
| 遊びの調整・不具合の修正・画面の改善（Web のコードだけ） | main へのマージで OTA が届く（`src/app/liveUpdate.js`。`tools/ota/native.json` の `minNativeVersion` 以上のアプリだけ） |
| プラグイン・Info.plist・新しい機能・課金・ログイン・集めるデータ | 審査を通す版。`MARKETING_VERSION`（`project.pbxproj` の2か所）を上げる → `npm run ota:native` → `release_notes.json` → 了承後に `v<版>` のタグを push（審査提出まで自動） |
- 審査中は GitHub の Variables の `OTA_HOLD_NATIVE` にその版を入れ、公開されたら消す（消すまで OTA が届かない）。

## 5. ビルドが失敗したら
- Skill `codemagic` で失敗したステップを特定し、ログの原因の行を見てから直す。

## 6. 仕上げ
- `npm run docs:check` → `docs/areas/ios.md` の「いまの状態」「次にやること」を書き換える。手順が変わったら `docs/iphone-release.md` も直す。
- コミット → push → `gh pr create … --web=false`。マージはユーザーの確認後。
