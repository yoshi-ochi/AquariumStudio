# 配信コンテンツ（アプリの審査なしで生き物を届ける）

iPhone アプリは画面のファイルを中に入れて出すので、そのままでは新種のたびに審査が要る。
写真をトレースした体（`ANATOMY[id]`）はデータだけで組み立てられるので、Web版と一緒に配信し、アプリが起動時に取り寄せる。

## 流れ
1. いつもどおりモデルを作り、`npm run species:release` → PR → main へマージ。
2. Web版のビルド（`vite.config.js` の `contentPlugin`）が `dist/content/` を作り、GitHub Pages に出す。
   - `content/index.json`：種ごとの中身のハッシュ `h` と、必要なアプリの段階 `need`。新しい採取地の定義。
   - `content/species/<id>.json`：生き物の定義・体（`anatomy`・`lite`）・漁法・解説・行動・捕れる採取地。
3. アプリは起動時（管理者設定の反映より前）に一覧を読み、**アプリに入っていない種だけ**取り寄せて端末（IndexedDB）に残す（`src/content/remoteContent.js`・`remoteSpecies.js`）。通信できなければ前回の一覧と残した分で動く。
4. 捕れる種がそろった採取地は地図に出る。サムネイルは端末で撮る。

## 届かないもの（アプリの更新が要る）
- 組み立てのコードで作る種（`model: true`。ウミウシ・クラゲなど）、新しい体形や部品のコード。
  新しいコードが要る種は予定種の項目に `need: 2` などを付け、`CONTENT_LEVEL`（`src/content/remoteContent.js`）を上げたアプリだけが受け取る。
  アプリに無い体形の種は自動で受け取らない。
- 内装・ガチャの品・実際のお金（¥）の新しい商品（商品は必ず審査）。
- 既にアプリに入っている種のモデルの直し（届くのは新しい種だけ）。名前・レア度・採取地などは管理者ツールで変えられる。

## 使用量
- 置き場所は GitHub Pages（Supabase は使わない）。全体で約1.2MB（圧縮して約0.5MB）、一覧は約10KB（圧縮して約5KB）。
- 端末ごとに、起動のたびに一覧1回と、新しい種だけ（1種およそ6KB、大きいもので60KB）。Pages の目安（月100GB）に対して十分小さい。

## 確かめ方（開発）
`dev-offline` を開き、コンソールで `localStorage.setItem('aq-content-test', 'benizake,yamame')` → 読み込み直す。
その種が入っていない古いアプリを再現し、開発サーバーの `/content/` から取り寄せて加わる（`CREATURES` の `remote: true`）。終わったら `localStorage.removeItem('aq-content-test')`。
アプリ用ビルドを手元の配信で試すときは `VITE_CONTENT_URL` で読み先を変えられる。
