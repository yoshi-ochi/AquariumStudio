/**
 * 第70〜80弾の60種のうち、生き物ガチャの種（採取地に合わない陸・淡水の種と、北極・北大西洋の海獣）。
 * 項目の並びは src/gacha/gachaSpecies.js の g と同じ（GACHA_PLANNED に入る）。形ができたかどうかは batches/lifeNN.js の ready に書く。
 */
const g = (gacha, id, name, form, len, rarity, appeal, body, belly, fin, sci, habitat, zone, note, extra = {}) =>
  ({ id, name, form, len, rarity, slots: 1, appeal, colors: { body, belly, fin }, gacha, sci, habitat, zone, note, ...extra });

export const GACHA_70 = [
  // ---- 第72弾：海獣 ----
  g('mammal', 'ikkaku', 'イッカク', 'whale', 4.3, 4, 150, 0x6e7276, 0xd8dad8, 0x4a4c50, 'Monodon monoceros', 'water', 'cold', '北極の海にすむクジラの仲間。オスの長い「角」は、らせん状にねじれた歯がのびたもの。'),
  g('mammal', 'tategotoazarashi', 'タテゴトアザラシ', 'whale', 1.7, 4, 80, 0xc4c4be, 0xdcdad2, 0x2a2826, 'Pagophilus groenlandicus', 'shore', 'cold', '背中にたて琴のような黒い模様があるアザラシ。子どもは真っ白な毛で、氷の上で育つ。'),
  // ---- 第73弾：水辺の哺乳類と大型爬虫類 ----
  g('mammal', 'kobitokaba', 'コビトカバ', 'whale', 1.6, 4, 110, 0x4a4642, 0x8a7470, 0x3c3836, 'Choeropsis liberiensis', 'shore', 'tropical', '西アフリカの森にすむ小さなカバ。ふだんは1頭で暮らし、昼は水辺で休み、夜に葉や草を食べる。', { herbivore: true }),
  g('reptile', 'mississippiwani', 'ミシシッピワニ', 'reptile', 3.4, 4, 65, 0x3a3c34, 0xd8d2b0, 0x2a2c26, 'Alligator mississippiensis', 'shore', 'temperate', '北アメリカの川や沼にすむワニ。口先が丸く幅広い。母親は巣と子どもを守る。'),
  g('reptile', 'aldabrazougame', 'アルダブラゾウガメ', 'reptile', 1.05, 4, 60, 0x4a4844, 0x7a766c, 0x5e5a52, 'Aldabrachelys gigantea', 'land', 'tropical', 'インド洋のアルダブラ環礁にすむ、世界最大級のリクガメ。100年以上生きるといわれる。'),
  // ---- 第74弾：トカゲ・ヘビ・両生類 ----
  g('reptile', 'mizuootokage', 'ミズオオトカゲ', 'reptile', 1.5, 3, 20, 0x2e2c26, 0xd8c88a, 0x3a372e, 'Varanus salvator', 'shore', 'tropical', '東南アジアの水辺にすむ大型のトカゲ。平たい尾で泳ぎ、魚やカニ、死んだ動物も食べる。'),
  g('reptile', 'ooanaconda', 'オオアナコンダ', 'reptile', 4.5, 4, 60, 0x4a5030, 0xc8b86a, 0x23261a, 'Eunectes murinus', 'shore', 'tropical', '世界で最も重いヘビ。水の中で待ち伏せ、獲物に巻き付いて締める。卵ではなく子どもを産む。'),
  g('amphibian', 'nihonamagaeru', 'ニホンアマガエル', 'amphibian', 0.035, 1, 2.5, 0x7ab83a, 0xf0eedc, 0x5a4a30, 'Dryophytes japonicus', 'shore', 'temperate', '指先の吸盤で葉や壁を登る小さなカエル。まわりに合わせて、体の色を緑や灰色に変える。'),
  g('amphibian', 'akameamagaeru', 'アカメアマガエル', 'amphibian', 0.06, 3, 14, 0x4ab83a, 0xf4f2e8, 0xe8702a, 'Agalychnis callidryas', 'land', 'tropical', '赤い目と橙色の足をもつ、中央アメリカのカエル。昼は葉の裏で眠り、驚くと目を開いて敵をひるませる。'),
  g('amphibian', 'komorigaeru', 'コモリガエル', 'amphibian', 0.13, 3, 14, 0x6a5a46, 0x9a8a74, 0x54463a, 'Pipa pipa', 'water', 'tropical', '枯れ葉のように平たい南アメリカのカエル。卵はメスの背中の皮ふにうまり、子ガエルになって出てくる。'),
  g('amphibian', 'horaimori', 'ホライモリ', 'amphibian', 0.25, 4, 40, 0xf0dcd0, 0xf6e8e0, 0xd8484a, 'Proteus anguinus', 'water', 'temperate', 'ヨーロッパの洞窟の水にすむイモリの仲間。目は退化し、赤い外えらをもつ。何年も食べずに生きられる。'),
];
