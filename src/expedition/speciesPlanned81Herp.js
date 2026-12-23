/**
 * 2026-12-24 に追加が決まった候補（docs/model/candidates.md）のうち、両生類30・爬虫類30。すべて生き物ガチャの種で、モデル待ち。
 * 項目の並びは src/gacha/gachaSpecies.js の g と同じ（GACHA_PLANNED に入る）。
 */
const g = (gacha, id, name, form, len, rarity, appeal, body, belly, fin, sci, habitat, zone, note, extra = {}) =>
  ({ id, name, form, len, rarity, slots: 1, appeal, colors: { body, belly, fin }, gacha, sci, habitat, zone, note, ...extra });
const am = (...a) => g('amphibian', a[0], a[1], 'amphibian', ...a.slice(2));
const re = (...a) => g('reptile', a[0], a[1], 'reptile', ...a.slice(2));

export const GACHA_81_HERP = [
  // ---- 日本のカエル・サンショウウオ ----
  am('moriaogaeru', 'モリアオガエル', 0.07, 2, 6, 0x5aa83a, 0xf0eedc, 0x3e7a2a, 'Zhangixalus arboreus', 'land', 'temperate', '水の上にのびた枝に、白い泡の巣を作って卵を産む日本固有のカエル。かえったオタマジャクシは、下の水へ落ちて育つ。'),
  am('ishikawagaeru', 'オキナワイシカワガエル', 0.11, 4, 38, 0x4a8a3e, 0xe8e4d4, 0x6a4a3a, 'Odorrana ishikawae', 'shore', 'tropical', '緑の地に金色や茶色の斑が散る、沖縄島北部の渓流のカエル。日本でいちばん美しいカエルともいわれる。'),
  am('kajikagaeru', 'カジカガエル', 0.055, 2, 5, 0x7a7466, 0xd8d2c2, 0x5a5448, 'Buergeria buergeri', 'shore', 'temperate', '清流の石の上で「フィフィフィ」と笛のように鳴く日本固有のカエル。体の色は石にそっくりで、見つけにくい。'),
  am('tonosamagaeru', 'トノサマガエル', 0.075, 1, 3, 0x6a8a3a, 0xf0ece0, 0x2e2e22, 'Pelophylax nigromaculatus', 'shore', 'temperate', '緑や茶色の体に黒い斑があり、背中の中央に線が通る田んぼのカエル。跳ぶ力が強く、虫や小さなカエルを食べる。'),
  am('ottongaeru', 'オットンガエル', 0.12, 4, 36, 0x7a5c3e, 0xd8ccb4, 0x54402c, 'Babina subaspera', 'land', 'tropical', '奄美大島と加計呂麻島だけにすむ大きなカエル。前足に5本目の指があり、中にかくれた鋭いとげで争う。'),
  am('hikigaeru', 'ニホンヒキガエル', 0.13, 1, 4, 0x7a5a3e, 0xd0bc98, 0x4a3628, 'Bufo japonicus', 'land', 'temperate', 'いぼのある皮ふで、のそのそと歩く大きなカエル。目の後ろのふくらみから毒を出す。早春に池へ集まって卵を産む。'),
  am('iboimori', 'オキナワイボイモリ', 0.15, 4, 38, 0x2e2622, 0x4a3c34, 0xd87a3a, 'Echinotriton andersoni', 'land', 'tropical', '体の横にろっ骨の先が並んで張り出す、原始的な姿のイモリ。沖縄諸島などの森の落ち葉の下で暮らす。'),
  am('tokyosanshouuo', 'トウキョウサンショウウオ', 0.11, 2, 7, 0x6a5438, 0xa89470, 0x4e3e2a, 'Hynobius tokyoensis', 'land', 'temperate', '関東地方を中心に、里山の林で暮らすサンショウウオ。早春に水たまりや田んぼで、バナナ形の袋に入った卵を産む。'),
  am('ezosanshouuo', 'エゾサンショウウオ', 0.15, 2, 7, 0x4a3e34, 0x7a6c5c, 0x382e26, 'Hynobius retardatus', 'land', 'cold', '北海道だけにすむサンショウウオ。子どもは、大きな獲物が多い池では頭が大きくなるなど、まわりに合わせて姿を変える。'),
  // ---- 世界のカエル ----
  am('ieamegaeru', 'イエアメガエル', 0.1, 2, 7, 0x6ab84a, 0xf4f2e4, 0x5aa03e, 'Ranoidea caerulea', 'land', 'tropical', '丸くふっくらした緑色のカエル。オーストラリアなどで、家の中や水回りにもよく入ってくる。人に慣れやすい。'),
  am('jujimedoku', 'ジュウジメドクアマガエル', 0.08, 3, 14, 0x6a5a4a, 0xd8d4c8, 0x3a8a8a, 'Trachycephalus resinifictrix', 'land', 'tropical', '金色の目に黒い十字の模様があるアマゾンのカエル。高い木の洞にたまった水で鳴き、そこで卵を産む。'),
  am('sauvage', 'ソバージュネコメガエル', 0.08, 3, 14, 0x7ab84a, 0xf0ecd8, 0x5a9a3a, 'Phyllomedusa sauvagii', 'land', 'tropical', '乾いた森にすむ緑のカエル。皮ふから出したろうのような物を手足で体にぬり、水分が逃げるのを防ぐ。'),
  am('glassfrog', 'ヴァレリオアマガエルモドキ', 0.024, 4, 40, 0xa8d86a, 0xe8f4e0, 0xe8e07a, 'Hyalinobatrachium valerioi', 'land', 'tropical', '腹の皮ふが透きとおり、中の内臓が見えるガラスガエル。オスは葉の裏に産まれた卵のそばで、昼も夜も番をする。'),
  am('moudokufukiya', 'モウドクフキヤガエル', 0.045, 4, 42, 0xf0c02a, 0xf4d05a, 0xe0a820, 'Phyllobates terribilis', 'land', 'tropical', '全身が金色に輝くコロンビアのカエル。野生のものは、とても強い毒をもつ。毒のもとは餌で、飼育下では毒がなくなる。'),
  am('ichigoyadoku', 'イチゴヤドクガエル', 0.022, 3, 16, 0xd82e22, 0xe85a3a, 0x2a4a9a, 'Oophaga pumilio', 'land', 'tropical', '赤い体に青い足をもつ小さなカエル。母親は子を1匹ずつ葉の間の水へ運び、餌になる卵を産んで育てる。'),
  am('kiobiyadoku', 'キオビヤドクガエル', 0.035, 2, 9, 0x18161a, 0x2a282c, 0xf0d02a, 'Dendrobates leucomelas', 'land', 'tropical', '黒い体に黄色い帯が入る、南アメリカ北部のヤドクガエル。昼に活動し、アリなどの小さな虫を食べる。'),
  am('kiniroade', 'キンイロアデガエル', 0.025, 3, 14, 0xf07a2a, 0xf4a05a, 0xe06820, 'Mantella aurantiaca', 'land', 'tropical', '全身が橙色のマダガスカルの小さなカエル。ヤドクガエルとは別の仲間だが、同じように毒をもち、派手な色で知らせる。'),
  am('tomatogaeru', 'サビトマトガエル', 0.08, 2, 8, 0xd8602e, 0xf0d8b0, 0xb84a24, 'Dyscophus guineti', 'land', 'tropical', 'トマトのように赤く丸いマダガスカルのカエル。おそわれると体をふくらませ、べたつく白い液を出して身を守る。'),
  am('amefukura', 'アメフクラガエル', 0.05, 3, 16, 0x9a7a54, 0xe8dcc4, 0x5a4430, 'Breviceps adspersus', 'land', 'tropical', '丸い体に短い手足がついた、アフリカ南部のカエル。泳ぎは苦手で、ふだんは土の中にいる。雨がふると出てくる。'),
  am('kokegaeru', 'ベトナムコケガエル', 0.075, 3, 18, 0x5a7a3a, 0x3a3a2e, 0x7a3a2a, 'Theloderma corticale', 'shore', 'tropical', 'でこぼこの皮ふがコケにそっくりなカエル。おどろくと体を丸めて動かなくなり、コケのかたまりになりきる。'),
  am('konohagaeru', 'ミツヅノコノハガエル', 0.1, 3, 18, 0x9a6a3e, 0xc8a47a, 0x6a4628, 'Pelobatrachus nasutus', 'land', 'tropical', '目の上と鼻先がとがり、枯れ葉そっくりに見えるカエル。東南アジアの森の落ち葉の中で、獲物を待ち伏せる。'),
  am('afurikaushi', 'アフリカウシガエル', 0.2, 3, 20, 0x5a6a3a, 0xe8d06a, 0x3e4a28, 'Pyxicephalus adspersus', 'land', 'tropical', '体重1kgを超えることもある大きなカエル。オスはオタマジャクシを守り、水が減ると水路を掘って深い所へ導く。'),
  am('tapioka', 'マルメタピオカガエル', 0.1, 3, 16, 0x7a7a6a, 0xe4e0d0, 0x5e5e50, 'Lepidobatrachus laevis', 'water', 'tropical', '平たい体に大きな口、上を向いた小さな目をもつ水のカエル。怒ると立ち上がり、口を開けて叫ぶような声を出す。'),
  am('oohiki', 'オオヒキガエル', 0.15, 2, 6, 0x7a6444, 0xd8c8a4, 0x5a4830, 'Rhinella marina', 'land', 'tropical', '中南米原産の大きなヒキガエル。強い毒をもつ。各地に放されて在来の生き物をおびやかし、日本では特定外来生物。'),
  am('suzugaeru', 'チョウセンスズガエル', 0.045, 1, 4, 0x4aa03a, 0xe0482a, 0x1a1a1a, 'Bombina orientalis', 'shore', 'temperate', '背中は緑と黒、腹は赤と黒のカエル。敵におそわれると体をそらして赤い腹を見せ、毒があることを知らせる。'),
  // ---- 世界のイモリ・サイレン・アシナシイモリ ----
  am('tigersalamander', 'タイガーサラマンダー', 0.24, 2, 9, 0x1e1c1a, 0x4a4634, 0xe8c83a, 'Ambystoma tigrinum', 'land', 'temperate', '黒い体に黄色い斑が入る、北アメリカの大きなサンショウウオ。ふだんは地面の穴で暮らし、雨の夜に出てくる。'),
  am('madaraimori', 'マダライモリ', 0.14, 3, 14, 0x5aa03a, 0x2a2826, 0xd87a2a, 'Triturus marmoratus', 'shore', 'temperate', '緑と黒の大理石のような模様のイモリ。繁殖の時期になると、オスの背中に、しまのある大きなひれが立つ。'),
  am('greatersiren', 'グレーターサイレン', 0.7, 4, 38, 0x4a4a3a, 0x7a7a62, 0x8a3a34, 'Siren lacertina', 'water', 'temperate', 'ウナギのような体に前足だけをもつ両生類。一生、外えらを残す。沼がかわくと、泥の中で粘液のまゆを作って休む。'),
  am('mudpuppy', 'マッドパピー', 0.3, 3, 16, 0x7a5a44, 0xc8b49a, 0xa82a2a, 'Necturus maculosus', 'water', 'temperate', '一生を水の中で過ごし、赤いふさふさの外えらをもつ北アメリカの両生類。冷たく流れのある水では、えらは小さくなる。'),
  am('ashinashi', 'コロンビアミズアシナシイモリ', 0.45, 4, 36, 0x4a4a54, 0x7a7a84, 0x3a3a42, 'Typhlonectes natans', 'water', 'tropical', '足がなく、ミミズやウナギに見える水中の両生類。目は小さく、においと鼻先の触手で餌を探す。子どもの姿で産まれる。'),

  // ---- ヘビ ----
  re('aodaishou', 'アオダイショウ', 1.5, 1, 6, 0x6a7448, 0xc8c89a, 0x4e5834, 'Elaphe climacophora', 'land', 'temperate', '本州などで最大のヘビ。木登りが得意で、腹のうろこの角を引っかけて登る。ネズミや鳥の卵を食べ、毒はもたない。'),
  re('yamakagashi', 'ヤマカガシ', 1, 2, 8, 0x5a5c34, 0xe0d8a8, 0xc8442a, 'Rhabdophis tigrinus', 'shore', 'temperate', '水辺でカエルを食べる毒ヘビ。奥歯の毒のほかに、食べたヒキガエルの毒を首にためて身を守る。'),
  re('mamushi', 'ニホンマムシ', 0.55, 2, 9, 0x7a5a3e, 0xc8b490, 0x3e2c20, 'Gloydius blomhoffii', 'shore', 'temperate', '銭形の模様が並ぶ、太く短い毒ヘビ。目と鼻の間にある器官で熱を感じる。卵ではなく子ヘビを産む。'),
  re('habu', 'ハブ', 1.6, 3, 20, 0xb89a3a, 0xe8e0c0, 0x4a3e22, 'Protobothrops flavoviridis', 'land', 'tropical', '沖縄や奄美の島にすむ、強い毒をもつ大きなヘビ。夜に動き、熱を感じる器官でネズミなどの獲物を探す。'),
  re('higemizuhebi', 'ヒゲミズヘビ', 0.7, 4, 42, 0x7a5a3e, 0xb89a78, 0x54402c, 'Erpeton tentaculatum', 'water', 'tropical', '鼻先に2本のひげをもつ水のヘビ。体を曲げて待ち、首の近くを動かして、逃げる魚を自分の口のほうへ向かわせる。'),
  re('yasurihebi', 'ジャワヤスリヘビ', 1.8, 3, 22, 0x6a5240, 0xb8a488, 0x4e3c2e, 'Acrochordus javanicus', 'water', 'tropical', 'だぶついたヤスリのような皮ふをもつ水のヘビ。ざらざらのうろこで、すべりやすい魚を巻いて押さえる。'),
  re('amimenishiki', 'アミメニシキヘビ', 5, 4, 65, 0x9a7a44, 0xe4dcc0, 0x2a2420, 'Malayopython reticulatus', 'land', 'tropical', '世界で最も長くなるヘビ。体に網目模様がある。毒はなく、獲物に巻き付いて締める。母親は卵を抱いて守る。'),
  re('ballpython', 'ボールニシキヘビ', 1.2, 2, 10, 0x3a2a20, 0xe8dcc4, 0xb8864a, 'Python regius', 'land', 'tropical', 'おどろくと頭を中に入れ、ボールのように丸くなるヘビ。西アフリカなどの草原にすみ、昼は穴の中で休む。'),
  re('emeraldboa', 'エメラルドツリーボア', 1.6, 4, 46, 0x2aa04a, 0xe8e05a, 0xf4f4ee, 'Corallus caninus', 'land', 'tropical', '緑の体に白い模様が入る、南アメリカの木の上のヘビ。枝に体をかけて丸くなる。子どものころは赤や橙色をしている。'),
  re('muchihebi', 'ハナナガムチヘビ', 1.4, 3, 18, 0x5ac04a, 0xc8e09a, 0xe8d84a, 'Ahaetulla nasuta', 'land', 'tropical', 'とがった鼻先と、むちのように細い緑の体をもつヘビ。横長のひとみで距離を測り、木の上でトカゲなどを狙う。'),
  re('kingcobra', 'キングコブラ', 3.5, 4, 65, 0x5a5236, 0xd8c890, 0x3a3422, 'Ophiophagus hannah', 'land', 'tropical', '世界でいちばん長い毒ヘビ。ほかのヘビをよく食べる。メスは落ち葉を集めて巣を作り、卵を守る。'),
  re('garagarahebi', 'トウブダイヤガラガラヘビ', 1.5, 3, 24, 0x8a7a54, 0xe0d4b0, 0x2e2820, 'Crotalus adamanteus', 'land', 'temperate', 'ひし形の模様が並ぶ、最大のガラガラヘビ。尾の先の固い輪を震わせて音を出し、近づく相手に知らせる。'),
  // ---- カメ ----
  re('yamagame', 'リュウキュウヤマガメ', 0.15, 3, 16, 0x8a4a2a, 0x2e2420, 0xd8682e, 'Geoemyda japonica', 'land', 'tropical', '沖縄島などの森だけにすむ小さなカメ。甲羅の後ろのふちが、のこぎりのようにぎざぎざしている。国の天然記念物。'),
  re('hakogame', 'セマルハコガメ', 0.17, 3, 14, 0x4a2e22, 0x2a201c, 0xe8d06a, 'Cuora flavomarginata', 'land', 'tropical', '腹の甲羅がちょうつがいのように動き、頭も足もしまって完全にふたを閉じるカメ。八重山の亜種は国の天然記念物。'),
  re('houshagame', 'ホウシャガメ', 0.38, 4, 42, 0x2a241c, 0xe0c45a, 0xd8c890, 'Astrochelys radiata', 'land', 'tropical', '黒い甲羅に黄色い線が星のように広がる、マダガスカル南部のリクガメ。密猟などで減り、絶滅が心配されている。'),
  re('pancakegame', 'パンケーキリクガメ', 0.16, 3, 16, 0xa8824a, 0xe0cc94, 0x6a5030, 'Malacochersus tornieri', 'land', 'tropical', 'パンケーキのように平たく、しなやかな甲羅のリクガメ。甲羅に隠れず走って逃げ、岩のすき間にもぐりこむ。'),
  re('nagakubigame', 'チリメンナガクビガメ', 0.35, 3, 16, 0x4a3e2e, 0xe0d4b4, 0x6a6250, 'Chelodina rugosa', 'water', 'tropical', '甲羅ほどもある長い首を、横に曲げてしまうカメ。首をさっとのばして魚を吸いこむ。水につかった土の中に卵を産む。'),
  re('ooatamagame', 'オオアタマガメ', 0.18, 4, 38, 0x5a4a34, 0xd8b878, 0x7a6248, 'Platysternon megacephalum', 'shore', 'temperate', '頭が大きすぎて、甲羅にしまえないカメ。渓流にすみ、くちばしと長い尾も使って、岩をよじ登る。'),
  re('terrapin', 'ダイヤモンドバックテラピン', 0.19, 3, 16, 0x5a5a48, 0xd8cca0, 0xc8d0d0, 'Malaclemys terrapin', 'shore', 'temperate', '川の水と海の水が混じる所で暮らすカメ。甲羅には輪の模様、白っぽい肌には黒い点がある。貝やカニを食べる。'),
  // ---- トカゲ・ワニ ----
  re('nihontokage', 'ニホントカゲ', 0.2, 1, 3, 0x7a5e3a, 0xe0d8c0, 0x2a6ac8, 'Plestiodon japonicus', 'land', 'temperate', 'つやのあるうろこのトカゲ。子どもは尾があざやかな青色で、敵の目を尾に引きつける。尾は切れてもまた生える。'),
  re('kanahebi', 'ニホンカナヘビ', 0.22, 1, 3, 0x7a6244, 0xe4dcb8, 0x5a4630, 'Takydromus tachydromoides', 'land', 'temperate', '体の倍以上ある長い尾をもつ、日本固有のトカゲ。うろこはかさかさして、つやがない。庭や草むらで虫を食べる。'),
  re('komodo', 'コモドオオトカゲ', 2.4, 4, 75, 0x5a5448, 0x8a8270, 0x4a453c, 'Varanus komodoensis', 'land', 'tropical', '世界最大のトカゲ。インドネシアの島々にすみ、シカなども倒す。メスだけで子を残した例も知られている。'),
  re('caimantokage', 'ガイアナカイマントカゲ', 1.05, 4, 46, 0x4a8a3a, 0xc8c07a, 0xd8582a, 'Dracaena guianensis', 'shore', 'tropical', '橙色の頭と、ワニのような背中のうろこをもつトカゲ。泳ぎがうまく、がんじょうな歯で巻貝の殻を割って食べる。'),
  re('hokaketokage', 'フィリピンホカケトカゲ', 0.85, 4, 44, 0x5a6248, 0x9a9a78, 0x6a5a8a, 'Hydrosaurus pustulatus', 'shore', 'tropical', '尾の付け根に帆のようなひれが立つ、川辺のトカゲ。危ないと水へ飛びこんで泳ぐ。果物や葉も食べる。'),
  re('erimakitokage', 'エリマキトカゲ', 0.75, 3, 24, 0x8a7a5e, 0xd8ccb0, 0xd8703a, 'Chlamydosaurus kingii', 'land', 'tropical', '首のまわりの大きなえりを傘のように開いて、相手をおどすトカゲ。逃げるときは後ろ足の2本で走る。'),
  re('jacksonchameleon', 'ジャクソンカメレオン', 0.3, 3, 22, 0x4a9a3a, 0xc8d47a, 0x8a7a4a, 'Trioceros jacksonii', 'land', 'temperate', 'オスの頭に3本の角が生えたカメレオン。角を突き合わせて争う。涼しい山にすみ、卵ではなく子どもを産む。'),
  re('armadillotokage', 'アルマジロトカゲ', 0.18, 4, 42, 0xa8804a, 0xe0c890, 0x7a5a34, 'Ouroborus cataphractus', 'land', 'temperate', '敵におそわれると自分の尾をくわえ、とげだらけの輪になって腹を守るトカゲ。岩の割れ目で家族と群れて暮らす。'),
  re('hederaoyamori', 'エダハヘラオヤモリ', 0.09, 4, 42, 0x7a5438, 0xb08a64, 0x563a26, 'Uroplatus phantasticus', 'land', 'tropical', '枯れ葉そっくりの尾をもつ、マダガスカルのヤモリ。昼は葉にまぎれて動かず、夜に虫をとる。まぶたがなく、舌で目をなめる。'),
  re('kobitocaiman', 'コビトカイマン', 1.3, 3, 28, 0x4a4238, 0xc8bc98, 0x3a342c, 'Paleosuchus palpebrosus', 'shore', 'tropical', '南アメリカにすむ、世界でいちばん小さいワニの仲間。背中だけでなく、まぶたにも骨のよろいがある。'),
  re('malaygavial', 'マレーガビアル', 3.8, 4, 62, 0x7a5a3a, 0xe0d0a8, 0x3e2e20, 'Tomistoma schlegelii', 'shore', 'tropical', '細長い口をもつ東南アジアのワニ。魚のほか、サルやシカも食べる。沼地の森が減り、絶滅が心配されている。'),
];
