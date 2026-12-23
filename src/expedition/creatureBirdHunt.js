import { mix } from './creatureKit.js';
import { both } from './creatureZone.js';

/**
 * 猛禽とフクロウ5種（第56弾。参照なし型）。組み立ては creatureBirdBuild.js。長さは cm。
 * 出典：全長・翼長・尾は Wikipedia（英語版の本文を確認。シロフクロウは Gemini）、くちばし・ふしょ・色の並びは Gemini の調べ（バードリサーチ・Owl Pages・Animal Diversity Web など）。
 * | 種 | 全長 | 体重 kg | 尾 | くちばし | ふしょ |
 * |---|---|---|---|---|---|
 * | オオワシ | 85〜94 | 4.9〜6 | 33〜40 | 6.2〜7.5 | 9.6〜11.5 |
 * | ミサゴ | 50〜66 | 0.9〜2 | 16.5〜24 | 2.8〜3.5 | 4.5〜5.5 |
 * | ハヤブサ | 34〜58 | 0.53〜0.7（雄） | 13〜19 | 2.0〜2.1 | 4.3〜4.8 |
 * | シロフクロウ（雄） | 52〜64 | 1.1〜2 | 20.6〜24.1 | 2.5〜2.9 | 5.3〜7.2 |
 * | メンフクロウ | 33〜35 | 0.25〜0.62 | 11〜13 | 3.0〜3.5 | 5〜6.5 |
 * 推定：胴と頭の太さ、立つ角度、顔の丸み。
 */
const snow = (h) => mix(0xf7f8f8, 0xd2d8dc, h * 0.35);
/** 立って構える背骨の向き。くちばしは先が真下へ曲がる */
const upright = (a, tail) => [[-0.2, tail], [0.1, tail + 5], [0.5, a], [0.95, a + 10], [1.4, a + 18], [1.8, a], [2.2, 20], [2.6, 2], [3, -10], [3.5, -42], [4, -96]];
const hook = (t, b, w) => [[0, t, b, w], [0.35, t * 0.95, b * 0.72, w * 0.8], [0.7, t * 0.62, b * 0.42, w * 0.5], [1, 0.08, 0.12, 0.08]];
/** フクロウの顔：頭が前で平たく切れて、目が正面を向く */
const FACE = [[0.14, 0.72], [0.36, 1], [0.58, 1.03], [0.74, 1, 0.07], [0.87, 1, 0.27], [0.95, 1, 0.55]];
const owl = (a, tail) => [[-0.2, tail], [0.1, tail + 6], [0.5, a], [0.95, a + 6], [1.5, a + 4], [1.95, a - 14], [2.25, 22], [2.6, 0], [3, -10], [3.4, -60], [4, -100]];

export const HUNT = {
  oowashi: {
    seg: [31, 38, 10, 11, 9], body: [23.5, 21.5], neck: [17, 13, 11.4], head: [10.4, 8.8], bill: hook(3.1, 2.5, 1.9), pitch: upright(46, 24),
    n: [5, 5], rings: { bill: 6 }, cuts: [0.2, 2.86], edges: [[[0, 90], [4, 90]]],
    color: (z, u, d, h) => (u > 3 ? mix(0xf4b81e, 0xe0a014, h) : u > 2.86 ? (d < 70 ? snow(h) : mix(0xe8b020, 0xd89c18, h)) : u < 0.2 ? snow(h) : u > 1.4 ? (h > 0.7 ? 0x6a5648 : mix(0x3c2e26, 0x2a201a, h)) : mix(0x30261f, 0x211a16, h)),
    eye: { u: 2.66, deg: 62, r: 0.62, hex: 0xf0cc3c, pupil: 0.45 }, mouth: { hex: 0xa8700c, w: 0.3, at: [[2.8, 104], [2.98, 104], [3.2, 106], [3.5, 112]] },
    wing: { end: 15, tip: 21, prim: 0x1c1714, hex: (x, y, h) => (x < 0.42 && y < 0.72 && x + y * 0.3 < 0.5 ? snow(h) : mix(0x352a22, 0x221a16, h)) },
    tail: { w: 4.2, n: 3, spread: 9, round: 0.3, hex: () => 0xf4f5f4 },
    leg: { t: 9.6, r: 1.3, toe: 8.6, hind: 0.75, talon: 0.42, sit: 0.72, thigh: 5.6, lean: 1.5, hex: 0xf0b820, claw: 0x17150f, plume: snow },
  },
  misago: {
    seg: [20, 25, 7, 7.6, 3.8], body: [14.4, 13], neck: [10, 7.4, 6.8], head: [6.6, 5.6], bill: hook(1.35, 1.05, 0.85), pitch: upright(52, 32),
    n: [2, 2, 5], rings: { bill: 5, head: 8 }, cuts: [2.9], edges: [[[0, 60], [0.9, 70], [1.4, 50], [2, 44], [2.5, 48], [3, 60], [4, 60]], [[0, 80], [0.9, 88], [1.4, 82], [2, 76], [2.5, 78], [2.9, 82], [3, 100], [4, 110]]],
    color: (z, u, d, h) => (u > 3 ? mix(0x1c1e22, 0x33363c, h) : u > 2.9 ? 0x5a6a7a : z === 2 ? snow(h) : u > 1.3 ? (z ? mix(0x3a2a20, 0x2a1e18, h) : h > 0.74 ? 0x5a4638 : snow(h)) : mix(0x4c3a2c, 0x36281e, h)),
    eye: { u: 2.62, deg: 62, r: 0.44, hex: 0xf0c41c, pupil: 0.45 },
    wing: { end: 13, tip: 21, prim: 0x261c16, hex: (x, y, h) => (h > 0.82 ? 0x8a7460 : mix(0x4c3a2c, 0x32251c, h)) },
    tail: { w: 2.2, n: 3, spread: 6, hex: (r, k) => ((Math.round(r * 8) + k) % 2 ? 0x8a7866 : 0x4a382c) },
    leg: { t: 5.6, r: 0.72, toe: 5.4, hind: 0.8, talon: 0.42, sit: 0.92, thigh: 2.4, lean: 1, hex: 0xb8c4c8, claw: 0x17171a, plume: snow },
    extra: ({ plume, dots }) => ({ head: both((s) => [0, 1].map((i) => plume(2.24 - 0.08 * i, 10 + 18 * i, s, { dir: [-1, 0.5, 0], len: 2.4, w: 0.6, hex: (j) => (j ? 0x6a5444 : 0xe8e4dc) }))), trunk: both((q) => dots({ n: 8, u: [0.86, 1.1], deg: [110, 170], r: 0.42, rd: 4, hex: 0xa08a72, side: q })) }),
  },
  hayabusa: {
    seg: [15, 19, 4.6, 5.6, 2.4], body: [11.2, 10.4], neck: [8.4, 6.6, 6], head: [5.6, 5.1], bill: hook(1.05, 0.85, 0.75), pitch: upright(58, 40),
    n: [4, 5], rings: { bill: 5, head: 9 }, cuts: [2.95], edges: [[[0, 70], [0.9, 80], [1.6, 74], [2.05, 70], [2.36, 82], [2.5, 128], [2.62, 132], [2.76, 100], [3, 100], [4, 100]]],
    color: (z, u, d, h) => (u > 3 ? (u < 3.12 ? 0xf0c420 : mix(0x6a7a8c, 0x2a3038, (u - 3) * 1.1)) : u > 2.95 && d < 110 ? 0xf0c420 : z ? (u > 0.8 ? mix(0xf8f4ea, 0xe8dfce, h) : mix(0xf2ece0, 0xdcd4c6, h)) : u > 1.6 ? mix(0x23282f, 0x363d47, h) : mix(0x56626f, 0x3e4853, h)),
    eye: { u: 2.62, deg: 62, r: 0.42, hex: 0x17100c, ring: 0xf0c420, ringK: 1.45 },
    wing: { end: 8.5, tip: 14.5, prim: 0x24282e, hex: (x, y, h) => (h > 0.7 ? 0x76828f : mix(0x54606d, 0x3a434d, h)) },
    tail: { w: 1.7, n: 3, spread: 5, round: 0.06, hex: (r, k) => (r > 0.92 ? 0xd8d8d4 : (Math.round(r * 9) + k) % 2 ? 0x7a8692 : 0x3c454f) },
    leg: { t: 4.7, r: 0.5, toe: 4.8, hind: 0.6, talon: 0.32, sit: 0.84, thigh: 2.5, lean: 0.8, hex: 0xf0c020, claw: 0x17171a, plume: (h) => mix(0xf2ece0, 0xc8c0b4, h) },
    extra: ({ bars, dots }) => ({ trunk: both((q) => [...bars({ n: 9, u: [0.1, 0.8], deg: [104, 138], w: 0.32, hex: 0x2e3238, side: q }), ...bars({ n: 9, u: [0.14, 0.84], deg: [146, 178], w: 0.32, hex: 0x2e3238, side: q }), ...dots({ n: 8, u: [0.86, 1.2], deg: [110, 172], r: 0.24, rd: 3, hex: 0x3a3a3a, side: q })]) }),
  },
  shirofukurou: {
    seg: [20, 28, 5, 10, 2.8], body: [20.5, 20], neck: [16.4, 14.4, 13.6], head: [13.6, 14], bill: hook(1.1, 0.95, 0.75), headKeys: FACE, pitch: owl(58, 34),
    n: [9], rings: { neck: 3, head: 9, bill: 3 }, cuts: [2.95], color: (z, u, d, h) => (u > 3 ? mix(0x1c1c1e, 0x34343a, h) : u > 2.76 ? mix(0xfcfcfa, 0xeceeee, h) : snow(h)),
    eye: { flat: true, u: 2.92, deg: 64, r: 1.05, hex: 0xf4cc1c, pupil: 0.56, ring: 0x3a3634 },
    wing: { end: 13, tip: 17, prim: 0xeef0f0, hex: (x, y, h) => snow(h * (0.6 + 0.9 * y)) },
    tail: { w: 3.6, n: 3, spread: 8, hex: () => 0xf2f4f4 },
    leg: { t: 6.6, r: 0.95, toe: 5.6, hind: 0.6, talon: 0.36, fluff: true, sit: 0.8, thigh: 4, lean: 1, hex: 0xf4f4f2, claw: 0x17171a, plume: snow },
    extra: ({ dots }) => ({ trunk: both((q) => dots({ n: 14, u: [0.2, 1.0], deg: [10, 50], r: 0.6, rd: 3, hex: 0x4a4440, side: q })), head: both((s) => dots({ n: 6, u: [2.1, 2.5], deg: [6, 46], r: 0.32, rd: 2.4, hex: 0x5a524c, side: s })) }),
  },
  menfukurou: {
    seg: [11.5, 16.5, 3.8, 6.4, 2.6], body: [11, 10.6], neck: [8.4, 7.4, 7.6], head: [8.6, 9], bill: hook(0.7, 0.7, 0.5), headKeys: FACE, pitch: owl(62, 40),
    n: [4, 5], rings: { neck: 3, head: 9, bill: 3 }, cuts: [2.68, 2.76, 2.95], edges: [[[0, 76], [0.9, 86], [1.6, 96], [2.3, 120], [4, 120]]],
    color: (z, u, d, h) => (u > 3 ? mix(0xf0e2d0, 0xdccab4, h) : u > 2.76 ? mix(0xfcfaf6, 0xece6dc, h) : u > 2.68 ? mix(0x9a6232, 0x7a4822, h) : z ? mix(0xf8f4ea, 0xe8dfcc, h) : mix(mix(0xd8a45c, 0xb88240, h), 0xa8a4a0, h > 0.6 ? 0.45 : 0.05)),
    eye: { u: 2.92, deg: 70, r: 0.52, hex: 0x120c0a, sink: 0.3 },
    wing: { end: 8, tip: 13, prim: (k, j) => (j % 2 ? 0x9a6c3a : 0xd0a05c), hex: (x, y, h) => mix(mix(0xdca860, 0xba8442, h), h > 0.7 ? 0xa6a29e : 0x9a6c3a, h > 0.7 ? 0.5 : 0.25 * y) },
    tail: { w: 1.9, n: 3, spread: 6, hex: (r, k) => ((Math.round(r * 7) + k) % 2 ? 0xd8ac68 : 0x9a6e3c) },
    leg: { t: 6, ex: 0.4, r: 0.42, toe: 3.7, hind: 0.6, talon: 0.36, sit: 0.94, thigh: 1.7, lean: 0.9, hex: 0xc8a89a, claw: 0x2a2422, plume: (h) => mix(0xf8f4ea, 0xe8dfcc, h) },
    extra: ({ dots, oval }) => ({
      trunk: both((q) => dots({ n: 16, u: [0.36, 1.1], deg: [100, 172], r: 0.17, rd: 2, hex: 0x5a4430, side: q })),
      head: both((s) => [oval({ u: 2.955, deg: 52, ru: 0.12, rd: 14, hex: 0xb0703c, side: s, n: 7 })]), // 目がしらの褐色
    }),
  },
};
