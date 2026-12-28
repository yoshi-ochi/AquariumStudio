# ミニゲーム試作室

アプリ内ミニゲーム20本（`app/a01`〜`a20`）と、別アプリ向け10本（`solo/s01`〜`s10`）の試作。本体のビルドには入らない。

- **開く**：起動名 `minigame-lab`（`node tools/minigame-lab/dev/server.mjs`、http://localhost:5195/）。判定とメモは端末に残り、「判定をコピー」でまとめて取り出せる。
- **作り**：依存なしの ES モジュールと Canvas 2D（横390の縦画面）。1本1ファイルで `create(g)` が `update / draw / down / move / up / bot` を返す。共通部品は `kit/`、一覧は `catalog.js`、画像は `public/thumbs/`。

| 道具（`tools/minigame-lab` で実行） | すること |
|---|---|
| `node dev/sim.mjs [id …] [--n=6]` | 自動プレイで、落ちないか・終わるか・腕の差が点に出るかを見る |
| `node dev/stages.mjs s04 '<保存データ>' m- 5` | 面ごとの難しさを見る |
| `node dev/touch.mjs [--small] [id …]` | 実際のブラウザで、開く→遊ぶ→閉じるをタッチで通す |
| `node dev/shot.mjs <出力先> a01:20 … [--card]` | 途中の画面を撮る（`--card` で一覧の画像を作り直す） |
| `node dev/make-ice.mjs` | ペンギンすべりの面を作り直す（解けることを確かめたものだけ） |
| `node dev/pack.mjs <出力先>` | 使う画像だけを入れた、配れるひとまとめを作る |
