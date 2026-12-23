/**
 * 第81〜94弾のうち、生き物ガチャの種（カエル・ヘビ・鳥・観賞魚）。項目の並びは src/gacha/gachaSpecies.js の g と同じ（GACHA_PLANNED に入る）。
 * 形ができたかどうかは batches/lifeNN.js の ready に書く。弾の分担は docs/model/batch81-94.md。
 * ヘビと金魚の品種は、ウーパールーパーの4系統と同じく、品種ごとに別の種として置く。
 */
const g = (gacha, form, habitat) => (id, name, sci, len, rarity, appeal, body, belly, fin, zone, note, extra = {}) =>
  ({ id, name, form, len, rarity, slots: 1, appeal, colors: { body, belly, fin }, gacha, sci, habitat, zone, note, ...extra });

const frog = g('amphibian', 'amphibian', 'land');
const snake = g('reptile', 'reptile', 'land');
const bird = g('bird', 'bird', 'shore');
const fish = (form) => g('fish', form, 'water');

export const GACHA_81 = [
  // ---- 第81弾：カエル20 ----
  frog('ichigoyadoku', 'イチゴヤドクガエル', 'Oophaga pumilio', 0.022, 3, 14, 0xd8301e, 0xe8583a, 0x20386a, 'tropical', '赤い体に青い足をもつ、中央アメリカの小さな毒ガエル。母親は水たまりに卵を産んで子に与える。'),
  frog('kiobiyadoku', 'キオビヤドクガエル', 'Dendrobates leucomelas', 0.035, 2, 9, 0xf2c81e, 0x18181a, 0x18181a, 'tropical', '黒い体に黄色い太い帯が入る毒ガエル。ベネズエラなどの森にすみ、鳥のような声で鳴く。'),
  frog('madarayadoku', 'マダラヤドクガエル', 'Dendrobates auratus', 0.035, 2, 9, 0x2aa86a, 0x14201c, 0x18281f, 'tropical', '緑と黒のまだら模様の毒ガエル。オスは子のオタマジャクシを背中に乗せて水場へ運ぶ。'),
  frog('moudokufukiya', 'モウドクフキヤガエル', 'Phyllobates terribilis', 0.047, 4, 40, 0xf0b81a, 0xf0c03a, 0xd89a14, 'tropical', '全身が金色の、最も毒の強いカエル。コロンビアの先住民が吹き矢の毒に使ってきた。'),
  frog('miiroyadoku', 'ミイロヤドクガエル', 'Epipedobates tricolor', 0.025, 2, 8, 0x7a2a1e, 0x8ab8a8, 0xe4eccc, 'tropical', '赤茶色の体に、淡い黄緑の線が3本走る小さな毒ガエル。エクアドルの山の麓にすむ。'),
  frog('seakayadoku', 'セアカヤドクガエル', 'Ranitomeya reticulata', 0.016, 3, 14, 0xd8481e, 0x6a90a8, 0x3a6888, 'tropical', '赤い背中と青い網目模様の足をもつ、爪の先ほどの毒ガエル。ペルーの森にすむ。'),
  frog('ieamegaeru', 'イエアメガエル', 'Ranoidea caerulea', 0.09, 1, 4, 0x6ab07a, 0xf0f0e0, 0x8ac088, 'tropical', 'ふっくらした緑色の体で、眠そうな顔のアマガエル。オーストラリアでは家の中にも入ってくる。'),
  frog('cranwelltsuno', 'クランウェルツノガエル', 'Ceratophrys cranwelli', 0.1, 2, 10, 0x7a9a3a, 0xf0e8d0, 0x6a4a2a, 'tropical', '大きな口で待ち伏せるまるいカエル。落ち葉に埋もれ、目の前に来たものに何でもかみつく。'),
  frog('amazontsuno', 'アマゾンツノガエル', 'Ceratophrys cornuta', 0.1, 3, 14, 0x8a7a4a, 0xe8e0c8, 0x5a4428, 'tropical', '目の上に長い角のような突起が立つカエル。アマゾンの森の落ち葉にまぎれて獲物を待つ。'),
  frog('marumetapioca', 'マルメタピオカガエル', 'Lepidobatrachus laevis', 0.1, 3, 16, 0x6a7468, 0xe8e6dc, 0x7a8478, 'tropical', '平たい体に、丸い目が上を向いてつくカエル。怒ると口を大きく開けて叫ぶ姿で知られる。'),
  frog('afurikaushigaeru', 'アフリカウシガエル', 'Pyxicephalus adspersus', 0.18, 3, 14, 0x5a6a34, 0xe8d878, 0x6a6a3a, 'tropical', 'アフリカ南部の大きなカエル。オスはオタマジャクシを守り、水が減ると溝を掘って水を引く。'),
  frog('sabitomato', 'サビトマトガエル', 'Dyscophus guineti', 0.08, 1, 5, 0xc8481e, 0xf0dcb0, 0xa83a1a, 'tropical', '赤く丸い体がトマトのようなマダガスカルのカエル。敵に襲われると、べたつく液を出す。'),
  frog('amefukura', 'アメフクラガエル', 'Breviceps adspersus', 0.045, 3, 18, 0x9a7450, 0xf0e6d0, 0x3a2a1c, 'tropical', 'まんじゅうのように丸くふくらむ、アフリカのカエル。泳げず、雨の後に土の中から出てくる。'),
  frog('juujimedoku', 'ジュウジメドクアマガエル', 'Trachycephalus resinifictrix', 0.07, 2, 10, 0xd8e0dc, 0xf0f2ec, 0x5a4a3c, 'tropical', '目に黒い十字の模様があるアマゾンのアマガエル。乳のような白い液を出し、木の穴の水で子を育てる。'),
  frog('fleischmann', 'フライシュマンアマガエルモドキ', 'Hyalinobatrachium fleischmanni', 0.025, 3, 16, 0x9ad05a, 0xe8f4d8, 0xc8e48a, 'tropical', 'おなかが透けて心臓が見える「グラスフロッグ」。眠るときは赤い血を肝臓に隠し、もっと透明になる。'),
  frog('kokegaeru', 'コケガエル', 'Theloderma corticale', 0.07, 3, 15, 0x5a7a3a, 0x3a3a34, 0x6a3a24, 'tropical', '苔のかたまりにそっくりな、いぼだらけのカエル。ベトナム北部の岩場にすみ、驚くと丸まって死んだふりをする。'),
  frog('mitsuzuno', 'ミツヅノコノハガエル', 'Pelobatrachus nasutus', 0.1, 3, 14, 0x9a6a3a, 0xc8a078, 0x7a4e28, 'tropical', '目の上と鼻先がとがり、枯れ葉そっくりに見える東南アジアのカエル。じっと落ち葉にまぎれる。'),
  frog('wallacetobi', 'ワラストビガエル', 'Rhacophorus nigropalmatus', 0.09, 4, 42, 0x3a9a3a, 0xf4f0d0, 0xe8b828, 'tropical', '大きな水かきを広げ、木から木へ滑空するカエル。ボルネオなどの高い木の上でくらす。'),
  frog('sauvage', 'ソバージュネコメガエル', 'Phyllomedusa sauvagii', 0.07, 2, 11, 0x6ab048, 0xe8f0d8, 0xf4f4e4, 'tropical', '体に自分で「ろう」を塗り、乾きを防ぐカエル。跳ばずに、枝を握ってゆっくり歩く。'),
  frog('kiniroadegaeru', 'キンイロアデガエル', 'Mantella aurantiaca', 0.023, 3, 15, 0xf08a1a, 0xf0a040, 0xd85a14, 'tropical', '全身が橙金色の、マダガスカルの小さなカエル。限られた湿地の森にしかいない。'),
  // ---- 第82弾：ヘビ20（ペットで人気の種と品種） ----
  snake('ballpython', 'ボールパイソン', 'Python regius', 1.2, 1, 5, 0x3a2a1c, 0xeee6d4, 0xb08850, 'tropical', '驚くと頭を中にして丸まる、西アフリカのおとなしいニシキヘビ。ペットのヘビで特に人気がある。'),
  snake('ballpython_albino', 'ボールパイソン（アルビノ）', 'Python regius', 1.2, 2, 11, 0xf0c02a, 0xfaf6ec, 0xfaf4e8, 'tropical', '黒い色素をもたない品種。白い地に鮮やかな黄色の模様が浮かび、目は赤い。'),
  snake('ballpython_piebald', 'ボールパイソン（パイボールド）', 'Python regius', 1.2, 3, 17, 0xfaf8f2, 0xfdfcf8, 0x8a5a2c, 'tropical', '真っ白な体に、ふつうの模様の部分がところどころ残る品種。白の入り方は1匹ずつ違う。'),
  snake('ballpython_banana', 'ボールパイソン（バナナ）', 'Python regius', 1.2, 2, 12, 0xe8b440, 0xf8f2e2, 0xc09a94, 'tropical', '明るい黄色の模様と淡い紫の地色をもつ品種。育つと、小さな黒い点が増えてくる。'),
  snake('ballpython_bel', 'ボールパイソン（ブルーアイリューシスティック）', 'Python regius', 1.2, 4, 45, 0xfcfaf6, 0xffffff, 0xf4f0ea, 'tropical', '全身が真っ白で、青い目をもつ品種。いくつかの遺伝子がそろったときに生まれる。'),
  snake('ballpython_clown', 'ボールパイソン（クラウン）', 'Python regius', 1.2, 3, 16, 0xc08a44, 0xf2e8d2, 0x3a2418, 'tropical', '背中に太い線が1本通り、脇の模様が減った品種。頭には涙のような模様が入る。'),
  snake('cornsnake', 'コーンスネーク', 'Pantherophis guttatus', 1.2, 1, 4, 0xc86a34, 0xf0ece0, 0x9a2e1c, 'temperate', '橙色の体に赤い斑が並ぶ、北アメリカのヘビ。ネズミを食べ、畑や納屋の近くにもすむ。'),
  snake('cornsnake_amel', 'コーンスネーク（アメラニスティック）', 'Pantherophis guttatus', 1.2, 2, 9, 0xf08a3a, 0xfaf4ea, 0xd8301e, 'temperate', '黒い色素をもたない品種。橙色の地に、白くふちどられた赤い斑が鮮やかに並ぶ。'),
  snake('cornsnake_snow', 'コーンスネーク（スノー）', 'Pantherophis guttatus', 1.2, 3, 15, 0xf6e6e0, 0xfdf8f4, 0xf0d0b8, 'temperate', '黒と赤の色素をどちらももたない品種。雪のように白い体に、淡い桃色の斑がうっすら見える。'),
  snake('cornsnake_anery', 'コーンスネーク（アネリスリスティック）', 'Pantherophis guttatus', 1.2, 2, 8, 0x9a948e, 0xe8e6e0, 0x3e3836, 'temperate', '赤い色素をもたない品種。灰色の地に黒っぽい斑が並ぶ、落ち着いた色合いになる。'),
  snake('seibushishibana', 'セイブシシバナヘビ', 'Heterodon nasicus', 0.6, 2, 11, 0xb89a6c, 0x2a2622, 0x6a4c30, 'temperate', '反り返った鼻先で砂を掘る、ずんぐりしたヘビ。危なくなると、ひっくり返って死んだふりをする。'),
  snake('seibushishibana_albino', 'セイブシシバナヘビ（アルビノ）', 'Heterodon nasicus', 0.6, 3, 16, 0xf0c090, 0xf8ece0, 0xe07a4a, 'temperate', '黒い色素をもたない品種。淡い橙色の体に濃い橙色の斑が並び、目は赤い。'),
  snake('seibushishibana_conda', 'セイブシシバナヘビ（スーパーコンダ）', 'Heterodon nasicus', 0.6, 3, 17, 0xa88a60, 0x1c1a18, 0x5a4028, 'temperate', '背中の斑がすべて消え、無地になった品種。おなかは真っ黒で、頭にだけ模様が残る。'),
  snake('calking', 'カリフォルニアキングヘビ', 'Lampropeltis californiae', 1.1, 2, 9, 0x2a1e1a, 0xf2ecdc, 0xf4eede, 'temperate', '黒と白の輪がくっきり並ぶヘビ。ガラガラヘビの毒に強く、ほかのヘビも食べてしまう。'),
  snake('milksnake', 'プエブランミルクスネーク', 'Lampropeltis polyzona', 0.9, 3, 15, 0xd83420, 0xf4f0e4, 0x18161a, 'tropical', '赤・黒・白の太い輪が並ぶメキシコのヘビ。毒のあるサンゴヘビに似た色で身を守る。'),
  snake('greenpython', 'ミドリニシキヘビ', 'Morelia viridis', 1.5, 3, 20, 0x48b03a, 0xf0ec9a, 0xe8f0d8, 'tropical', '鮮やかな緑色で、枝に輪を重ねて休むヘビ。生まれたときは黄色か赤で、育つと緑に変わる。', { habitat: 'land' }),
  snake('nijiboa', 'ブラジルニジボア', 'Epicrates cenchria', 1.5, 3, 18, 0xa8482a, 0xeae0d0, 0x1e1614, 'tropical', '赤茶色の体に黒い輪が並び、光が当たるとうろこが虹色に輝くヘビ。'),
  snake('boacon', 'ボアコンストリクター', 'Boa constrictor', 2.2, 3, 19, 0xb09a7c, 0xe6dcc8, 0x6a2a1c, 'tropical', '中南米の大きなヘビ。尾へ向かって斑が赤くなる。獲物に巻き付いて締め、子どもを産む。'),
  snake('carpetpython', 'カーペットニシキヘビ', 'Morelia spilota', 2.0, 2, 13, 0x2a2618, 0xf0e8c8, 0xe0c048, 'tropical', 'じゅうたんのような複雑な模様のニシキヘビ。オーストラリアでは屋根裏にすみ、ネズミを食べる。'),
  snake('sunbeam', 'サンビームヘビ', 'Xenopeltis unicolor', 0.9, 3, 15, 0x3a2c2a, 0xf0eeea, 0x5a4a58, 'tropical', '黒っぽいなめらかなうろこが、日の光で虹色にきらめくヘビ。土にもぐってくらす。'),
  // ---- 第84弾：鳥15 ----
  bird('karugamo', 'カルガモ', 'Anas zonorhyncha', 0.6, 1, 5, 0x6a5a4a, 0xb09c84, 0xf0a828, 'temperate', '黒いくちばしの先だけが黄色いカモ。親子が列になって引っ越す姿が、毎年話題になる。'),
  bird('ban', 'バン', 'Gallinula chloropus', 0.32, 1, 5, 0x3a3a3c, 0x4a4c50, 0xd8301e, 'temperate', '赤い額とくちばしが目印の、黒っぽい水鳥。長い足の指で、水草の上も沈まずに歩く。'),
  bird('kaitsuburi', 'カイツブリ', 'Tachybaptus ruficollis', 0.26, 1, 5, 0x3a2e28, 0xb09a80, 0x8a3420, 'temperate', '小さな丸い潜水の名人。水草で浮かぶ巣を作り、ひなを背中に乗せて泳ぐ。'),
  bird('kosagi', 'コサギ', 'Egretta garzetta', 0.6, 1, 7, 0xf8f9f9, 0xe4e8ea, 0xf0d028, 'temperate', '黒い足の先だけが黄色い、小さな白いサギ。足で水底をふるわせ、出てきた小魚を捕る。'),
  bird('goisagi', 'ゴイサギ', 'Nycticorax nycticorax', 0.58, 2, 12, 0x24324a, 0xeceeee, 0x9aa4ac, 'temperate', '夜に「クワッ」と鳴いて飛ぶ、ずんぐりしたサギ。頭の後ろに白い飾り羽が2〜3本のびる。'),
  bird('yamasemi', 'ヤマセミ', 'Megaceryle lugubris', 0.38, 3, 28, 0x3a3c40, 0xf4f4f2, 0xe8eaea, 'temperate', '山の川にすむ、日本で最も大きなカワセミ。白と黒の細かいまだらと、立った冠羽が目を引く。'),
  bird('higepenguin', 'ヒゲペンギン', 'Pygoscelis antarcticus', 0.72, 3, 50, 0x20242a, 0xf6f6f4, 0xe0a49a, 'cold', 'あごの下に、帽子のひものような黒い線があるペンギン。南極のまわりの島に大群で巣を作る。', { kind: 'penguin' }),
  bird('gentoopenguin', 'ジェンツーペンギン', 'Pygoscelis papua', 0.76, 2, 50, 0x20242a, 0xf6f6f4, 0xe86a1e, 'cold', '目の上に白い帯がある、橙色のくちばしのペンギン。ペンギンの中で最も速く泳ぐ。', { kind: 'penguin' }),
  bird('macaronipenguin', 'マカロニペンギン', 'Eudyptes chrysolophus', 0.7, 3, 52, 0x1c1e24, 0xf6f6f4, 0xf0b01e, 'cold', '額から金色の飾り羽が後ろへのびるペンギン。名は、昔のおしゃれな若者の呼び名から。', { kind: 'penguin' }),
  bird('americaoshi', 'アメリカオシ', 'Aix sponsa', 0.48, 3, 28, 0x2a5a44, 0xd8b888, 0x7a2a28, 'temperate', '緑と紫に光る冠羽に、白い線が走る北アメリカのカモ。高い木の穴から、ひなが飛び降りて巣立つ。'),
  bird('beniherasagi', 'ベニヘラサギ', 'Platalea ajaja', 0.78, 3, 30, 0xf08aa0, 0xf4e8e8, 0xd8264a, 'tropical', '桃色の翼と、しゃもじ形のくちばしをもつアメリカのヘラサギ。頭には羽がなく、緑がかる。'),
  bird('koflamingo', 'コフラミンゴ', 'Phoeniconaias minor', 0.85, 3, 28, 0xf4b8c4, 0xf8d0d4, 0x8a1a2e, 'tropical', '最も小さなフラミンゴ。アフリカの塩の湖に、数十万羽が集まって湖面を桃色に染める。'),
  bird('hakutouwashi', 'ハクトウワシ', 'Haliaeetus leucocephalus', 0.9, 4, 58, 0x3c2c22, 0x4a382a, 0xf2f2ee, 'temperate', '白い頭と尾が目立つ北アメリカのワシ。アメリカの国鳥で、水辺で魚を捕る。'),
  bird('shirokatsuodori', 'シロカツオドリ', 'Morus bassanus', 0.93, 3, 28, 0xf8f8f6, 0xf0f0ee, 0xe8c87a, 'cold', '時速100kmにもなる速さで海へ突っ込み、魚を捕る大きな海鳥。頭は淡い黄色に染まる。'),
  bird('nishitsunomedori', 'ニシツノメドリ', 'Fratercula arctica', 0.28, 3, 28, 0x1c1c1e, 0xf6f6f4, 0xe8602a, 'cold', '色あざやかな大きなくちばしの海鳥。一度に何匹もの小魚を、くちばしに並べて運ぶ。'),
  // ---- 第89・90弾：採取地に合わない観賞魚 ----
  fish('perch')('wakin', '金魚（和金）', 'Carassius auratus', 0.18, 1, 3, 0xe8482a, 0xf8e8d8, 0xf09a7a, 'temperate', 'フナに近いすらりとした体の、いちばん基本の金魚。赤と白のまだらは「更紗」と呼ばれる。', { school: true }),
  fish('perch')('ryukin', '金魚（琉金）', 'Carassius auratus', 0.15, 2, 6, 0xe03a20, 0xf4e0d0, 0xf0a890, 'temperate', '丸く高い体と、長くひるがえる尾びれの金魚。江戸時代に琉球を通って伝わったとされる。'),
  fish('perch')('demekin', '金魚（黒出目金）', 'Carassius auratus', 0.13, 2, 7, 0x201e22, 0x4a4240, 0x2a282c, 'temperate', '両目が横へ大きく飛び出した黒い金魚。目は、育つうちにだんだん出てくる。'),
  fish('perch')('ranchu', '金魚（らんちゅう）', 'Carassius auratus', 0.14, 3, 14, 0xe85a24, 0xf6dcc0, 0xf4a878, 'temperate', '背びれがなく、頭に肉のこぶがある「金魚の王様」。上から眺めて楽しむように育てられてきた。'),
  fish('perch')('oranda', '金魚（オランダ獅子頭）', 'Carassius auratus', 0.18, 2, 8, 0xe44a26, 0xf8ece0, 0xf6d8cc, 'temperate', '頭に獅子のような肉のこぶがあり、尾びれが長い金魚。名の「オランダ」は、珍しいという意味。'),
  fish('perch')('guppy', 'グッピー', 'Poecilia reticulata', 0.035, 1, 3, 0x8a9aa0, 0xe0e4dc, 0x2a6ae0, 'tropical', 'オスの尾びれが扇のように大きく、色あざやかな魚。卵ではなく、泳げる子どもを産む。', { school: true }),
  fish('perch')('platy', 'プラティ', 'Xiphophorus maculatus', 0.04, 1, 2, 0xe8421e, 0xf49a5a, 0xe03818, 'tropical', '丸みのある赤い体の、おだやかな小魚。メキシコの川の生まれで、子どもを直接産む。', { school: true }),
  fish('perch')('swordtail', 'ソードテール', 'Xiphophorus hellerii', 0.09, 1, 3, 0xd8502a, 0xf4c890, 0xf0a030, 'tropical', 'オスの尾びれの下が、剣のように長くのびる魚。剣が長いオスほど、メスに好まれる。', { school: true }),
  fish('perch')('blackmolly', 'ブラックモーリー', 'Poecilia sphenops', 0.06, 1, 2.5, 0x18181c, 0x2a2a2e, 0x141418, 'tropical', '全身が真っ黒な改良品種。水面の油膜や苔をよく食べ、薄い塩水でも暮らせる。', { school: true }),
  fish('perch')('zebradanio', 'ゼブラダニオ', 'Danio rerio', 0.035, 1, 2, 0x2a4a8a, 0xe8e0b0, 0xd8d0a0, 'tropical', '体に青い縦じまが走る、インドの小魚。成長が早く体が透けて見えるため、世界中の研究で活躍する。', { school: true }),
  fish('perch')('dwarfgourami', 'ドワーフグラミー', 'Trichogaster lalius', 0.06, 1, 3.5, 0x3a90c8, 0xd84a2a, 0xe06030, 'tropical', '青と赤の細い帯が並ぶ、小さなグラミー。糸のような腹びれで、まわりを触って確かめる。'),
  fish('perch')('cherrybarb', 'チェリーバルブ', 'Puntius titteya', 0.045, 1, 2.5, 0xc8301e, 0xe8806a, 0xd04028, 'tropical', 'オスがさくらんぼのように赤く染まる、スリランカの小魚。体に黒い線が1本通る。', { school: true }),
  fish('perch')('hanabi', 'ミクロラスボラ・ハナビ', 'Celestichthys margaritatus', 0.02, 2, 5, 0x20344a, 0xe0b080, 0xe0441e, 'tropical', '紺色の体に真珠のような点が散り、ひれは赤と黒のしま。2006年にミャンマーで見つかった。', { school: true }),
  fish('perch')('akahire', 'アカヒレ', 'Tanichthys albonubes', 0.035, 1, 2, 0x7a6a4a, 0xf0e4c8, 0xd8301e, 'temperate', '尾びれの赤い中国の小魚。寒さに強く、とても飼いやすい。野生の数はごくわずかしかいない。', { school: true }),
  fish('perch')('neondwarfrainbow', 'ネオンドワーフレインボー', 'Melanotaenia praecox', 0.06, 2, 5, 0x5a9ae0, 0xc8dcf0, 0xe03a24, 'tropical', '青く輝く体に赤いひれをもつ、ニューギニアの小魚。年を取るほど体が高くなる。', { school: true }),
  fish('box')('abenypuffer', 'アベニーパファー', 'Carinotetraodon travancoricus', 0.025, 2, 6, 0xc8b84a, 0xf4f0d4, 0xb8a840, 'tropical', '世界で最も小さなフグの1つ。インドの川にすみ、一生を淡水で過ごす。目がくるくる動く。'),
  fish('box')('hachinoji', 'ミドリフグ', 'Dichotomyctere nigroviridis', 0.12, 2, 7, 0x9ac83a, 0xf8f8f4, 0xc8d880, 'tropical', '黄緑の背に黒い水玉、おなかは真っ白なフグ。東南アジアの、川と海の境目にすむ。'),
  fish('perch')('labido', 'イエローストライプシクリッド', 'Labidochromis caeruleus', 0.09, 2, 5, 0xf4cc1a, 0xf8e05a, 0x1c1a18, 'tropical', 'アフリカのマラウイ湖にすむ、レモン色のシクリッド。母親は卵と子どもを口の中で守る。', { school: true }),
  fish('perch')('rachovii', 'ノソブランキウス・ラコヴィ', 'Nothobranchius rachovii', 0.045, 3, 12, 0x4ab0c8, 0xe85a28, 0xd8381c, 'tropical', '雨季の水たまりにすみ、数か月で一生を終える魚。卵は乾いた土の中で、次の雨を待つ。'),
];
