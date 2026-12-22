# モデル作成（魚類・ウミウシ・それ以外）

最終更新：2026-12-22

## 分け方（作り方が違うので Skill とセッションを3つに分ける）
| 分類 | 作り方 | Skill | 主なファイル |
|---|---|---|---|
| 魚類（＋ウミガメ・イルカなど輪郭をなぞる種） | 参考画像のトレース（Python の生成スクリプト） | `fish-model` | `src/expedition/creatureAnatomyPhotoNN.js` |
| ウミウシ | 三角形での組み立て（面の数を抑える） | `slug-model` | `src/expedition/creatureSlug.js`（部品と嚢舌類）、`creatureSlugCyerce.js`・`creatureSlugCyerceNigra.js`・`creatureSlugMantle*.js`（輪切り式のドーリス類）・`creatureSlugAeolid.js`・`creatureSlugDoris.js`・`creatureSlugPolycera.js`・`creatureSlugTritonia.js`・`creatureSlugShell.js`・`creatureSlugWing.js` |
| それ以外（クラゲ・イカ・タコ・甲殻類・カブトガニ・ペンギン・水鳥・ラッコなど） | 部品の組み立て。手足のある動物の体は一枚の皮（`creatureSkin.js`） | `creature-model` | `src/expedition/creatureSoft.js`（入口）、`creatureSoftJelly.js`・`creatureSoftCephalopod.js`・`creatureSoftHanaika.js`・`creatureSoftMendako.js`・`creatureSoftDaiou.js`・`creatureSoftMizuhiki.js`・`creatureSoftVampire.js`（この3つの共有部品は `creatureCephKit.js`）・`creatureSoftChaunax.js`・`creatureSoftAkagutsu.js`・`creatureSoftTakaashi.js`・`creatureSoftCrustacean.js`・`creatureSoftPenguin.js`・`creatureSoftOtter.js`・`creatureSoftWader.js`・`creatureSoftHerp.js`（イモリ・ウーパールーパー）・`creatureSoftUrodele.js`・`creatureSoftFrog.js`・`creatureSoftLizard.js`・`creatureSoftIguana.js`・`creatureSoftCroc.js`・`creatureSoftTortoise.js`・`creatureSoftDolphin.js`・`creatureSoftPinniped.js`・`creatureSoftPenguinSpecies.js`・`creatureSoftBear.js`・`creatureSoftSalamander.js`・`creatureSoftManta.js`（この6つの共有部品は `creatureZone.js`）、部品は `creatureKit.js`（両生類・爬虫類は `creatureHerpKit.js` も） |

**参考画像のある作り方（画像登録型）と無い作り方（参照なし型）の2つがあり、依頼の文から決める：`docs/model/modes.md`**（判定の表・情報の補完・確認・本番への流れ・報告の形。3つの Skill に共通）。弾ごとの工夫とユーザーの指示は `docs/model/fish.md`・`slug.md`・`creature.md`（作る分類のものだけ読む）。

## いまの状態
- 本番の生き物は319種（うちウミウシ55種）。追加予定でモデル待ちは498種（うちウミウシ146種）。
- 採取地は26か所が地図に出ている（メコン川は第32弾のジャイアントスネークヘッドで3種になって出た。アジアアロワナも手に入る）。種が3種そろうまで出ないのは、アフリカの川と湖（2種）・南極海（1種）・有明海（0種）。
- 最新は第45弾（下）。次は第46弾（第27弾は未採用のダンゴウオが使ったので欠番）。生成スクリプトは本体のフォルダの `reference/fish/_gen/genNN.py`（第33・34・36〜39弾だけはワークツリーの同じ場所）。
- **第45弾（再生成待ちの魚類8種の作り直し。2026-12-22、ブランチ `fish/batch45`、すべて参照なし型）は、形の承認待ち**：キングエンゼルフィッシュ・シマヤッコ・アデヤッコ・トゲチョウチョウウオ・ヒレナガハギ・フエヤッコダイ（`gen45.py`・`gen45_shape.py` → `creatureAnatomyPhoto45.js`、2,220〜2,836 枚）、チンアナゴ・ニシキアナゴ（組み立て `creatureSoftGarden.js`、2,899・1,819 枚。iPhone アプリにはアプリの更新で届く）。「一番広く見える向きの輪郭を最優先」の指示で、横の塗りつぶしの輪郭を先に決めた。作り方は `docs/model/fish.md`。
- **第44弾（再生成待ちの魚類の作り直し。2026-12-22、すべて参照なし型）は、5種のうち4種をユーザーが承認し、公開した（#472）**：チョウチンアンコウ（`creatureSoftFootball.js`、2,935 枚）・フウセンウオ（`creatureSoftBalloon.js`、2,956 枚）・オニイトマキエイ（`creatureSoftManta.js` にナンヨウマンタとの違いを足した、2,938 枚）・キイロハギ（`gen44.py` → `creatureAnatomyPhoto44.js`、1,956 枚）。前の3種は組み立てなので、iPhone アプリにはアプリの更新（OTA か審査）で届く。**マツカサウオの作り直しは2回とも採用されず（第43・44弾）、案は破棄した。前のモデルのまま**。共通の部品は `creatureReliefKit.js`。作り方は `docs/model/fish.md`。
- **第43弾（再生成待ちの魚類の作り直し。2026-12-22、すべて参照なし型）は、8種のうち7種をユーザーが承認し、公開した（#469）**：ガラパゴスザメ・ツマグロ・ネコザメ・ニシオンデンザメ・イタチザメ・オオカミウオ・クマノミ。`gen43.py` → `creatureAnatomyPhoto43.js`（1,988〜2,510 枚）。**マツカサウオは採用されなかった**。作り方は `docs/model/fish.md`。
- **第42弾（再生成待ちの魚類の作り直し。2026-12-22、すべて参照なし型）は、8種のうち7種をユーザーが承認し、公開した（#466）**：サラサハタ・コブダイ・ハタハタ・ホンソメワケベラ・ホウボウ・シロザケ・レッドテールキャットフィッシュ。`gen42.py` → `creatureAnatomyPhoto42.js`（1,974〜2,814 枚）。**アカメは採用されず、前のモデルのまま再生成待ちに残る**（作った案は `gen42.py` にある）。作り方は `docs/model/fish.md`。
- **第41弾（再生成待ちの魚類の作り直し。2026-12-22、すべて参照なし型）は、8種のうち6種をユーザーが承認し、公開した（#465）**：アイナメ・メジナ・マダイ・クロダイ・ギンガメアジ・ニザダイ。`gen41.py` → `creatureAnatomyPhoto41.js`（1,986〜2,586 枚）。**イシダイとカゴカキダイは採用されず、前のモデルのまま再生成待ちに残る**（作った案は `gen41.py` にある）。作り方は `docs/model/fish.md`。
- **第40弾（両生類・爬虫類。2026-12-21、すべて参照なし型）は5種を公開**：ファイアサラマンダー（登録名「マダラサラマンダー」を改めた。背の粒は指示で削除）・オキナワシリケンイモリ・コバルトヤドクガエル・ニホンヤモリ・ヒョウモントカゲモドキ。**イベリアトゲイモリとベルツノガエルは保留**（ユーザーの指示。`model: true` を外した）。フトアゴヒゲトカゲ（顔が不自然）とウミイグアナ（陸の姿勢にする）は直して形を見てもらう。作り方は `docs/model/creature.md`。
- **フトアゴヒゲトカゲを一から作り直した（2026-12-22、ブランチ `fish/futoago`、参照なし型）**：背骨の曲線に沿った断面で作る新しいファイル `creatureSoftPogona.js`（4,926 枚）。胸を起こして首を上げ、頭を背より高くした（ユーザーの指示）。あごひげ・後頭部・体側のとげ、背の斑、4本のあしを付けた。作り方は `docs/model/creature.md`。実機での見え方は未確認。
- **メガマウスザメの作り直し（2026-12-21、ブランチ `fish/megamouth-redo`、参照なし型）は、ユーザーが形を承認し、2026-12-21 に公開した（#432）**：輪郭から組み立てに変え、上下のあごを別の立体にして口の中を空洞にした（`creatureSoftMegamouth.js`、2,598 枚）。作り方は `docs/model/creature.md`。
- **第39弾（深海と北の海の4種。2026-12-21、ブランチ `fish/deepsea-batch39`、すべて参照なし型）は、ユーザーが形を承認し、2026-12-21 に公開した（#431）**：ヨロイザメ・アブラボウズ・フサギンポ（新しく登録）は `gen39.py` → `creatureAnatomyPhoto39.js`（1,836〜2,564 枚）、アカグツは組み立ての `creatureSoftAkagutsu.js`（2,590 枚）。確認の画像は `reference/fish/compare_batch39_<id>.png`、作り方は `docs/model/fish.md`・`docs/model/creature.md`。
- **第38弾（深海と淡水の8種。2026-12-21、ブランチ `fish/deepsea-batch38`、すべて参照なし型。ミドリフサアンコウの真上からの形だけ参考画像で測った）は、ユーザーが形を承認し、2026-12-21 に公開した（#430）**：新しい種はギンザメ・コウモリダコ・ミズヒキイカ、作り直しはアリゲーターガー・ジャイアントスネークヘッド・ミドリフサアンコウ・ダイオウイカ・ラブカ（写真のトレースなどの古い項目は削除）。輪郭で作った4種は `gen38.py` → `creatureAnatomyPhoto38.js`（1,734〜2,350 枚）、組み立ての4種は `creatureSoftDaiou.js`・`creatureSoftMizuhiki.js`・`creatureSoftVampire.js`・`creatureSoftChaunax.js`（2,382〜2,568 枚）。指摘を受けて、ミドリフサアンコウは真上からの参考画像の比で丸く平たくし、ギンザメは顔（低く丸い鼻先、裏側の鼻孔・くちびる・口）を作り直した。確認の画像は `reference/fish/compare_batch38_<id>.png`、作り方は `docs/model/fish.md`・`docs/model/creature.md`。
- **第37弾（ミツクリザメ・タカアシガニの作り直し。2026-12-21、ブランチ `fish/goblin-spidercrab-redo`、どちらも参照なし型）は、ユーザーが形を承認し、2026-12-21 に公開した（#429）**：ミツクリザメは `gen37.py` → `creatureAnatomyPhoto37.js`（2,020 枚。写真のトレースだった第25弾の項目は削除）、タカアシガニは `creatureSoftTakaashi.js`（3,102 枚。脚を交互に踏み出して前へ歩く）。確認の画像は `reference/fish/compare_batch37_mitsukurizame.png`・`compare_batch37_takaashi.png`、作り方は `docs/model/fish.md`・`docs/model/creature.md`。
- **メンダコの作り直し（2026-12-21、ブランチ `fish/mendako-redo`、参照なし型）は、ユーザーが形を承認し、2026-12-21 に公開した（#427）**：304枚の粗い形を、原記載の計測値から 2,708 枚に作り直した（`creatureSoftMendako.js`）。傘をすぼめて泳ぐ動きも付けた。確認の画像は `reference/fish/compare_mendako.png`、作り方は `docs/model/creature.md`。
- **第36弾（水族館スタンプの限定種7種。2026-12-20、ブランチ `feat/stamp-limited`、PR #421、サクラダンゴウオだけ画像登録型・ほかは参照なし型）は、ユーザーが7種とも形を承認した、2026-12-20 に公開した**：ミナミアメリカオットセイ・オタリア（`creatureSoftOtariid.js`）、ハナゴンドウ（`creatureSoftDolphin.js`）、ロングノーズガー（`gen36.py` → `creatureAnatomyPhoto36.js`）、サクラダンゴウオ（`creatureSoftLump.js`）、ミナミイワトビペンギン（`creatureSoftRockhopper.js`）、オオグチボヤ（`creatureSoftTunicate.js`）。2,346〜4,038 枚。オオグチボヤの柄は指摘を受けて作り直し、サクラダンゴウオは、横の輪郭を合わせた版が却下され、顔を写真の比に合わせた版（コミット 2bb1328）に戻した（着底すると尾を右へ丸め込む動きは残す）。その形をユーザーがモデルエディターで直し、ヒレを真横の写真に合わせて作り直した版（4,038 枚、`src/expedition/edited/sakuradangouo.json`）を採用（2026-12-20）。確認の画像は `reference/fish/compare_batch36.png`。
- 第35弾（ホッキョクグマ・メコンオオナマズの作り直し、#415）は 2026-12-20 に公開した。クマは四足の哺乳類専用の方法（`docs/model/mammal.md`、`creatureSoftBear.js`）、ナマズは `creatureSoftCatfish.js`。
- 第34弾（水族館スタンプの14種、#414）は 2026-12-20 に公開した。魚2種は `gen34.py`（`docs/model/fish.md`）、ほかは組み立て（`docs/model/creature.md`）。
- 第33弾（オワンクラゲ・イロワケイルカ・バイカルアザラシ・サツマハオリムシ）は 2026-12-20 に公開した（#411・#412）。
- 組み立てで作った種は、第34弾の12種・第35弾の2種のほかに21種（クラゲ5・サツマハオリムシ・オウムガイ・ハナイカ・モンハナシャコ・ラッコ・ペンギン2・ハシビロコウ・フラミンゴ・アカハライモリ・ウーパールーパー4系統・イリエワニ・ケヅメリクガメ）。ハナイカは 2026-12-18 に参照なし型で作り直した（#372）。
- 両生類・爬虫類の第2弾（アカハライモリ・ウーパールーパー4系統・イリエワニ・ケヅメリクガメ、計7種）は参照なし型で作り、2026-12-19 に公開した（#383。作り方は `docs/model/creature.md`）。ウーパールーパーの4系統は別の種、ケヅメリクガメは生き物ガチャ（爬虫類）に置く（どちらもユーザーの決定）。

## 作らない種（ユーザーが名指しするまで）
- 保留：イロカエルアンコウ・クマドリカエルアンコウ（トレースは `gen28_i.py`・`gen28_j.py`）、キタマクラ、キハダ、セミエビ（`gen25_hold_semiebi.py`）、イイダコ、アデリーペンギン（モデルはある。`model: true` を外してある）。
- 廃止：フリソデエビ、ダンゴウオ（2026-12-02。体のつくりが破綻。作り直すなら `docs/model/fish.md` の「ダンゴウオ」の指示に従う）。
- 参考画像の差し替え待ち：クエ（青く斜め）、ソラスズメダイ（別種に見える）、アカククリ（ぼやけ・緑かぶり）、ヘコアユ（2匹重なり）、ブチウミウシ・フジタウミウシ（届いた画像は別の種だった）。

## 次にやること
- 第41弾の6種：実機での見え方は未確認。イシダイ・カゴカキダイは、直す点をユーザーに聞いてから作り直す（`gen41.py` をそのまま書き出すと2種も本番に入るので注意）。
- 第42弾の7種：実機での見え方は未確認。アカメは、直す点をユーザーに聞いてから作り直す（`gen42.py` をそのまま書き出すとアカメも本番に入るので注意）。
- 第43弾の7種：実機での見え方は未確認。（`gen43.py` をそのまま書き出すと、採用されなかったマツカサウオも本番に入るので注意）
- 第45弾の8種：形の承認 → マージ → 公開を確かめて `npm run model:redo -- --done` で外す。大きい水槽と実機での見え方は未確認。
- 第44弾の4種：大きい水槽と実機での見え方は未確認。マツカサウオは、直す点をユーザーに聞いてから作り直す。
- 再生成待ちの魚類の残りは、不採用のイシダイ・カゴカキダイ・アカメ・マツカサウオだけ（第45弾の8種を除く）。直す点をユーザーに聞いてから。魚類以外は21種。
- タコクラゲの口腕の作り直し（2026-12-21、画像登録型）：ユーザーの確認待ち。組み立てのコードなので、iPhone アプリにはアプリの更新で届く。
- メンダコ・タカアシガニの作り直し：実機での見え方は未確認。組み立てのコードなので、iPhone アプリにはアプリの更新（OTA か審査）で届く。
- 第34・35弾の公開後：実機での見え方と動きは未確認。
- 第38・39弾：実機での見え方は未確認。組み立ての種（第38弾の4種・アカグツ）は、iPhone アプリにはアプリの更新（OTA か審査）で届く。
- `gen33.py`・`gen34.py`・`gen37.py`・`gen38.py`・`gen39.py`・`gen41.py`・`gen42.py` と撮影の補助を本体の `reference/fish/_gen/` へ写す（本体への書き込みが止められたため、ワークツリーを片付ける前に）。組み立ての種は、iPhone アプリにはアプリの更新（OTA か審査）で届く。
- 第40弾の残り：ウミイグアナは保留（下書きの PR #443）。イベリアトゲイモリ・ベルツノガエルも保留。3種とも指示があるまで触らない。再開するときは main を取り込み、`speciesReleases.js` の日付を直す。爬虫類の生き物ガチャは、モデルのある種が5種になった。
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
