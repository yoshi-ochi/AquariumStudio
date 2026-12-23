/**
 * 第70〜80弾の60種のうち、採取地にすむ種（海の種と、ミシシッピ川・アマゾン川の種）。
 * 項目は speciesPlannedWorld.js と同じ。残りの生き物ガチャの種は speciesPlanned70Gacha.js。
 * 形ができたかどうかはここに書かない（model: true の代わりに、batches/lifeNN.js の ready に id を足す）。
 * 海獣（form: whale）は at を書いても採取地には出ず、海獣ガチャに入る（exclusive.js。at は水温と、もといた海に使う）。
 */
const q = (id, name, sci, form, len, rarity, appeal, body, belly, fin, methods, at, note, extra = {}) =>
  ({ id, name, sci, form, len, rarity, slots: 1, appeal, colors: { body, belly, fin }, methods: methods.split(' '), at: at.split(' '), note, ...extra });

export const PLANNED_70 = [
  // ---- 第70弾：深海魚A ----
  q('fukurounagi', 'フクロウナギ', 'Eurypharynx pelecanoides', 'eel', 0.7, 4, 45, 0x1c1a1e, 0x2c282c, 0x141216, 'trawl', 'deep monterey', '大きな口を袋のように広げ、海水ごと獲物をのみこむ深海魚。尾の先に発光器がある。', { zone: 'cold' }),
  q('darumazame', 'ダルマザメ', 'Isistius brasiliensis', 'shark', 0.42, 3, 12, 0x5a4638, 0x8a7460, 0x46362c, 'longline', 'ocean hawaii', '大きな魚やクジラの肉を、丸くえぐり取って食べる小さなサメ。腹が緑色に光る。', { zone: 'cold' }),
  q('pelicanankou', 'ペリカンアンコウ', 'Melanocetus johnsonii', 'lump', 0.13, 4, 40, 0x1a1618, 0x2a2426, 0x120f11, 'trawl', 'deep monterey', '丸く黒い体のチョウチンアンコウの仲間。メスは光る竿で獲物を誘う。オスはとても小さい。', { zone: 'cold' }),
  q('onibouzugisu', 'オニボウズギス', 'Chiasmodon niger', 'perch', 0.18, 3, 12, 0x221e20, 0x3a3436, 0x1a1718, 'trawl', 'caribbean maine', '胃が風船のようにのび、自分より大きな魚も丸のみにする深海魚。', { zone: 'cold' }),
  q('mitsumatayariuo', 'ミツマタヤリウオ', 'Idiacanthus antrostomus', 'eel', 0.4, 3, 10, 0x1a1a1e, 0x2a2a30, 0x121216, 'trawl', 'deep monterey', 'メスは黒く細長い体で、あごに光るひげがある。子どもは目が長い柄の先に付いている。', { zone: 'cold' }),
  // ---- 第71弾：深海魚B ----
  q('tenganmuneeso', 'テンガンムネエソ', 'Argyropelecus hemigymnus', 'barreleye', 0.035, 2, 4, 0x8a98a4, 0xd4dee4, 0x6a7884, 'trawl', 'deep mediterranean', '上を向いた筒のような目をもつ、手おののような形の小さな深海魚。腹の発光器で自分の影を消す。', { zone: 'cold' }),
  q('bouengyo', 'ボウエンギョ', 'Gigantura chuni', 'eel', 0.16, 4, 35, 0x9a9a9e, 0xc8ccd0, 0x7a7a80, 'trawl', 'guinea caribbean', '望遠鏡のように前へ突き出た筒形の目をもつ深海魚。尾びれの下側が糸のように長くのびる。', { zone: 'cold' }),
  q('ookuchihoshieso', 'オオクチホシエソ', 'Malacosteus niger', 'barreleye', 0.18, 3, 12, 0x1c1a1c, 0x2e2a2c, 0x141214, 'trawl', 'deep hawaii', '目の下の発光器から赤い光を出し、ほかの魚には見えにくい光で獲物を照らす深海魚。', { zone: 'cold' }),
  q('nagazueeso', 'ナガヅエエソ', 'Bathypterois guentheri', 'lancet', 0.25, 3, 14, 0x3a3836, 0x6a6662, 0x8a8680, 'trawl', 'deep', '長くのびた腹びれと尾びれの3本で海底に立ち、流れてくる小さな獲物を待つ深海魚。'),
  q('shigiunagi', 'シギウナギ', 'Nemichthys scolopaceus', 'eel', 1.1, 3, 9, 0x6a5648, 0x4a3a32, 0x8a7464, 'trawl', 'deep monterey', '鳥のシギのくちばしのように、先が上下に反り返った細長い口をもつ、糸のように細い深海魚。', { zone: 'cold' }),
  // ---- 第72弾：海獣 ----
  q('zatoukujira', 'ザトウクジラ', 'Megaptera novaeangliae', 'whale', 13, 4, 180, 0x2a3038, 0xc8ccd0, 0x343a42, 'diving', 'reef ocean hawaii', '長い胸びれをもつヒゲクジラ。オスは歌をうたい、冬は暖かい海で子を育てる。海面から大きく跳び上がる。', { plankton: true }),
  q('makkoukujira', 'マッコウクジラ', 'Physeter macrocephalus', 'whale', 15, 4, 190, 0x4a4844, 0x6a6660, 0x3e3c3a, 'diving', 'ocean sanriku', '大きな頭が体の3分の1ほどを占める、最大のハクジラ。1000mより深く潜り、イカを食べる。'),
  q('kurakakeazarashi', 'クラカケアザラシ', 'Histriophoca fasciata', 'whale', 1.6, 4, 80, 0x2c2624, 0xe8e4da, 0x231e1c, 'diving', 'okhotsk', '黒っぽい体に白い帯が巻くアザラシ。オホーツク海やベーリング海の流氷の上で子を産む。', { habitat: 'shore' }),
  q('weddellseal', 'ウェッデルアザラシ', 'Leptonychotes weddellii', 'whale', 2.8, 4, 95, 0x5e6064, 0xb4b2aa, 0x4c4e52, 'diving', 'antarctic', '南極の氷の下にすむアザラシ。歯で氷を削って息つぎの穴を保ち、600mの深さまで潜る。', { habitat: 'shore' }),
  // ---- 第73弾：水辺の哺乳類と大型爬虫類 ----
  q('ookawauso', 'オオカワウソ', 'Pteronura brasiliensis', 'whale', 1.6, 4, 95, 0x5a4030, 0xe8dcc0, 0x4a3426, 'diving', 'amazon', 'アマゾンの川に家族で暮らす、世界で最も長いカワウソ。のどの白い模様は1頭ずつ違う。', { habitat: 'shore', zone: 'tropical' }),
  q('kamitsukigame', 'カミツキガメ', 'Chelydra serpentina', 'turtle', 0.35, 2, 8, 0x4a4434, 0xc8b88a, 0x5a5240, 'pots', 'mississippi', '首を素早くのばしてかみつく、北アメリカのカメ。日本では特定外来生物に指定されている。', { habitat: 'shore' }),
  // ---- 第74弾：トカゲ・ヘビ・両生類 ----
  q('seguroumihebi', 'セグロウミヘビ', 'Hydrophis platurus', 'reptile', 0.7, 2, 10, 0x1a1a1c, 0xe8c83a, 0xe0d070, 'diving', 'ocean reef hawaii', '一生を外洋で過ごすウミヘビ。背は黒、腹は黄色で、平たい尾で泳ぐ。強い毒をもつ。', { zone: 'tropical' }),
  // ---- 第75弾：甲殻類A ----
  q('daiougusoku', 'ダイオウグソクムシ', 'Bathynomus giganteus', 'lobster', 0.4, 4, 40, 0xb8b0b4, 0xe4dcd8, 0x8a8088, 'pots', 'caribbean', 'ダンゴムシの仲間で最大級の種。深海の底で死んだ魚やクジラを食べ、長く食べなくても生きられる。', { zone: 'cold' }),
  q('americazarigani', 'アメリカザリガニ', 'Procambarus clarkii', 'lobster', 0.1, 1, 2, 0xa82a20, 0xc85a40, 0x7a1c18, 'pots', 'mississippi', '北アメリカ原産の赤いザリガニ。日本では条件付特定外来生物で、川や池に放すことは禁止されている。'),
  q('americanlobster', 'アメリカンロブスター', 'Homarus americanus', 'lobster', 0.3, 3, 10, 0x3a4a44, 0xc87a4a, 0x2a3634, 'pots', 'maine', '左右で形の違う大きなはさみをもつ。太いほうで殻を砕き、細いほうで切る。ゆでる前は青緑や茶色。'),
  q('nishikiteppouebi', 'ニシキテッポウエビ', 'Alpheus bellulus', 'lobster', 0.04, 2, 4, 0xe8dcc0, 0xf4eee0, 0x9a4a30, 'diving', 'reef iso', 'ハゼと同じ巣穴で暮らすエビ。エビが穴を掘り、ハゼが見張りをする。はさみをはじいて大きな音を出す。'),
  q('isoginchakuebi', 'イソギンチャクエビ', 'Ancylocaris brevicarpalis', 'lobster', 0.03, 2, 4, 0xe4eef0, 0xf8fafa, 0x6a4a9a, 'diving', 'reef gbr', 'イソギンチャクの触手の間で暮らす、体の透きとおったエビ。背中や尾に白い斑点がある。'),
  // ---- 第76弾：甲殻類B ----
  q('yashigani', 'ヤシガニ', 'Birgus latro', 'crab', 0.35, 3, 20, 0x4a4a6a, 0xa8785a, 0x3a3a54, 'pots', 'reef palau', '陸で暮らす最大級の甲殻類。強いはさみでヤシの実も割り、木にも登る。', { habitat: 'land' }),
  q('okayadokari', 'オカヤドカリ', 'Coenobita cavipes', 'crab', 0.08, 2, 4, 0x9a7058, 0xd8b898, 0x6a4a5a, 'pots', 'reef', '貝がらを背負って陸で暮らすヤドカリ。日本では国の天然記念物。卵からかえった子は海で育つ。', { habitat: 'land' }),
  q('goemonkoshioriebi', 'ゴエモンコシオリエビ', 'Shinkaia crosnieri', 'crab', 0.08, 3, 12, 0xeceae4, 0xf8f6f2, 0xd8d4c8, 'trawl', 'reef', '深海の熱水のそばに群れる白いコシオリエビ。胸の毛で細菌を育てて食べる。沖縄の海などにすむ。', { zone: 'cold' }),
  q('heikegani', 'ヘイケガニ', 'Heikeopsis japonica', 'crab', 0.05, 2, 4, 0x8a6a54, 0xc8ac90, 0x6e523e, 'trawl', 'iso ariake', '甲羅の盛り上がりが、怒った人の顔に見えるカニ。後ろの脚で貝がらを背負って身を隠す。'),
  // ---- 第77弾：頭足類 ----
  q('mimicoctopus', 'ミミックオクトパス', 'Thaumoctopus mimicus', 'octopus', 0.6, 3, 14, 0xe8dcc4, 0xf4ecdc, 0x5a3420, 'diving', 'gbr', '体の形と色を変え、ウミヘビやミノカサゴのような姿をまねるといわれるタコ。砂や泥の底にすむ。'),
  q('mejirodako', 'メジロダコ', 'Amphioctopus marginatus', 'octopus', 0.2, 3, 8, 0x6a4030, 0xd8c4b0, 0x4a6a8a, 'diving', 'reef gbr', '二枚貝やヤシの殻を持ち歩き、危なくなると中に隠れるタコ。道具を使う無脊椎動物として知られる。'),
  q('aoigai', 'アオイガイ', 'Argonauta argo', 'octopus', 0.25, 3, 12, 0xe8e0dc, 0xf8f6f2, 0xc86a5a, 'setnet', 'oki toyama ocean', 'メスが紙のように薄い殻を作り、その中に卵を入れて海を漂うタコの仲間。オスはとても小さく、殻がない。'),
  q('murasakidako', 'ムラサキダコ', 'Tremoctopus gracilis', 'octopus', 0.7, 3, 14, 0x5a3a6a, 0xd8c0d0, 0xb84a6a, 'setnet', 'oki iso', '海の表面近くを泳ぐタコ。メスは腕の間の長い膜をマントのように広げる。オスは数cmしかない。'),
  q('mimiika', 'ミミイカ', 'Euprymna morsei', 'cuttle', 0.05, 2, 4, 0x8a6a54, 0xe8dcd0, 0x5a4438, 'setnet', 'iso', '耳のような丸いひれをもつ小さなイカ。昼は砂に潜り、夜に狩りをする。体の中に光る細菌をすまわせる。'),
  q('daiouhouzukiika', 'ダイオウホウズキイカ', 'Mesonychoteuthis hamiltoni', 'squid', 6, 4, 120, 0xc85a4a, 0xe8a898, 0xa8443a, 'longline', 'antarctic', '世界で最も重い無脊椎動物。南極の深い海にすみ、触腕に回るかぎ爪をもつ。目の大きさは動物で最大級。'),
  // ---- 第78弾：クラゲなど ----
  q('kitayuureikurage', 'キタユウレイクラゲ', 'Cyanea capillata', 'jelly', 0.5, 3, 12, 0xc86a34, 0xe8b080, 0x8a3a20, 'diving', 'okhotsk maine', '世界最大級のクラゲ。傘の下から数百本の長い触手をのばして漂う。冷たい海にすむ。', { zone: 'cold' }),
  q('habukurage', 'ハブクラゲ', 'Chironex yamaguchii', 'jelly', 0.15, 3, 8, 0xdce6ec, 0xf0f6f8, 0xb8a8c8, 'diving', 'reef', '沖縄などの浅い海にいる、強い毒をもつ箱形のクラゲ。目があり、泳いで小魚をとらえる。'),
  q('benikurage', 'ベニクラゲ', 'Turritopsis pacifica', 'jelly', 0.01, 3, 10, 0xe8dce0, 0xf6eef0, 0xd8323a, 'diving', 'iso', '赤い胃が透けて見える小さなクラゲ。この仲間は弱ると若いポリプの姿に戻ることがあり、「不老不死のクラゲ」と呼ばれる。'),
  q('obikurage', 'オビクラゲ', 'Cestum veneris', 'jelly', 1, 3, 12, 0xe0eef4, 0xf4fafc, 0xb8d8f0, 'diving', 'mediterranean reef', '帯のように平たく長い、透明なクシクラゲの仲間。体を波打たせて泳ぎ、くし板が虹色にきらめく。'),
  q('hikariboya', 'ヒカリボヤ', 'Pyrosoma atlanticum', 'pyrosome', 0.3, 3, 10, 0xe8c8c0, 0xf4e4dc, 0x8ad8e0, 'diving', 'ocean maldives', '小さなホヤの仲間が集まって、筒の形になった群体。海を漂い、刺激を受けると青緑色に光る。'),
  // ---- 第79弾：棘皮動物 ----
  q('aohitode', 'アオヒトデ', 'Linckia laevigata', 'starfish', 0.25, 2, 4, 0x2a5ac8, 0x8aa0d8, 0x1e449a, 'diving', 'reef palau', 'サンゴ礁の浅い所にすむ、鮮やかな青いヒトデ。腕がちぎれても作り直せる。'),
  q('onihitode', 'オニヒトデ', 'Acanthaster planci', 'starfish', 0.3, 2, 5, 0x7a6a72, 0xc8a89a, 0xb8483a, 'diving', 'reef gbr', '十数本の腕と毒のある棘をもつヒトデ。サンゴを食べ、大発生すると礁に大きな害を与える。'),
  q('manjuuhitode', 'マンジュウヒトデ', 'Culcita novaeguineae', 'starfish', 0.2, 2, 4, 0xb8744a, 0xe0c08a, 0x8a4a34, 'diving', 'reef palau', '腕がとても短く、まんじゅうのようにふくらんだヒトデ。サンゴや小さな生き物を食べる。'),
  q('gangaze', 'ガンガゼ', 'Diadema setosum', 'urchin', 0.25, 1, 3, 0x1a181e, 0x2c2a34, 0x121016, 'diving', 'iso reef', '長く鋭い毒の棘をもつウニ。影がさすと棘をそちらへ向ける。棘の間は小魚の隠れ家になる。'),
  q('manamako', 'マナマコ', 'Apostichopus armatus', 'seacucumber', 0.25, 1, 2, 0x3e4a38, 0x7a7a58, 0x2c3628, 'diving', 'iso sanriku', '日本の沿岸にすむナマコ。泥や砂を口に入れ、中の栄養をとる。水が温かい夏は、岩の間で眠って過ごす。'),
  q('senjunamako', 'センジュナマコ', 'Scotoplanes globosa', 'seacucumber', 0.1, 3, 10, 0xe8b8b0, 0xf4d8d0, 0xd89a94, 'trawl', 'deep monterey', '深海の泥の上を、管のような足で歩くナマコ。英語では「海のブタ」と呼ばれる。', { zone: 'cold' }),
  // ---- 第80弾：貝など ----
  q('horagai', 'ホラガイ', 'Charonia tritonis', 'shell', 0.35, 3, 10, 0xc89a6a, 0xf0dcc0, 0x6a3a22, 'diving', 'reef gbr', '日本で最大級の巻貝。オニヒトデを食べる。殻は昔から、吹き鳴らす笛に使われてきた。'),
  q('honegai', 'ホネガイ', 'Murex pecten', 'shell', 0.12, 3, 6, 0xe0d0b0, 0xf2e8d4, 0xb89a70, 'trawl', 'iso', '長い棘が魚の骨のように並ぶ巻貝。砂や泥の底にすみ、ほかの貝を食べる。'),
  q('anboina', 'アンボイナ', 'Conus geographus', 'shell', 0.12, 3, 7, 0xd8a890, 0xf0dcd0, 0x8a4a34, 'diving', 'reef gbr', '毒のある歯を銛のように使い、小魚をとらえる巻貝。人が刺されると命にかかわる。'),
  q('scalyfoot', 'スケーリーフット', 'Chrysomallon squamiferum', 'shell', 0.04, 4, 35, 0x3a342e, 0x8a7a68, 0x24201c, 'trawl', 'maldives', 'インド洋の深海で、熱水のそばにすむ巻貝。足が、硫化鉄をふくむうろこでおおわれている。', { zone: 'cold' }),
  q('kairoudouketsu', 'カイロウドウケツ', 'Euplectella aspergillum', 'sponge', 0.25, 3, 12, 0xeef0ee, 0xfafcfa, 0xd0d8d8, 'trawl', 'palau', 'ガラスの繊維でできた、かごのような形の海綿。中に、つがいのエビがすむことがある。', { zone: 'cold' }),
  q('ibarakanzashi', 'イバラカンザシ', 'Spirobranchus corniculatus', 'tubeworm', 0.04, 2, 4, 0x2a6ad0, 0xe8e4d8, 0xf0b030, 'diving', 'reef palau', 'サンゴに埋もれた管にすみ、もみの木の形のえらを2つ出すゴカイの仲間。驚くと一瞬で引っ込む。'),
];
