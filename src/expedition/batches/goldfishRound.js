import { C, calico, horyu, panda, plain, sarasa } from './goldfishPaint.js';
import { RED_FIN, WHITE_FIN, inkRay } from './goldfishLong.js';

/** 背びれのある丸い体（琉金・出目金・オランダ・珍珠鱗の型）の品種 */
const CALICO_FIN = (seed, ink = 0.32, red = 0.3) => [0xe6e6e4, 0xf6f6f4, { blot: [{ color: C.orange, amount: red, seed: seed + 3, scale: 3, k: 0.7 }, inkRay(ink, seed)] }];

/** 胸びれ：丸くふくらんだ胴に埋まらないよう、えらぶたのすぐ後ろから外へ開く */
const OUT = { t: 0.255, a: 2.0, dir: [-0.42, -0.34, 1] };

export const ROUND = {
  // 玉サバ：琉金の丸い体に、長い一枚尾（吹き流し）。錦鯉のような紅白
  tamasaba: {
    shape: 'hump', D: 0.72, W: 0.66, paint: sarasa({ seed: 5, amount: 0.5, high: 0.4, scale: 4.2, red: 0xd8301a }),
    fin: WHITE_FIN, dorC: [0xe85030, 0xfaeae0], tailC: [0xf4b8a0, 0xfdf6f0, { to: 0.4 }],
    tail: { one: true, len: 0.84, mid: 0.26, up: 0.58, round: 0.08, sweep: 0.14, droop: 0.04 },
    dor: { t0: 0.42, t1: 0.92, h: 0.3, back: 0.4, lean: 0.55 }, ana: { t: 0.86, w: 0.07, pair: false, h: 0.22 }, pec: { len: 0.228 }, pel: { t: 0.52, len: 0.252 },
  },
  // キャリコ：琉金の体形に、赤・墨・浅葱のまだら。長い開き尾
  calicoryukin: {
    shape: 'hump', D: 0.8, W: 0.66, paint: calico({ seed: 17, blue: 0.75, red: 0.42, ink: 0.42, rouge: 0xe86a28 }), fin: CALICO_FIN(6, 0.4, 0.34),
    tail: { type: 'long', len: 0.81, droop: 0.14 }, dor: { t0: 0.42, t1: 0.92, h: 0.36, back: 0.4, lean: 0.45 },
    ana: { t: 0.86, w: 0.07, h: 0.23, droop: 0.02 }, pec: { len: 0.24 }, pel: { t: 0.52, len: 0.288 }, eye: { iris: 0x4a4038 },
  },
  // 土佐錦魚：とがった口先と丸い胴。水平に開いた尾の先が前へ反転する
  tosakin: {
    shape: 'tosa', D: 0.6, W: 0.88, paint: sarasa({ seed: 40, amount: 0.66, high: 0.35, red: 0xde3416 }), fin: RED_FIN,
    tailC: [0xe23a1c, 0xfdf0e6, { from: 0.25, to: 0.8 }], tail: { type: 'curl', len: 0.7, curl: 0.3, droop: 0.03, n: 20, rows: 6, pleat: 0.018 },
    dor: { t0: 0.39, t1: 0.81, h: 0.26, back: 0.42, lean: 0.55 }, ana: { h: 0.16 }, pec: { len: 0.192 }, pel: { len: 0.228 },
  },
  // 蝶尾：出目。上から見て蝶のはねの形の尾。白黒のパンダ
  chobi: {
    shape: 'globe', D: 0.6, W: 0.84, paint: panda({ seed: 9, amount: 0.52 }), fin: [0x2a262e, 0x4a4652, { blot: { color: 0xf0ebe6, amount: 0.26, seed: 5, scale: 2.4, k: 0.9 } }],
    lip: 0x4a3c3c, tail: { type: 'wing', len: 0.72, droop: 0.02, n: 18, pleat: 0.022 },
    dor: { t0: 0.39, t1: 0.81, h: 0.31, lean: 0.45 }, ana: { h: 0.17 }, pec: { len: 0.228 }, pel: { len: 0.252 },
    eye: { kind: 'tele', t: 0.135, a: 1.14, r: 0.056, out: 0.085, iris: 0xc89a50, pup: 0.52 },
  },
  // 三色出目金：出目と、赤・白・墨・浅葱のまだら
  sanshokudemekin: {
    shape: 'globe', D: 0.66, W: 0.78, paint: calico({ seed: 26, blue: 0.7, red: 0.36, ink: 0.44, rouge: 0xe8641e }), fin: CALICO_FIN(11, 0.42, 0.26),
    tail: { type: 'long', len: 0.68, droop: 0.2, open: 1.1 }, dor: { t0: 0.39, t1: 0.81, h: 0.32, lean: 0.5 },
    ana: { h: 0.2 }, pec: { len: 0.228 }, pel: { len: 0.264 }, eye: { kind: 'tele', t: 0.135, a: 1.14, r: 0.06, out: 0.08, iris: 0x3c3430, rim: 0x7a8a94, pup: 0.5 },
  },
  // 東錦：オランダ型のやや長い体。浅葱の地が広いキャリコと、頭の肉瘤
  azumanishiki: {
    shape: 'lion', D: 0.56, W: 0.8, paint: calico({ seed: 44, blue: 1.1, red: 0.3, ink: 0.4, asagi: 0x7396b4 }), fin: CALICO_FIN(14, 0.36, 0.2),
    hood: { high: 1, cheek: 0.45, snout: 0.35, end: 0.28, amp: 0.062, col: calico({ seed: 2, blue: 0.1, red: 0.85, ink: 0.14 }) },
    tail: { type: 'long', len: 0.88, droop: 0.2 }, dor: { t0: 0.39, t1: 0.81, h: 0.33, lean: 0.5 },
    ana: { h: 0.24, droop: 0.02 }, pec: { len: 0.252 }, pel: { len: 0.288 }, eye: { iris: 0x4a4038 },
  },
  // 青文魚：オランダ型。青みのある鉛色の一色。肉瘤は頭頂に弱く
  seibungyo: {
    shape: 'lion', D: 0.55, W: 0.78, paint: plain(0x54687c, 0xa6b4bc, 1.7, 2.9), contrast: 0.12, fin: [0x54687a, 0x8a9ba8], lip: 0x8a8f96,
    hood: { high: 0.8, cheek: 0.1, snout: 0.15, end: 0.26, amp: 0.05 }, tail: { type: 'long', len: 0.97, droop: 0.27 },
    dor: { t0: 0.39, t1: 0.81, h: 0.34, lean: 0.6 }, ana: { h: 0.26, droop: 0.03 }, pec: { len: 0.252 }, pel: { len: 0.3 }, eye: { iris: 0xb8a070, rim: 0x2c343c },
  },
  // 茶金：オランダ型の丸手。赤みのある茶の一色に、盛り上がった高頭
  chakin: {
    shape: 'lion', D: 0.62, W: 0.82, paint: plain(0x84491f, 0xb87a40, 1.6, 2.8), contrast: 0.12, fin: [0x86502a, 0xb98a5c], lip: 0xa86a4a,
    hood: { high: 1.1, cheek: 0.2, snout: 0.2, end: 0.27, amp: 0.085, col: plain(0x9a5426, 0xa8683a) }, tail: { type: 'long', len: 0.73, droop: 0.2 },
    dor: { t0: 0.39, t1: 0.81, h: 0.32, lean: 0.5 }, ana: { h: 0.21 }, pec: { len: 0.24 }, pel: { len: 0.276 }, eye: { iris: 0xd09a48, rim: 0x3a2010 },
  },
  // 竜眼：オランダの肉瘤と、出目金の目をあわせもつ
  ryugan: {
    shape: 'lion', D: 0.6, W: 0.82, paint: sarasa({ seed: 52, amount: 0.5, high: 0.25, red: 0xe04418 }), fin: [0xea5a30, 0xfadfce],
    hood: { high: 0.9, cheek: 0.7, snout: 0.45, end: 0.28, amp: 0.06, nt: 10, na: 10 }, tail: { type: 'long', len: 0.75, droop: 0.2 },
    dor: { t0: 0.39, t1: 0.81, h: 0.32, lean: 0.5 }, ana: { h: 0.21 }, pec: { len: 0.24 }, pel: { len: 0.276 },
    eye: { kind: 'tele', t: 0.13, a: 1.16, r: 0.06, out: 0.1, iris: 0xd8a03a, pup: 0.5 },
  },
  // 浜錦：パールうろこの丸い体と、頭の上の左右2つの水ぶくれのようなこぶ
  hamanishiki: {
    shape: 'ball', D: 0.78, W: 1.04, low: 1, box: 1, paint: sarasa({ seed: 61, amount: 0.46, high: 0.3, red: 0xe2482a }), pearl: { N: 18, rows: 10 }, fin: [0xf4c8b4, 0xfdf4ee],
    domes: { t: 0.145, r: 0.085, out: 0.035, col: 0xee6a40 }, tail: { type: 'long', len: 0.55, droop: 0.07, rows: 3 },
    dor: { t0: 0.45, t1: 0.92, h: 0.26, lean: 0.5 }, ana: { t: 0.9, w: 0.06, h: 0.16 }, pec: { ...OUT, len: 0.192 }, pel: { t: 0.55, len: 0.204 }, eye: { t: 0.13, a: 1.42, r: 0.027 },
  },
  // 珍珠鱗（ピンポンパール）：球の体に短いひれ。うろこ1枚ずつが白く盛り上がる
  chinshurin: {
    shape: 'sphere', D: 0.93, W: 1.04, low: 1, box: 1, paint: plain(0xee7a1e, 0xfbe0b4, 1.3, 2.5), pearl: { N: 20, rows: 12 }, fin: [0xf09040, 0xfbe4c8],
    tail: { type: 'short', len: 0.42, open: 0.8, n: 12, rows: 3, pleat: 0.03 }, dor: { t0: 0.45, t1: 0.92, h: 0.25, lean: 0.55, n: 14 },
    ana: { t: 0.9, w: 0.06, h: 0.14 }, pec: { ...OUT, len: 0.19 }, pel: { t: 0.55, len: 0.19 }, eye: { t: 0.115, r: 0.027 },
  },
  // 穂竜：銀青の地に金の更紗。パールうろこ・出目・軽い肉瘤
  horyu: {
    shape: 'ball', D: 0.76, W: 1.04, low: 1, box: 1, paint: horyu({ seed: 8, amount: 0.44 }), pearl: { N: 16, rows: 10 }, fin: [0x9aa6ac, 0xe8dcc0, { blot: { color: 0xe0a848, amount: 0.36, seed: 3, scale: 3, k: 0.7 } }],
    hood: { high: 0.9, cheek: 0.15, snout: 0.1, end: 0.24, amp: 0.055, nt: 7, na: 8, col: plain(0xdc9c38, 0xe8c070) }, lip: 0xc8a888,
    tail: { type: 'long', len: 0.59, droop: 0.1, rows: 3 }, dor: { t0: 0.45, t1: 0.92, h: 0.29, lean: 0.45, n: 14 }, ana: { t: 0.9, w: 0.06, h: 0.17 }, pec: { ...OUT, len: 0.204 }, pel: { t: 0.55, len: 0.216 },
    eye: { kind: 'tele', t: 0.14, a: 1.2, r: 0.054, out: 0.085, iris: 0xb89040, pup: 0.52 },
  },
};
