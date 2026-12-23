import { mix } from '../creatureKit.js';
import { both } from '../creatureZone.js';
import { beside, feather } from '../creatureBirdKit.js';
import { duck, snow, spear } from './birds86kit.js';

/**
 * 第86弾の海鳥・カモ・干潟の鳥8種（参照なし型）。長さは cm。数値と出典は docs/model/batches/86.md。
 * 体つきの違い：ウミガラスは垂直に近く立つ／ケイマフリは半ば起きて首が細い／インカアジサシは水平で翼が長い／ペリカンは首をS字にたたみ、のど袋を下げる／
 * ツクシガモは首が長く脚が高い／シノリガモは首が短く尾を上げる／ミヤコドリはずんぐり水平／ソリハシセイタカシギは細い首と長い脚
 */
export const SEA86 = {
  umigarasu: {
    seg: [4.8, 22, 5, 6.2, 4.8], body: [10.4, 9.8], neck: [6.8, 5.1, 4.8], head: [5, 4.2], bill: [[0, 0.92, 0.8, 0.5], [0.35, 0.72, 0.62, 0.36], [0.75, 0.38, 0.34, 0.2], [1, 0.05, 0.05, 0.05]], plump: 0.58,
    pitch: [[-0.2, 40], [0.1, 52], [0.6, 68], [1, 76], [1.4, 86], [1.75, 74], [2.05, 34], [2.35, 6], [3, 2], [4, -4]],
    n: [5, 4], rings: { body: 7, neck: 3, head: 6, bill: 3 }, edges: [[[0, 84], [0.4, 92], [0.8, 90], [1, 98], [1.18, 122], [1.36, 158], [1.46, 180], [4, 180]]], cuts: [1.46],
    color: (z, u, d, h) => (u > 3 ? mix(0x1c1a1a, 0x32302e, h) : z ? snow(h) : u > 1.1 ? mix(0x3a2a22, 0x2a1e1a, h) : mix(0x322825, 0x241d1c, h)),
    eye: { u: 2.62, deg: 66, r: 0.34, hex: 0x120c0a }, mouth: { hex: 0x5a544e, w: 0.13 },
    wing: { end: 1.6, tip: 5, n: 3, rows: 5, low: -12, prim: 0x221c1a, hex: (x, y, h) => (y > 0.8 && x > 0.42 && x < 0.9 ? 0xf0f0ee : mix(0x362a26, 0x241c1a, h)) },
    tail: { w: 0.9, n: 2, spread: 12, hex: () => 0x221c1a },
    leg: { t: 3.8, r: 0.5, toe: 4.9, hex: 0x3c3a36, web: 0x2c2a28, claw: 0x121010, hind: 0, hip: 0.3, x: 1.6, plume: snow },
    extra: ({ line, streaks }) => ({
      head: both((s) => [line([[2.52, 70], [2.38, 76], [2.22, 84], [2.08, 92]], 0.15, { hex: 0x120c0a, side: s, lift: 0.0013 })]), // 目の後ろの細い溝
      trunk: both((q) => streaks({ n: 5, u: [0.16, 0.5], deg: [98, 118], len: 0.09, w: 0.24, hex: 0x4a3a32, side: q })), // 脇の暗いすじ
    }),
  },
  keimafuri: {
    seg: [5.4, 18.6, 5, 5.4, 4.2], body: [9.6, 9.2], neck: [6, 4.3, 4], head: [4.5, 3.8], bill: [[0, 0.78, 0.68, 0.46], [0.35, 0.62, 0.54, 0.34], [0.75, 0.34, 0.3, 0.2], [1, 0.05, 0.05, 0.05]], plump: 0.58,
    pitch: [[-0.2, 16], [0.1, 24], [0.6, 40], [1, 58], [1.35, 82], [1.7, 78], [2, 40], [2.3, 6], [4, -8]],
    n: [9], rings: { body: 7, neck: 4, head: 6, bill: 3 },
    color: (z, u, d, h) => (u > 3 ? mix(0x17171a, 0x2c2c2e, h) : d > 120 ? mix(0x34302f, 0x282424, h) : mix(0x242124, 0x161416, h)),
    eye: { u: 2.62, deg: 66, r: 0.33, hex: 0x1c0e0c }, mouth: { hex: 0x4a3a38, w: 0.12 },
    wing: { end: 1.5, tip: 4.6, n: 3, rows: 5, low: -10, prim: 0x1a1718, hex: (x, y, h) => mix(0x2a2628, 0x171416, h) },
    tail: { w: 0.95, n: 2, spread: 12, hex: () => 0x1a1718 },
    leg: { t: 3.6, r: 0.5, toe: 5, hex: 0xe0301e, web: 0xc8241a, claw: 0x1c1414, hind: 0, hip: 0.36, x: 1.4 },
    extra: ({ oval }) => ({ head: both((s) => [ // 目のまわりから後ろへとがる白
      oval({ u: 2.62, deg: 66, ru: 0.86, rd: 25, hex: 0xf4f4f0, side: s, n: 12, lift: 0.0005 }),
      oval({ u: 2.38, deg: 76, ru: 0.95, rd: 12, hex: 0xf4f4f0, side: s, n: 9, lift: 0.0008 }),
      oval({ u: 2.2, deg: 82, ru: 0.6, rd: 5, hex: 0xf4f4f0, side: s, n: 7, lift: 0.001 }),
      oval({ u: 2.96, deg: 60, ru: 0.22, rd: 24, hex: 0xe4e2de, side: s, n: 7, lift: 0.001 }), // くちばしの付け根
    ]) }),
  },
  inkaajisashi: {
    seg: [12.5, 14.4, 3.4, 5, 4.9], body: [7, 6.7], neck: [5.2, 4.2, 4], head: [4.5, 3.9], bill: [[0, 0.75, 0.68, 0.52], [0.4, 0.6, 0.5, 0.36], [0.8, 0.32, 0.24, 0.18], [1, 0.05, 0.05, 0.05]],
    pitch: [[-0.2, 2], [0.1, 5], [0.6, 18], [0.95, 36], [1.35, 62], [1.75, 54], [2.1, 16], [2.5, 0], [4, -12]],
    n: [4, 4], rings: { body: 6, neck: 3, head: 6, bill: 4 }, cuts: [3.12], edges: [[[0, 78], [2, 80], [2.4, 58], [3, 60], [4, 80]]],
    color: (z, u, d, h) => (u > 3 ? mix(0xd42a22, 0xb01c18, h) : u > 2.1 && !z ? mix(0x3a4048, 0x2c3138, h) : z ? mix(0x76808a, 0x646c76, h) : mix(0x5c656f, 0x4a525c, h)),
    eye: { u: 2.62, deg: 64, r: 0.31, hex: 0x3a1c14 },
    wing: { end: 3.6, tip: 10.5, n: 3, rows: 5, w: 0.09, prim: (k) => mix(0x24282e, 0x3a4048, 0.3 * k), hex: (x, y, h) => (y > 0.78 && x > 0.35 ? 0xf2f4f4 : mix(0x58616b, 0x464e58, h)) },
    tail: { len: 9.5, w: 0.75, n: 3, spread: 5, round: -0.4, hex: () => 0x30363e },
    leg: { t: 2.3, ex: 0.2, r: 0.28, toe: 3, hex: 0xa82420, web: 0x8a1c1a, sit: 0.95 },
    extra: ({ line, oval, plume }) => ({ head: both((s) => [
      line([[2.96, 100], [2.8, 97], [2.62, 96], [2.44, 95], [2.3, 92]], [0.2, 0.3, 0.42, 0.5, 0.42], { hex: 0xf8f8f6, side: s, lift: 0.0018 }), // くちばしの付け根から、目の下を通る白いすじ
      ...[[98, 4.6, -0.5, 1.7], [90, 4.4, 0.3, 1.9], [82, 3.6, 1, 1.6]].map(([deg, len, up, curl]) => plume(2.34, deg, s, { dir: [-1, 0.42, -0.42 + 0.2 * up], len, w: 0.26, curl, hex: 0xfafaf8, prof: [0.9, 1, 0.8, 0.3] })), // 後ろで離れて巻く、ひげのような羽
      oval({ u: 3.02, deg: 112, ru: 0.5, rd: 20, hex: 0xf0c42c, side: s, n: 8, lift: 0.0014 }), // 口もとの黄色い皮膚
    ]) }),
  },
  kasshokupelican: {
    seg: [14, 37, 27, 11, 31], body: [21, 20], neck: [11.5, 6.4, 6], head: [7.4, 5.8], plump: 0.56,
    bill: [[0, 2, 5.4, 2.3], [0.16, 1.6, 9.2, 3], [0.34, 1.35, 10, 3], [0.56, 1.1, 6.6, 2.3], [0.78, 0.9, 2.4, 1.5], [0.94, 0.8, 0.9, 1], [1, 0.3, 0.9, 0.3]],
    pitch: [[-0.2, 12], [0.1, 16], [0.6, 28], [0.92, 50], [1.1, 92], [1.3, 116], [1.55, 104], [1.8, 80], [2, 40], [2.25, 0], [2.6, -14], [3, -20], [4, -22]],
    n: [4, 4], rings: { body: 6, neck: 6, head: 5, bill: 7 }, cuts: [2.14], edges: [[[0, 70], [0.9, 70], [1.2, 74], [1.9, 96], [2.2, 100], [2.8, 84], [3, 74], [4, 88]]],
    color: (z, u, d, h) => {
      if (u > 3) return z ? mix(0x4c5240, 0x363c30, h) : u > 3.86 ? mix(0xd0a060, 0xb8864a, h) : mix(0xb8ac9a, 0x9a8e80, h);
      if (u > 2.14) return z && u > 2.86 ? mix(0x565a48, 0x44483a, h) : !z && u > 2.35 && d < 48 ? mix(0xf0dc8c, 0xe8cc70, h) : snow(h);
      if (u > 1.02) return z && u > 1.8 ? snow(h) : mix(0x5a2e22, 0x40201a, h);
      return z ? mix(0x4c4038, 0x3a302a, h) : h > 0.55 ? 0xa09a92 : mix(0x72685e, 0x5c534b, h);
    },
    eye: { u: 2.68, deg: 60, r: 0.55, hex: 0xe8e2c8, pupil: 0.5, ring: 0xb8848c, ringK: 1.7 }, mouth: { hex: 0x5a5248, w: 0.3, at: [[2.9, 78], [3.2, 78], [3.5, 80], [3.8, 88], [3.95, 96]] },
    wing: { end: 9, tip: 12, n: 3, rows: 5, prim: 0x2c2624, hex: (x, y, h, k) => (y > 0.78 ? mix(0x3c342e, 0x2c2624, h) : k ? mix(0xa8a098, 0x8e867e, h) : mix(0x6c6259, 0x544b44, h)) },
    tail: { w: 2.4, n: 2, spread: 12, hex: () => 0x5c544c },
    leg: { t: 8, r: 1.2, toe: 11, hex: 0x26262a, web: 0x303034, claw: 0x121214, four: true, hip: 0.44, plume: (h) => mix(0x4c4038, 0x3a302a, h) },
  },
  tsukushigamo: {
    seg: [9.6, 28, 9.6, 8, 5.4], body: [13, 12.4], neck: [6.8, 4.6, 4.4], head: [5.5, 4.5],
    bill: [[0, 1.7, 1.1, 0.95], [0.14, 2.9, 1, 1], [0.32, 1.15, 0.8, 0.9], [0.62, 0.6, 0.62, 1.05], [0.9, 0.5, 0.45, 1], [1, 0.14, 0.16, 0.5]], // 雄の付け根のこぶ
    pitch: [[-0.2, 6], [0.1, 9], [0.6, 15], [0.92, 36], [1.15, 78], [1.5, 92], [1.82, 70], [2.05, 26], [2.3, 0], [3, -18], [3.4, -12], [4, 2]],
    n: [2, 3, 3], rings: { body: 7, neck: 4, head: 6, bill: 4 }, cuts: [0.58, 0.93, 1.34, 0.08],
    edges: [[[0, 44], [0.9, 40], [4, 50]], [[0, 140], [0.3, 152], [0.9, 150], [1.2, 120], [4, 110]]],
    color: (z, u, d, h) => {
      if (u > 3) return u > 3.93 ? 0x8a2420 : mix(0xe0302a, 0xc42420, h);
      if (u > 1.34) return mix(0x14302a, h > 0.6 ? 0x1e4c3c : 0x0e201e, h);
      if (u > 0.93) return snow(h);
      if (u > 0.58) return z === 2 && u < 0.76 ? 0x201c1a : mix(0xb0592a, 0x92441e, h);
      return z === 2 ? (u < 0.08 ? mix(0xc88a5a, 0xb07448, h) : mix(0x24201e, 0x1a1716, h)) : snow(h);
    },
    eye: { u: 2.58, deg: 62, r: 0.37, hex: 0x1c100c },
    wing: { end: 5, tip: 7.5, n: 3, rows: 5, prim: 0x18181a, low: -8, hex: (x, y, h) => (y < 0.2 && x < 0.86 ? mix(0x1a1a1c, 0x2c2c2e, h) : x > 0.62 && y < 0.42 ? mix(0xb0592a, 0x92441e, h) : x > 0.45 && y > 0.6 ? mix(0x1c4a3a, 0x16362e, h) : snow(h)) },
    tail: { w: 1.6, n: 2, spread: 13, round: 0.2, hex: (r) => (r > 0.86 ? 0x1c1c1e : 0xf4f4f2) },
    leg: { t: 5.4, r: 0.52, toe: 5.6, hex: 0xe88c92, web: 0xd87a82, hip: 0.48, lean: 1.6, sit: 1.1, plume: snow },
  },
  shinorigamo: {
    seg: [8.6, 19.5, 5.3, 6.6, 2.9], body: [10.6, 10.2], neck: [6.8, 5.5, 5.2], head: [5.9, 4.7], bill: duck(2, 0.74),
    pitch: [[-0.2, 17], [0.1, 13], [0.5, 12], [0.9, 28], [1.2, 56], [1.6, 68], [1.92, 44], [2.2, 10], [3, -12], [4, -22]],
    n: [2, 3, 3], rings: { body: 8, neck: 4, head: 7, bill: 3 }, cuts: [0.1, 0.66, 0.78, 1.12, 1.3],
    edges: [[[0, 50], [0.9, 50], [1.5, 34], [2, 24], [3, 20], [4, 60]], [[0, 96], [0.3, 88], [0.68, 90], [1, 100], [4, 110]]],
    color: (z, u, d, h) => {
      if (u > 3) return u > 3.86 ? 0xc8ccc8 : mix(0x74869a, 0x5c6c80, h);
      if (u > 1.95 && z === 0) return mix(0x1a1c24, 0x101218, h); // 頭頂の黒
      if (u < 0.1) return mix(0x1c2028, 0x141820, h);
      if (z === 2 && u < 0.68) return mix(0x9c4a2e, 0x7e3820, h); // 栗色の脇
      return u < 0.68 && z === 0 ? mix(0x2c3a50, 0x202a3c, h) : mix(0x3f5676, 0x31445f, h);
    },
    eye: { u: 2.55, deg: 58, r: 0.32, hex: 0x2a120c }, mouth: { hex: 0x3a4654, w: 0.1 },
    wing: { end: 3.6, tip: 4.6, n: 3, rows: 5, low: -30, prim: 0x2a2624, hex: (x, y, h) => (x > 0.52 && y < 0.42 ? (y < 0.2 ? 0xf4f6f6 : mix(0x2c3a50, 0x202a3c, h)) : y > 0.78 && x > 0.4 ? mix(0x2a3a8a, 0x1e2c64, h) : mix(0x3a4a62, 0x2a3850, h)) },
    tail: { w: 1.1, n: 2, spread: 10, round: 0.4, hex: () => 0x1a1c22 },
    leg: { t: 3.7, r: 0.4, toe: 5, hex: 0x7a8490, web: 0x5a626c, hip: 0.46, lean: 1.3, plume: (h) => mix(0x9c4a2e, 0x7e3820, h) },
    extra: ({ line, oval }) => {
      const band = (u, d0, d1, w, s, lift = 0) => [[w + 0.5, 0x12141a, 0.0042], [w, 0xf6f8f8, 0.0062]].map(([k, hex, l]) => line([0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1].map((t) => [u + 0.05 * Math.sin(t * Math.PI), d0 + (d1 - d0) * t]), k, { hex, side: s, lift: l + lift }));
      return {
        head: both((s) => [
          line([[2.62, 26], [2.78, 40], [2.86, 60], [2.88, 84], [2.86, 112]], [0.5, 0.95, 1.4, 1.5, 0.7], { hex: 0xf6f8f8, side: s, lift: 0.0014 }), // 目の前の三日月形の白
          line([[2.5, 26], [2.34, 34], [2.16, 42]], [0.35, 0.5, 0.3], { hex: 0x9c4a2e, side: s, lift: 0.0014 }), // 冠の縁の栗色
          oval({ u: 2.32, deg: 74, ru: 0.52, rd: 13, hex: 0xf6f8f8, side: s, n: 9, lift: 0.0014 }), // 耳の丸い白
          line([[2.08, 82], [1.9, 90], [1.7, 96], [1.52, 98]], [0.3, 0.6, 0.62, 0.3], { hex: 0xf6f8f8, side: s, lift: 0.0014 }), // 首の脇の縦の白
          ...band(1.2, 22, 170, 0.62, s), // 白い首輪（黒でふちどる）
        ]),
        trunk: both((q) => [...band(0.76, 58, 128, 1, q), line([[0.62, 26], [0.4, 28], [0.18, 24]], [0.4, 1.1, 0.4], { hex: 0xf6f8f8, side: q, lift: 0.002 })]), // 胸の脇の白い帯、肩羽の白
      };
    },
  },
  miyakodori: {
    seg: [10, 17.4, 4.4, 5, 8], body: [9.4, 9], neck: [6.4, 4.7, 4.5], head: [4.7, 4], bill: [[0, 0.68, 0.6, 0.48], [0.35, 0.56, 0.5, 0.36], [0.8, 0.46, 0.42, 0.2], [0.96, 0.32, 0.3, 0.12], [1, 0.12, 0.12, 0.05]],
    pitch: [[-0.2, -3], [0.1, 0], [0.6, 8], [0.94, 32], [1.35, 62], [1.75, 54], [2.1, 14], [2.5, -4], [4, -14]],
    n: [4, 4], rings: { body: 7, neck: 3, head: 6, bill: 4 }, cuts: [0.9, 0.16], edges: [[[0, 74], [0.72, 76], [0.86, 90], [4, 90]]],
    color: (z, u, d, h) => (u > 3 ? (u > 3.72 ? mix(0xe89a4a, 0xd07c34, h) : mix(0xec4a22, 0xd43a18, h)) : u > 0.84 ? mix(0x17171b, 0x29292e, h) : z || u < 0.2 ? snow(h) : mix(0x17171b, 0x29292e, h)),
    eye: { u: 2.6, deg: 64, r: 0.3, hex: 0xd01e18, pupil: 0.5, ring: 0xf08a2a, ringK: 1.5 }, mouth: { hex: 0xa82a10, w: 0.12 },
    wing: { end: 4.4, tip: 7.4, n: 3, rows: 5, prim: 0x17171a, hex: (x, y, h) => (y > 0.78 && x > 0.12 && x < 0.72 ? snow(h) : mix(0x1a1a1e, 0x2c2c30, h)) },
    tail: { w: 1.3, n: 2, spread: 10, hex: (r) => (r > 0.6 ? 0x18181a : 0xf4f4f2) },
    leg: { t: 5.2, ex: 0.8, r: 0.46, toe: 3.7, hind: 0, lean: 0.2, hex: 0xe89a94, bare: 0xecaaa4, claw: 0x2a1c1a, plume: snow },
  },
  sorihashi: {
    seg: [8.4, 15.4, 8.4, 4, 8.4], body: [7.6, 7.1], neck: [4.4, 2.8, 2.6], head: [3.3, 2.7], bill: [[0, 0.34, 0.3, 0.3], [0.4, 0.2, 0.18, 0.2], [0.8, 0.1, 0.1, 0.12], [1, 0.03, 0.03, 0.03]],
    pitch: [[-0.2, 0], [0.1, 4], [0.6, 14], [0.92, 40], [1.15, 84], [1.45, 98], [1.75, 76], [2, 34], [2.3, 0], [3, -16], [3.35, -9], [3.65, 14], [4, 46]],
    n: [3, 4], rings: { body: 6, neck: 5, head: 6, bill: 6 }, edges: [[[0, 40], [0.95, 30], [1.15, 34], [1.6, 46], [2, 56], [2.4, 68], [2.8, 74], [3, 90], [4, 90]]], cuts: [1.2],
    color: (z, u, d, h) => (u > 3 ? mix(0x141416, 0x2a2a2c, h) : z === 0 && u > 1.2 ? mix(0x151518, 0x28282c, h) : snow(h)),
    eye: { u: 2.6, deg: 80, r: 0.24, hex: 0x5a1a12, ring: 0xf0f0ee, ringK: 1.35 },
    wing: { end: 5, tip: 9, n: 3, rows: 6, prim: 0x151518, hex: (x, y, h) => ((y < 0.2 && x < 0.84) || (y > 0.48 && y < 0.7 && x > 0.12 && x < 0.86) ? mix(0x151518, 0x2a2a2e, h) : snow(h)) },
    tail: { w: 1, n: 2, spread: 9, hex: () => 0xe8eaea },
    leg: { t: 8.8, ex: 5.4, r: 0.32, toe: 4, hind: 0.16, lobe: 0.55, lean: 1.8, hex: 0x8ca6ba, claw: 0x2c3238, plume: snow },
    extra: ({ frame, K }) => ({ trunk: both((q) => [feather([[10, 2.9, 1.7], [2, 3.2, 1.8], [-4, 2, 1.4]].map(([s, u, z]) => beside(frame, s * K, u * K, z * K, q)), 0.5 * K, frame(0).b, () => 0x17171a, [0.6, 1, 0.3])]) }), // 肩羽の黒い線
  },
};
