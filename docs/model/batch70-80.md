# 第70〜80弾（新種60種）の分担と作り方

弾を担当する人が最初に読む案内。種のデータ・訳・行動の初期値・組み立ての入口は用意済みで、担当者は**形を作り、`ready` に id を足す**だけ。方式はすべて参照なし型（`modes.md`）。写真をなぞらない・保存しない・色を採らない。

## 触ってよいファイル（弾 NN の担当）
| ファイル | 中身 |
|---|---|
| `src/expedition/batches/buildNN.js` | id → 組み立ての関数 |
| `src/expedition/batches/lifeNN.js` | `ready`（形ができた種）と行動の値。**import を書かない** |
| `src/expedition/batches/` に足す新しいファイル | 長い組み立て。1種1ファイル・300行を目安に。名前は `<id>.js` |
| `src/expedition/creatureAnatomyPhoto70.js`・`71.js` | 弾70・71だけ。輪郭のデータの体（生成スクリプトが書く） |
| `docs/model/batches/NN.md` | 作り方のメモ（新しく作る）。数値と出典・推定で決めた値・三角形の数・工夫 |

**触らない**：上のほかの全部（`creatureSoft.js`・`creatureBuilder.js`・`behaviorData.js`・`batches/build.js`・`batches/life.js`・種のデータ・訳・サムネイル・`docs/areas/model.md`）。`npm run species:release` もしない。どれも最後にまとめて行う。学名・体長・解説・置き場所を直したいときや、既存の部品に手を入れたいときは、報告に書く（既存の部品は自分のファイルへ写して直す）。

## 組み立ての口（buildNN.js）
```js
import { yashigani } from './yashigani.js';
export default {
  yashigani: (c, helpers) => yashigani(c, helpers),          // 部品の配列だけ返すと mode 3（体をくねらせない）
  zatoukujira: (c, h) => ({ parts: whale(c, h), mode: 5 }),  // 動き方を選ぶとき。opacity（クラゲなど）・rest も返せる
};
```
- `c` は種のデータ（`c.colors.body / belly / fin`・`c.len`）。`helpers` は `{ grid, fin, solid, tint }`。
- 寸法：**全長1、頭が +X、左右が Z、上が Y**。実際の大きさは `c.len` で掛かるので、ここでは掛けない。
  - 泳ぐ種は体の中心が原点。底・陸の種と立つ種は、足の裏（底）が y=0。
  - `c.len` の測り方：クラゲ＝傘の直径（傘の幅が1。触手ははみ出してよい）、ヒトデ＝さしわたし、ガンガゼ＝とげを含む差しわたし、貝＝殻の長さ、カイロウドウケツ・イバラカンザシ＝高さ、イッカク＝牙を除く体長（体は x −0.5〜0.5 に収め、牙は +0.5 より前へ出す。当たり判定は実際の箱から決まる）、カエル＝頭胴長（たたんだ後ろ脚は収める）。カメは既存のイシガメと同じく、頭から尾までを1に収める。
- mode：0 魚のくねり・1 エイ・2 クラゲの拍動・3 静止（両生類・爬虫類の歩きと体の波も3）・4 ウミガメ・5 イルカとクジラ。足踏みするカニ・エビは `creaturePose.js` の `POSE_MODE.stilt`（前へ）・`scuttle`（横へ）。脚には `gaitLeg`（`creatureHerpKit.js`）か `LIMB` の印を付ける。
- 部品の印：`g.userData.clear`（透ける）・`glow`（光る）・`photo`（色相を動かさない）。全部の部品に `wound([...])`（`creatureKit.js`）を掛けると、面の表裏どおりの陰影になる（表裏をそろえておく）。
- 使える部品：`creatureKit.js`（rod・tube・loft・spine・body・blade・wound）、`creatureHerpKit.js`（profile・hull・leg・gaitLeg）、`creatureZone.js`（面の上に帯・斑・目を置く）、`creaturePaint.js`、`creatureArthro.js`（甲殻類）、`creatureCrabKit.js`、`creatureReliefKit.js`、`creatureSoftDolphin.js`・`creatureSoftPinniped.js`（クジラ・アザラシの部品）。
- **`creatureSoft.js`・`creatureBuilder.js`・`batches/build.js` は import しない**（輪になる）。関数の外（読み込み時）で形を作らない（起動が重くなる）。

## 行動の口（lifeNN.js）
`beh`（動き方）・`style`（泳法）・`seal`・`herp`・`will` に、近い既存種と同じ初期値を入れてある。直すのは合わないときだけ。書き方は `batches/life.js` の先頭、値の意味は `behaviorData.js` の先頭。
- 形ができたら `ready: ['yashigani']` のように足す。足した種だけがゲームに出る（`model: true` は要らない）。形の無い id を足すと、検査が ✗ を出す。
- ナガヅエエソは3本のひれで立つので、形ができたら `ground`（体の中心から足先までの高さ。全長比）を足す。

## 弾70・71：輪郭のデータと組み立てのどちらでもよい
- 輪郭のデータ：`D:/claude_app/AquariumApp/.claude/worktrees/diving-100/reference/fish/_gen/*.py` を自分のワークツリーの `reference/fish/_gen/`（git 管理外）へ写し、`gen69.py` を手本に `gen70.py` を作って最後に `emit(70, '…')`。`py reference/fish/_gen/gen70.py` で `creatureAnatomyPhoto70.js` を丸ごと書き出す（読み込みは済んでいる）。**この方式の種は `ready` に足さなくてよい**（データがあれば出る）。先頭の「ダイビングで人気の100種」の文は弾の名前に直す。
- 組み立て（口が極端に大きい・ひれで立つなど、横から見た輪郭で決まらない種）は `build70.js`・`build71.js` へ。同じ id を両方に入れない（データが優先される）。

## 大きい種（クジラ）
水槽は最低の大きさを決めていない。体が水槽より長い種は、表示のときに自動で縮む（`tankLife.js` の `lifeScale`：泳げる幅の狭い方の1.4倍まで）。枠は体長 1.2m 以上の種と同じ10で頭打ち。13m のザトウクジラと 15m のマッコウクジラも、ジンベエザメ（10m）・シャチ（7m）と同じ扱いで、特別な処理はない。速さは体長比なので、大きい種ほど小さい値にしてある。

## 確かめ方
```
node tools/batch/check.mjs 75            # 三角形の数・NaN・大きさ・裏返った面・60秒の動き。数秒で終わる
node tools/batch/sheet.mjs 75            # 横・上・正面・斜めを並べた画像 → reference/batch/75.jpg
node tools/batch/sheet.mjs yashigani taraba --w=640   # id を並べて既存の種と比べる
npx vite build --outDir <一時フォルダ>
```
- 引数は弾の番号でも id でもよい。どちらも自分で空いているポートを使い、終わると自分が起動したものだけを閉じる。`preview_start` の名前指定は本体フォルダのコードが出るので使わない。
- 検査の「－」は形の待ち（仮の形が出る。ゲームには出ない）。✗ が無くなり、画像を自分の目で見て、近い既存種と三角形の数がそろったら（魚 1,700〜2,800、ほか 2,000〜5,500 が目安）、`docs/model/batches/NN.md` を書いてコミットする。push・PR・マージはしない。

## 弾と種
置き場所は採取地の id か生き物ガチャ。体形 `whale` の種は、採取地が書いてあっても公開時に海獣ガチャへ入る（`exclusive.js`）。

| 弾 | 種 | 学名 | 体形 | 体長 | レア度 | 置き場所 | 動き方 |
|---|---|---|---|---|---|---|---|
| 70 | フクロウナギ `fukurounagi` | *Eurypharynx pelecanoides* | eel | 0.7m | ★4 | deep・monterey | cruise |
| 70 | ダルマザメ `darumazame` | *Isistius brasiliensis* | shark | 0.42m | ★3 | ocean・hawaii | cruise |
| 70 | ペリカンアンコウ `pelicanankou` | *Melanocetus johnsonii* | lump | 0.13m | ★4 | deep・monterey | wander |
| 70 | オニボウズギス `onibouzugisu` | *Chiasmodon niger* | perch | 0.18m | ★3 | caribbean・maine | wander |
| 70 | ミツマタヤリウオ `mitsumatayariuo` | *Idiacanthus antrostomus* | eel | 0.4m | ★3 | deep・monterey | cruise |
| 71 | テンガンムネエソ `tenganmuneeso` | *Argyropelecus hemigymnus* | barreleye | 0.035m | ★2 | deep・mediterranean | wander |
| 71 | ボウエンギョ `bouengyo` | *Gigantura chuni* | eel | 0.16m | ★4 | guinea・caribbean | vertical |
| 71 | オオクチホシエソ `ookuchihoshieso` | *Malacosteus niger* | barreleye | 0.18m | ★3 | deep・hawaii | wander |
| 71 | ナガヅエエソ `nagazueeso` | *Bathypterois guentheri* | lancet | 0.25m | ★3 | deep | rest |
| 71 | シギウナギ `shigiunagi` | *Nemichthys scolopaceus* | eel | 1.1m | ★3 | deep・monterey | cruise |
| 72 | ザトウクジラ `zatoukujira` | *Megaptera novaeangliae* | whale | 13m | ★4 | reef・ocean・hawaii | cruise |
| 72 | マッコウクジラ `makkoukujira` | *Physeter macrocephalus* | whale | 15m | ★4 | ocean・sanriku | cruise |
| 72 | イッカク `ikkaku` | *Monodon monoceros* | whale | 4.3m | ★4 | 海獣ガチャ | cruise |
| 72 | タテゴトアザラシ `tategotoazarashi` | *Pagophilus groenlandicus* | whale | 1.7m | ★4 | 海獣ガチャ | seal |
| 72 | クラカケアザラシ `kurakakeazarashi` | *Histriophoca fasciata* | whale | 1.6m | ★4 | okhotsk | seal |
| 72 | ウェッデルアザラシ `weddellseal` | *Leptonychotes weddellii* | whale | 2.8m | ★4 | antarctic | seal |
| 73 | オオカワウソ `ookawauso` | *Pteronura brasiliensis* | whale | 1.6m | ★4 | amazon | herp |
| 73 | コビトカバ `kobitokaba` | *Choeropsis liberiensis* | whale | 1.6m | ★4 | 海獣ガチャ | herp |
| 73 | ミシシッピワニ `mississippiwani` | *Alligator mississippiensis* | reptile | 3.4m | ★4 | 爬虫類ガチャ | herp |
| 73 | カミツキガメ `kamitsukigame` | *Chelydra serpentina* | turtle | 0.35m | ★2 | mississippi | herp |
| 73 | アルダブラゾウガメ `aldabrazougame` | *Aldabrachelys gigantea* | reptile | 1.05m | ★4 | 爬虫類ガチャ | herp |
| 74 | ミズオオトカゲ `mizuootokage` | *Varanus salvator* | reptile | 1.5m | ★3 | 爬虫類ガチャ | herp |
| 74 | セグロウミヘビ `seguroumihebi` | *Hydrophis platurus* | reptile | 0.7m | ★2 | ocean・reef・hawaii | cruise |
| 74 | オオアナコンダ `ooanaconda` | *Eunectes murinus* | reptile | 4.5m | ★4 | 爬虫類ガチャ | herp |
| 74 | ニホンアマガエル `nihonamagaeru` | *Dryophytes japonicus* | amphibian | 0.035m | ★1 | 両生類ガチャ | herp |
| 74 | アカメアマガエル `akameamagaeru` | *Agalychnis callidryas* | amphibian | 0.06m | ★3 | 両生類ガチャ | herp |
| 74 | コモリガエル `komorigaeru` | *Pipa pipa* | amphibian | 0.13m | ★3 | 両生類ガチャ | herp |
| 74 | ホライモリ `horaimori` | *Proteus anguinus* | amphibian | 0.25m | ★4 | 両生類ガチャ | herp |
| 75 | ダイオウグソクムシ `daiougusoku` | *Bathynomus giganteus* | lobster | 0.4m | ★4 | caribbean | walk |
| 75 | アメリカザリガニ `americazarigani` | *Procambarus clarkii* | lobster | 0.1m | ★1 | mississippi | crevice |
| 75 | アメリカンロブスター `americanlobster` | *Homarus americanus* | lobster | 0.3m | ★3 | maine | crevice |
| 75 | ニシキテッポウエビ `nishikiteppouebi` | *Alpheus bellulus* | lobster | 0.04m | ★2 | reef・iso | crevice |
| 75 | イソギンチャクエビ `isoginchakuebi` | *Ancylocaris brevicarpalis* | lobster | 0.03m | ★2 | reef・gbr | walk |
| 76 | ヤシガニ `yashigani` | *Birgus latro* | crab | 0.35m | ★3 | reef・palau | walk |
| 76 | オカヤドカリ `okayadokari` | *Coenobita cavipes* | crab | 0.08m | ★2 | reef | walk |
| 76 | ゴエモンコシオリエビ `goemonkoshioriebi` | *Shinkaia crosnieri* | crab | 0.08m | ★3 | reef | walk |
| 76 | ヘイケガニ `heikegani` | *Heikeopsis japonica* | crab | 0.04m | ★2 | iso・ariake | walk |
| 77 | ミミックオクトパス `mimicoctopus` | *Thaumoctopus mimicus* | octopus | 0.6m | ★3 | gbr | walk |
| 77 | メジロダコ `mejirodako` | *Amphioctopus marginatus* | octopus | 0.2m | ★3 | reef・gbr | walk |
| 77 | アオイガイ `aoigai` | *Argonauta argo* | octopus | 0.25m | ★3 | oki・toyama・ocean | wander |
| 77 | ムラサキダコ `murasakidako` | *Tremoctopus gracilis* | octopus | 0.7m | ★3 | oki・iso | wander |
| 77 | ミミイカ `mimiika` | *Euprymna morsei* | cuttle | 0.05m | ★2 | iso | wander |
| 77 | ダイオウホウズキイカ `daiouhouzukiika` | *Mesonychoteuthis hamiltoni* | squid | 6m | ★4 | antarctic | cruise |
| 78 | キタユウレイクラゲ `kitayuureikurage` | *Cyanea capillata* | jelly | 0.5m | ★3 | okhotsk・maine | pulse |
| 78 | ハブクラゲ `habukurage` | *Chironex yamaguchii* | jelly | 0.15m | ★3 | reef | pulse |
| 78 | ベニクラゲ `benikurage` | *Turritopsis pacifica* | jelly | 0.01m | ★3 | iso | pulse |
| 78 | オビクラゲ `obikurage` | *Cestum veneris* | jelly | 1m | ★3 | mediterranean・reef | wander |
| 78 | ヒカリボヤ `hikariboya` | *Pyrosoma atlanticum* | pyrosome | 0.3m | ★3 | ocean・maldives | pulse |
| 79 | アオヒトデ `aohitode` | *Linckia laevigata* | starfish | 0.25m | ★2 | reef・palau | walk |
| 79 | オニヒトデ `onihitode` | *Acanthaster planci* | starfish | 0.3m | ★2 | reef・gbr | walk |
| 79 | マンジュウヒトデ `manjuuhitode` | *Culcita novaeguineae* | starfish | 0.2m | ★2 | reef・palau | walk |
| 79 | ガンガゼ `gangaze` | *Diadema setosum* | urchin | 0.25m | ★1 | iso・reef | walk |
| 79 | マナマコ `manamako` | *Apostichopus armatus* | seacucumber | 0.25m | ★1 | iso・sanriku | walk |
| 79 | センジュナマコ `senjunamako` | *Scotoplanes globosa* | seacucumber | 0.1m | ★3 | deep・monterey | walk |
| 80 | ホラガイ `horagai` | *Charonia tritonis* | shell | 0.35m | ★3 | reef・gbr | walk |
| 80 | ホネガイ `honegai` | *Murex pecten* | shell | 0.12m | ★3 | iso | walk |
| 80 | アンボイナ `anboina` | *Conus geographus* | shell | 0.12m | ★3 | reef・gbr | walk |
| 80 | スケーリーフット `scalyfoot` | *Chrysomallon squamiferum* | shell | 0.04m | ★4 | maldives | walk |
| 80 | カイロウドウケツ `kairoudouketsu` | *Euplectella aspergillum* | sponge | 0.25m | ★3 | palau | burrow |
| 80 | イバラカンザシ `ibarakanzashi` | *Spirobranchus corniculatus* | tubeworm | 0.04m | ★2 | reef・palau | burrow |

### 学名と分布で気をつけること
学名は WoRMS で確かめた（海の種のうち迷う29種）。大きさと、残りの種の学名は Gemini の調べ（△）。
- オニボウズギスは *C. niger* を大西洋の種とする見方に合わせ、駿河湾に置かない。ボウエンギョ（18°N〜21°S の熱帯）も同じ。
- ムラサキダコはインド太平洋の *T. gracilis*、イバラカンザシは *S. corniculatus*、ベニクラゲは日本の *T. pacifica*（傘 約1cm。「若返り」がよく知られるのは近い種の *T. dohrnii*）、マナマコは青・黒型の *A. armatus*。
- オニヒトデは太平洋の種を *A. solaris* に分ける説があるが、WoRMS の有効名 *A. planci* にした。カイロウドウケツは日本近海の種が別種なので、フィリピンに近いパラオに置いた（パラオの記録は未確認）。
