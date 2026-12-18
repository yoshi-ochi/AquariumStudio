# モデル作成（魚類・ウミウシ・それ以外）

最終更新：2026-12-18

## 分け方（作り方が違うので Skill とセッションを3つに分ける）
| 分類 | 作り方 | Skill | 主なファイル |
|---|---|---|---|
| 魚類（＋ウミガメ・イルカなど輪郭をなぞる種） | 参考画像のトレース（Python の生成スクリプト） | `fish-model` | `src/expedition/creatureAnatomyPhotoNN.js` |
| ウミウシ | 三角形での組み立て（面の数を抑える） | `slug-model` | `src/expedition/creatureSlug.js`（部品と嚢舌類）、`creatureSlugCyerce.js`・`creatureSlugCyerceNigra.js`・`creatureSlugMantle*.js`（輪切り式のドーリス類）・`creatureSlugAeolid.js`・`creatureSlugDoris.js`・`creatureSlugPolycera.js`・`creatureSlugTritonia.js`・`creatureSlugShell.js`・`creatureSlugWing.js` |
| それ以外（クラゲ・イカ・タコ・甲殻類・カブトガニ・ペンギン・水鳥・ラッコなど） | 部品の組み立て。手足のある動物の体は一枚の皮（`creatureSkin.js`） | `creature-model` | `src/expedition/creatureSoft.js`（入口）、`creatureSoftJelly.js`・`creatureSoftCephalopod.js`・`creatureSoftHanaika.js`・`creatureSoftCrustacean.js`・`creatureSoftPenguin.js`・`creatureSoftOtter.js`・`creatureSoftWader.js`・`creatureSoftHerp.js`（イモリ・ウーパールーパー）・`creatureSoftCroc.js`・`creatureSoftTortoise.js`、部品は `creatureKit.js`（両生類・爬虫類は `creatureHerpKit.js` も） |

**参考画像のある作り方（画像登録型）と無い作り方（参照なし型）の2つがあり、依頼の文から決める：`docs/model/modes.md`**（判定の表・情報の補完・確認・本番への流れ・報告の形。3つの Skill に共通）。弾ごとの工夫とユーザーの指示は `docs/model/fish.md`・`slug.md`・`creature.md`（作る分類のものだけ読む）。

## いまの状態
- 本番の生き物は267種（うちウミウシ55種）。追加予定でモデル待ちは527種（うちウミウシ146種）。
- 採取地は24か所が地図に出ている。種が3種そろうまで出ないのは、ミシシッピ川（2種）・アフリカの川と湖（2種）・メコン川（2種：テッポウウオ・アジアアロワナ）・南極海（1種）・有明海（0種）。
- 最新は第30弾（アジアアロワナ、参照なし型、2026-12-18、#377）。次は第31弾（第27弾は未採用のダンゴウオが使ったので欠番）。生成スクリプトは本体のフォルダの `reference/fish/_gen/genNN.py`（第29・30弾も写してある）。
- 組み立てで作った種は12種（クラゲ4・オウムガイ・ハナイカ・モンハナシャコ・ラッコ・ペンギン2・ハシビロコウ・フラミンゴ）。ハナイカは 2026-12-18 に参照なし型で作り直した（#372）。
- **マージ待ち（マージ＝公開はユーザーの確認後）**：両生類・爬虫類の第2弾（アカハライモリ・ウーパールーパー4系統・イリエワニ・ケヅメリクガメ、計7種）。ブランチ `fish/herps-batch2` の PR。ユーザーの指示で4種とも参照なし型で作り直し、見た目の確認をもらった（2026-12-19。作り方は `docs/model/creature.md`）。公開日（2026-12-19）と配信サムネイルは記録済み。ウーパールーパーの4系統は別の種（2026-12-19 ユーザーの決定）。

## 作らない種（ユーザーが名指しするまで）
- 保留：イロカエルアンコウ・クマドリカエルアンコウ（トレースは `gen28_i.py`・`gen28_j.py`）、キタマクラ、キハダ、セミエビ（`gen25_hold_semiebi.py`）、イイダコ、アデリーペンギン（モデルはある。`model: true` を外してある）。
- 廃止：アブラボウズ、フリソデエビ、ダンゴウオ（2026-12-02。体のつくりが破綻。作り直すなら `docs/model/fish.md` の「ダンゴウオ」の指示に従う）。
- 参考画像の差し替え待ち：クエ（青く斜め）、ソラスズメダイ（別種に見える）、アカククリ（ぼやけ・緑かぶり）、ヘコアユ（2匹重なり）、ブチウミウシ・フジタウミウシ（届いた画像は別の種だった）。

## 次にやること
- 両生類・爬虫類の第2弾：ケヅメリクガメは卵ガチャ（爬虫類）に置く（2026-12-19 ユーザーの決定）。マージすると両生類が5種になり、両生類の卵ガチャが開く（3種以上で開く。爬虫類は2種で開かないので、イリエワニとケヅメリクガメは爬虫類がもう1種そろうまで手に入らない）。組み立てのコードで作った種なので、iPhone アプリにはアプリの更新（OTA か審査）で届く。マージ後は上の「組み立てで作った種」を19種に直す。
- メコン川にもう1種足す（3種そろうと地図に出て、アジアアロワナが手に入るようになる）。
- カクレクマノミ（ミッドナイト）の公開日が未記録（Issue #356。`npm run species:release` が今日の日付で足そうとする）。
- 画像が届いた未作成の種を、「追加予定（採取地あり）」（`speciesRoster.js` の PLANNED）から順に作る。`npm run species:pull` は本体のフォルダで、main を最新にしてから実行する（古いと、公開済みの種が「情報が未補完」として `reference/fish/_custom.json` に戻る）。
- 作りが粗い種（良い画像が届けば作り直す）：サザナミヤッコ、フレームエンゼルフィッシュ、ポリプテルス、アリゲーターガー、ナベカ。
- 不具合と改善の Issue：ひれの段が泳ぎで離れる（#376）、リーフィーシードラゴンの採取地（#371）、体色の型の出し分け（#164）、スナメリの尾びれ（#149）、書き出しの弾の番号（#165）、新しい体形と `species:add`（#118）、ウミウシの動き（#144・#145）。

## 決まりごと（3分類に共通。手順は `docs/model/modes.md`）
- 方式は種ごとに決め、作り始める前に1行で伝える。総称の種は作らない。
- 登録画像のメインはユーザーが選ぶ。`memo.txt` は必ず読む。参考画像は計測にだけ使い、アプリに組み込まない。
- 形態の特徴を毎回調べ、調べたことと反映したことを報告する。参照なし型は、数値の出典と推定で決めた値も書く。
- ユーザーの確認をもらってから本番へ。
- 卵ガチャ限定種（`src/gacha/gachaSpecies.js`）と水族館スタンプ限定種（`speciesPlannedVisit.js`、7種。館との対応は `src/stamps/aquariums.js`）も、同じ2つの方式で作る。

## 関連ファイル
- 種のデータ：`src/expedition/speciesRoster.js`（予定種）、`speciesPlannedJapan.js`・`speciesPlannedReef.js`・`speciesPlannedWorld.js`・`speciesPlannedSlug.js`（ウミウシ）・`speciesPlannedVisit.js`（水族館スタンプ限定）、`speciesReleases.js`（公開日）
- 組み立ての入口：`src/expedition/creatureBuilder.js`、行動は `behaviorData.js`（渓流魚を足すときは `ID_BEH` に `station`＝流れに向かう定位を付ける。値の意味は `stationData.js`）
- 取り込み：`tools/species-pull.mjs`、`tools/fish-intake/README.md`、管理者ツールの「モデル待ち」タブ（`src/admin/adminModeling.js`・`src/admin/modelingAdd.js`）
- 和名だけの種の補完：`docs/species-add.md`、`tools/species-add.mjs`（検証と追記）、`tools/species-lib.mjs`、`src/admin/intakeNames.js`
- 確認：`tools/model-viewer/`（`npm run viewer`、起動名 `model-viewer`）。参考画像はワークツリーでも本体のフォルダから出る（`tools/species-lib.mjs` の `referenceDir`）。一覧は分類のタブ（魚類・ウミウシ・クラゲ・イカ・タコ・エビ・カニ・海獣・鳥類・両生類・爬虫類）で分かれる。分類は体形から決め、定義は `src/expedition/speciesCategories.js`（体形と分類が合わない種は和名で指定）。管理者ツールの「魚種」「モデル待ち」タブも同じ定義の分類タブで絞り込める（`src/admin/categoryTabs.js`）
