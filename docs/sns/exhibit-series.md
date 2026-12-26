# 展示水槽のリール（Day 18〜40）

水族館の展示を再現した水槽を、ガラスの外と中から映す。1 Day＝3種、1日1本（2026-12-25〜2027-01-16、10:00）。表紙の配置（Day・題・「ほしい生き物、コメントで募集中」）は Day 15〜17 と同じ。背景は回ごとに変える。

## 道具
- `tools/reel/reelExhibit.js`（展示の組み立て）、`exhibitLayouts.js`（岩組・砂地・海藻・川）、`reel19.js`〜`reel41.js`（Day N＝`reel(N+1).js`）。回の文は `exhibitDays.json`（キー＝Day）。
- 仕上げ：`node tools/reel/exhibitBuild.mjs <Day> <コマのフォルダ>`（MP4・声と曲・表紙・投稿の下書き JSON）。`--post` で JSON だけ作り直す。
- 動画の大きさは実物の比ではない（演出）。投稿文の末尾に書く。音声は「VOICEVOX:ずんだもん」。
- 下書きは `npm run sns:add -- docs/sns/posts/reel-NN.json`。承認は管理者ツールの「SNS予約」でユーザーが行う。

## 裏取り（2026-12-25。Gemini は週枠切れのため、自分の検索で調べた）
断定を避けたもの：ホホベニモウミウシは和名と学名の対応を確認できず、属レベルの話にとどめた。イチゴミルクウミウシは見た目だけを書いた。ヨロイザメは「発光が報告された」、ミツマタヤリウオは属の話。ダイオウグソクムシは個体の記録。ヤシガニの咬合力は推定値。ベニクラゲは「呼ばれる」。ワモンアザラシ・ダイオウイカの数値は英語版 Wikipedia 等が主で、公開前に再確認してよい。

| 種 | 根拠 |
|---|---|
| パンダツノウミウシ | seaslug.world/species/trapania_naeva |
| ラッコ・ゴマフアザラシ | 動物園・新聞の記事（一次資料ではない） |
| バイカルアザラシ | animaldiversity.org/accounts/Pusa_sibirica |
| ミツクリザメ | hokudai.ac.jp/news/160708_shark_pr.pdf、nature.com/articles/srep27786 |
| ラブカ | gmnh.pref.gunma.jp bulletin05_3.pdf |
| ヨロイザメ | fishbase.se（Dalatias licha）、2021年 Frontiers in Marine Science |
| アブラボウズ | 厚生労働省 自然毒のリスクプロファイル animal_det_08 |
| アカグツ | australian.museum（Halieutaea stellata） |
| 両生類・爬虫類・北の海 | en.wikipedia（各種）、札幌市円山動物園、秋田市大森山動物園 ほか |
| クマノミ・ヤッコ | fishbase.se（各種）、fishesofaustralia.net.au |
| イルカ・ウミガメ | 国立科学博物館 海生哺乳類図鑑、NOAA Fisheries |
| サメ・ウツボ・チンアナゴ | floridamuseum.ufl.edu、fishbase.se、australian.museum、calacademy.org |
| ミミックオクトパス・メジロダコ | utmsi.utexas.edu、afpbb.com/articles/-/2675246 |
| ダイオウグソクムシ・ヤシガニ | 鳥羽水族館の報道、PLOS ONE（PMC5120803） |
| アユ〜ペンギン | fishbase.se、antarctica.gov.au、datazone.birdlife.org ほか |
| カニ・クラゲ | 京都府・北海道の水産資料、京都大学プレスリリース、加茂水族館 |

## 採取地・入手方法（ゲームのデータ `creatureData.js`）
採取地は各 Day の投稿文の「会える場所」に種ごとに書く。哺乳類は海獣ガチャ、両生類・爬虫類・鳥類はそれぞれのガチャ、スタンプ限定種は「水族館スタンプで入手」。
