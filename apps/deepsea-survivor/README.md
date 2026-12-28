# 深海サバイバー（仮の名前）

アクスタとは独立した単体アプリ。試作は `tools/minigame-lab/solo/s07-survivor.js`。計画と判断待ちは `PLAN.md`。

独自の仕組みは「深さと水圧」（`src/data/depth.js`）：下へ泳ぐほど深く、敵は強く、光は多い。

依存なしの ES モジュールと Canvas 2D。本体のビルドには入らない。

| 場所 | 役割 |
|---|---|
| `src/data/` | 数値だけ（主人公・力・敵・深さ・絵の範囲） |
| `src/game/` | 潜水の処理。画面も音も知らず、起きたことを `on(種類, …)` で知らせる。`World.snapshot()` で途中を保存できる |
| `src/view/` | Canvas の描画と演出 |
| `src/ui/` | HTML の画面（はじめ・3択・中断・結果・設定） |
| `src/platform/` | 音・振動・保存・指の操作（アプリでは Capacitor の部品を使う） |
| `src/i18n/` | 画面の文は `t('日本語')`。データの `name`・`note` は表示する所で `t()` に通す |

| 道具（このフォルダで実行） | すること |
|---|---|
| `node dev/server.mjs` | http://localhost:5197/ で開く |
| `node dev/sim.mjs [--n=24] [--hero=chochin] [--perm=5] [--plan=shallow] [--skill=1]` | 自動プレイで、勝てる割合・点・レベルを見る |
| `node dev/touch.mjs [出力先] [--size=375x667]` | 本物の入力で、起動から結果までを通す |
| `node dev/shot.mjs <出力先> 130:0.7:hotaruika …` | 途中の場面を撮り、1コマの時間を測る |
