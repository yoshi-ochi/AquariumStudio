import { C, calico, fading, plain, rokurin, sarasa } from './goldfishPaint.js';
import { WHITE_FIN, inkBlot } from './goldfishLong.js';

/** 背びれの無い卵形の体（らんちゅう・南京・水泡眼・頂天眼の型）の品種 */
const SHORT = { type: 'short', len: 0.32, n: 12, rows: 3, pleat: 0.03 };
const EGG_FINS = { ana: { h: 0.12, t: 0.8, w: 0.09 }, pec: { h: 0.15, t: 0.29 }, pel: { h: 0.15, t: 0.48 } };
const CALICO_FIN = (seed, ink) => [0xe9e8e4, 0xf7f6f2, { blot: [{ color: C.orange, amount: 0.28, seed: seed + 3, scale: 3, k: 0.65 }, inkBlot(ink, seed)] }];

export const EGG = {
  // 大阪らんちゅう：肉瘤の無い小さな頭と太い胴。水平に開く丸尾。背と顔に赤い模様
  osakaranchu: {
    shape: 'osaka', D: 0.54, W: 1.02, paint: sarasa({ seed: 33, amount: 0.44, high: 0.4, red: 0xe0361a, head: 0.06 }), fin: [0xe85a34, 0xfbe8dc],
    tail: { type: 'flat', len: 0.34, n: 14, rows: 4, pleat: 0.02 }, ...EGG_FINS, pom: { t: 0.05, a: 0.7, r: 0.02, col: 0xe85a38 },
  },
  // 南京：とがった小さな頭、張った腹、太い尾筒。白勝ちに六鱗の赤
  nankin: {
    shape: 'berry', D: 0.5, W: 1.06, paint: rokurin({ cheek: 1 }), lip: C.red, lipSize: 1.6, fin: [0xe0381c, 0xf8c8b0, { from: 0.3 }],
    tail: { ...SHORT, len: 0.38, open: 0.8 }, ...EGG_FINS, eye: { t: 0.115, r: 0.024 },
  },
  // 江戸錦：らんちゅう型の体と肉瘤に、浅葱・赤・墨のキャリコ
  edonishiki: {
    shape: 'egg', D: 0.56, W: 0.94, paint: calico({ seed: 55, blue: 0.95, red: 0.28, ink: 0.42 }), fin: CALICO_FIN(4, 0.36),
    hood: { high: 0.9, cheek: 0.85, snout: 0.7, end: 0.29, amp: 0.066, col: calico({ seed: 6, blue: 0.15, red: 0.6, ink: 0.24 }) }, tail: SHORT, ...EGG_FINS, eye: { iris: 0x4a4038 },
  },
  // 京錦：江戸錦の、尾の長いもの
  kyonishiki: {
    shape: 'egg', D: 0.52, W: 0.9, paint: calico({ seed: 71, blue: 0.45, red: 0.4, ink: 0.34, rouge: 0xe86030 }), fin: CALICO_FIN(9, 0.42),
    hood: { high: 0.8, cheek: 0.4, snout: 0.4, end: 0.27, amp: 0.05 }, tail: { type: 'long', len: 0.73, droop: 0.17, rows: 5 },
    ana: { h: 0.19, t: 0.79, w: 0.1, droop: 0.02 }, pec: { h: 0.19 }, pel: { h: 0.2, t: 0.48 }, eye: { iris: 0x4a4038 },
  },
  // 桜錦：らんちゅう型。墨と浅葱の無い、やわらかな紅白
  sakuranishiki: {
    shape: 'egg', D: 0.55, W: 0.94, paint: sarasa({ seed: 14, amount: 0.4, high: 0.25, red: 0xee7258, white: 0xfbeee8, scale: 7 }), contrast: 0.04, fin: [0xf6c0b0, 0xfdf2ee],
    hood: { high: 0.7, cheek: 0.55, snout: 0.45, end: 0.27, amp: 0.05, col: plain(0xf07c60, 0xf6a894) }, tail: { ...SHORT, len: 0.35 }, ...EGG_FINS, eye: { iris: 0x5a4640 },
  },
  // 津軽錦：背びれが無く、大きく長い尾。肉瘤は出ない。フナ色から橙へ変わる途中
  tsugarunishiki: {
    shape: 'tsugaru', D: 0.48, W: 0.8, paint: fading({ seed: 3 }), contrast: 0.12, fin: [0xc87a34, 0xf2d4a0, { to: 0.9 }],
    tail: { type: 'long', len: 0.9, droop: 0.27, rows: 5 }, ana: { h: 0.23, t: 0.79, w: 0.1, droop: 0.03 }, pec: { h: 0.21 }, pel: { h: 0.23, t: 0.48 },
  },
  // 秋錦：らんちゅうの体と肉瘤に、オランダの長い尾。紅葉のような紅
  shukin: {
    shape: 'egg', D: 0.53, W: 0.88, paint: plain(0xd2380f, 0xf0a04a, 1.5, 2.9), fin: [0xd8441a, 0xf8d0a0, { to: 0.95 }],
    hood: { high: 1, cheek: 0.8, snout: 0.55, end: 0.29, amp: 0.07, col: plain(0xd8481a, 0xe06a28) }, tail: { type: 'veil', len: 0.77, droop: 0.34, rows: 5, pleat: 0.035 },
    ana: { h: 0.21, t: 0.79, w: 0.1, droop: 0.03 }, pec: { h: 0.2 }, pel: { h: 0.22, t: 0.48 },
  },
  // 花房：鼻の穴のふちが、左右の房（ポンポン）に育つ。背びれの無い型
  hanafusa: {
    shape: 'tsugaru', D: 0.54, W: 0.86, paint: sarasa({ seed: 64, amount: 0.36, high: 0.5, red: 0xe0401c }), fin: WHITE_FIN,
    pom: { t: 0.05, a: 0.8, r: 0.056, col: 0xec4526 }, tail: { type: 'long', len: 0.51, droop: 0.1, rows: 4 },
    ana: { h: 0.15, t: 0.79, w: 0.09 }, pec: { h: 0.17 }, pel: { h: 0.17, t: 0.48 }, eye: { t: 0.14 },
  },
  // 水泡眼：目の下に、液の入った半透明の大きな袋。目はやや上を向く
  suihogan: {
    shape: 'long', D: 0.42, W: 0.92, paint: sarasa({ seed: 82, amount: 0.5, high: 0.35, red: 0xea5a20 }), fin: [0xf4b08a, 0xfdf0e6],
    bag: { t: 0.125, a: 1.5, r: 0.14, sag: 0.06, col: 0xf6a468, opacity: 0.55 }, tail: { type: 'long', len: 0.55, droop: 0.1, rows: 4 },
    ana: { h: 0.14, t: 0.79, w: 0.09 }, pec: { h: 0.17 }, pel: { h: 0.16, t: 0.48 }, eye: { kind: 'bubble', t: 0.12, a: 0.98, r: 0.036, out: 0.03, iris: 0xe0b050 },
  },
  // 頂天眼：突き出した目が真上を向く。細長い体で背は平ら
  chotengan: {
    shape: 'long', D: 0.38, W: 0.86, paint: plain(0xdc5a1c, 0xf6bc7c, 1.4, 2.6), contrast: 0.1, fin: [0xe67034, 0xfbdcc0],
    tail: { type: 'long', len: 0.57, droop: 0.09, rows: 4, open: 1.1 }, ana: { h: 0.14, t: 0.79, w: 0.09 }, pec: { h: 0.18 }, pel: { h: 0.17, t: 0.48 },
    eye: { kind: 'up', t: 0.13, a: 0.95, r: 0.056, out: 0.05, iris: 0xe8c060, pup: 0.45 },
  },
};
