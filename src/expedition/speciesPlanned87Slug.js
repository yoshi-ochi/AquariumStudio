/**
 * 第105・106弾：ウミウシ30種。和名・学名・大きさ・特徴は図鑑「世界のウミウシ」（seaslug.world）の種ページで確かめた（2026-12-24）。
 * 項目は speciesPlannedSlug.js と同じ。形ができたかどうかは batches/lifeNN.js の ready に書く。
 */
const q = (id, name, sci, form, len, rarity, appeal, body, belly, fin, at, note, extra = {}) =>
  ({ id, name, sci, form, len, rarity, slots: 1, appeal, colors: { body, belly, fin }, methods: ['diving'], at: at.split(' '), note, ...extra });

export const PLANNED_87_SLUG = [
  // ---- 第105弾：ドーリス類A ----
  q('dianaumiushi', 'ダイアナウミウシ', 'Chromodoris alcalai', 'doris', 0.04, 2, 4, 0x9ab4cc, 0xf6f6f4, 0xf0b020, 'reef palau', '灰青色の背に白い細かな点が散り、黒い線が走る。触角とえらは黄色い。', { mark: 0x141418 }),
  q('misujiaoiro', 'ミスジアオイロウミウシ', 'Chromodoris lochi', 'doris', 0.03, 2, 3.5, 0xc8dcec, 0xf4f8fa, 0xf0c890, 'reef palau gbr', '青白い背に、細い黒い線が3本。触角とえらは淡い黄色から橙色で、すっきりした姿。', { mark: 0x16161a }),
  q('shiboriiro', 'シボリイロウミウシ', 'Chromodoris strigata', 'doris', 0.025, 2, 4, 0xb0c8dc, 0xf2f4f6, 0xf08a20, 'reef maldives', '淡い青の背に太さのふぞろいな黒い線が走り、橙色でふちどられる。', { mark: 0x18181c }),
  q('hososujiiro', 'ホソスジイロウミウシ', 'Chromodoris lineolata', 'doris', 0.03, 2, 4, 0x1a181c, 0xe86a28, 0xd8341c, 'reef gbr', '黒い背に白い細い線がびっしりと並び、ふちは橙色。触角とえらは赤い。', { mark: 0xf4f0dc }),
  q('monkoumiushi', 'モンコウミウシ', 'Chromodoris aspersa', 'doris', 0.025, 2, 4, 0xf4f0e8, 0xf8f6f0, 0xf0b060, 'iso reef hawaii', '真珠のような白い背に、ぼんやりした紫の斑が散らばる。ふちは淡い黄色。', { mark: 0x7a2a7a }),
  q('emairo', 'エマイロウミウシ', 'Hypselodoris emma', 'doris', 0.03, 2, 4, 0xe8c050, 0xf6f0e0, 0xd8342a, 'reef palau', '黄色い背に紫の線が通り、白いふちの内側にも桃色の細い線が入る。触角とえらは橙色。', { mark: 0x6a2a8a }),
  q('kouteiiro', 'コウテイイロウミウシ', 'Hypselodoris imperialis', 'doris', 0.045, 3, 6, 0xf4f2e8, 0xf8f8f4, 0x2a2a5a, 'reef ocean hawaii', '白い体に黄色い点が散り、ふちに濃い青の斑が並ぶ。大きなえらを花のように立てる。', { mark: 0xf0c828 }),
  q('kuchinashiiro', 'クチナシイロウミウシ', 'Hypselodoris whitei', 'doris', 0.025, 2, 4.5, 0xf8f0dc, 0xfaf6ea, 0xf07a28, 'iso reef gbr', '乳白色の体に、赤紫の線が背に5本。触角とえらは橙色で、線が輪のようにつながる。', { mark: 0x9a2a8a }),
  q('setoiro', 'セトイロウミウシ', 'Goniobranchus setoensis', 'doris', 0.012, 2, 3, 0xf0e4c4, 0xf8f2e2, 0xf0a860, 'iso reef', 'クリーム色の背に白い線が通り、まわりに紫の斑が並び、ふちは橙色。1cmほどの小さなウミウシ。', { mark: 0x8a3a8a }),
  q('himekomon', 'ヒメコモンウミウシ', 'Goniobranchus rufomaculatus', 'doris', 0.02, 2, 3, 0xf8f4e4, 0xfaf8f0, 0xe4e0d8, 'iso reef hawaii', '白い背に橙色の点が散り、ふちに紫の点が並ぶ。触角はチョコレート色。', { mark: 0xe8b030 }),
  q('fuchibeniiro', 'フチベニイロウミウシ', 'Ardeadoris averni', 'doris', 0.04, 2, 4.5, 0xf6ecd8, 0xfaf6ec, 0xe04a24, 'gbr palau', 'クリーム色の体を、赤い帯と白い帯がふちどる。外套のひだがドレスのように波打つ。', { mark: 0xfcfcfa }),
  q('yamabuki', 'ヤマブキウミウシ', 'Diversidoris flava', 'doris', 0.015, 2, 3.5, 0xf8d41c, 0xf8e04a, 0xf8d41c, 'reef palau maldives', '全身がレモン色で、ふちに赤い細い線が入る。体の中ほどがくびれ、ひょうたんのような形。', { mark: 0xd8281c }),
  q('daidaiumiushi', 'ダイダイウミウシ', 'Doriopsilla miniata', 'doris', 0.033, 1, 2.5, 0xe8622a, 0xf0a060, 0xb84018, 'iso oki reef', '朱色の平たい体に、丸いこぶと白い細い網目がある。日本の岩場でふつうに見られる。', { mark: 0xf8e4d0 }),
  q('tsunokiibo', 'ツノキイボウミウシ', 'Phyllidia elegans', 'doris', 0.045, 2, 4, 0x1a1a1e, 0x9aa8a0, 0xe8b830, 'reef palau maldives', '黒い地に、青緑と桃色の盛り上がりが並び、こぶの先は黄色い。足の裏に黒い線が1本ある。', { mark: 0x8ab8a8 }),
  q('kinuhadamodoki', 'キヌハダモドキ', 'Gymnodoris citrina', 'polycera', 0.015, 2, 3, 0xf4e080, 0xf8f0b8, 0xf0b030, 'iso reef', '透けるような黄色の体に、橙色の粒が散らばる。ほかのウミウシやその卵を食べる。', { mark: 0xe89a20 }),
  // ---- 第106弾：ウミウシB ----
  q('nishikiryugu', 'ニシキリュウグウウミウシ', 'Martadoris limaciformis', 'polycera', 0.025, 3, 5.5, 0xe05a1c, 0xe8743a, 0x6a2a8a, 'reef gbr maldives', '濃い橙色の体に、クリーム色の点が散る。えらと触角の先が紫色に染まる。', { mark: 0xf8e8c0 }),
  q('kosodeumiushi', 'コソデウミウシ', 'Polycera abei', 'polycera', 0.015, 2, 3.5, 0xf6f0d2, 0xf8f4e0, 0xf0a828, 'iso oki', '半透明の淡い黄白色の体に、黒と橙の斑が散る小さなウミウシ。頭の前に、黒く長い指のような突起が6本並ぶ。', { mark: 0x1c1a1a }),
  q('toumonryugu', 'トウモンリュウグウウミウシ', 'Nembrotha livingstonei', 'polycera', 0.035, 2, 4.5, 0x4a3a28, 0x7a6a3a, 0x8a2a1c, 'reef gbr', '触角の間にある、白い十字のような模様が目印。体の色は、黄白色から暗い緑まで変わる。', { mark: 0xf4f0dc }),
  q('aosujitsubame', 'アオスジツバメガイ', 'Chelidonura varians', 'bubble', 0.035, 3, 6, 0x101018, 0x16162a, 0x1c6ae8, 'reef palau gbr', 'ビロードのような黒い体を、電気のような青い線がふちどる。後ろの端がツバメの尾のように分かれる。', { mark: 0x2a7af0 }),
  q('beniyakata', 'ベニヤカタガイ', 'Aplustrum amplustre', 'bubble', 0.02, 3, 6, 0xf4f2ec, 0xf8f8f6, 0xe89aa8, 'reef hawaii ocean', '象牙色の殻に、桃色の帯と黒い線が巻く。白く透ける体を、殻の中にしまうことができる。', { mark: 0x1a1a1c }),
  q('pacificaomino', 'タイヘイヨウアオミノウミウシ', 'Glaucilla marginata', 'glaucus', 0.014, 3, 8, 0x3a62c8, 0xc8d4e4, 0x24489a, 'ocean oki iso', '海面にさかさに浮かんでくらす、小さな青いウミウシ。カツオノエボシなどを食べ、毒針をためこむ。', { mark: 0xd8e4f0 }),
  q('akaxenia', 'アカクセニアウミウシ', 'Phyllodesmium kabiranum', 'aeolid', 0.04, 3, 5.5, 0xf0921c, 0xf8bc70, 0xfaf4ea, 'reef', '濃いオレンジ色の体の背に、白い線が1本通る。平たいミノは先の半分が白く、こげ茶色の細い線が縦に走る。', { mark: 0x4e2a1a }),
  q('senjumino', 'センジュミノウミウシ', 'Phyllodesmium briareum', 'aeolid', 0.02, 2, 4, 0x9a8a5a, 0xc8b890, 0x7a7a4a, 'reef gbr palau', '長いミノがたくさん生え、サンゴのポリプの束に見える。体の中の藻に、光で栄養を作らせる。', { mark: 0xe0d4b0 }),
  q('hakusenmino', 'ハクセンミノウミウシ', 'Cratena lineata', 'aeolid', 0.013, 2, 4, 0xf0ead8, 0xf6f2e6, 0x7a2a1a, 'reef iso', '透ける体に白い線が何本も走る。触角の前に朱色の斑があり、赤茶色のミノが束になって並ぶ。', { mark: 0xf4f4f0 }),
  q('futasujimino', 'フタスジミノウミウシ', 'Facelina bilineata', 'aeolid', 0.015, 2, 3.5, 0xf4ece0, 0xf8f4ec, 0xb86a3a, 'iso oki', '白く透ける体の両わきに、橙色の線が2本ずつ走る。触角と口の触手の先は白い。', { mark: 0xf08a2a }),
  q('sashakoyanagi', 'サーシャコヤナギウミウシ', 'Janolus flavoanulatus', 'aeolid', 0.03, 3, 5.5, 0xece6e0, 0xf0ece8, 0xf8c81c, 'reef gbr', 'まるくふくらんだ突起が体を取りまき、先のほうに赤茶色と黄色の輪がある。とがった先端は、黄色く透ける。', { mark: 0x7a3c9c }),
  q('ooarimo', 'オオアリモウミウシ', 'Costasiella formicaria', 'leafslug', 0.008, 2, 4, 0x1e1c22, 0xd8d4c8, 0x2a2630, 'iso reef', 'アリのように黒く小さなウミウシ。先のとがった紡錘形の突起を、背中に斜めの列で並べる。', { mark: 0xe8e4d8 }),
  q('arimoumiushi', 'アリモウミウシ', 'Ercolania boodleae', 'leafslug', 0.005, 1, 2, 0x1c1a1c, 0x2a2628, 0x181618, 'iso oki', '緑の藻の上で見つかる、体長5mmほどの黒いウミウシ。背中に密に並ぶ突起の先が、褐色に色づく。', { mark: 0xa06a3c }),
  q('yuriyagai', 'ユリヤガイ', 'Julia japonica', 'bubble', 0.008, 3, 6.5, 0x5ab83a, 0x8ad050, 0x3a9a2a, 'iso reef', '二枚貝のような緑の殻を背負う、めずらしいウミウシの仲間。緑の藻の上で暮らす。', { mark: 0x2a7a20 }),
  q('kanranumiushi', 'カンランウミウシ', 'Polybranchia orientalis', 'leafslug', 0.03, 2, 4, 0x9a8a6a, 0xc8bca0, 0xa89a78, 'reef iso', '葉のように平たい突起を、キャベツのように重ねたウミウシ。危なくなると、突起を切り離して逃げる。', { mark: 0xeee4b0 }),
];
