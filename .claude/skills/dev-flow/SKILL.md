---
name: dev-flow
description: AquariumStudio の Web本体・管理者ツール・サーバー（Supabase・Worker）を開発するときの手順。機能追加・不具合修正・「直して」「実装して」「PRを作って」で使う。返答は日本語。
---

# 開発の手順

最初に `docs/areas/dev.md` だけ読む。触る機能の仕組みと未確認は `docs/dev-notes.md` の該当する節、仕様は `docs/spec.md` の該当する節（`grep -n "^## "` で見出しを探す。全文は読まない）。

## 1. 着手
1. `git status -sb` で今のブランチと未コミットを確かめる。ほかの作業の変更があれば触らずに報告する。
2. `git fetch origin main` → `git switch -c <feat|fix|chore>/<短い名前> origin/main`。
3. 新しいワークツリーでは `npm ci`（本体のフォルダの `node_modules` は使えない）。
4. 対応する Issue が無ければ `gh issue create --title "…" --body "…"` で作る。作業中に見つけた別の不具合も Issue にする（その場では直さない）。

## 2. 調べ方（トークン節約）
- まず Grep / Glob で場所を絞り、必要な範囲だけ Read する。大きいファイル（`src/main.js` や `src/ui/` の各画面）は行を指定して読む。
- フォルダの役割は `docs/spec.md` の「フォルダの地図」。
- 原因を特定してから直す。推測で複数の案を試さない。

## 3. 実装
- ロジック・データ・UI・3D を別ファイルに。300行を超えそうなら分ける。既存の構成は作り変えない。
- 画面に出す文は `t('日本語')`（`src/i18n/i18n.js`）で包み、`npm run i18n:check` が出す未訳を `src/i18n/en/`・`ko/`・`zh-TW/`・`es/`・`th/` に足す（香港と簡体字は自動）。
- お金の表示は `src/ui/currency.js` の `coin`（HTML）／`coinText`（文字だけ）。文字として出す所に `coin` を使わない。
- ガラスは `THREE.DoubleSide` と `depthWrite: false`。水槽内の物は水槽のローカルの子。ドロップシャドウは使わない。
- Supabase の SQL を足したら、本番への適用が要ることを PR に書く（適用はユーザー）。

## 4. 確認
1. `npm run i18n:check`。ビルドは手元でせず、PR の GitHub のチェック（本体と管理者ツール）で確かめる。種・水槽・オブジェの形を変えたら配信サムネイルも撮り直す（`docs/model/modes.md` の「本番へ」）。
2. 画面に出る変更は `preview_start {name: "dev"}`（ログインなしなら `dev-offline`、管理者ツールは `admin`）で開き、操作して確かめる。コンソールのエラーも見る。`src/expedition/`・`src/tanks/`・`src/building/` を触ったら、オフラインの画面で `__app.applySnapshot(JSON.parse(JSON.stringify(__app.snapshot())))` を実行し、セーブの読み込みが止まらないことも確かめる（#474）。
3. 確かめられなかったこと（ログインが要る・実機が要るなど）は、そのまま報告と PR に書く。

## 5. 仕上げ
1. `npm run docs:check` を実行し、`docs/areas/dev.md` は短い1行で、仕組みと未確認は `docs/dev-notes.md` に書き換える（仕様が変わったら `docs/spec.md` も）。
2. `git commit -m "type(scope): 説明"` → `git push -u origin <branch>` → `gh pr create --title "…" --body "Resolves #<番号>" --web=false`。PR にまとめる単位は `CLAUDE.md` の「PR のまとめ方」。
3. `gh pr checks <番号>` でビルドを確かめる。失敗なら `gh run view <run> --log-failed` を読んで直す。
4. マージはユーザーの確認を取ってから（main へのマージで本番に公開される）。

## 報告の形
- 変えたこと（ファイルと要点を1〜3行）／確認したこと／確認できなかったこと／PR のリンク。
