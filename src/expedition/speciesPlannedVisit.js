/**
 * 水族館スタンプのために足した生き物（データのみ）。
 * speciesRoster.js の PLANNED に加わり、管理者ツールの「モデル待ち」から参考画像を登録できる。
 * 採取地には入らない（at を持たない）。スタンプ限定か海獣ガチャかは exclusive.js が決める。
 * スタンプ限定でなくなったペンギンは gacha: 'bird'（鳥類の生き物ガチャ）を付ける。ケープを★1、マゼランを★2 にして、フンボルトだけに偏らないようにする（ユーザーの決定）。
 * ペンギンは form 'whale' に kind: 'penguin'（アデリーペンギンと同じ）。zone は暮らす水温（無ければ温帯）。
 */
const v = (id, name, sci, form, len, rarity, appeal, body, belly, fin, note, extra = {}) =>
  ({ id, name, sci, form, len, rarity, slots: 1, appeal, colors: { body, belly, fin }, note, ...extra });

export const VISIT_PLANNED = [
  v('wamonazarashi', 'ワモンアザラシ', 'Pusa hispida', 'whale', 1.3, 4, 70, 0x6a6a68, 0xb8b4a8, 0x4a4a48, '灰色の体に白い輪の模様が散らばる小さなアザラシ。北極の氷に爪で呼吸穴をあけて暮らす。', { pat: 'spots', mark: 0xd8d4c8, model: true, zone: 'cold' }),
  v('kogatapenguin', 'コガタペンギン', 'Eudyptula minor', 'whale', 0.35, 3, 50, 0x4a6a8a, 0xf4f4f0, 0x4a6a8a, '世界で一番小さなペンギン。背中は青みがかった灰色で、夜になると群れで巣へ帰る。', { gacha: 'bird', kind: 'penguin', model: true }),
  v('capepenguin', 'ケープペンギン', 'Spheniscus demersus', 'whale', 0.6, 1, 55, 0x1a1a20, 0xf4f4f0, 0x1a1a20, 'アフリカ南端の海岸にすむペンギン。胸に黒い帯が1本あり、ロバのような声で鳴く。', { gacha: 'bird', kind: 'penguin', model: true }),
  v('magellanpenguin', 'マゼランペンギン', 'Spheniscus magellanicus', 'whale', 0.7, 2, 55, 0x1a1a20, 0xf4f4f0, 0x1a1a20, '南米の海岸に巣穴を掘って暮らすペンギン。胸に黒い帯が2本ある。', { gacha: 'bird', kind: 'penguin', model: true }),
  v('seiuchi', 'セイウチ', 'Odobenus rosmarus', 'whale', 3.0, 4, 95, 0x9a6a50, 0xb8866a, 0x7a5040, '長い牙を氷に引っかけて体を引き上げる。ひげの生えた口先で海底の貝を探して吸い込む。', { model: true, zone: 'cold' }),
  v('hokkyokuguma', 'ホッキョクグマ', 'Ursus maritimus', 'whale', 2.4, 4, 100, 0xf0ece0, 0xe8e2d4, 0xd8d0c0, '北極の海氷の上でアザラシを狩るクマ。大きな前足で水をかき、何十キロも泳ぎ続けられる。', { kind: 'bear', model: true, zone: 'cold' }),
  v('kobiregondou', 'コビレゴンドウ', 'Globicephala macrorhynchus', 'whale', 5.0, 4, 90, 0x2a2c30, 0x4a4c50, 0x222428, '丸く張り出した額をもつ黒いイルカの仲間。家族の群れで深く潜り、イカを追う。', { model: true }),
  v('irowakeiruka', 'イロワケイルカ', 'Cephalorhynchus commersonii', 'whale', 1.4, 4, 75, 0x1c1e22, 0xf2f4f2, 0x1c1e22, '白と黒にくっきり染め分けた小さなイルカ。背びれは丸く、南米の南端の海岸近くを速く泳ぐ。'),
  v('baikalazarashi', 'バイカルアザラシ', 'Pusa sibirica', 'whale', 1.3, 4, 70, 0x6c6e70, 0xb0aca2, 0x4c4c4c, 'シベリアのバイカル湖だけにすむ、一生を淡水で過ごすアザラシ。大きな目で暗い水の中の魚を追う。', { zone: 'cold' }),
  v('satsumahaorimushi', 'サツマハオリムシ', 'Lamellibrachia satsuma', 'tubeworm', 0.4, 3, 12, 0x9a8a6c, 0xe8e0d0, 0xb4282c, '鹿児島湾の海底で、火山ガスのわく所に群れるチューブワーム。口も胃もなく、体の中の細菌がつくる栄養で暮らす。', { model: true }),
  v('minamiottosei', 'ミナミアメリカオットセイ', 'Arctocephalus australis', 'whale', 1.6, 3, 60, 0x4a3c30, 0x8a7258, 0x3a2e26, '南米の岩の海岸に群れで暮らすオットセイ。長い前ひれで水をかき、くるりと向きを変えながら泳ぐ。', { model: true }),
  v('kotsumekawauso', 'コツメカワウソ', 'Aonyx cinereus', 'whale', 0.9, 4, 80, 0x6a5038, 0xd8c8b0, 0x5a4230, '指先の小さな爪が名前の由来の、いちばん小さなカワウソ。家族で鳴き交わし、器用な前足でカニや貝を探る。', { model: true, kind: 'smallotter' }),
  v('longnosegar', 'ロングノーズガー', 'Lepisosteus osseus', 'needle', 1.2, 3, 20, 0x7a7a52, 0xe4e0cc, 0x6a6a44, '細長い口に鋭い歯が並ぶ北米の古代魚。硬いうろこに覆われ、水面で空気も吸う。', { pat: 'spots', mark: 0x2e2e1c, model: true }),
  v('otaria', 'オタリア', 'Otaria flavescens', 'whale', 2.2, 3, 55, 0x6a4c34, 0x9a7a58, 0x55402e, '南米の海岸にすむアシカの仲間。オスは首まわりにたてがみのような長い毛をもち、英語ではサウスアメリカン・シーライオンと呼ぶ。', { model: true }),
  v('sakuradangouo', 'サクラダンゴウオ', 'Eumicrotremus uenoi', 'lump', 0.04, 3, 8, 0xe89aa0, 0xf6d0d0, 0xd88a90, '日本海にすむ、丸い体の小さな魚。腹の吸盤で岩や海藻にくっつく。2017年に新種として名前が付いた。', { model: true, kind: 'dango' }),
  v('ooguchiboya', 'オオグチボヤ', 'Megalodicopia hians', 'tunicate', 0.15, 3, 16, 0xe8e4dc, 0xf4f2ec, 0xd8d0c4, '大きな口を開けたような姿で深海の岩に立つホヤ。流れてくる小さな生き物が入ると、口を閉じてとらえる。', { model: true, zone: 'cold', deep: true }),
];
