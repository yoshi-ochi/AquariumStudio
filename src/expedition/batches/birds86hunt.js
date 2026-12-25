import { mix } from '../creatureKit.js';
import { both } from '../creatureZone.js';
import { FACE, foot, hook, owl, perch, snow } from './birds86kit.js';

/**
 * 第86弾の猛禽・フクロウ・カワセミ6種（参照なし型）。長さは cm。数値と出典は docs/model/batches/86.md。
 * 体つきの違い：ハクトウワシは前へかがむ大きな体／ワシミミズクは太い体と耳羽／オオコノハズクは細く直立／アナホリフクロウは丸い頭と長い脚／
 * アカショウビンは大きなくちばしと短い尾／ヤマセミは逆立つ冠羽と長い尾
 */
const tawny = (h) => (h > 0.7 ? 0x3e2c1e : mix(0xb88a54, 0x8c6438, h));
const ashy = (h) => (h > 0.82 ? 0x75716e : mix(0xaaa6a2, 0x8a8682, h));
const earth = (h) => mix(0x94765a, 0x745a42, h);
/** 白黒の鹿の子：升目ごとに互い違い */
const pied = (a, b) => ((((a + b) % 2) + 2) % 2 ? 0xf0f2f2 : 0x24282e);

export const HUNT86 = {
  hakutouwashi: {
    seg: [26, 36, 10.5, 10.6, 7], body: [22, 20.5], neck: [16, 11.6, 10], head: [9.4, 7.8], bill: hook(2.5, 2.1, 1.5), pitch: [[-0.2, 16], [0.1, 20], [0.5, 36], [0.95, 50], [1.4, 66], [1.8, 50], [2.15, 14], [2.6, -2], [3, -10], [3.5, -44], [4, -98]],
    n: [8], rings: { body: 6, neck: 4, head: 6, bill: 5 }, cuts: [0.14, 1.12, 2.9],
    color: (z, u, d, h) => (u > 3 ? mix(0xf6bc20, 0xe2a214, h) : u > 2.9 && d > 60 ? mix(0xf0b828, 0xdca01c, h) : u > 1.12 || u < 0.14 ? snow(h) : h > 0.82 ? 0x5c4636 : mix(0x3c2a20, 0x281c16, h)),
    eye: { u: 2.62, deg: 62, r: 0.66, hex: 0xf2cc3c, pupil: 0.42 }, mouth: { hex: 0xa8700c, w: 0.26, at: [[2.78, 104], [2.98, 104], [3.2, 106], [3.5, 112]] },
    wing: { end: 14, tip: 21, n: 3, rows: 5, prim: 0x1c1612, hex: (x, y, h, k) => (h > 0.86 ? 0x6a5240 : k ? mix(0x46332a, 0x34261e, h) : mix(0x32241c, 0x221914, h)) },
    tail: { w: 3.8, n: 2, spread: 9, round: 0.12, hex: () => 0xf4f5f4 },
    leg: { t: 9, r: 1.15, toe: 8, hind: 0.75, talon: 0.42, sit: 0.86, thigh: 5, lean: 1.5, hex: 0xf2ba20, claw: 0x17150f, plume: (h) => mix(0x3c2a20, 0x281c16, h) },
    extra: ({ line, plume }) => ({ head: both((s) => [
      line([[2.84, 44], [2.66, 40], [2.48, 46]], 0.55, { hex: 0xc8ccca, side: s, lift: 0.003 }), // 張り出した眉
      ...[[1.2, 30], [1.16, 70], [1.18, 108], [1.12, 142]].map(([u, deg]) => plume(u, deg, s, { dir: [-1, deg > 140 ? -0.12 : 0.12, 0], len: 5, w: 1.7, hex: 0xeef0ef, prof: [1, 0.9, 0.6, 0.08], lift: 0.001 })), // 首の白と茶の境の、とがった羽
    ]) }),
  },
  washimimizuku: {
    seg: [22, 29.6, 6.4, 10.6, 3.2], body: [23, 22], neck: [18, 15.4, 14], head: [13.4, 13.8], bill: hook(1.15, 1, 0.8), headKeys: FACE, pitch: owl(64, 46),
    n: [4, 5], rings: { body: 7, neck: 2, head: 8, bill: 3 }, cuts: [2.72, 2.8, 2.95], edges: [[[0, 74], [0.9, 84], [1.6, 90], [2.3, 100], [4, 100]]],
    color: (z, u, d, h) => (u > 3 ? mix(0x1c1c1e, 0x34343a, h) : u > 2.8 ? (d > 132 ? snow(h) : mix(0xc8a878, 0xa88a60, h)) : u > 2.72 ? 0x33261c : z ? (u > 1.7 && d > 140 ? snow(h) : mix(0xd8b480, 0xbc945e, h)) : tawny(h)),
    eye: { flat: true, u: 2.92, deg: 64, r: 1.22, hex: 0xf0801c, pupil: 0.5, ring: 0x1c1612 },
    wing: { end: 13, tip: 17, n: 3, rows: 6, prim: (k, j) => (j % 2 ? 0x3e2c1e : 0xa87c4a), hex: (x, y, h, k) => (h > 0.62 || (y > 0.7 && Math.floor(x * 9) % 2) ? mix(0x6a4e34, 0x4a3624, (h * 7) % 1) : k ? mix(0xb08856, 0x94703f, h) : mix(0x9c7444, 0x7c5a34, h)) },
    tail: { w: 3.6, n: 2, spread: 8, hex: (r, k) => ((Math.round(r * 9) + k) % 2 ? 0x4a3624 : 0xb08a58) },
    leg: { t: 7.6, r: 1.1, toe: 6, hind: 0.6, talon: 0.42, fluff: true, sit: 0.8, thigh: 4.4, lean: 1, hex: 0xc8a272, claw: 0x17171a, plume: (h) => mix(0xd8b480, 0xbc945e, h) },
    extra: ({ streaks, plume }) => ({
      trunk: both((q) => [...streaks({ n: 11, u: [0.72, 1.14], deg: [104, 174], len: 0.13, w: 1.1, hex: 0x2c2018, side: q }), ...streaks({ n: 12, u: [0.18, 0.66], deg: [108, 174], len: 0.09, w: 0.45, hex: 0x4a3524, side: q })]),
      head: both((s) => [[2.68, 40, 8, 1.6, -0.25], [2.66, 44, 7.6, 1.7, -0.32]].map(([u, deg, len, w, f]) => plume(u, deg, s, { dir: [f, 0.55, 0.7], crest: f > -0.3, len, w, curl: 0.6, hex: (j) => (j ? 0x2a1e16 : 0x7a5836), prof: [0.8, 1, 0.75, 0.12] }))), // 耳のような羽角
    }),
  },
  okonohazuku: {
    seg: [7, 9.2, 2.2, 4.3, 1.3], body: [7.4, 7], neck: [6, 5.4, 5.3], head: [5.7, 6.1], bill: hook(0.5, 0.46, 0.36), headKeys: FACE, pitch: owl(62, 46), plump: 0.52,
    n: [4, 4], rings: { body: 7, neck: 2, head: 8, bill: 3 }, cuts: [2.64, 2.78, 2.95], edges: [[[0, 78], [0.9, 88], [2.3, 100], [4, 100]]],
    color: (z, u, d, h) => (u > 3 ? mix(0xb8bab0, 0x989a90, h) : u > 2.78 ? mix(0xfafaf8, 0xe6e8e8, h) : u > 2.64 ? 0x121214 : z ? mix(0xdcdad6, 0xc0beba, h) : ashy(h)),
    eye: { flat: true, u: 2.92, deg: 63, r: 0.66, hex: 0xf08a1c, pupil: 0.48, ring: 0x17171a },
    wing: { end: 3.6, tip: 4.8, n: 3, rows: 5, prim: (k, j) => (j % 2 ? 0x55514e : 0xa8a4a0), hex: (x, y, h) => (y < 0.2 && x > 0.1 && x < 0.7 ? snow(h) : h > 0.78 ? 0x6c6866 : ashy(h)) },
    tail: { len: 7.4, w: 1.2, n: 2, spread: 7, hex: (r, k) => ((Math.round(r * 8) + k) % 2 ? 0x605c58 : 0xa8a4a0) },
    leg: { t: 3, r: 0.36, toe: 2.1, hind: 0.6, talon: 0.36, fluff: true, sit: 0.88, thigh: 1.3, lean: 0.4, hex: 0xd8d6d2, claw: 0x2a2626, plume: (h) => mix(0xdcdad6, 0xc0beba, h) },
    extra: ({ streaks, plume }) => ({
      trunk: both((q) => streaks({ n: 14, u: [0.24, 1.1], deg: [102, 174], len: 0.14, w: 0.17, hex: 0x1c1a1a, side: q })),
      head: both((s) => [
        ...[[2.66, 42, 3.5, 0.72, -0.1], [2.64, 46, 3.3, 0.74, -0.22]].map(([u, deg, len, w, f]) => plume(u, deg, s, { dir: [f, 0.62, 0.75], crest: f > -0.2, len, w, curl: 0.2, hex: (j) => (j > 1 ? 0x17171a : j ? 0x55514e : 0x9a9692), prof: [0.8, 1, 0.75, 0.12] })), // 耳羽
        ...streaks({ n: 4, u: [2.1, 2.5], deg: [8, 60], len: 0.12, w: 0.18, hex: 0x1c1a1a, side: s }),
      ]),
    }),
  },
  anahorifukurou: {
    seg: [6, 9.4, 2.4, 4, 1.4], body: [7.6, 7.2], neck: [5.6, 4.7, 4.5], head: [5, 5.3], bill: hook(0.55, 0.5, 0.4), headKeys: FACE, pitch: owl(60, 34),
    n: [4, 5], rings: { body: 7, neck: 2, head: 8, bill: 3 }, cuts: [2.7, 2.95], edges: [[[0, 78], [0.7, 88], [0.96, 116], [1.3, 140], [1.8, 128], [2.3, 112], [4, 112]]],
    color: (z, u, d, h) => (u > 3 ? mix(0xd8cc8c, 0xb8ac6c, h) : u > 2.7 ? (d < 42 || d > 126 ? snow(h) : mix(0xb8a084, 0x9a8268, h)) : z ? (u > 1 ? snow(h) : mix(0xf0e8da, 0xdcd0bc, h)) : earth(h)),
    eye: { flat: true, u: 2.92, deg: 68, r: 0.56, hex: 0xf4d42c, pupil: 0.5, ring: 0x3a2c20 },
    wing: { end: 4.2, tip: 6, n: 3, rows: 5, prim: (k, j) => (j % 2 ? 0x5a4634 : 0xb09a80), hex: (x, y, h) => (h > 0.76 ? 0xeee6d8 : earth(h)) },
    tail: { w: 1.1, n: 2, spread: 8, hex: (r, k) => ((Math.round(r * 7) + k) % 2 ? 0x6a543e : 0xc8b498) },
    leg: { t: 4.6, ex: 0.9, r: 0.3, toe: 2.2, hind: 0.6, talon: 0.34, sit: 1.05, thigh: 1.1, lean: 0.7, hex: 0xc0b094, claw: 0x2a2422, plume: (h) => mix(0xf0e8da, 0xdcd0bc, h) },
    extra: ({ bars, dots, line }) => ({
      trunk: both((q) => [...bars({ n: 6, u: [0.18, 0.84], deg: [98, 134], w: 0.34, hex: 0x8a6c4e, side: q }), ...bars({ n: 6, u: [0.24, 0.9], deg: [140, 177], w: 0.34, hex: 0x8a6c4e, side: q })]),
      head: both((s) => [...dots({ n: 7, u: [2.08, 2.62], deg: [8, 84], r: 0.2, rd: 4, hex: 0xeee6d8, side: s }), line([[1.92, 178], [2, 150], [2.16, 126], [2.36, 116]], 0.3, { hex: 0x7a6048, side: s, lift: 0.0016 })]), // 額の白い点、のどの白の下の褐色の輪
    }),
  },
  akashoubin: {
    seg: [6.4, 8.3, 2.6, 4.3, 5.9], body: [6.7, 6.3], neck: [5.6, 4.9, 4.7], head: [4.8, 4.3], bill: [[0, 1.02, 0.92, 0.84], [0.35, 0.85, 0.78, 0.62], [0.75, 0.42, 0.42, 0.32], [1, 0.04, 0.04, 0.04]], pitch: perch(60, 42, -10),
    n: [4, 5], rings: { body: 7, neck: 3, head: 6, bill: 3 }, cuts: [0.16], edges: [[[0, 74], [0.9, 82], [1.4, 92], [2, 104], [2.6, 100], [3, 96], [4, 92]]],
    color: (z, u, d, h) => (u > 3 ? mix(0xe8281c, 0xc81c14, h) : z ? (d > 140 && u > 1.6 ? mix(0xfadcb8, 0xf0c898, h) : mix(0xf09a4c, 0xe48438, h)) : u < 0.16 ? mix(0x9adcf0, 0x78c4e4, h) : h > 0.72 ? 0xcc5044 : mix(0xda5a2a, 0xc0441e, h)),
    eye: { u: 2.62, deg: 62, r: 0.38, hex: 0x1a0c0a }, mouth: { hex: 0x8a1410, w: 0.14, at: [[2.86, 100], [3.1, 98], [3.5, 96], [3.9, 96]] },
    wing: { end: 2.2, tip: 3, n: 3, rows: 4, low: -4, prim: 0x9a3a1c, hex: (x, y, h) => (h > 0.7 ? 0xb8443c : mix(0xd4562a, 0xb03e1c, h)) },
    tail: { w: 0.85, n: 2, spread: 7, hex: () => 0xb8462a },
    leg: foot(1.7, 0.24, 2.2, 0xe03020, { hind: 0.55, lean: 0.5, thigh: 0.9, plume: (h) => mix(0xf09a4c, 0xe48438, h) }),
  },
  yamasemi: {
    seg: [11, 13.7, 3.5, 5.8, 6.6], body: [9.8, 9.3], neck: [8, 6.8, 6.5], head: [6.4, 5.6], bill: [[0, 0.95, 0.85, 0.72], [0.4, 0.72, 0.64, 0.5], [0.8, 0.34, 0.3, 0.24], [1, 0.04, 0.04, 0.04]], pitch: perch(48, 26, 2),
    n: [5, 3], rings: { body: 9, neck: 3, head: 6, bill: 4 }, cuts: [1.24, 1.9, 3.8], edges: [[[0, 84], [0.9, 92], [1.2, 104], [4, 108]]],
    color: (z, u, d, h) => {
      if (u > 3) return u > 3.8 ? 0xe8e4c8 : mix(0x1c1e22, u < 3.3 ? 0x5a6a78 : 0x2e3238, h);
      if (z) return u > 0.84 && u < 1.12 ? mix(0xf0e4d4, 0xe0c8ac, h) : snow(h);
      if (u > 1.24 && u < 1.9) return snow(h); // 首をめぐる白い輪
      return u > 1.9 ? (d > 62 ? snow(h) : d > 40 || h > 0.3 ? mix(0x24282e, 0x34393f, h) : 0xe6e8e8) : pied(Math.floor(u * 9), Math.floor(d / 17)); // 頭は黒い帽子に白い点、目の下は白
    },
    eye: { u: 2.62, deg: 66, r: 0.4, hex: 0x1a100c }, mouth: { hex: 0x9aa4ac, w: 0.13 },
    wing: { end: 4.6, tip: 6, n: 3, rows: 6, prim: (k, j) => (j % 2 ? 0xf0f2f2 : 0x24282e), hex: (x, y, h, k) => pied(Math.floor(x * 10), k + Math.floor(y * 6)) },
    tail: { w: 1.35, n: 2, spread: 6, hex: (r, k) => ((Math.round(r * 9) + k) % 2 ? 0xf0f2f2 : 0x24282e) },
    leg: foot(1.6, 0.27, 2.4, 0x6a6e68, { hind: 0.55, lean: 0.5, thigh: 1.2, plume: snow }),
    extra: ({ plume, dots }) => ({ head: both((s) => [
      ...[[2.7, 6, 0.06, 4.6], [2.56, 10, -0.2, 5.8], [2.42, 7, -0.45, 6.4], [2.26, 12, -0.7, 6.4], [2.1, 9, -0.95, 5.8], [2.0, 26, -1.2, 4.8]].map(([u, deg, f, len], i) => plume(u, deg, s, { dir: [f, 1, 0], crest: true, len, w: 0.95, curl: -0.3, hex: (j) => ((i + j) % 2 ? 0xf2f4f4 : 0x24282e), prof: [0.8, 1, 0.9, 0.25] })), // 逆立つ冠羽
      ...dots({ n: 5, u: [2.1, 2.9], deg: [104, 122], r: 0.3, rd: 5, hex: 0x24282e, side: s }), // ひげのような斑の列
    ]), trunk: both((q) => [...dots({ n: 11, u: [0.84, 1.14], deg: [106, 176], r: 0.36, rd: 5, hex: 0x2c3036, side: q }), ...dots({ n: 7, u: [0.86, 1.1], deg: [112, 172], r: 0.3, rd: 5, hex: 0xc8803e, side: q })]) }), // 胸の黒と橙褐色の斑の帯
  },
};
