import { mix } from './creatureKit.js';
import { limb } from './creatureArthro.js';
import { both } from './creatureZone.js';
import { V } from './creatureSpineKit.js';
import { beside, feather } from './creatureBirdKit.js';

/**
 * 水鳥7種（第56弾。参照なし型）。組み立ては creatureBirdBuild.js。長さは cm。カモは雄の繁殖羽。
 * 出典：全長・体重は Wikipedia（英語版の本文を確認。オオハクチョウとマガモはくちばし・ふしょも）、ほかは Gemini の調べ（Animal Diversity Web・Featherbase・Birds Korea など）。
 * | 種 | 全長 | 体重 kg | 尾 | くちばし | ふしょ |
 * |---|---|---|---|---|---|
 * | オオハクチョウ | 140〜165 | 7.4〜14 | 16〜18 | 9.2〜11.6 | 10.4〜13.0 |
 * | コクチョウ | 110〜142 | 3.7〜8.8 | 10〜11.5 | 7.0〜7.8 | 8.3〜9.0 |
 * | マガモ | 50〜65 | 0.7〜1.6 | 8.5〜9 | 4.4〜6.1 | 4.1〜4.8 |
 * | オシドリ | 41〜49 | 0.44〜0.65 | 10〜11.5 | 2.7〜3.1 | 3.3〜4.2 |
 * | トモエガモ | 39〜43 | 0.5 | 7.5〜9 | 3.2〜3.8 | 3.3〜3.8 |
 * | マガン | 64〜81 | 1.9〜3.3 | 11.3〜12.6 | 4.4〜4.8 | 6.8〜7.6 |
 * | カンムリカイツブリ | 46〜51 | 0.9〜1.5 | 3.8〜4.3 | 4.4〜6.5 | 5.3〜7.5 |
 * 推定：胴の太さ（体重から）、首の曲がり、頭の大きさ、飾り羽の長さ。
 */
const snow = (h) => mix(0xf7f8f8, 0xd2d8dc, h * 0.35);
/** カモの平たいくちばし（長さ方向の割合・上・下・半幅。k は付け根の高さ） */
const duck = (k, w) => [[0, 0.62 * k, 0.45 * k, 0.85 * w], [0.45, 0.33 * k, 0.32 * k, 0.86 * w], [0.8, 0.22 * k, 0.24 * k, w], [0.94, 0.18 * k, 0.2 * k, 0.78 * w], [1, 0.08 * k, 0.1 * k, 0.42 * w]];

export const FOWL = {
  oohakucho: {
    seg: [17, 58, 56, 13.5, 10.6], body: [26, 25], neck: [13.5, 7.6, 7], head: [8.6, 7.4], bill: duck(4.4, 1.75),
    pitch: [[0, 4], [0.6, 8], [0.92, 22], [1.12, 62], [1.4, 88], [1.8, 86], [1.96, 50], [2.2, 4], [3, -12], [4, -18]],
    n: [5, 5], rings: { neck: 8 }, edges: [[[0, 90], [2.7, 90], [2.86, 74], [3, 112], [3.3, 96], [3.62, 40], [3.7, 20], [4, 20]]],
    color: (z, u, d, h) => (u > 3 ? (z ? mix(0x17181a, 0x2a2a2c, h) : u > 3.66 ? 0x1c1c1e : mix(0xf2c21e, 0xe0ae16, h)) : snow(h)),
    eye: { u: 2.58, deg: 64, r: 0.62, hex: 0x1c1410 }, mouth: { hex: 0x0e0e10, w: 0.2 },
    wing: { end: 13, tip: 15, prim: 0xeef0f0, hex: (x, y, h) => snow(h) },
    tail: { w: 3.2, n: 3, spread: 14, round: 0.25, hex: () => 0xf0f2f2 },
    leg: { t: 11.7, r: 1.05, toe: 15, hex: 0x1c1c1e, web: 0x262628, claw: 0x0e0e10, lean: 4.5, hip: 0.44, plume: (h) => snow(h) },
  },
  kokucho: {
    seg: [11, 47, 57, 11.5, 7.6], body: [22.5, 21], neck: [11, 6.2, 5.8], head: [7.4, 6.4], bill: duck(4, 1.5),
    pitch: [[0, 4], [0.6, 8], [0.9, 26], [1.1, 88], [1.35, 112], [1.62, 98], [1.85, 60], [1.98, 24], [2.2, -4], [3, -22], [4, -28]],
    n: [8], rings: { body: 7, neck: 8, bill: 5 }, cuts: [3.66, 3.84],
    color: (z, u, d, h) => (u > 3 ? (u > 3.66 && u < 3.84 ? 0xf4ece8 : mix(0xd0282a, 0xb01e20, h)) : u > 2.86 && d > 60 ? 0xc02a2a : mix(0x1c1a1c, 0x363236, h)),
    eye: { u: 2.58, deg: 64, r: 0.52, hex: 0xb82420, pupil: 0.5 }, mouth: { hex: 0x6a1214, w: 0.18 },
    wing: { end: 9, tip: 9, prim: 0xf0f0ee, hex: (x, y, h) => (h > 0.66 ? 0x5a5458 : mix(0x1e1c1e, 0x383438, h)) },
    tail: { w: 2.6, n: 3, spread: 14, hex: () => 0x201e20 },
    leg: { t: 8.7, r: 0.85, toe: 12.5, hex: 0x26262a, web: 0x303034, claw: 0x121214, lean: 3.2, hip: 0.44 },
    extra: ({ plume }) => ({ trunk: both((q) => [0, 1, 2, 3, 4, 5].map((i) => plume(0.62 - 0.11 * i, i % 2 ? 24 : 44, q, { dir: [-1, 0.32, 0], len: 6.5, w: 1.7, curl: i % 2 ? 1.6 : 0.8, lift: 0.012, hex: (j) => (j ? 0x625c60 : 0x2e2a2e), prof: [0.6, 1, 0.9, 0.5] }))) }), // 三列風切の、反り返った縮れ羽
  },
  magamo: {
    seg: [9, 29, 8, 8.6, 5.5], body: [12.8, 12.6], neck: [7.6, 5.4, 5], head: [5.8, 4.6], bill: duck(2.6, 1.22),
    pitch: [[0, 8], [0.5, 12], [0.9, 26], [1.2, 64], [1.6, 78], [1.92, 48], [2.2, 6], [3, -10], [4, -16]],
    n: [4, 6], cuts: [1.3, 1.42, 0.1, 0.7], edges: [[[0, 50], [0.3, 62], [0.7, 68], [0.9, 60], [1.1, 60], [4, 80]]],
    color: (z, u, d, h) => {
      if (u > 3) return u > 3.9 && d < 60 ? 0x22221c : mix(0xc8c02c, 0xb0a824, h);
      if (u > 1.42) return mix(0x12503a, h > 0.6 ? 0x1c7a50 : 0x0c3a34, h);
      if (u > 1.3) return 0xf4f5f3;
      if (u > 0.7) return mix(0x5a3026, 0x43221c, h);
      if (u < 0.1) return mix(0x141618, 0x1e2a26, h);
      return z ? mix(0xccc9c2, 0xb2aea6, h) : mix(0x8c867c, 0x6c665c, h);
    },
    eye: { u: 2.58, deg: 62, r: 0.42, hex: 0x1a120e }, mouth: { hex: 0x5c5a1c, w: 0.14 },
    wing: { end: 5.5, tip: 6.5, prim: 0x4c443c, low: -14, hex: (x, y, h) => (y > 0.83 && x > 0.28 && x < 0.62 ? mix(0x2c4ab0, 0x5a3ea0, h) : mix(0x968e82, 0x70685e, h)) },
    tail: { w: 1.5, n: 4, spread: 12, round: 0.3, hex: (r, k) => (k > 1 ? 0xeceae4 : 0x6a645c) },
    leg: { t: 4.5, r: 0.5, toe: 5.6, hex: 0xe87828, web: 0xd8681e, hip: 0.46, lean: 1.6 },
    extra: ({ frame, K }) => ({ trunk: both((q) => [limb([[1, 2.2, 0.3], [-2.6, 3, 0.6], [-4.4, 4.4, 0.7], [-3.6, 5.6, 0.7], [-2.4, 5, 0.7]].map(([s, u, z]) => beside(frame, s * K, u * K, z * K, q).toArray()), [0.4, 0.48, 0.42, 0.34, 0.12].map((r) => r * K), () => 0x16181a, { n: 5, steps: 8 })]) }), // 上へ巻いた黒い尾の羽
  },
  oshidori: {
    seg: [11, 20.5, 5, 7, 3], body: [10.4, 10], neck: [6.6, 5.6, 5.4], head: [6.2, 4.6], bill: duck(1.9, 0.8),
    pitch: [[0, 6], [0.5, 12], [0.9, 28], [1.2, 60], [1.6, 74], [1.92, 44], [2.2, 6], [3, -12], [4, -18]],
    n: [2, 3, 4], rings: { body: 7, head: 7 }, cuts: [0.68, 0.94],
    edges: [[[0, 50], [0.6, 60], [1, 60], [1.5, 40], [2, 34], [2.4, 34], [2.8, 40], [3, 60], [4, 60]], [[0, 100], [0.6, 112], [0.95, 100], [1.5, 80], [2, 76], [2.4, 78], [2.75, 84], [3, 100], [4, 100]]],
    color: (z, u, d, h) => {
      if (u > 3) return u > 3.86 ? 0xf0e4dc : mix(0xd8362c, 0xb82a22, h);
      if (u > 1.2) return z === 0 ? (u > 2.3 ? mix(0x1c5a48, 0x4a2c5a, h) : mix(0x8a4a24, 0x2c5a44, h)) : z === 1 ? snow(h * 0.5) : u > 2.35 ? mix(0xe8b078, 0xd89458, h) : mix(0xd07a2c, 0xb0601e, h);
      if (u > 0.7) return mix(0x4c2a48, 0x34203a, h);
      return z === 0 ? mix(0x5a5442, 0x3e3a2e, h) : z === 1 ? mix(0xc89a52, 0xb08444, h) : snow(h);
    },
    eye: { u: 2.6, deg: 58, r: 0.38, hex: 0x17100c },
    wing: { end: 4.5, tip: 6, prim: 0x4a4638, low: -26, hex: (x, y, h) => (y > 0.7 && x > 0.3 ? mix(0x2a5a7a, 0x22485a, h) : mix(0x5e5642, 0x423c30, h)) },
    tail: { w: 1.2, n: 3, spread: 9, round: 0.2, hex: () => 0x4e4a3c },
    leg: { t: 3.8, r: 0.42, toe: 5, hex: 0xe09030, web: 0xa87028, hip: 0.46, lean: 1.4, plume: (h) => snow(h) },
    extra: ({ frame, on, sOf, K, line }) => ({
      head: both((s) => [
        ...[0, 1, 2, 3, 4, 5].map((i) => { // 頬の長い飾り羽
          const { p, n, f } = on(sOf(2.16 + 0.05 * (i % 2)), 84 + 11 * i, s, 0.001);
          const tip = p.clone().addScaledVector(f, -3.6 * K).addScaledVector(V(0, -1, 0), (2 + 0.35 * i) * K).addScaledVector(n, 1.1 * K);
          return feather([p, p.clone().lerp(tip, 0.5).addScaledVector(n, 0.5 * K), tip], 0.5 * K, V(0, 1, 0.2), (j) => (j ? 0xc05e1c : 0xdc8a3c), [0.8, 1, 0.2]);
        }),
        ...[0, 1, 2].map((i) => { const { p, f } = on(sOf(2.12), 14 + 18 * i, s, 0); return feather([p, p.clone().addScaledVector(f, -2.2 * K).add(V(-1.2 * K, 0, 0)), p.clone().addScaledVector(f, -3.4 * K).add(V(-2.6 * K, -1.4 * K, 0))], 0.75 * K, V(0, 0, 1), () => [0x1f5a48, 0x7a3a24, 0xf0ede4][i], [0.9, 1, 0.2]); }), // 後ろへ垂れる冠羽
      ]),
      trunk: both((q) => [
        feather([[7, 3, 2.7], [6, 4.6, 3.1], [4.6, 6.4, 3.3], [2.4, 8, 3.2], [-0.4, 9, 2.9]].map(([s, u, z]) => beside(frame, s * K, u * K, z * K, q)), 3.3 * K, frame(sOf(0.2)).t, (j) => [0xc8762a, 0xe08c30, 0xec9e40, 0xf0b468][j], [0.8, 1.05, 1.1, 0.8, 0.05]), // 帆のように立つ銀杏羽
        ...[0.94, 0.86, 0.78, 0.7].map((u, i) => line([[u, 64], [u, 78], [u, 92], [u, 106], [u, 122]], 0.75, { hex: i % 2 ? 0x18161a : 0xf4f2ee, side: q, lift: 0.0016 })), // 胸の脇の白黒の線
      ]),
    }),
  },
  tomoegamo: {
    seg: [8.4, 19.6, 4.6, 6.2, 3.6], body: [9.3, 9], neck: [5.8, 4.6, 4.4], head: [5, 4], bill: duck(1.8, 0.78),
    pitch: [[0, 5], [0.5, 9], [0.9, 24], [1.2, 56], [1.6, 72], [1.92, 44], [2.2, 6], [3, -10], [4, -16]],
    n: [2, 4, 4], rings: { head: 9 }, cuts: [0.1, 0.17, 0.64, 2.22],
    edges: [[[0, 50], [0.6, 60], [1, 50], [1.4, 34], [2, 34], [2.6, 36], [3, 40], [4, 60]], [[0, 104], [0.7, 104], [1, 90], [1.4, 84], [1.9, 98], [2.05, 118], [2.3, 134], [2.7, 140], [3, 130], [4, 100]]],
    color: (z, u, d, h) => {
      if (u > 3) return mix(0x363c46, 0x262a32, h);
      if (u > 1.9) return z === 1 ? (u < 2.22 ? mix(0x1f6a48, 0x124a38, h) : mix(0xecd498, 0xdcbc78, h * 0.7)) : z ? mix(0x1c1a1c, 0x2c282a, h) : mix(0x2c221e, 0x1e1816, h);
      if (u > 1.25) return z === 1 ? mix(0x1f6a48, 0x124a38, h) : z ? mix(0xdcc4a8, 0xb89a80, h) : 0x1f1a1a;
      if (u > 0.64) return z ? mix(0xd8a896, 0xc89684, h) : mix(0x7a6a5c, 0x5c5046, h);
      if (u < 0.1) return z ? 0x1a1a1c : 0x3c3630;
      if (u < 0.17 && z) return 0xf2f2ee;
      return z === 2 ? snow(h) : z ? mix(0x94a0ac, 0x7c8894, h) : mix(0x7c6c5c, 0x5e5248, h);
    },
    eye: { u: 2.58, deg: 58, r: 0.34, hex: 0x17100c },
    wing: { end: 4, tip: 5.6, prim: 0x4c443c, low: -28, hex: (x, y, h) => (y > 0.8 && x > 0.35 ? 0x2c6a4a : y > 0.66 && x > 0.3 ? 0xa06a48 : mix(0x807060, 0x5e5246, h)) },
    tail: { w: 1, n: 3, spread: 9, round: 0.35, hex: () => 0x4e463e },
    leg: { t: 3.6, r: 0.36, toe: 4.4, hex: 0x8c8a6a, web: 0x5a5a50, hip: 0.46, lean: 1.3 },
    extra: ({ frame, K, line, sOf, dots }) => ({
      head: both((s) => [
        line([[2.6, 78], [2.58, 98], [2.54, 120], [2.5, 140]], 0.62, { hex: 0x1a181a, side: s, lift: 0.0014 }), // 目からのどへ下りる黒い線
        line([[2.28, 38], [2.25, 52], [2.23, 66], [2.22, 80], [2.21, 94], [2.19, 110]], 0.42, { hex: 0xf6f4ea, side: s, lift: 0.003 }), // 緑の巴を縁取る白い線
      ]),
      trunk: both((q) => [...dots({ n: 12, u: [0.7, 1.12], deg: [92, 176], r: 0.26, rd: 4, hex: 0x5a3428, side: q }), line([[0.65, 72], [0.64, 100], [0.65, 128]], 0.75, { hex: 0xf4f4f0, side: q, lift: 0.0016 }),
        ...[0, 1, 2].map((i) => feather([[13, 3.4 - 0.4 * i, 2.4 + 0.5 * i], [8, 3.7 - 0.7 * i, 3.4 + 0.35 * i], [3, 3 - 0.9 * i, 3.6 + 0.2 * i], [-1.6, 1.4 - 0.6 * i, 3.2]].map(([s, u, z]) => beside(frame, s * K, u * K, z * K, q)), 0.55 * K, frame(sOf(0.4)).n, () => [0x1c1a1c, 0xe8dcc0, 0x8a4a2c][i], [0.7, 1, 0.8, 0.2]))]), // 垂れる肩羽
    }),
  },
  magan: {
    seg: [12, 35, 13, 8.6, 4.6], body: [16.4, 15.6], neck: [8.6, 5.6, 5.2], head: [6, 4.8], bill: [[0, 1.6, 1.25, 1.05], [0.4, 1.1, 0.95, 0.95], [0.8, 0.6, 0.6, 0.75], [1, 0.15, 0.2, 0.35]],
    pitch: [[0, 6], [0.5, 10], [0.9, 28], [1.15, 66], [1.5, 82], [1.88, 66], [2.2, 8], [3, -10], [4, -20]],
    n: [4, 6], cuts: [0.1, 2.82], edges: [[[0, 60], [0.9, 74], [4, 80]]],
    color: (z, u, d, h) => {
      if (u > 3) return u > 3.86 ? 0xf0e4dc : mix(0xe89a7c, 0xd88468, h);
      if (u > 2.82) return 0xf6f5f1;
      if (u > 1) return mix(0x7c6a58, u > 2.7 ? 0x4a3c30 : 0x66564a, h);
      if (z && u < 0.1) return snow(h);
      if (z && d > 105 && u > 0.16 && u < 0.75 && h > 0.62) return 0x24201e;
      return z ? mix(0xb4a694, 0x94867a, h) : mix(0x74665a, 0x5c5044, h);
    },
    eye: { u: 2.56, deg: 62, r: 0.42, hex: 0x1a120e }, mouth: { hex: 0xa8604a, w: 0.14 },
    wing: { end: 8, tip: 12, prim: 0x2c2826, low: -8, hex: (x, y, h, k) => (k ? mix(0x8c7e6e, 0x786a5c, h) : mix(0x665849, 0x544a40, h)) },
    tail: { w: 1.9, n: 3, spread: 12, hex: (r) => (r > 0.88 ? 0xeceae4 : 0x4e463e) },
    leg: { t: 7.2, r: 0.62, toe: 6.6, hex: 0xe88038, web: 0xd8702c, lean: 2, ex: 0.4 },
  },
  kanmurikaitsuburi: {
    seg: [3, 26, 15, 7.4, 5], body: [10.6, 10.2], neck: [6, 3.9, 3.8], head: [4.4, 3.5], bill: [[0, 0.62, 0.55, 0.45], [0.5, 0.4, 0.38, 0.28], [1, 0.06, 0.06, 0.05]],
    pitch: [[0, 20], [0.5, 24], [0.9, 40], [1.15, 78], [1.5, 94], [1.82, 78], [2.05, 26], [2.4, 0], [4, -6]],
    n: [2, 2, 3], rings: { body: 7, neck: 6, head: 6 }, edges: [[[0, 62], [0.7, 72], [0.95, 40], [1.5, 36], [2, 40], [2.5, 44], [3, 52], [4, 60]], [[0, 110], [0.7, 108], [0.95, 60], [1.6, 60], [2, 90], [2.5, 90], [4, 100]]],
    color: (z, u, d, h) => (u > 3 ? (z ? mix(0xd89a90, 0xc08078, h) : 0x5a4640) : u > 0.9 ? (z ? snow(h * 0.6) : mix(0x2e2624, 0x45382f, h)) : z === 0 ? mix(0x4c443e, 0x37312c, h) : z === 1 ? mix(0x9a6a4c, 0x5e4c40, h) : snow(h)),
    eye: { u: 2.6, deg: 70, r: 0.36, hex: 0xc8201c, pupil: 0.45 },
    wing: { end: 1.5, tip: 2.5, prim: 0x3c3632, low: -22, hex: (x, y, h) => (y > 0.7 && x > 0.4 ? 0xe4e2dc : mix(0x4e463e, 0x38322c, h)) },
    tail: { len: 3, w: 1.3, n: 2, spread: 22, hex: () => 0x5a5048 },
    leg: { t: 4.8, r: 0.5, toe: 6, lobe: 0.75, hex: 0x4e5646, hind: 0.3, hip: 0.3, x: 3.4, sit: 0.8, thigh: 1.6, plume: (h) => mix(0xd8c8b8, 0xb89a84, h) },
    extra: ({ on, sOf, K }) => ({ head: both((s) => [
      ...[0, 1, 2, 3, 4, 5].map((i) => { // 頬から首へ広がる栗色の飾り羽（先は黒い）
        const { p, n, f } = on(sOf(2.3 - 0.035 * i), 58 + 18 * i, s, 0);
        const d = f.clone().multiplyScalar(-1).addScaledVector(V(0, -1, 0), 0.25 + 0.14 * i).addScaledVector(n, 0.55).normalize();
        return feather([0, 0.45, 0.8, 1].map((r) => p.clone().addScaledVector(d, 4 * r * K)), 0.86 * K, n.clone().cross(d), (j) => [0xc86a2c, 0x9a4420, 0x1c1614][j], [0.6, 1, 0.95, 0.3]);
      }),
      ...[0].map(() => { const { p, n, f } = on(sOf(2.3), 30, s, -0.002); const d = f.clone().multiplyScalar(-0.9).addScaledVector(n, 0.8).normalize(); return feather([p, p.clone().addScaledVector(d, 2.2 * K), p.clone().addScaledVector(d, 4 * K)], 0.75 * K, f.clone().cross(n), () => 0x1e1816, [0.8, 1, 0.2]); }), // 2つに分かれた黒い冠羽
    ]) }),
  },
};
