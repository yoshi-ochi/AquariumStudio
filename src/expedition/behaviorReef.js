/**
 * ダイビングで人気の種（第60〜69弾）の行動と泳法。behaviorData.js の ID_BEH と swimStyles.js の ID_STYLE に合流する。
 * 値は [mode, 巡航速度（体長/秒）, 上書き]。項目の意味は behaviorData.js の先頭。ここに無い種は体形ごとの標準で動く。
 */
const HOST = ['host', 0.6, { burst: 3, range: 4, nestle: 0.32, layer: [0.1, 0.45] }]; // イソギンチャクの上で定位する
const CORAL = (o) => ['wander', 0.9, { home: 0.25, layer: [0.1, 0.45], coral: true, ...o }]; // サンゴのそばで群れ、驚くと枝の間へ逃げる
const ANTHIAS = ['wander', 0.9, { home: 0.4, layer: [0.3, 0.7], school: true, coral: true }]; // 根の上で群れて流れてくる餌をとる
const SNAPPER = ['wander', 0.6, { layer: [0.15, 0.55], school: true, tight: true, pause: 0.4 }]; // 昼は根の周りに密な群れで留まる
const HOVER = ['wander', 0.5, { home: 0.15, layer: [0.03, 0.2], pause: 0.6, burst: 6, every: 60 }]; // 巣穴の上に浮いて餌を待つ
const WRASSE = ['wander', 0.9, { layer: [0.05, 0.6], events: ['peck'] }];
const LION = ['wander', 0.2, { pause: 0.7, layer: [0.05, 0.45], rock: true }]; // ひれを広げてゆっくり漂う
const BOTTOM = ['rest', 0.35, { rest: [40, 120] }]; // 昼は海底で休む
const HATA = ['rest', 0.4, { burst: 4, every: 80, rest: [15, 45], rock: true }]; // 岩陰から飛び出して食べる
const SURGEON = ['wander', 1.0, { burst: 2, every: 50, layer: [0.1, 0.6], events: ['peck'] }]; // 藻をつつきながら泳ぐ
const PELAGIC_SHARK = ['cruise', 0.5, { burst: 4, every: 60, layer: [0.4, 0.9], hunt: 110 }];

export const REEF = {
  hamakumanomi: HOST, hanabirakumanomi: HOST, sejirokumanomi: HOST, touakakumanomi: HOST, perculaclown: HOST,
  yosujiryukyu: CORAL(), mitsuboshikuro: CORAL({ school: true }), sorasuzume: ['wander', 1.0, { home: 0.3, layer: [0.05, 0.4], rock: true, school: true }],
  kubiakahaze: ['burrow', 0, { goby: true }], datehaze: ['burrow', 0, { goby: true }], // テッポウエビと共生し、入口で見張る
  hanahaze: HOVER, hatatatehaze: HOVER, akebonohaze: HOVER,
  kudagonbe: ['rest', 0.4, { rest: [20, 60], burst: 4, every: 60, coral: true }], // ヤギの枝に胸びれで止まる
  kurohoshiishimochi: ['wander', 0.6, { home: 0.4, layer: [0.2, 0.6], school: true, rock: true, pause: 0.3 }],
  royalgramma: ['wander', 0.7, { home: 0.2, layer: [0.1, 0.5], rock: true, pause: 0.4 }], // 岩の天井で逆さになることもある
  futairohanagoi: ANTHIAS, sumirenagahanadai: ANTHIAS, keramahanadai: ANTHIAS,
  yosujifuedai: SNAPPER, nokogiridai: SNAPPER, akahimeji: ['wander', 0.6, { layer: [0.05, 0.45], school: true, pause: 0.3 }], frenchgrunt: SNAPPER,
  spotteddrum: ['wander', 0.5, { home: 0.2, layer: [0.03, 0.25], rock: true, pause: 0.4 }],
  kugibera: WRASSE, kanmuribera: WRASSE, tsuyubera: WRASSE,
  kanmuribudai: ['wander', 0.6, { school: true, layer: [0.1, 0.6], events: ['peck'] }], // 群れでサンゴをかじる
  hekoayu: ['vertical', 0.5, { pitch: -1.4 }], // 頭を下にした逆立ちのまま泳ぐ
  inuzame: BOTTOM,
  hohojirozame: ['cruise', 0.45, { burst: 5, every: 70, layer: [0.2, 0.85], hunt: 100 }],
  yogore: PELAGIC_SHARK, yoshikirizame: PELAGIC_SHARK,
  lemonshark: ['cruise', 0.45, { burst: 3, every: 70, layer: [0.05, 0.45] }], ebisuzame: ['cruise', 0.35, { burst: 3, every: 90, layer: [0.05, 0.4] }],
  yukatahata: HATA, azahata: HATA, sujiara: ['wander', 0.4, { burst: 4, every: 70, layer: [0.05, 0.45], pause: 0.5 }], barahata: ['wander', 0.5, { burst: 4, every: 70, layer: [0.1, 0.5], pause: 0.4 }], kue: HATA,
  onidarumaokoze: ['rest', 0.12, { rest: [90, 240] }], kaeruankou: ['rest', 0.12, { ground: 0.234, rest: [60, 180] }],
  kumadorikaeruankou: ['rest', 0.12, { ground: 0.207, rest: [60, 180] }], irokaeruankou: ['rest', 0.12, { ground: 0.21, rest: [60, 180] }], // 岩や海綿になりきって動かない
  murehatatate: ['wander', 0.7, { layer: [0.35, 0.85], school: true, pause: 0.2 }], // 中層で大きな群れをつくる
  minokasago: LION, nettaimino: LION, kirinmino: LION,
  namidakurohagi: SURGEON, nijihagi: SURGEON, bluetang: ['wander', 0.9, { school: true, layer: [0.1, 0.6], events: ['peck'] }],
  tenguhagi: ['wander', 0.8, { layer: [0.2, 0.75], pause: 0.2 }], miyakotenguhagi: SURGEON,
  akamongara: ['wander', 0.7, { layer: [0.35, 0.8], school: true, pause: 0.2 }], // 礁の外側の中層に群れる
  tasukimongara: ['wander', 0.7, { home: 0.4, layer: [0.03, 0.4], events: ['peck'], pause: 0.3 }], queentrigger: ['wander', 0.6, { layer: [0.05, 0.5], events: ['peck'], pause: 0.3 }],
  zebrautsubo: ['crevice', 0.35, {}], dokuutsubo: ['crevice', 0.4, {}], wolfeel: ['crevice', 0.3, {}],
};

/** 体形だけでは決まらない泳法（分類は swimStyles.js） */
export const REEF_STYLE = {
  isomaguro: 'thu', // マグロ型
  akamongara: 'bal', tasukimongara: 'bal', queentrigger: 'bal', hekoayu: 'bal', // 背びれと尻びれの波で進む
  hamakumanomi: 'clown', hanabirakumanomi: 'clown', sejirokumanomi: 'clown', touakakumanomi: 'clown', perculaclown: 'clown',
  kugibera: 'lab', kanmuribera: 'lab', tsuyubera: 'lab', futairohanagoi: 'lab', royalgramma: 'lab', // 胸びれで進む
};
