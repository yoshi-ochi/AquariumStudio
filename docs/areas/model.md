# モデル作成（魚類・ウミウシ・それ以外）

最終更新：2026-12-24

## 分け方（作り方が違うので Skill とセッションを3つに分ける）
| 分類 | 作り方 | Skill | 主なファイル |
|---|---|---|---|
| 魚類（＋ウミガメ・イルカなど輪郭をなぞる種） | 参考画像のトレース（Python の生成スクリプト） | `fish-model` | `src/expedition/creatureAnatomyPhotoNN.js` |
| ウミウシ | 三角形での組み立て（面の数を抑える） | `slug-model` | `src/expedition/creatureSlug.js`（部品と嚢舌類）、`creatureSlugCyerce.js`・`creatureSlugCyerceNigra.js`・`creatureSlugMantle*.js`（輪切り式のドーリス類）・`creatureSlugAeolid.js`・`creatureSlugDoris.js`・`creatureSlugPolycera.js`・`creatureSlugTritonia.js`・`creatureSlugShell.js`・`creatureSlugWing.js` |
| それ以外（クラゲ・イカ・タコ・甲殻類・カブトガニ・ペンギン・水鳥・ラッコなど） | 部品の組み立て。手足のある動物の体は一枚の皮（`creatureSkin.js`） | `creature-model` | `src/expedition/creatureSoft.js`（入口）、`creatureSoftJelly.js`・`creatureSoftCephalopod.js`・`creatureSoftHanaika.js`・`creatureSoftMendako.js`・`creatureSoftDaiou.js`・`creatureSoftMizuhiki.js`・`creatureSoftVampire.js`（この3つの共有部品は `creatureCephKit.js`）・`creatureSoftChaunax.js`・`creatureSoftAkagutsu.js`・`creatureSoftTakaashi.js`・`creatureSoftCrustacean.js`・`creatureSoftPenguin.js`・`creatureSoftOtter.js`・`creatureSoftWader.js`・`creatureSoftSeabird.js`・`creatureSoftHerp.js`（イモリ・ウーパールーパー）・`creatureSoftUrodele.js`・`creatureSoftFrog.js`・`creatureSoftLizard.js`・`creatureSoftIguana.js`・`creatureSoftCroc.js`・`creatureSoftTortoise.js`・`creatureSoftDolphin.js`・`creatureSoftPinniped.js`・`creatureSoftPenguinSpecies.js`・`creatureSoftBear.js`・`creatureSoftAmphiMammal.js`（四足の哺乳類。形は `tools/mammal/`）・`creatureSoftSalamander.js`・`creatureSoftManta.js`（この6つの共有部品は `creatureZone.js`）、部品は `creatureKit.js`（両生類・爬虫類は `creatureHerpKit.js` も） |

**参考画像のある作り方（画像登録型）と無い作り方（参照なし型）の2つがあり、依頼の文から決める：`docs/model/modes.md`**（判定の表・情報の補完・確認・本番への流れ・報告の形。3つの Skill に共通）。弾ごとの工夫とユーザーの指示は `docs/model/fish.md`・`slug.md`・`creature.md`（作る分類のものだけ読む）。

## いまの状態
- **実在の変色個体・品種（97種191点。アルビノ・白変・黄変・黒化・改良品種・ロングフィンなど）を作り、繁殖で生まれるようにした**（ブランチ `fish/color-morphs`、ユーザーの確認待ち）：`src/morphs/`・`src/breeding/variantKinds.js`。しくみは `docs/model/morphs.md`。
- **幼体のモデル484種**（保育の段階で表示）：`docs/model/juvenile.md`。後から公開した約260種の分は無い。
- 本番の生き物は1,002種（うちウミウシ256種）、モデル待ちは232種。
- **ウミウシ第18〜23弾（22種、参照なし型）を 2026-12-27 に公開した（#524）**：30種のうち8種（クチナシイロ・ミスジアオイロ・ダイアナ・セトイロ・トウモンリュウグウ・コソデ・ベニヤカタガイ・オオアリモ）は第105・106弾と重なったので、公開済みの第105・106弾の形を使う（`creatureSlug*.js` に残る8種の形は使われない）。着底生物は8種にも付く。30種のうち12種は餌調査待ち。
- **第87・88・91〜94・101〜106弾（新種140種、すべて参照なし型）は、ユーザーの確認をもらい、2026-12-25 に公開した（#551）**：カエル7・ヘビ19・クジラ類14・鳥7・ウミウシ30・貝10・底生生物9・クラゲ30・話題の生き物14。表は `docs/model/batch87-106.md`。
- **第70〜80弾（新種60種、すべて参照なし型）は、ユーザーの確認をもらい、2026-12-24 に公開した（#547）**：深海魚10・海獣6・水辺の哺乳類と爬虫類・両生類12・甲殻類9・頭足類6・クラゲなど5・棘皮動物6・貝など6。種と弾の表・組み立ての口（`src/expedition/batches/`）・確認の道具（`tools/batch/`）は `docs/model/batch70-80.md`、数値と出典は `docs/model/batches/NN.md`。図鑑のジャンル「ヒトデ・貝」と採取地「メイン湾」を足した。
- **第60〜69弾（ダイビングで人気の93種、すべて参照なし型）は、ユーザーの確認をもらい、2026-12-23 に公開した（#507）**。ミノカサゴ・ネッタイミノカサゴ・キリンミノ・ウミスズメ・コンゴウフグ・ミナミハコフグは公開の直後に取り消した。カエルアンコウは作り直して公開したあと廃止した。クマドリカエルアンコウ・イロカエルアンコウは、かたまりの肉付け（`creatureFrogfishKit.js`。`fish.md`）で、画像登録型で作った（`creatureSoftFrogfishClown.js`・`creatureSoftFrogfishPainted.js`）。すべてデータの体なので、マージだけで iPhone アプリにも届く。種と出典は `docs/model/fish-dive.md`、作り方は `docs/model/fish.md`、確認の画像は `reference/fish/compare_batch60.jpg`〜`69.jpg`（ワークツリー `diving-100`）。
- **ウミウシ第10〜17弾（94種、すべて参照なし型）は、ユーザーの確認をもらい、2026-12-23 に公開した（#506）**：これで登録済みのウミウシは全種にモデルがある（第6〜9弾は #501）。入口は `creatureSlugLofts.js`。着底生物は55種、29種は餌調査待ち、10種は着底する相手なし（`slugHostData.js` の `SLUG_HOST_PENDING`）。作り方は `docs/model/slug.md`。
- 採取地は41か所が地図に出る（2026-12-27 に奄美大島・墾丁・ラジャアンパットを追加。分布は GBIF の記録＝`tools/catch-records.mjs`）。漁法5つ・1漁法10種までの表（`npm run catch:plan`）で割り当てる。3種そろうまで出ないのは、アフリカの川と湖（1種）・有明海（2種）。
- 弾の番号：第50〜56・60〜88・91〜94・101〜106弾は公開済み（89・90は廃止で欠番、95は金魚の PR #554、96〜100は空き）。第57〜59弾は空き、第27弾は欠番。
- **第56弾（鳥の新種50種＋ツノメドリ、参照なし型）は、ユーザーの承認をもらい、2026-12-23 に公開した（#503）**：寸法の表 `creatureBird{Sea,Fowl,Wade,Shore,Song,Hunt,Tropic}.js` を `creatureBirdBuild.js` が組み立てる。種のデータは `src/gacha/gachaBirds.js`、動きは `birdLife.js`。作り方は `docs/model/creature.md`。第55弾（ペンギン2・海鳥4、#494）は 2026-12-23 に公開した：`creatureSoftPenguinWild.js`・`creatureSoftSeabird.js`・`creatureSoftSeabirdBig.js`。部品は `creatureBirdKit.js`。
- 第50〜54弾（15種、すべて参照なし型）は 2026-12-23 に公開した（#502）。キタゾウアザラシの案は破棄し、モデル待ちに戻した（理由は未確認）。ファイルと作り方は `docs/model/creature.md`（第50弾は `mammal.md` も）。
- 生成スクリプトは本体のフォルダの `reference/fish/_gen/genNN.py`（第33・34・36〜39弾だけはワークツリーの同じ場所）。
- 第49弾（再生成待ちの作り直し、参照なし型）は 2026-12-23 に公開した（#493）：カブトガニ（`creatureSoftKabuto.js`。予定種のアメリカカブトガニは前の形のまま）、ラッコ（`creatureSoftOtter.js`）、ケヅメリクガメ（`creatureSoftTortoise.js`）。イリエワニの案は不採用で、前のモデルのまま（理由は未確認）。曲がった背骨に沿う一枚の皮の部品は `creatureSpineKit.js`。作り方は `docs/model/creature.md`。
- 第46〜48弾（再生成待ちの作り直し、すべて参照なし型）は 2026-12-23 に公開した（#490〜#492）：甲殻類9種（カニは `creatureCrabData.js`＋`creatureSoftCrab.js`、エビは `creatureSoftLobster.js`・`creatureSoftShrimp.js`、`creatureSoftIsopod.js`。共通の部品は `creatureArthro.js`）、イカ・タコ4種（`creatureSoftOctopus.js`・`creatureSoftSurume.js`・`creatureSoftKouika.js`。腕と皮膚は `creatureCephArm.js`）、クラゲ4種（`creatureSoftNettle.js`・`creatureSoftSanderia.js`・`creatureSoftNemopilema.js`。共通は `creatureJellyKit.js`）。作り方は `docs/model/creature.md`。
- **第45弾（再生成待ちの魚類の作り直し。2026-12-22、すべて参照なし型）は、8種のうち5種をユーザーが承認し、公開した（#475）**：トゲチョウチョウウオ・ヒレナガハギ・フエヤッコダイ（`gen45.py`・`gen45_shape.py` → `creatureAnatomyPhoto45.js`、2,220〜2,836 枚）、チンアナゴ・ニシキアナゴ（`creatureSoftGarden.js`）。キングエンゼルフィッシュ・シマヤッコ・アデヤッコの案は破棄し、前のモデルのまま（理由は未確認）。作り方は `docs/model/fish.md`。
- 第44弾（再生成待ちの魚類、参照なし型）は 2026-12-22 に公開した（#472）：チョウチンアンコウ・フウセンウオ・オニイトマキエイ（組み立て。共通の部品は `creatureReliefKit.js`）・キイロハギ（`gen44.py`）。マツカサウオは2回目も不採用。作り方は `docs/model/fish.md`。
- 第41〜43弾（再生成待ちの魚類、参照なし型）は 2026-12-22 に公開した（#465・#466・#469）：`gen41.py`〜`gen43.py`。不採用はイシダイ・カゴカキダイ・アカメ・マツカサウオ。作り方は `docs/model/fish.md`。
- **第40弾（両生類・爬虫類。2026-12-21、すべて参照なし型）は5種を公開**：ファイアサラマンダー（登録名「マダラサラマンダー」を改めた。背の粒は指示で削除）・オキナワシリケンイモリ・コバルトヤドクガエル・ニホンヤモリ・ヒョウモントカゲモドキ。**イベリアトゲイモリとベルツノガエルは保留**（ユーザーの指示。`model: true` を外した）。フトアゴヒゲトカゲ（顔が不自然）とウミイグアナ（陸の姿勢にする）は直して形を見てもらう。作り方は `docs/model/creature.md`。
- **フトアゴヒゲトカゲを一から作り直した（2026-12-22、ブランチ `fish/futoago`、参照なし型）**：背骨の曲線に沿った断面で作る新しいファイル `creatureSoftPogona.js`（4,926 枚）。胸を起こして首を上げ、頭を背より高くした（ユーザーの指示）。あごひげ・後頭部・体側のとげ、背の斑、4本のあしを付けた。作り方は `docs/model/creature.md`。実機での見え方は未確認。
- 第33〜39弾・メンダコ・メガマウスザメ（2026-12-20〜21 に公開。#411・#412・#414・#415・#421・#427・#429〜#432）：魚は `gen33.py`〜`gen39.py`、ほかは組み立て。サクラダンゴウオは、ユーザーがモデルエディターで直した版（`src/expedition/edited/sakuradangouo.json`）を採用。作り方は `docs/model/fish.md`・`creature.md`・`mammal.md`。
- 両生類・爬虫類の第2弾（7種。#383、2026-12-19 に公開）：ウーパールーパーの4系統は別の種、ケヅメリクガメは生き物ガチャ（爬虫類）に置く（どちらもユーザーの決定）。

## 作らない種（ユーザーが名指しするまで）
- 保留：キタマクラ、キハダ、イイダコ。
- 廃止：ダンゴウオ（2026-12-02。体のつくりが破綻。作り直すなら `docs/model/fish.md` の「ダンゴウオ」の指示に従う）、カエルアンコウ（2026-12-23。理由は未確認。最後のモデルは git の d365942）、第81・84弾の17種（2026-12-24。再び候補に入れない。`docs/model/candidates.md`）、第89・90弾の淡水魚50種と第93・103弾の7種（2026-12-25。もとからモデル待ちの15種も作らない。イボヤギ・ハタゴイソギンチャク・オオシャコガイ・ムチヤギ・オオトゲトサカは水槽内オブジェクトにあるので生き物としては作らない。`docs/model/batch87-106.md`）。
- 参考画像の差し替え待ち：フジタウミウシ（届いた画像は別の種だった。ブチウミウシも同じだったので、第6弾で参照なし型で作った）。

## 次にやること
- **第81〜86弾（146種：魚14・底生30・両生類30・爬虫類27・哺乳類15・鳥30。参照なし型、平均2,184枚・最多3,266枚）は公開済み（2026-12-25）。実機での見え方は未確認、iPhone アプリにはアプリの更新で届く**。PR #551（`fish/world-240`）と重なる38種はこちらを残した。作り方と数値は `docs/model/batch81-86.md`・`batches/81.md`〜`86.md`。`gen81a〜e.py`・`kit81.py` はワークツリーの `reference/fish/_gen/` だけにある。
- 図鑑は2段の分類。種を足したら `npm run species:groups`。金魚は、モデルができたら `speciesGroups.js` に icon を足して焼く。
- 第87〜106弾の140種：水槽と実機での見え方は未確認。iPhone アプリにはアプリの更新で届く。
- 変色個体191点：iPhone での見え方の確認、出典が未確認の143点の裏取り、第70〜80弾の新種60種の調査。
- 公開済みの弾（第34〜80弾、メンダコ・タカアシガニの作り直しを含む）：大きい水槽と実機での見え方は未確認。組み立ての種は、iPhone アプリにはアプリの更新（OTA か審査）で届く。
- 南極海の説明文「コオリウオが暮らす」は、まだいない種（モデル待ち）を指している。キタゾウアザラシ・マツカサウオは、直す点をユーザーに聞いてから作り直す。
- 取り消した6種（ミノカサゴ・ネッタイミノカサゴ・キリンミノ・ウミスズメ・コンゴウフグ・ミナミハコフグ）：直す点をユーザーに聞いてから作り直す。ほかの93種：大きい水槽と実機での見え方・動きは未確認。体高の比は Gemini の調べで、原典との照合はしていない。`gen60.py`〜`gen69.py`・`kit60.py` は、ワークツリーを片付ける前に本体の `reference/fish/_gen/` へ写す。
- 第41弾の6種：実機での見え方は未確認。イシダイ・カゴカキダイは、直す点をユーザーに聞いてから作り直す（`gen41.py` をそのまま書き出すと2種も本番に入るので注意）。
- 第42弾の7種：実機での見え方は未確認。アカメは、直す点をユーザーに聞いてから作り直す（`gen42.py` をそのまま書き出すとアカメも本番に入るので注意）。
- 第43弾の7種：実機での見え方は未確認。（`gen43.py` をそのまま書き出すと、採用されなかったマツカサウオも本番に入るので注意）
- 再生成待ちの魚類の残りは、不採用のイシダイ・カゴカキダイ・アカメ・マツカサウオ・キングエンゼルフィッシュ・シマヤッコ・アデヤッコだけ。直す点をユーザーに聞いてから。魚類以外は、不採用のイリエワニだけ（これも直す点を聞いてから）。
- タコクラゲの口腕の作り直し（2026-12-21、画像登録型）：ユーザーの確認待ち。組み立てのコードなので、iPhone アプリにはアプリの更新で届く。
- `gen33.py`・`gen34.py`・`gen37.py`・`gen38.py`・`gen39.py`・`gen41.py`・`gen42.py` と撮影の補助を本体の `reference/fish/_gen/` へ写す（本体への書き込みが止められたため、ワークツリーを片付ける前に）。組み立ての種は、iPhone アプリにはアプリの更新（OTA か審査）で届く。
- 第40弾の残り：ウミイグアナは保留（下書きの PR #443）。イベリアトゲイモリ・ベルツノガエルも保留。3種とも指示があるまで触らない。再開するときは main を取り込み、`speciesReleases.js` の日付を直す。爬虫類の生き物ガチャは、モデルのある種が5種になった。
- ウミウシ第6〜23弾：実機での見え方は未確認。組み立てのコードなので、iPhone アプリにはアプリの更新（OTA か審査）で届く。
- ウミウシが乗る着底生物（カイメン・コケムシ・海藻など）とのセット：第5弾までの25種・第6〜9弾の34種・第10〜17弾の55種・第18〜23弾の18種を試作し、ユーザーの確認待ち（`src/expedition/slugHostData.js`、決まりは `docs/model/slug.md`）。第5弾までの残り30種のうち8種は、写真の相手の名前をユーザーに聞いている（フジエラミノ・エンビノアルダガイ・コンガスリ・ウデフリ・ハナビモ・イチゴミルク・ゴマフビロード・コールマン）。水槽には置き物として出る（`src/flora/slugHostItems.js`）。
- カクレクマノミ（ミッドナイト）の公開日が未記録（Issue #356。`npm run species:release` が今日の日付で足そうとする）。
- 画像が届いた未作成の種を、「追加予定（採取地あり）」（`speciesRoster.js` の PLANNED）から順に作る。`npm run species:pull` は本体のフォルダで、main を最新にしてから実行する（古いと、公開済みの種が「情報が未補完」として `reference/fish/_custom.json` に戻る）。
- 作りが粗い種（良い画像が届けば作り直す）：サザナミヤッコ、フレームエンゼルフィッシュ、ポリプテルス、ナベカ。
- 不具合と改善の Issue：ひれの段が泳ぎで離れる（#376）、リーフィーシードラゴンの採取地（#371）、体色の型の出し分け（#164）、スナメリの尾びれ（#149）、書き出しの弾の番号（#165）、新しい体形と `species:add`（#118）、ウミウシの動き（#144・#145）。

## 決まりごと（3分類に共通。手順は `docs/model/modes.md`）
- 方式は種ごとに決め、作り始める前に1行で伝える。総称の種は作らない。
- 登録画像のメインはユーザーが選ぶ。`memo.txt` は必ず読む。参考画像は計測にだけ使い、アプリに組み込まない。
- 形態の特徴を毎回調べ、調べたことと反映したことを報告する。参照なし型は、数値の出典と推定で決めた値も書く。
- ユーザーの確認をもらってから本番へ。
- 生き物ガチャ限定種（`src/gacha/gachaSpecies.js`）と水族館スタンプのために足した種（`speciesPlannedVisit.js`、16種。限定種は各館の代表種。`src/stamps/aquariums.js`）も、同じ2つの方式で作る。

## 関連ファイル
- 種のデータ：`src/expedition/speciesRoster.js`（予定種）、`speciesPlannedJapan.js`・`speciesPlannedReef.js`・`speciesPlannedWorld.js`・`speciesPlannedSlug.js`（ウミウシ）・`speciesPlannedVisit.js`（水族館スタンプ限定）、`speciesReleases.js`（公開日）
- 組み立ての入口：`src/expedition/creatureBuilder.js`、行動は `behaviorData.js`（渓流魚を足すときは `ID_BEH` に `station`＝流れに向かう定位を付ける。値の意味は `stationData.js`）
- 再生成待ち：管理者ツール「モデル一覧」（`src/admin/adminModels.js`）→ `npm run model:redo`（`tools/model-redo.mjs`）。流れは `docs/model/modes.md`
- 取り込み：`tools/species-pull.mjs`、`tools/fish-intake/README.md`、管理者ツールの「モデル待ち」タブ（`src/admin/adminModeling.js`・`src/admin/modelingAdd.js`）
- 和名だけの種の補完：`docs/species-add.md`、`tools/species-add.mjs`（検証と追記）、`tools/species-lib.mjs`、`src/admin/intakeNames.js`
- 手直し：モデルエディター `tools/model-editor/`（`npm run editor`、起動名 `model-editor`）。使い方と、種の足し方は `docs/model/creature.md` の「モデルエディター」
- 確認：`tools/model-viewer/`（`npm run viewer`、起動名 `model-viewer`）。参考画像はワークツリーでも本体のフォルダから出る（`tools/species-lib.mjs` の `referenceDir`）。一覧は分類のタブ（魚類・ウミウシ・クラゲ・イカ・タコ・エビ・カニ・海獣・鳥類・両生類・爬虫類）で分かれる。分類は体形から決め、定義は `src/expedition/speciesCategories.js`（体形と分類が合わない種は和名で指定）。管理者ツールの「魚種」「モデル待ち」タブも同じ定義の分類タブで絞り込める（`src/admin/categoryTabs.js`）
