/**
 * 第87〜94・101〜106弾のうち、生き物ガチャの種（カエル・ヘビ・鳥）。項目の並びは src/gacha/gachaSpecies.js の g と同じ（GACHA_PLANNED に入る）。
 * 形ができたかどうかは batches/lifeNN.js の ready に書く。弾の分担は docs/model/batch87-106.md。
 * ヘビの品種は、ウーパールーパーの4系統と同じく、品種ごとに別の種として置く。
 */
const g = (gacha, form, habitat) => (id, name, sci, len, rarity, appeal, body, belly, fin, zone, note, extra = {}) =>
  ({ id, name, form, len, rarity, slots: 1, appeal, colors: { body, belly, fin }, gacha, sci, habitat, zone, note, ...extra });

const frog = g('amphibian', 'amphibian', 'land');
const snake = g('reptile', 'reptile', 'land');
const bird = g('bird', 'bird', 'shore');

export const GACHA_87 = [
  // ---- 第101弾：カエル7 ----
  frog('madarayadoku', 'マダラヤドクガエル', 'Dendrobates auratus', 0.035, 2, 9, 0x2aa86a, 0x14201c, 0x18281f, 'tropical', '緑と黒のまだら模様の毒ガエル。オスは子のオタマジャクシを背中に乗せて水場へ運ぶ。'),
  frog('miiroyadoku', 'ミイロヤドクガエル', 'Epipedobates tricolor', 0.025, 2, 8, 0x7a2a1e, 0x8ab8a8, 0xe4eccc, 'tropical', '赤茶色の体に、淡い黄緑の線が3本走る小さな毒ガエル。エクアドルの山の麓にすむ。'),
  frog('seakayadoku', 'セアカヤドクガエル', 'Ranitomeya reticulata', 0.016, 3, 14, 0xd8481e, 0x6a90a8, 0x3a6888, 'tropical', '赤い背中と青い網目模様の足をもつ、爪の先ほどの毒ガエル。ペルーの森にすむ。'),
  frog('cranwelltsuno', 'クランウェルツノガエル', 'Ceratophrys cranwelli', 0.1, 2, 10, 0x7a9a3a, 0xf0e8d0, 0x6a4a2a, 'tropical', '大きな口で待ち伏せるまるいカエル。落ち葉に埋もれ、目の前に来たものに何でもかみつく。'),
  frog('amazontsuno', 'アマゾンツノガエル', 'Ceratophrys cornuta', 0.1, 3, 14, 0x8a7a4a, 0xe8e0c8, 0x5a4428, 'tropical', '目の上に長い角のような突起が立つカエル。アマゾンの森の落ち葉にまぎれて獲物を待つ。'),
  frog('fleischmann', 'フライシュマンアマガエルモドキ', 'Hyalinobatrachium fleischmanni', 0.025, 3, 16, 0x9ad05a, 0xe8f4d8, 0xc8e48a, 'tropical', 'おなかが透けて心臓が見える「グラスフロッグ」。眠るときは赤い血を肝臓に隠し、もっと透明になる。'),
  frog('wallacetobi', 'ワラストビガエル', 'Rhacophorus nigropalmatus', 0.09, 4, 42, 0x3a9a3a, 0xf4f0d0, 0xe8b828, 'tropical', '大きな水かきを広げ、木から木へ滑空するカエル。ボルネオなどの高い木の上でくらす。'),
  // ---- 第102弾：ヘビ19（ボールニシキヘビのノーマルは第84弾。ペットで人気の種と品種） ----
  snake('ballpython_albino', 'ボールニシキヘビ（アルビノ）', 'Python regius', 1.2, 2, 11, 0xf0c02a, 0xfaf6ec, 0xfaf4e8, 'tropical', '黒い色素をもたない品種。白い地に鮮やかな黄色の模様が浮かび、目は赤い。'),
  snake('ballpython_piebald', 'ボールニシキヘビ（パイボールド）', 'Python regius', 1.2, 3, 17, 0xfaf8f2, 0xfdfcf8, 0x8a5a2c, 'tropical', '真っ白な体に、ふつうの模様の部分がところどころ残る品種。白の入り方は1匹ずつ違う。'),
  snake('ballpython_banana', 'ボールニシキヘビ（バナナ）', 'Python regius', 1.2, 2, 12, 0xe8b440, 0xf8f2e2, 0xc09a94, 'tropical', '明るい黄色の模様と淡い紫の地色をもつ品種。育つと、小さな黒い点が増えてくる。'),
  snake('ballpython_bel', 'ボールニシキヘビ（ブルーアイリューシスティック）', 'Python regius', 1.2, 4, 45, 0xfcfaf6, 0xffffff, 0xf4f0ea, 'tropical', '全身が真っ白で、青い目をもつ品種。いくつかの遺伝子がそろったときに生まれる。'),
  snake('ballpython_clown', 'ボールニシキヘビ（クラウン）', 'Python regius', 1.2, 3, 16, 0xc08a44, 0xf2e8d2, 0x3a2418, 'tropical', '背中に太い線が1本通り、脇の模様が減った品種。頭には涙のような模様が入る。'),
  snake('cornsnake', 'コーンスネーク', 'Pantherophis guttatus', 1.2, 1, 4, 0xc86a34, 0xf0ece0, 0x9a2e1c, 'temperate', '橙色の体に赤い斑が並ぶ、北アメリカのヘビ。ネズミを食べ、畑や納屋の近くにもすむ。'),
  snake('cornsnake_amel', 'コーンスネーク（アメラニスティック）', 'Pantherophis guttatus', 1.2, 2, 9, 0xf08a3a, 0xfaf4ea, 0xd8301e, 'temperate', '黒い色素をもたない品種。橙色の地に、白くふちどられた赤い斑が鮮やかに並ぶ。'),
  snake('cornsnake_snow', 'コーンスネーク（スノー）', 'Pantherophis guttatus', 1.2, 3, 15, 0xf6e6e0, 0xfdf8f4, 0xf0d0b8, 'temperate', '黒と赤の色素をどちらももたない品種。雪のように白い体に、淡い桃色の斑がうっすら見える。'),
  snake('cornsnake_anery', 'コーンスネーク（アネリスリスティック）', 'Pantherophis guttatus', 1.2, 2, 8, 0x9a948e, 0xe8e6e0, 0x3e3836, 'temperate', '赤い色素をもたない品種。灰色の地に黒っぽい斑が並ぶ、落ち着いた色合いになる。'),
  snake('seibushishibana', 'セイブシシバナヘビ', 'Heterodon nasicus', 0.5, 2, 11, 0xb89a6c, 0x2a2622, 0x6a4c30, 'temperate', '反り返った鼻先で砂を掘る、ずんぐりしたヘビ。危なくなると、ひっくり返って死んだふりをする。'),
  snake('seibushishibana_albino', 'セイブシシバナヘビ（アルビノ）', 'Heterodon nasicus', 0.5, 3, 16, 0xf0c090, 0xf8ece0, 0xe07a4a, 'temperate', '黒い色素をもたない品種。淡い橙色の体に濃い橙色の斑が並び、目は赤い。'),
  snake('seibushishibana_conda', 'セイブシシバナヘビ（スーパーコンダ）', 'Heterodon nasicus', 0.5, 3, 17, 0xa88a60, 0x1c1a18, 0x5a4028, 'temperate', '背中の斑がすべて消え、無地になった品種。頭にだけ模様が残る。'),
  snake('calking', 'カリフォルニアキングヘビ', 'Lampropeltis californiae', 1.1, 2, 9, 0x2a1e1a, 0xf2ecdc, 0xf4eede, 'temperate', '黒と白の輪がくっきり並ぶヘビ。ガラガラヘビの毒に強く、ほかのヘビも食べてしまう。'),
  snake('milksnake', 'プエブランミルクスネーク', 'Lampropeltis polyzona', 0.9, 3, 15, 0xd83420, 0xf4f0e4, 0x18161a, 'tropical', '赤・黒・白の太い輪が並ぶメキシコのヘビ。毒のあるサンゴヘビに似た色で身を守る。'),
  snake('greenpython', 'ミドリニシキヘビ', 'Morelia viridis', 1.5, 3, 20, 0x48b03a, 0xf0ec9a, 0xe8f0d8, 'tropical', '鮮やかな緑色で、枝に輪を重ねて休むヘビ。生まれたときは黄色か赤で、育つと緑に変わる。', { habitat: 'land' }),
  snake('nijiboa', 'ブラジルニジボア', 'Epicrates cenchria', 1.5, 3, 18, 0xa8482a, 0xeae0d0, 0x1e1614, 'tropical', '赤茶色の体に黒い輪が並び、光が当たるとうろこが虹色に輝くヘビ。'),
  snake('boacon', 'ボアコンストリクター', 'Boa constrictor', 2.2, 3, 19, 0xb09a7c, 0xe6dcc8, 0x6a2a1c, 'tropical', '中南米の大きなヘビ。尾へ向かって斑が赤くなる。獲物に巻き付いて締め、子どもを産む。'),
  snake('carpetpython', 'カーペットニシキヘビ', 'Morelia spilota', 2.0, 2, 13, 0x2a2618, 0xf0e8c8, 0xe0c048, 'tropical', 'じゅうたんのような複雑な模様のニシキヘビ。オーストラリアでは屋根裏にすみ、ネズミを食べる。'),
  snake('sunbeam', 'サンビームヘビ', 'Xenopeltis unicolor', 0.9, 3, 15, 0x3a2c2a, 0xf0eeea, 0x5a4a58, 'tropical', '黒っぽいなめらかなうろこが、日の光で虹色にきらめくヘビ。土にもぐってくらす。'),
  // ---- 第104弾：鳥7 ----
  bird('karugamo', 'カルガモ', 'Anas zonorhyncha', 0.6, 1, 5, 0x6a5a4a, 0xb09c84, 0xf0a828, 'temperate', '黒いくちばしの先だけが黄色いカモ。親子が列になって引っ越す姿が、毎年話題になる。'),
  bird('ban', 'バン', 'Gallinula chloropus', 0.32, 1, 5, 0x3a3a3c, 0x4a4c50, 0xd8301e, 'temperate', '赤い額とくちばしが目印の、黒っぽい水鳥。長い足の指で、水草の上も沈まずに歩く。'),
  bird('kaitsuburi', 'カイツブリ', 'Tachybaptus ruficollis', 0.26, 1, 5, 0x3a2e28, 0xb09a80, 0x8a3420, 'temperate', '小さな丸い潜水の名人。水草で浮かぶ巣を作り、ひなを背中に乗せて泳ぐ。'),
  bird('kosagi', 'コサギ', 'Egretta garzetta', 0.6, 1, 7, 0xf8f9f9, 0xe4e8ea, 0xf0d028, 'temperate', '黒い足の先だけが黄色い、小さな白いサギ。足で水底をふるわせ、出てきた小魚を捕る。'),
  bird('americaoshi', 'アメリカオシ', 'Aix sponsa', 0.48, 3, 28, 0x2a5a44, 0xd8b888, 0x7a2a28, 'temperate', '緑と紫に光る冠羽に、白い線が走る北アメリカのカモ。高い木の穴から、ひなが飛び降りて巣立つ。'),
  bird('shirokatsuodori', 'シロカツオドリ', 'Morus bassanus', 0.93, 3, 28, 0xf8f8f6, 0xf0f0ee, 0xe8c87a, 'cold', '時速100kmにもなる速さで海へ突っ込み、魚を捕る大きな海鳥。頭は淡い黄色に染まる。'),
  bird('nishitsunomedori', 'ニシツノメドリ', 'Fratercula arctica', 0.28, 3, 28, 0x1c1c1e, 0xf6f6f4, 0xe8602a, 'cold', '色あざやかな大きなくちばしの海鳥。一度に何匹もの小魚を、くちばしに並べて運ぶ。'),
];
