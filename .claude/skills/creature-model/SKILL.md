---
name: creature-model
description: 魚類とウミウシ以外の生き物（クラゲ・イカ・タコ・エビ・カニ・カブトガニ・チンアナゴ・両生類・爬虫類・鳥・ラッコなど）の3Dモデルを部品の組み立てで作るときの手順。参考画像を見て作る「画像登録型」と、調べた数値から作る「参照なし型」を依頼の文から選ぶ。「クラゲを作って」「カニの画像が届いた」「画像なしでイカを作って」で使う。返答は日本語。
---

# 魚類・ウミウシ以外のモデル作成（組み立て）

## 0. 方式を決める（最初に必ず）
`docs/areas/model.md` と `docs/model/modes.md` を読み、依頼の文から**種ごとに**方式を決めて、1行で伝えてから始める。
- **画像登録型**：画像が添付された・「この画像で」「画像が届いた」・種名だけで `reference/fish/<和名>/main.*` がある。
- **参照なし型**：「画像なしで」「参照しないで」「調べて作って」・種名だけで登録画像が無い。
- 情報の補完・確認・本番への流れ・報告の形も `docs/model/modes.md`（ここには書かない）。
- 過去の作り方とユーザーの指示は `docs/model/creature.md`（「ユーザーから受けた指示」は毎回読む。哺乳類のあし・ひれは `docs/model/fish.md` の指示も）。

## 1. どの Skill で作るか
| 生き物 | 作り方 | Skill |
|---|---|---|
| 横から見た輪郭で形が決まる種（魚・サメ・エイ・ウミガメ・イルカ・アザラシ・海牛類など） | 輪郭から作る | `fish-model`（ウミガメは `topView`、水平な尾びれは `plates`） |
| ウミウシ | 三角形の組み立て | `slug-model` |
| クラゲ・イカ・タコ・甲殻類・カブトガニ・チンアナゴ・タツノオトシゴ、手足のある種 | 部品の組み立て | この Skill |

迷ったら、体が1つの輪郭で表せるか（→ `fish-model`）、脚や腕で形が決まるか（→ この Skill）で決める。

## 2. 形態の調査（毎回）
- 体の区分（傘と口腕・外套と腕・甲と脚）、脚や腕の本数と長さの比、色と模様、発光の有無、全長を調べ、報告に書く。

## 3. 作り方
- 入口は `src/expedition/creatureSoft.js`（`BUILDERS`）。体形ごとのファイル：クラゲ `creatureSoftJelly.js`（古い種は `creatureBuilder.js` の `jellyParts`）、オウムガイ `creatureSoftCephalopod.js`、ハナイカ `creatureSoftHanaika.js`、シャコ `creatureSoftCrustacean.js`、ペンギン `creatureSoftPenguin.js`、水鳥 `creatureSoftWader.js`（海鳥は `creatureSoftSeabird.js`・`creatureBirdKit.js`）、ラッコ `creatureSoftOtter.js`。作り分けは種のデータの `kind`。全長1に正規化。
- **4本の脚で立つ哺乳類（クマなど）は `docs/model/mammal.md` の方法（骨格 → 筋肉 → 1枚の皮。`tools/mammal/`）で作る**。胴に脚の筒を差し込まない。
- それ以外の手足のある動物の体は、立体を組み合わせず**一枚の皮**で作る（`creatureSkin.js` の `skin`・`skinLoft`。首と頭の境に継ぎ目を出さない）。部品は `creatureKit.js`、泳ぐ・食べる・潜る姿勢は `creaturePose.js` の `setPose`・`tagLimb`、半陸生の動きの値は `semiData.js`。
- 使える部品（`helpers`）：`grid`（曲面）、`fin`（薄い膜）、`solid`（球や円柱などの塊）、`tint`。細い脚は `rod`、目は `eyes`。
- **まず既存の体形で作れないか見る**：種のデータ（`c`）の値で作り分ける（例：`longLegs`、`ringBands`、色、`len`）。足りない違いだけを、値で切り替える分岐として足す。
- 新しい体形が要るとき：
  1. 別ファイル（`creatureSoftXxx.js`）に関数を書き、`BUILDERS` に体形名で登録する。
  2. 底で暮らす種は `BENTHIC_FORMS`、動かない種は `STATIONARY_FORMS` に足す。
  3. 行動は `src/expedition/behaviorData.js`（体形ごとの既定・種ごとの上書き・`GROUND`）。
- 種のデータ（`src/expedition/speciesRoster.js` と `speciesPlannedJapan.js`・`speciesPlannedReef.js`・`speciesPlannedWorld.js`）に `model: true` を付けると本番に出る。保留に戻すときは `model: true` を外す。
- 発光する種は anatomy の `glow`（`pts`・`hex`・`halo`）。水槽が暗いほど強く光る。
- 面の数は控えめに（球は分割を少なく）。水槽に群れで入る種ほど軽くする。


### 画像登録型
- 横から見た背の線と腹の線を参考画像の px で読み、`fromImage` で断面にする。脚・腕の付け根と長さの比、模様の位置も画像から測る。

### 参照なし型
1. `docs/model/modes.md` の 3B の表（体の区分ごとの長さと幅の比、脚・腕の本数と長さの比、ひれの範囲、模様の数）を作り、モデルのファイルの先頭に出典つきで書く。
2. 外套・胴・傘などの本体を比から作り、脚・腕・ひれを付ける。接地する種は、どこで体を支えるかも記載から決める。
3. 模様が面の格子に沿って見えるときは、三角形ごとに重心の位置から色を決める（手本：`creatureSoftHanaika.js` の `skin`）。底から浮いた体は `wound` で面の向きをそろえる。

## 4. 確認と本番反映
`docs/model/modes.md` の 4〜6。新しい作り方と指示は `docs/model/creature.md` に足す。
