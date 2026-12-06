# 水槽用流木の調べもの（2026-12-05）

`species.html`（水槽用流木5種）を作るときに調べた、流木の形と質感。

| 種類 | 形 | 表面 | 色 | 置き方 | 当てた形 |
|---|---|---|---|---|---|
| ブランチウッド（ADA） | 細い枝がうねりながら何本も出る | 枝と根の端は人の手で切ってある（ADA は切り口をウィローモスで隠すよう勧めている） | こげ茶 | 単体で置き、株の根元を中景の水草で隠す | 枝分かれ |
| ホーンウッド（ADA） | 枝が少なく、まっすぐな所と曲がる所がある | 野性的な肌 | 茶〜赤み | 何本か組み、曲線を生かして中央にアーチを作る | アーチ |
| スパイダーウッド | 枝の多い、ねじれて入り組んだ形。株から細い根が四方へ | 細い枝と割れ目 | 明るい茶〜赤茶 | ネイチャー系の主役。苔を付けて盆栽風に | ねじれ |
| モパニ | こぶと渦のある根の塊。上より横に広がり、くぐれる穴ができる | 外側はなめらか、内側は凹凸が多い | 外は明るい黄土、くぼみは濃いマホガニーの2色 | 横長の主役。背の高い水槽には向かない | 根張り |
| マレーシア流木 | 株や根の塊が多く、ずんぐり。細い枝は少ない | 風化してなめらか | こげ茶〜黒に近い | 地味な脇役 | 倒木 |

ほかに見たもの：マンザニタ（細く華奢な枝、なめらか、先がとがる、白っぽい）、レッドムーア（スパイダーウッドに似た密な根、赤茶）。

## 作り方への落とし込み
- 骨組み：`gen/woodSkeleton.js`（枝を少しずつ伸ばし、ゆらぎ・曲げ・らせん・節の折れを足す）、種類ごとの組み立ては `gen/woodSpecies.js`。
- 肉付け：`gen/woodMesh.js`（楕円＋ねじれる溝＋こぶ、付け根のふくらみ、先は折れ口・削れ・とがり）。三角形を目標数（既定 3000）の ±8% に合わせる。
- 表面：`gen/barkTexture.js`（繊維・ひび・虫食いを種類ごとの強さで描く。画像ファイルなし）。色は頂点色。

## 出典
- ADA 素材紹介：https://www.adana.co.jp/en/contents/products/materials/detail02.html
- ADA 流木の記事：https://www.adana.co.jp/en/aquajournal/ada-layout-material-ryu-boku/
- TFH（天野尚）：https://www.tfhmagazine.com/articles/aquatic-plants/driftwood-structure-in-the-nature-aquarium-full-article
- TFH：https://tfhmagazine.com/articles/freshwater/the-dramatic-design-of-driftwood-full
- Gensou：https://gensou.sg/?p=42050
- Aquascaping Love：https://aquascapinglove.com/basics/planted-aquarium-hardscape-essentials-part-3-wood-used-aquascaping/

写真は見ていない（このときの作業環境では画像を開けなかった）。文章の説明と一般的な見た目から形にした。
