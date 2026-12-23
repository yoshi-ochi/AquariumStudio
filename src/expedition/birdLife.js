/**
 * 鳥（第56弾）の水槽での動きの値。動きの本体は lifeWade.js（食べる・歩く・休むを選ぶ）。長さは全長の倍数、時間は秒。
 *   sink 足の裏から水面まで。泳ぐ鳥は喫水、立つ鳥はすねの深さ、陸の鳥は水のある水槽に入れたときの浮き方
 *   stand 泳がない（足が着かない深さでも漕がない）　dry 水の無い所でも食べる　peck ついばむ速さ（ラジアン/秒。0 は頭を下ろしたまま）　hop 跳ねて進む高さ
 * sink は体の寸法（creatureBird*.js）から計算した。速さ・割合・時間は【未】（習性の記載に合わせて、見た目で決めた）
 */
const mk = (base) => (sink, walk, step, more = {}) => ({ ...base, sink, walk, step, ...more });

/** 泳ぐ鳥（カモ・ハクチョウ・カモメ・海鳥） */
const swim = mk({ feedMin: 0.08, peck: 0, share: { feed: 0.32, stroll: 0.4, rest: 0.28 }, feed: [5, 14], stroll: [8, 20], rest: [12, 35] });
/** 水の中や草地をゆっくり歩く鳥（ツル・サギ・トキ）。立ち止まる時間が長い */
const stalk = mk({ feedMin: 0.02, peck: 0, stand: true, share: { feed: 0.34, stroll: 0.32, rest: 0.34 }, feed: [6, 16], stroll: [8, 18], rest: [14, 40] });
/** 小刻みに歩いてついばむ鳥（シギ・チドリ・ヤツガシラ・ライチョウ） */
const probe = mk({ feedMin: 0.02, peck: 7, stand: true, dry: true, share: { feed: 0.45, stroll: 0.35, rest: 0.2 }, feed: [4, 12], stroll: [4, 10], rest: [8, 22] });
/** 跳ねて歩く小鳥 */
const hop = mk({ feedMin: 0, peck: 9, stand: true, dry: true, hop: 0.07, share: { feed: 0.4, stroll: 0.36, rest: 0.24 }, feed: [3, 8], stroll: [3, 8], rest: [6, 18] });
/** 止まって見張る鳥（猛禽・フクロウ・カワセミ・サンコウチョウ） */
const watch = mk({ feedMin: 0, peck: 3, stand: true, dry: true, share: { feed: 0.18, stroll: 0.37, rest: 0.45 }, feed: [3, 7], stroll: [4, 9], rest: [10, 28] });
/** よちよち歩くインコ・オウム */
const waddle = mk({ feedMin: 0, peck: 4, stand: true, dry: true, share: { feed: 0.34, stroll: 0.34, rest: 0.32 }, feed: [4, 11], stroll: [5, 12], rest: [10, 28] });

export const BIRD_LIFE = {
  aoashi: swim(0.1, 0.13, 0.07), puffin: swim(0.15, 0.2, 0.1), etopirika: swim(0.16, 0.2, 0.1), gunkandori: swim(0.05, 0.05, 0.04, { share: { feed: 0.1, stroll: 0.25, rest: 0.65 } }),
  nettaicho: swim(0.04, 0.05, 0.03, { share: { feed: 0.12, stroll: 0.33, rest: 0.55 } }), ajisashi: swim(0.08, 0.2, 0.06), yurikamome: swim(0.19, 0.32, 0.14),
  oohakucho: swim(0.12, 0.14, 0.1), kokucho: swim(0.11, 0.14, 0.09), magamo: swim(0.13, 0.24, 0.1), oshidori: swim(0.14, 0.24, 0.1), tomoegamo: swim(0.14, 0.26, 0.1), magan: swim(0.16, 0.2, 0.12, { dry: true }), kanmurikaitsuburi: swim(0.12, 0.2, 0.09),
  tancho: stalk(0.22, 0.2, 0.2, { dry: true }), kounotori: stalk(0.24, 0.18, 0.18, { dry: true }), toki: stalk(0.11, 0.2, 0.12, { dry: true }), daisagi: stalk(0.19, 0.14, 0.16), aosagi: stalk(0.2, 0.1, 0.16, { share: { feed: 0.3, stroll: 0.2, rest: 0.5 } }),
  herasagi: stalk(0.2, 0.2, 0.16), shojotoki: stalk(0.16, 0.24, 0.14), kanmurizuru: stalk(0.21, 0.2, 0.2, { dry: true }),
  seitakashigi: probe(0.4, 0.4, 0.24, { peck: 4 }), daishakushigi: probe(0.16, 0.34, 0.15, { peck: 3 }), kyojoshigi: probe(0.1, 0.55, 0.12), herashigi: probe(0.14, 0.6, 0.12, { peck: 2 }), tageri: probe(0.15, 0.5, 0.16),
  yatsugashira: probe(0.13, 0.42, 0.1), raicho: probe(0.17, 0.25, 0.12, { peck: 5 }), kujaku: probe(0.11, 0.12, 0.08, { peck: 4 }),
  barnswallow: watch(0.11, 0.15, 0.04), jobitaki: hop(0.23, 0.6, 0.12), kibitaki: hop(0.19, 0.55, 0.1), ooruri: hop(0.17, 0.5, 0.1), mejiro: hop(0.23, 0.65, 0.12), suzume: hop(0.2, 0.7, 0.12), kirenjaku: hop(0.19, 0.4, 0.1), sankocho: watch(0.07, 0.15, 0.04, { hop: 0.03 }), shimaenaga: hop(0.2, 0.6, 0.1),
  oowashi: watch(0.07, 0.12, 0.1), misago: watch(0.07, 0.12, 0.09), hayabusa: watch(0.15, 0.14, 0.09), shirofukurou: watch(0.16, 0.14, 0.1), menfukurou: watch(0.23, 0.18, 0.12), kawasemi: watch(0.04, 0.2, 0.05, { hop: 0.05 }), waraikawasemi: watch(0.11, 0.16, 0.06, { hop: 0.04 }),
  // 2026-12-24 に決まった鳥（モデル待ち）。sink は似た体つきの種からの見積もりなので、モデルができたら寸法で直す
  umigarasu: swim(0.15, 0.2, 0.1), keimafuri: swim(0.15, 0.22, 0.1), inkaajisashi: swim(0.08, 0.2, 0.06), kasshokupelican: swim(0.12, 0.15, 0.1), tsukushigamo: swim(0.14, 0.24, 0.11, { dry: true }), shinorigamo: swim(0.13, 0.22, 0.1),
  koflamingo: stalk(0.28, 0.2, 0.2, { share: { feed: 0.5, stroll: 0.25, rest: 0.25 } }), beniherasagi: stalk(0.2, 0.2, 0.16), goisagi: stalk(0.12, 0.1, 0.12, { share: { feed: 0.2, stroll: 0.2, rest: 0.6 } }), anehazuru: stalk(0.22, 0.22, 0.2, { dry: true }), shumokudori: stalk(0.14, 0.24, 0.14),
  hebikuiwashi: stalk(0.26, 0.24, 0.2, { dry: true, share: { feed: 0.3, stroll: 0.5, rest: 0.2 } }),
  miyakodori: probe(0.14, 0.45, 0.14, { peck: 4 }), sorihashi: probe(0.24, 0.42, 0.18, { peck: 0 }), ougibato: probe(0.12, 0.2, 0.1, { peck: 4 }),
  akashoubin: watch(0.05, 0.2, 0.05, { hop: 0.05 }), yamasemi: watch(0.05, 0.18, 0.05, { hop: 0.05 }), hakutouwashi: watch(0.07, 0.12, 0.1), washimimizuku: watch(0.14, 0.14, 0.1), okonohazuku: watch(0.16, 0.16, 0.08), anahorifukurou: watch(0.24, 0.3, 0.12),
  koganemekishiko: waddle(0.1, 0.2, 0.05), momoiroinko: waddle(0.12, 0.2, 0.07), oosaichou: waddle(0.12, 0.2, 0.09, { hop: 0.06, peck: 2 }),
  kokinchou: hop(0.17, 0.5, 0.1), shiromuku: hop(0.2, 0.5, 0.12), bunchou: hop(0.18, 0.5, 0.1),
  rurikongou: waddle(0.08, 0.12, 0.05), okameinko: waddle(0.1, 0.22, 0.05), onioohashi: waddle(0.12, 0.24, 0.1, { hop: 0.05, peck: 2 }), kibatan: waddle(0.12, 0.16, 0.07), sekiseiinko: waddle(0.12, 0.25, 0.05),
};
