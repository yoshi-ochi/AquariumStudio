/**
 * 2026-12-24 に決まった候補（docs/model/candidates.md）の行動。書き方は life.js の先頭。import は書かない。
 * モデルより先に行動だけ決めてある（似た暮らしの既存の種に寄せた値）。形ができたら ready に id を足し、大きさ・足の運びを見て直す。
 * 陸上動物と水辺の哺乳類は herpDataLand.js、鳥は birdLife.js。
 */
const H = (v) => ['herp', v, { ground: 0 }];
const SIT = ['walk', 0.03, { ground: 0, rest: [60, 200] }]; // じっと待ち伏せて、まれに動く（ベルツノガエルと同じ）
const all = (ids, f) => Object.fromEntries(ids.trim().split(/\s+/).map((id) => [id, f(id)]));

const HOPPERS = 'moriaogaeru ishikawagaeru kajikagaeru tonosamagaeru ieamegaeru jujimedoku glassfrog moudokufukiya ichigoyadoku kiobiyadoku kiniroade kokegaeru suzugaeru';
const TOADS = 'ottongaeru hikigaeru sauvage tomatogaeru amefukura oohiki'; // 跳ぶより、のそのそ歩く
const SITTERS = 'konohagaeru afurikaushi tapioka';
const NEWTS = 'iboimori tokyosanshouuo ezosanshouuo tigersalamander'; // 陸の物かげで暮らす
const SNAKES = 'aodaishou yamakagashi mamushi habu amimenishiki ballpython emeraldboa muchihebi kingcobra garagarahebi';
const LAND_TURTLES = 'yamagame hakogame houshagame pancakegame';
const WATER_TURTLES = 'nagakubigame ooatamagame terrapin';
const LIZARDS = 'nihontokage kanahebi komodo erimakitokage jacksonchameleon armadillotokage';
const WATER_LIZARDS = 'caimantokage hokaketokage kobitocaiman malaygavial';

export default {
  /** 弾81（魚類）の種。81〜86 の行動はすべてこのファイルに置き、形の有無（ready）は弾ごとのファイルに書く */
  ids: `
    greensawfish bonnethead swellshark pajamashark arafuraoose cownoseray batray tongarisakata motoro giantseabass
    lingcod lumpsucker bigbelly redroman greenmoray porkfish bluehead lookdown spadefish nassau
    itajara barramundi amanogawa manjuuishimochi shichisenbera hikarikinmedai lakesturgeon colossoma blindcave
  `,
  ready: ['lumpsucker', 'bigbelly'],
  beh: {
    ...all(HOPPERS, () => H(0.45)),
    ...all(TOADS, () => H(0.2)),
    ...all(SITTERS, () => SIT),
    ...all(NEWTS, () => H(0.18)),
    madaraimori: H(0.25),
    greatersiren: H(0.12),
    mudpuppy: H(0.12),
    ashinashi: ['wander', 0.25, { pause: 0.5, layer: [0.03, 0.4], events: ['breathe'] }], // 水の底をくねって泳ぎ、息をつぎに上がる
    ...all(SNAKES, () => H(0.12)),
    higemizuhebi: ['cling', 0.1], // 尾で水草につかまり、体を曲げて待つ
    yasurihebi: ['wander', 0.2, { pause: 0.5, layer: [0.03, 0.4], events: ['breathe'] }], // 水の底を泳ぎ、陸へはほとんど上がらない
    ...all(LAND_TURTLES, () => H(0.1)),
    ...all(WATER_TURTLES, () => H(0.16)),
    ...all(LIZARDS, () => H(0.3)),
    komodo: H(0.18),
    jacksonchameleon: H(0.06),
    hederaoyamori: H(0.35),
    ...all(WATER_LIZARDS, () => H(0.18)),
    kobitocaiman: H(0.12),
    malaygavial: H(0.1),
    // ペンギン・飛べる海鳥は、鳥の行動（birdLife.js）
    gentoo: ['diver', 3, { ground: 0, burst: 1.7, every: 16 }], // いちばん速く泳ぐペンギン
    higepenguin: ['diver', 2.7, { ground: 0, burst: 1.6, every: 18 }],
    macaroni: ['diver', 2.7, { ground: 0, burst: 1.6, every: 18 }],
    // 採取地の種のうち、体形の標準と違うもの
    // 二枚貝は、はって歩かない（岩やサンゴに付く・砂の上に横たわる）
    ...all('shoujougai himejako ukonhanegai hotategai', () => ['burrow', 0, { fixed: true, sand: true }]),
    swellshark: ['rest', 0.4, { rest: [30, 90] }], // 昼は岩の間で休む
    pajamashark: ['rest', 0.4, { rest: [30, 80] }],
    arafuraoose: ['rest', 0.25, { bury: 0.1, rest: [60, 180] }], // 底で待ち伏せる
    greensawfish: ['rest', 0.4, { rest: [30, 90] }],
    tongarisakata: ['rest', 0.5, { rest: [25, 70] }],
    cownoseray: ['cruise', 0.4, { school: true, layer: [0.3, 0.85] }], // 群れで羽ばたき続ける
    batray: ['wander', 0.4, { pause: 0.3, layer: [0.05, 0.6], events: ['peck'] }], // 泳いでは底を掘って貝を探す
    motoro: ['rest', 0.4, { bury: 0.4, rest: [25, 70] }],
    giantseabass: ['wander', 0.25, { pause: 0.5, layer: [0.1, 0.6] }], // 大きな体でケルプの間に浮かぶ
    lakesturgeon: ['wander', 0.35, { layer: [0.02, 0.2], events: ['peck'] }], // 底を泳いで口で探る
    blindcave: ['wander', 0.9, { kick: 0.4, layer: [0.1, 0.8] }], // 目が無く、止まらずに泳いでまわりを探る
    hikarikinmedai: ['wander', 0.6, { school: true, layer: [0.2, 0.7], pause: 0.2 }],
    lookdown: ['wander', 0.8, { school: true, layer: [0.3, 0.8] }],
    spadefish: ['wander', 0.6, { school: true, layer: [0.3, 0.8] }],
    porkfish: ['wander', 0.6, { school: true, layer: [0.1, 0.5], pause: 0.3 }],
    amanogawa: ['wander', 0.4, { school: true, home: 0.3, layer: [0.1, 0.4], pause: 0.6 }], // ガンガゼなどの近くに群れて浮かぶ
    colossoma: ['wander', 0.5, { school: true, layer: [0.3, 0.8] }],
    barramundi: ['wander', 0.4, { pause: 0.5, layer: [0.2, 0.7], hunt: 80 }],
  },
  herp: {
    ...all(HOPPERS, () => 'dartfrog'),
    ...all(TOADS, () => ({ like: 'firesalamander', turn: 1.6, wave: 0 })),
    ...all(NEWTS, () => 'firesalamander'),
    madaraimori: 'shiriken',
    greatersiren: 'axolotl',
    mudpuppy: 'axolotl',
    ...all(SNAKES, () => 'leopa'),
    yamakagashi: 'seakrait', // 水辺でカエルを追う
    ...all(LAND_TURTLES, () => 'kezume'),
    ...all(WATER_TURTLES, () => 'ishigame'),
    ...all(LIZARDS, () => 'futoago'),
    jacksonchameleon: { like: 'futoago', turn: 0.5, climb: 3, dash: null },
    komodo: { like: 'futoago', turn: 1, dash: null },
    hederaoyamori: 'yamori',
    ...all(WATER_LIZARDS, () => 'saltwatercroc'),
  },
};
