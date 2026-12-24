/**
 * 2026-12-24 に追加が決まった候補（docs/model/candidates.md）のうち、哺乳類15・鳥30。すべて生き物ガチャの種で、モデル待ち。
 * 項目の並びは src/gacha/gachaSpecies.js の g と同じ（GACHA_PLANNED に入る）。
 *   陸上動物（form: beast）… 水辺に関係のない哺乳類。陸上動物ガチャ。行動の値は herpDataLand.js
 *   水辺の哺乳類（form: whale）… 泳ぐ・湿地にすむ哺乳類。カピバラと同じく海獣ガチャ（exclusive.js）。行動の値は同じ herpDataLand.js
 */
const g = (gacha, id, name, form, len, rarity, appeal, body, belly, fin, sci, habitat, zone, note, extra = {}) =>
  ({ id, name, form, len, rarity, slots: 1, appeal, colors: { body, belly, fin }, gacha, sci, habitat, zone, note, ...extra });
const land = (id, name, len, rarity, appeal, body, belly, fin, sci, zone, note) => g('land', id, name, 'beast', len, rarity, appeal, body, belly, fin, sci, 'land', zone, note, { kind: 'beast', herbivore: !MEAT.has(id) });
const wet = (id, name, len, rarity, appeal, body, belly, fin, sci, zone, note) => g('mammal', id, name, 'whale', len, rarity, appeal, body, belly, fin, sci, 'shore', zone, note, { kind: 'beast', herbivore: !MEAT.has(id) });
const b = (id, name, len, rarity, appeal, body, belly, fin, sci, habitat, zone, note, kind = 'wader') => g('bird', id, name, 'bird', len, rarity, appeal, body, belly, fin, sci, habitat, zone, note, { kind });
/** 小さな生き物を食べる種（いっしょの水槽の小さな生き物をおびやかす。husbandry.js） */
const MEAT = new Set(['meerkat', 'hokkyokugitsune', 'sunadorineko']);

export const GACHA_81_LAND = [
  // ---- 陸上動物 ----
  land('lesserpanda', 'レッサーパンダ', 1.05, 4, 95, 0xb8502a, 0x2a1c18, 0xe8c8a0, 'Ailurus fulgens', 'cold', 'しま模様の長い尾をもつ、ヒマラヤなどの山の森の動物。木登りがうまく、竹の葉をよく食べる。手首の骨の出っ張りで竹をつかむ。'),
  land('meerkat', 'ミーアキャット', 0.55, 3, 45, 0xc8a87a, 0xe8d8bc, 0x3a2e26, 'Suricata suricatta', 'tropical', '後ろ足で立って見張りをする、アフリカ南部のマングースの仲間。群れで暮らし、大人が子どもにサソリの食べ方を教える。'),
  land('namakemono', 'フタユビナマケモノ', 0.7, 4, 85, 0xa8906a, 0xd0bc98, 0x6a5840, 'Choloepus didactylus', 'tropical', '前足の2本のかぎ爪で枝にぶら下がる動物。動きはとてもゆっくりで、葉などを長い時間をかけて消化する。'),
  land('armadillo', 'マタコミツオビアルマジロ', 0.3, 3, 40, 0x8a7258, 0xd8c4a4, 0x5e4c3a, 'Tolypeutes matacus', 'tropical', '固い甲羅で体を包み、完全なボールになれるアルマジロ。前足の爪の先で、つま先立ちのように歩く。'),
  land('waokitsunezaru', 'ワオキツネザル', 1, 3, 55, 0x9a948c, 0xf0ece4, 0x1e1c1c, 'Lemur catta', 'tropical', '白と黒の輪が並ぶ長い尾を立てて歩く、マダガスカルのサルの仲間。朝は腹を太陽に向けて座り、体を温める。'),
  land('parmawallaby', 'パルマワラビー', 0.95, 3, 50, 0x7a5a44, 0xe4d8c8, 0x5a4232, 'Notamacropus parma', 'temperate', '森の下草で暮らす小さなカンガルーの仲間。一時は絶滅したと考えられたが、生き残りが見つかった。子は袋で育つ。'),
  land('mara', 'マーラ', 0.72, 3, 45, 0x8a7a66, 0xe0d4c0, 0x3a322c, 'Dolichotis patagonum', 'temperate', 'ウサギやシカのように見える、アルゼンチンの大きなネズミの仲間。夫婦のきずなが強く、いくつもの家族が巣穴を共に使う。'),
  land('prairiedog', 'オグロプレーリードッグ', 0.38, 2, 18, 0xb8925e, 0xe4d0a8, 0x2e2620, 'Cynomys ludovicianus', 'temperate', '草原の地下に「町」とよばれる巣穴を広げて暮らすリスの仲間。敵が来ると、犬のような声で鳴いて仲間に知らせる。'),
  land('yamaarashi', 'オマキヤマアラシ', 0.85, 4, 75, 0x4a4038, 0x9a8c7c, 0xe8dcc0, 'Coendou prehensilis', 'tropical', '物に巻き付く長い尾をもち、木の上で暮らす南アメリカのヤマアラシ。体は短い針でおおわれ、鼻は丸く大きい。'),
  land('hokkyokugitsune', 'ホッキョクギツネ', 0.9, 4, 90, 0xf2f2ee, 0xffffff, 0x3a3a3c, 'Vulpes lagopus', 'cold', '冬は真っ白、夏は灰茶色に毛が生えかわる北極のキツネ。足の裏まで毛があり、雪の下のネズミへ頭から飛びこむ。'),
  land('tonakai', 'トナカイ', 1.9, 4, 100, 0x7a6858, 0xe0d8cc, 0x5a4a3c, 'Rangifer tarandus', 'cold', 'シカの仲間でただひとつ、メスにも角が生える。広いひづめで雪を掘り、下のコケのような地衣類を食べる。'),
  // ---- 水辺の哺乳類（海獣ガチャ） ----
  wet('sunadorineko', 'スナドリネコ', 1, 4, 95, 0x8a8064, 0xe0d8c4, 0x2e2a22, 'Prionailurus viverrinus', 'tropical', '「漁をするネコ」という名の、湿地にすむネコ。水面を前足でたたいて魚をさそい、水にもぐってつかまえる。'),
  wet('malaybaku', 'マレーバク', 2.1, 4, 110, 0x1e1c1e, 0xe8e8e4, 0x2a282a, 'Tapirus indicus', 'tropical', '前と後ろが黒く、まん中が白いバク。のびる鼻で葉をつかんで食べる。水が好きで、泳ぎも上手。子どもはしま模様。'),
  wet('tenguzaru', 'テングザル', 1.3, 4, 105, 0xb8703e, 0xe4d4bc, 0x8a8078, 'Nasalis larvatus', 'tropical', 'オスの鼻が大きく垂れ下がる、ボルネオ島のサル。川やマングローブの森で暮らし、足に水かきがあって泳ぎがうまい。'),
  wet('sitatunga', 'シタツンガ', 1.5, 4, 85, 0x7a5236, 0xe0d0bc, 0x4a3224, 'Tragelaphus spekii', 'tropical', '湿地にすむアフリカのウシの仲間。長く開くひづめで、ぬかるみに沈まずに歩く。危ないと水に入り、鼻だけを出して隠れる。'),

  // ---- ペンギン・海鳥・水鳥 ----
  b('gentoo', 'ジェンツーペンギン', 0.78, 3, 32, 0x1e2024, 0xf6f6f4, 0xe8702a, 'Pygoscelis papua', 'shore', 'cold', '頭の白い帯と橙色のくちばしが目印のペンギン。泳ぎは時速36kmに達し、ペンギンの中で最も速いといわれる。', 'penguin'),
  b('higepenguin', 'ヒゲペンギン', 0.72, 3, 32, 0x1a1c20, 0xf8f8f6, 0x2a2a2e, 'Pygoscelis antarcticus', 'shore', 'cold', 'あごの下の細い黒線が、ひげや帽子のひものように見えるペンギン。巣では、数秒ほどの眠りを1日に1万回もくり返す。', 'penguin'),
  b('macaroni', 'マカロニペンギン', 0.7, 3, 34, 0x1c1e22, 0xf6f6f2, 0xf0b82a, 'Eudyptes chrysolophus', 'shore', 'cold', '額から黄色い飾り羽が後ろへのびるペンギン。1つ目の小さな卵は捨てることが多く、2つ目の大きな卵を育てる。', 'penguin'),
  b('umigarasu', 'ウミガラス', 0.42, 3, 24, 0x2a2422, 0xf6f6f4, 0x1e1a18, 'Uria aalge', 'shore', 'cold', '崖にぎっしり並んで子を育てる海鳥。「オロロン」と鳴く。先のとがった卵は、せまい岩棚から落ちにくいといわれる。'),
  b('keimafuri', 'ケイマフリ', 0.38, 4, 42, 0x1e1c1e, 0x2e2a2c, 0xd82e22, 'Cepphus carbo', 'shore', 'cold', '黒い体に赤い足、目のまわりの白が目立つ海鳥。名はアイヌ語で「赤い足」という意味。北日本の海辺の崖で繁殖する。'),
  b('inkaajisashi', 'インカアジサシ', 0.4, 3, 26, 0x5a626c, 0x6a727c, 0xc82a22, 'Larosterna inca', 'shore', 'temperate', '顔に白いひげのような飾り羽が巻くアジサシ。ペルーやチリの海辺にすみ、海へ飛びこんで小魚をとる。'),
  b('kasshokupelican', 'カッショクペリカン', 1.2, 3, 26, 0x6a6058, 0x4a403a, 0xb8a078, 'Pelecanus occidentalis', 'shore', 'tropical', '空から海へ頭から飛びこんで魚をとるペリカン。のどの袋で水ごとすくい、水を出してから飲みこむ。'),
  b('tsukushigamo', 'ツクシガモ', 0.6, 2, 13, 0xf2f2ee, 0xb8622e, 0xd8302a, 'Tadorna tadorna', 'shore', 'temperate', '白い体に、栗色の帯と赤いくちばしが映えるカモ。日本には冬に渡り、有明海などの干潟で小さな貝などをこしとる。'),
  b('shinorigamo', 'シノリガモ', 0.43, 3, 24, 0x3a4a62, 0x8a4a34, 0xf2f2f0, 'Histrionicus histrionicus', 'shore', 'cold', '青灰色の体に白と栗色の模様が入る海のカモ。波の荒い磯で餌をとり、夏は山の急流で子を育てる。'),
  b('koflamingo', 'コフラミンゴ', 0.85, 3, 26, 0xf0a0b0, 0xf6c0c8, 0x5a1a22, 'Phoeniconaias minor', 'shore', 'tropical', 'いちばん小さなフラミンゴ。塩分の濃い湖に大群で集まり、暗い赤色のくちばしで水をこして小さな藻を食べる。'),
  b('beniherasagi', 'ベニヘラサギ', 0.78, 4, 48, 0xf08aa0, 0xf4c0cc, 0xd83a5a, 'Platalea ajaja', 'shore', 'tropical', '桃色の体に、しゃもじ形のくちばしをもつ鳥。くちばしを水の中で左右に振り、触れた魚やエビをはさみとる。'),
  b('goisagi', 'ゴイサギ', 0.58, 1, 6, 0x3a4a5e, 0xd8dade, 0xf0c02a, 'Nycticorax nycticorax', 'shore', 'temperate', '夜に「クワッ」と鳴いて飛ぶ、ずんぐりしたサギ。目は赤い。醍醐天皇から五位の位をもらったという話が名の由来。'),
  b('anehazuru', 'アネハヅル', 0.95, 4, 48, 0x9aa2ac, 0x2a2c32, 0xf4f4f2, 'Grus virgo', 'land', 'temperate', '目の後ろに白い飾り羽がなびく、最も小さなツル。ヒマラヤ山脈を越えて渡る群れがいることで知られる。'),
  b('shumokudori', 'シュモクドリ', 0.55, 4, 44, 0x6a4e3a, 0x8a6a52, 0x3a2a20, 'Scopus umbretta', 'shore', 'tropical', '後ろへのびた冠羽とくちばしで、頭が金づちの形に見えるアフリカの鳥。枝を集め、人が乗れるほど丈夫な巣を作る。'),
  b('miyakodori', 'ミヤコドリ', 0.43, 2, 12, 0x1a1a1e, 0xf6f6f4, 0xe0482a, 'Haematopus ostralegus', 'shore', 'temperate', '赤く長いくちばしを、二枚貝のすき間に差しこんで開ける鳥。英語の名は「カキをとる鳥」という意味。'),
  b('sorihashi', 'ソリハシセイタカシギ', 0.43, 3, 24, 0xf6f6f4, 0xffffff, 0x1a1a1e, 'Recurvirostra avosetta', 'shore', 'temperate', '細いくちばしが上へ反った白黒の鳥。くちばしを水の中で左右に振り、小さなエビなどをすくいとる。'),
  b('akashoubin', 'アカショウビン', 0.27, 4, 46, 0xd8582a, 0xf0a05a, 0xe03a22, 'Halcyon coromanda', 'land', 'temperate', '全身が赤橙色のカワセミの仲間。初夏に渡ってきて、深い森で「キョロロロ」と鳴く。カエルやサワガニを食べる。'),
  b('yamasemi', 'ヤマセミ', 0.38, 3, 26, 0x3a3e44, 0xf4f4f2, 0xd8d8d6, 'Megaceryle lugubris', 'shore', 'temperate', '白黒の鹿の子模様に、大きな冠羽をもつ渓流の鳥。枝や空中から水へ飛びこみ、魚をくわえてもどる。'),
  // ---- 猛禽・陸の鳥 ----
  b('hakutouwashi', 'ハクトウワシ', 0.9, 4, 65, 0x3a2a20, 0xf6f6f2, 0xf0b82a, 'Haliaeetus leucocephalus', 'shore', 'temperate', '白い頭と尾をもつ北アメリカのワシ。魚を足でつかみとる。毎年つぎ足す巣は、何mもの大きさになることがある。'),
  b('hebikuiwashi', 'ヘビクイワシ', 1.35, 4, 62, 0xb8bcc0, 0x1e1e22, 0xe8702a, 'Sagittarius serpentarius', 'land', 'tropical', '長い足でアフリカの草原を歩く猛禽。ヘビなどの獲物を、体重の5倍もの力で素早くけって倒す。'),
  b('washimimizuku', 'ワシミミズク', 0.67, 4, 52, 0x8a6a42, 0xd8b482, 0xf0802a, 'Bubo bubo', 'land', 'temperate', '耳のような羽と橙色の目をもつ、世界最大級のフクロウ。音をほとんど立てずに飛び、ノウサギなどをとらえる。'),
  b('okonohazuku', 'アフリカオオコノハズク', 0.23, 3, 28, 0xa8a4a0, 0xe4e2de, 0xf0902a, 'Ptilopsis leucotis', 'land', 'tropical', '敵が大きいと体を細くして枝になりすまし、小さい相手には羽を広げて大きく見せるフクロウ。目は橙色。'),
  b('anahorifukurou', 'アナホリフクロウ', 0.23, 3, 28, 0x8a6e52, 0xf0e8da, 0xf0d03a, 'Athene cunicularia', 'land', 'temperate', '地面の穴で暮らす、足の長いフクロウ。巣の入り口に動物のふんを置き、集まる虫を食べることが知られている。'),
  b('ougibato', 'オウギバト', 0.73, 4, 52, 0x5a7aa8, 0x7a2e42, 0xe8eef4, 'Goura victoria', 'land', 'tropical', '頭に、レースの扇のような青い冠羽が広がる大きなハト。ニューギニアの森の地面を歩き、落ちた果物を食べる。'),
  b('koganemekishiko', 'コガネメキシコインコ', 0.3, 3, 28, 0xf0b82a, 0xf08a2a, 0x3a8a4a, 'Aratinga solstitialis', 'land', 'tropical', '黄色と橙色に輝く南アメリカのインコ。大きな声で鳴き合い、群れで暮らす。野生では数が減っている。'),
  b('momoiroinko', 'モモイロインコ', 0.35, 2, 13, 0xa8acb2, 0xe86a88, 0xf4c4cc, 'Eolophus roseicapilla', 'land', 'temperate', '桃色の胸と灰色の背中をもつ、オーストラリアのオウムの仲間。群れで草原や町に集まり、草の種を食べる。'),
  b('oosaichou', 'オオサイチョウ', 1.08, 4, 58, 0x1c1a1c, 0xf4f0e0, 0xf0c02a, 'Buceros bicornis', 'land', 'tropical', '大きな黄色いくちばしの上に、かぶとのような突起をもつ鳥。メスは木の洞に閉じこもって卵を温め、オスが餌を運ぶ。'),
  b('kokinchou', 'コキンチョウ', 0.14, 3, 24, 0x4aa04a, 0xf0d03a, 0x7a3a9a, 'Chloebia gouldiae', 'land', 'tropical', '緑・紫・黄色に色分けされたオーストラリア北部の小鳥。顔の色は黒・赤・黄色の3種類がある。草の種を食べる。'),
  b('shiromuku', 'カンムリシロムク', 0.25, 4, 46, 0xfafafa, 0xffffff, 0x2a6ac8, 'Leucopsar rothschildi', 'land', 'tropical', '白い体に青い目もとが映える、バリ島だけの鳥。飼うために捕られて数が激減し、保護活動が続いている。'),
  b('bunchou', 'ブンチョウ', 0.15, 1, 6, 0x8a98a8, 0xd8b4b0, 0xe0485a, 'Padda oryzivora', 'land', 'tropical', '灰色の体と白いほお、桃色のくちばしの小鳥。インドネシアが原産で、日本では江戸時代から親しまれてきた。'),
];
