import { mix } from './creatureKit.js';
import { both } from './creatureZone.js';
import { peacockTrain } from './creatureBirdTrain.js';

/**
 * 熱帯の鳥・インコとオウム・カワセミの仲間・地上の鳥10種（第56弾。参照なし型）。組み立ては creatureBirdBuild.js。長さは cm。
 * 出典：全長・体重は Wikipedia（英語版の本文を確認。オニオオハシはくちばし・尾・ふしょも）、ほかは Gemini の調べ（HANZAB・Animal Diversity Web・Forshaw『Parrots of the World』など）。
 * | 種 | 全長 | 体重 g | 尾 | くちばし | ふしょ |
 * |---|---|---|---|---|---|
 * | カワセミ | 15〜17 | 20〜45 | 2.7〜4.6 | 3.5〜4.2 | 0.9〜1.1 |
 * | ワライカワセミ | 41〜47 | 196〜450 | 12.3〜17.1 | 5.9〜7.6 | 2.4〜3.1 |
 * | ヤツガシラ | 25〜32 | 45〜90 | 9〜11.2 | 4.5〜6.3 | 1.8〜2.5 |
 * | ライチョウ（夏羽） | 35〜38 | 400〜600 | 9〜12 | 1.5〜1.9 | 3〜3.7 |
 * | インドクジャク | 180〜230（飾り羽 140〜160 を含む） | 4,000〜6,000 | 40〜45 | 4.5〜5 | 12〜13.5 |
 * | ルリコンゴウインコ | 81〜91 | 900〜1,500 | 40〜50 | 5〜6.5 | 2.8〜3.5 |
 * | オカメインコ | 30〜33 | 70〜102 | 14.3〜17.8 | 1.4〜1.8 | 1.4〜1.5 |
 * | オニオオハシ | 56（平均） | 540〜876 | 14.1〜17.9 | 17.3〜21.5 | 4.8〜6.5 |
 * | キバタン | 44〜55 | 502〜1,020 | 17〜23.5 | 4.4〜5.5 | 2.7〜3.3 |
 * | セキセイインコ | 18 | 30〜40 | 9〜11 | 1.2〜1.3 | 1.2〜1.3 |
 * 推定：胴と頭の太さ、立つ角度、冠羽の枚数。
 */
const snow = (h) => mix(0xf7f8f8, 0xd2d8dc, h * 0.35);
const beak = (t, b, w) => [[0, t, b, w], [0.3, t, b * 0.82, w * 0.9], [0.62, t * 0.8, b * 0.5, w * 0.66], [0.86, t * 0.42, b * 0.24, w * 0.34], [1, 0.05, 0.05, 0.05]];
/** インコ：尾をまっすぐ引き、くちばしが真下へ巻く */
const parrot = (a, tail) => [[-0.2, tail], [0.1, tail + 4], [0.5, a], [0.95, a + 14], [1.4, a + 20], [1.8, a], [2.2, 16], [2.7, -6], [3, -24], [3.4, -66], [4, -118]];
const perch = (a, tail) => [[-0.2, tail], [0.1, tail + 5], [0.5, a], [0.95, a + 8], [1.4, a + 14], [1.8, a - 6], [2.2, 14], [2.6, 0], [4, -5]];

export const TROPIC = {
  kawasemi: {
    seg: [3.7, 6.2, 1.1, 3.4, 3.9], body: [4.4, 4.2], neck: [3.7, 3.2, 3.1], head: [3.2, 2.8], bill: [[0, 0.44, 0.4, 0.34], [0.5, 0.3, 0.26, 0.22], [1, 0.03, 0.03, 0.03]], pitch: perch(46, 26),
    n: [3, 2, 4], rings: { neck: 3, head: 9 }, cuts: [1.3, 2.1, 2.3],
    edges: [[[0, 60], [0.9, 74], [1.5, 78], [2.1, 74], [2.6, 60], [3, 60], [4, 80]], [[0, 90], [1.4, 92], [2.1, 108], [2.6, 98], [3, 100], [4, 110]]],
    color: (z, u, d, h) => {
      const blue = h > 0.72 ? 0x4cc0e0 : mix(0x1c7a9c, 0x14607e, h);
      if (u > 3) return mix(0x17181a, 0x2c2c2e, h);
      if (z === 0) return u < 1.1 && d < 34 ? mix(0x38c0ec, 0x20a0d4, h) : blue;
      if (u > 1.3) return z === 1 ? (u < 2.1 ? snow(h) : u < 2.3 ? 0xe07a2c : mix(0xe8863a, 0xcc6420, h)) : u > 2.3 && d < 128 ? blue : snow(h * 0.6);
      return mix(0xe88034, 0xd06a22, h);
    },
    eye: { u: 2.62, deg: 60, r: 0.24, hex: 0x120c0a },
    wing: { end: 1.4, tip: 1.9, prim: 0x1a4a5c, low: -4, hex: (x, y, h) => (h > 0.7 ? 0x58c8e4 : mix(0x1c7c94, 0x14586c, h)) },
    tail: { w: 0.5, n: 3, spread: 7, hex: () => 0x1a64a4 },
    leg: { t: 0.95, r: 0.12, toe: 1.3, hind: 0.5, lean: 0.3, sit: 0.94, thigh: 0.5, hex: 0xe0482c, claw: 0x2a1c1a, plume: (h) => mix(0xe88034, 0xd06a22, h) },
  },
  waraikawasemi: {
    seg: [14.5, 17, 3.6, 8, 6.7], body: [9.8, 9.4], neck: [8, 7, 6.8], head: [7.4, 6.6], bill: [[0, 1.05, 1, 1.15], [0.45, 0.8, 0.72, 0.8], [0.85, 0.36, 0.34, 0.36], [1, 0.06, 0.06, 0.06]], pitch: perch(44, 20),
    n: [2, 2, 5], rings: { neck: 3, head: 9 }, edges: [[[0, 60], [0.9, 66], [1.3, 40], [2, 30], [2.6, 28], [3, 40], [4, 88]], [[0, 80], [0.9, 88], [1.3, 60], [2, 52], [2.6, 50], [3, 60], [4, 92]]],
    color: (z, u, d, h) => (u > 3 ? (d < 90 ? mix(0x2c2422, 0x443a34, h) : mix(0xe4d4b0, 0xd0bc94, h)) : u > 1.15 ? (z === 0 ? mix(0x5a4030, 0x7a5c44, h) : mix(0xf2eadc, 0xdccfb8, h)) : z === 2 ? mix(0xf0e8d8, 0xdcd0bc, h) : u < 0.24 ? mix(0x8ab0c0, 0x6c94a4, h) : mix(0x5a4434, 0x40301f, h)),
    eye: { u: 2.6, deg: 64, r: 0.5, hex: 0x1c100a }, mouth: { hex: 0x4a3a2c, w: 0.18 },
    wing: { end: 6, tip: 7.5, prim: 0x3a2a20, low: -4, hex: (x, y, h) => (x < 0.5 && y > 0.2 && y < 0.8 && h > 0.5 ? mix(0x8cc0d4, 0x6aa8c0, h) : mix(0x5c4636, 0x3e2e22, h)) },
    tail: { w: 1.6, n: 3, spread: 7, round: 0.2, hex: (r, k) => (r > 0.92 ? 0xf0ece4 : (Math.round(r * 7) + k) % 2 ? 0x9a5a34 : 0x3a261c) },
    leg: { t: 2.7, r: 0.34, toe: 3.2, hind: 0.6, lean: 0.8, sit: 0.94, thigh: 1.3, hex: 0x8a8c78, claw: 0x2a2622, plume: (h) => mix(0xf0e8d8, 0xdcd0bc, h) },
    extra: ({ oval }) => ({ head: both((s) => [[2.76, 72, 0.9, 8], [2.6, 68, 1.4, 11], [2.42, 72, 1.6, 14], [2.24, 75, 1.4, 14]].map(([u, deg, ru, rd]) => oval({ u, deg, ru, rd, hex: 0x4a3426, side: s, n: 9 }))) }), // 目を通る褐色の帯
  },
  yatsugashira: {
    seg: [10, 8.8, 2.3, 3, 5.4], body: [5.5, 5.2], neck: [3.6, 2.7, 2.5], head: [2.7, 2.3], bill: [[0, 0.36, 0.34, 0.3], [0.4, 0.25, 0.23, 0.2], [0.8, 0.14, 0.14, 0.12], [1, 0.04, 0.04, 0.04]],
    pitch: [[-0.2, 4], [0.1, 8], [0.6, 20], [0.94, 42], [1.3, 66], [1.7, 60], [2.1, 18], [2.6, -6], [3.2, -16], [4, -44]],
    n: [3, 5], rings: { neck: 4, bill: 5 }, edges: [[[0, 70], [0.9, 78], [4, 90]]], cuts: [0.14, 0.5],
    color: (z, u, d, h) => (u > 3 ? mix(0x3a302c, 0x1e1a1a, h) : u > 0.92 ? mix(0xdc9e70, 0xc8865a, h) : z === 0 ? (u < 0.14 ? 0xf2f0ea : mix(0xcc9270, 0xb07a5a, h)) : u < 0.5 ? snow(h) : mix(0xdca07a, 0xcc9068, h)),
    eye: { u: 2.52, deg: 64, r: 0.2, hex: 0x120c0a },
    wing: { end: 3.6, tip: 4.4, prim: (k, j) => (j === 2 ? 0xf2f0ea : 0x1a1818), hex: (x, y) => (x < 0.14 ? 0xc48a68 : Math.floor(x * 9) % 2 ? 0xf2eee6 : 0x1c1a1a) },
    tail: { w: 0.95, n: 3, spread: 7, hex: (r) => (r > 0.5 && r < 0.72 ? 0xf4f2ee : 0x1a1819) },
    leg: { t: 2.3, r: 0.17, toe: 2, hind: 0.6, lean: 0.6, sit: 0.96, thigh: 0.75, hex: 0x6a645e, claw: 0x2a2624, plume: snow },
    extra: ({ plume, streaks }) => ({
      head: both((s) => [0, 1, 2, 3, 4, 5].map((i) => plume(2.74 - 0.09 * i, 5, s, { dir: [-0.12 - 0.27 * i, 1, 0], len: 3.4 + 0.5 * Math.sin((i / 5) * Math.PI) + 0.12 * i, w: 0.8, crest: true, hex: (j) => (j > 1 ? 0x1a1718 : j ? 0xe8b088 : 0xdc9a6a), prof: [0.4, 0.9, 1, 0.45] }))), // 扇のように開く冠羽
      trunk: both((q) => streaks({ n: 6, u: [0.3, 0.6], deg: [96, 130], len: 0.1, w: 0.16, hex: 0x4a3a32, side: q })),
    }),
  },
  raicho: {
    seg: [11, 17.5, 4.6, 4.2, 1.7], body: [12, 11.4], neck: [7.6, 5.6, 5], head: [4.7, 4], bill: [[0, 0.7, 0.55, 0.5], [0.5, 0.55, 0.4, 0.36], [1, 0.06, 0.06, 0.06]],
    pitch: [[-0.2, 0], [0.1, 4], [0.6, 18], [0.94, 42], [1.3, 72], [1.7, 66], [2.1, 20], [2.6, 0], [3, -8], [4, -40]],
    n: [4, 4], rings: { bill: 3 }, cuts: [0.72], edges: [[[0, 78], [0.7, 90], [4, 90]]],
    color: (z, u, d, h) => (u > 3 ? 0x1a1a1c : z && u < 0.72 ? snow(h) : h > 0.7 ? 0x9a8060 : h > 0.45 ? 0x7a644c : mix(0x54443a, 0x40342a, h * 2)),
    eye: { u: 2.54, deg: 62, r: 0.3, hex: 0x1a100a },
    wing: { end: 4.5, tip: 5.5, prim: 0xf2f4f4, hex: (x, y, h, k) => (y > 0.5 || x < 0.12 ? snow(h) : k ? mix(0x8a7258, 0x74604a, h) : mix(0x54443a, 0x40342a, h)) },
    tail: { w: 1.6, n: 3, spread: 8, hex: (r, k) => (r > 0.93 ? 0xe8e8e4 : k ? 0x1c1a1a : 0x5a4a3c) },
    leg: { t: 3.6, r: 0.4, toe: 3.2, hind: 0.35, fluff: true, sit: 0.94, thigh: 1.9, lean: 0.8, hex: 0xf4f4f2, claw: 0x2a2422, plume: snow },
    extra: ({ oval }) => ({ head: both((s) => [oval({ u: 2.58, deg: 36, ru: 0.72, rd: 9, hex: 0xd02a1e, side: s, n: 9, lift: 0.003 })]) }), // 目の上の赤い肉冠
  },
  kujaku: {
    seg: [130, 40, 30, 7, 4.8], body: [21, 19], neck: [12.5, 6.8, 5.8], head: [5.8, 4.9], bill: [[0, 1.05, 0.9, 0.85], [0.5, 0.8, 0.6, 0.55], [1, 0.1, 0.1, 0.1]],
    pitch: [[-0.2, 2], [0.1, 4], [0.6, 18], [0.92, 40], [1.1, 74], [1.4, 96], [1.8, 86], [2.04, 40], [2.4, 0], [3, -8], [4, -26]],
    n: [3, 3], rings: { neck: 6, bill: 3 }, edges: [[[0, 70], [0.9, 80], [4, 90]]],
    color: (z, u, d, h) => (u > 3 ? mix(0x9a9080, 0x7c7264, h) : u > 0.84 ? mix(0x1c50c0, h > 0.6 ? 0x2a78d8 : 0x143a94, h) : z ? mix(0x16302e, 0x0f2224, h) : h > 0.6 ? 0x8a7a34 : mix(0x2a8a5a, 0x1a6644, h)),
    eye: { u: 2.6, deg: 66, r: 0.4, hex: 0x1c100a },
    wing: { end: 9, tip: 11, prim: 0xa85e2c, low: -6, hex: (x, y, h, k) => (y > 0.84 && x > 0.4 ? 0xa85e2c : k ? mix(0x5a5244, 0x463f34, h) : mix(0xe4dac0, 0xccbf9f, h)) },
    tail: null,
    leg: { t: 13, ex: 5, r: 0.85, toe: 7.6, hind: 0.35, lean: 3, hex: 0x8c8278, claw: 0x3a342c, plume: (h) => mix(0x4a3c2c, 0x33291e, h) },
    extra: (ctx) => ({
      trunk: peacockTrain(ctx),
      head: [...both((s) => [ctx.oval({ u: 2.62, deg: 48, ru: 1, rd: 9, hex: 0xf2f2ee, side: s, n: 8 }), ctx.oval({ u: 2.56, deg: 92, ru: 1.1, rd: 12, hex: 0xf2f2ee, side: s, n: 8 })]), // 目の上下の白い肌
        ...both((s) => [0, 1, 2, 3].flatMap((i) => [ctx.plume(2.46 - 0.05 * i, 4 + 3 * i, s, { dir: [0.24 - 0.3 * i, 1, 0], len: 5, w: 0.6, crest: true, hex: (j) => (j > 1 ? 0x2a8ac0 : 0x5a6a60), prof: [0.2, 0.2, 0.4, 1] })]))], // 先に青い羽のつく冠羽
    }),
  },
  rurikongou: {
    seg: [44, 24, 5.6, 9, 6.4], body: [13.4, 12.6], neck: [10.4, 8.8, 8.2], head: [8.8, 7], bill: beak(3, 2.8, 1.6), pitch: parrot(38, 5),
    n: [3, 3, 3], rings: { neck: 3, head: 9, bill: 6 }, cuts: [2.44, 2.62],
    edges: [[[0, 74], [0.9, 78], [1.5, 70], [2.1, 54], [2.6, 46], [3, 44], [4, 70]], [[0, 120], [1.5, 116], [2.1, 112], [2.44, 122], [2.7, 124], [3, 118], [4, 120]]],
    color: (z, u, d, h) => {
      if (u > 3) return mix(0x1a1a1c, 0x32322f, h);
      const blue = mix(0x2494d0, 0x1a78b4, h);
      if (z === 0) return u > 2.62 ? mix(0x4aa84a, 0x34904a, h) : blue;
      if (u > 2.44) return z === 1 ? mix(0xf6f4ee, 0xe4e0d6, h) : mix(0x1a1c1a, 0x2c302c, h);
      return u < 0.14 ? blue : mix(0xf4b822, 0xe4a218, h);
    },
    eye: { u: 2.66, deg: 62, r: 0.46, hex: 0xf0e6a0, pupil: 0.45 },
    wing: { end: 11, tip: 17, prim: 0x1c5ca8, low: -8, hex: (x, y, h) => (y > 0.84 ? 0x1c62ac : mix(0x2898d4, 0x1a74b0, h)) },
    tail: { w: 1.7, n: 3, spread: 3.4, round: 0.55, hex: (r, k) => mix(0x2490cc, 0x1a62a8, 0.3 * k) },
    leg: { t: 3.2, r: 0.75, toe: 5.4, zygo: true, lean: 0.6, sit: 0.96, thigh: 2, hex: 0x4a484a, claw: 0x1c1a1c, plume: (h) => mix(0xf4b822, 0xe4a218, h) },
    extra: ({ line }) => ({ head: both((s) => [0, 1, 2].map((i) => line([[2.9 - 0.02 * i, 72 + 13 * i], [2.72, 74 + 13 * i], [2.54, 78 + 13 * i]], 0.2, { hex: 0x2a2c28, side: s, lift: 0.0013 }))) }), // 白い頬の、黒い細かな羽のすじ
  },
  okameinko: {
    seg: [16, 9.8, 2.2, 3.4, 1.8], body: [6, 5.6], neck: [4.4, 3.6, 3.4], head: [3.5, 3], bill: beak(0.85, 0.75, 0.5), pitch: parrot(40, 5),
    n: [5, 4], rings: { neck: 3, head: 7, bill: 4 }, cuts: [2.14], edges: [[[0, 80], [2, 90], [4, 90]]],
    color: (z, u, d, h) => (u > 3 ? mix(0x6a6a70, 0x4c4c52, h) : u > 2.14 ? mix(0xf4e05c, 0xe8cc40, h) : u > 1.6 ? mix(0xa8a68a, 0x8a8c84, h) : mix(0x7a828a, 0x626a72, h)),
    eye: { u: 2.62, deg: 60, r: 0.24, hex: 0x1c100c },
    wing: { end: 5, tip: 8, prim: 0x4a5058, hex: (x, y, h) => (y > 0.34 && y < 0.84 && x > 0.12 && x < 0.66 ? snow(h) : mix(0x70787f, 0x565d65, h)) },
    tail: { w: 0.8, n: 3, spread: 3.6, round: 0.5, hex: (r, k) => (k ? 0x5a6068 : 0x868d94) },
    leg: { t: 1.5, r: 0.24, toe: 2.2, zygo: true, lean: 0.3, sit: 0.96, thigh: 0.9, hex: 0x5a5658, claw: 0x2a2628 },
    extra: ({ plume, oval }) => ({ head: both((s) => [oval({ u: 2.44, deg: 96, ru: 0.56, rd: 18, hex: 0xe8703a, side: s, n: 11 }), ...[0, 1, 2].map((i) => plume(2.72 - 0.09 * i, 5 + 4 * i, s, { dir: [-0.85 - 0.16 * i, 1, 0], crest: true, len: 3.8 - 0.7 * i, w: 0.55, curl: 0.7, hex: (j) => (j > 1 ? 0xc8c070 : 0xf2dc50) }))]) }),
  },
  onioohashi: {
    seg: [16, 22, 5, 7.4, 19.6], body: [11.6, 10.8], neck: [8.8, 7.4, 7], head: [7.2, 6],
    bill: [[0, 3.1, 2.7, 1.75], [0.25, 3.1, 2.55, 1.6], [0.6, 2.7, 2.1, 1.25], [0.84, 2, 1.4, 0.85], [0.95, 1.1, 0.8, 0.45], [1, 0.12, 0.12, 0.1]],
    pitch: [[-0.2, 10], [0.1, 14], [0.5, 34], [0.95, 48], [1.4, 56], [1.8, 40], [2.2, 14], [2.6, 0], [3.4, -8], [3.8, -20], [4, -34]],
    n: [3, 4, 2], rings: { neck: 4, head: 8, bill: 7 }, cuts: [0.12, 0.78, 0.86, 3.05, 3.8],
    edges: [[[0, 78], [0.9, 78], [1.4, 60], [2, 54], [2.6, 58], [3, 60], [3.6, 60], [3.72, 66], [4, 100]], [[0, 140], [0.8, 140], [4, 140]]],
    color: (z, u, d, h) => {
      const black = mix(0x151618, 0x28292c, h);
      if (u > 3) return u < 3.05 ? 0x17181a : u > 3.8 && d < 104 ? 0x17181a : d < 34 ? mix(0xf6b42c, 0xf0a020, h) : z === 0 ? mix(0xf49a20, 0xe88414, h) : mix(0xf08420, 0xd86414, h);
      if (z === 0) return u < 0.12 ? snow(h) : black;
      return u > 0.86 ? mix(0xfaf8f0, 0xe8e2d0, h) : u > 0.78 ? 0xd8381e : u < 0.12 ? mix(0xd02a20, 0xb01e18, h) : black;
    },
    eye: { u: 2.62, deg: 58, r: 0.42, hex: 0x1c1418, ring: 0x2a7ad0, ringK: 1.75 }, mouth: { hex: 0x7a3408, w: 0.2, at: [[3.06, 100], [3.3, 98], [3.6, 98], [3.86, 102]] },
    wing: { end: 7, tip: 8, prim: 0x17181a, low: -4, hex: (x, y, h) => mix(0x16171a, 0x2a2b2e, h) },
    tail: { w: 1.8, n: 3, spread: 6, hex: () => 0x151618 },
    leg: { t: 5.4, r: 0.55, toe: 5, zygo: true, lean: 1.3, sit: 0.94, thigh: 1.9, hex: 0x6a8ca4, claw: 0x2a2c30, plume: (h) => mix(0x151618, 0x28292c, h) },
    extra: ({ oval }) => ({ head: both((s) => [oval({ u: 2.62, deg: 60, ru: 1.45, rd: 25, hex: 0xf09030, side: s, n: 12, lift: 0.0005 })]) }), // 目のまわりの橙色の肌
  },
  kibatan: {
    seg: [19, 20.5, 5, 8, 5], body: [13, 12.2], neck: [10, 8.4, 7.8], head: [8.2, 7], bill: beak(2.2, 2, 1.25), pitch: parrot(42, 16),
    n: [8], rings: { neck: 3, head: 7, bill: 5 }, color: (z, u, d, h) => (u > 3 ? mix(0x1c1c1e, 0x343438, h) : u > 2.2 && u < 2.6 && d > 74 && d < 110 ? mix(0xf6f0c4, 0xf0e8a8, h) : snow(h)),
    eye: { u: 2.64, deg: 60, r: 0.44, hex: 0x1a100c, ring: 0xdfe6ea, ringK: 1.45 },
    wing: { end: 8, tip: 12, prim: 0xf2f4f2, hex: (x, y, h) => snow(h * (0.6 + 0.8 * y)) },
    tail: { w: 2.2, n: 3, spread: 6, hex: () => 0xf2f3ee },
    leg: { t: 3, r: 0.62, toe: 4.8, zygo: true, lean: 0.6, sit: 0.96, thigh: 1.9, hex: 0x4a484c, claw: 0x1c1a1c, plume: snow },
    extra: ({ plume }) => ({ head: both((s) => [0, 1, 2, 3, 4].map((i) => plume(2.74 - 0.09 * i, 5 + 3 * i, s, { dir: [-0.85 - 0.14 * i, 1, 0], crest: true, len: 8.6 - 1.1 * i, w: 1.15, curl: 2, hex: (j) => (j ? 0xf4d62c : 0xf6e67a), prof: [0.5, 0.9, 1, 0.35] }))) }), // 前へ反る黄色い冠羽
  },
  sekiseiinko: {
    seg: [9.6, 5.8, 1.2, 2.2, 1.1], body: [4.2, 3.9], neck: [3.2, 2.75, 2.65], head: [2.65, 2.45], bill: beak(0.55, 0.5, 0.36), pitch: parrot(46, 9),
    n: [4, 5], rings: { neck: 3, head: 7, bill: 4 }, cuts: [1.26, 2.86],
    edges: [[[0, 74], [0.9, 80], [1.6, 84], [2.1, 80], [2.5, 50], [2.7, 30], [2.8, 0], [4, 0]]],
    color: (z, u, d, h) => (u > 3 ? mix(0xb4b48c, 0x96986e, h) : u > 2.86 && d < 70 ? 0x2c5ad0 : z === 0 ? (u < 0.24 ? mix(0x54c04a, 0x3ca838, h) : mix(0xf0de48, 0xdcc838, h)) : u > 1.26 ? mix(0xf6e24c, 0xe8d038, h) : mix(0x58c24c, 0x3ea63a, h)),
    eye: { u: 2.66, deg: 60, r: 0.18, hex: 0xf4f4f0, pupil: 0.66 },
    wing: { end: 2.4, tip: 4.4, prim: 0x3a4a38, hex: (x, y, h, k) => (k ? mix(0xf0e04c, 0xd4d444, h) : mix(0x2a2c20, 0x3c3e2e, h)) },
    tail: { w: 0.42, n: 3, spread: 3.6, round: 0.55, hex: (r, k) => (k ? (r < 0.5 ? 0xe8d83c : 0x2c9a7a) : 0x1c3c9c) },
    leg: { t: 1.25, r: 0.15, toe: 1.6, zygo: true, lean: 0.25, sit: 0.96, thigh: 0.55, hex: 0x8a9cb0, claw: 0x3a3a40, plume: (h) => mix(0x58c24c, 0x3ea63a, h) },
    extra: ({ dots, bars, oval }) => ({ head: both((s) => [
      ...bars({ n: 7, u: [1.5, 2.5], deg: [6, 40], w: 0.13, hex: 0x26281e, side: s }), ...bars({ n: 6, u: [1.4, 2.3], deg: [44, 76], w: 0.13, hex: 0x26281e, side: s }), // 後頭の細かな波模様
      ...dots({ n: 2, u: [2.2, 2.5], deg: [128, 172], r: 0.14, rd: 7, hex: 0x1a1c24, side: s }), oval({ u: 2.5, deg: 112, ru: 0.24, rd: 11, hex: 0x5a50c0, side: s, n: 7 }),
    ]) }),
  },
};
