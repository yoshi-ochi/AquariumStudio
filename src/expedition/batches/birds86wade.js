import { mix } from '../creatureKit.js';
import { both } from '../creatureZone.js';
import { V } from '../creatureSpineKit.js';
import { beside, feather } from '../creatureBirdKit.js';
import { snow, spear } from './birds86kit.js';

/**
 * 第86弾の脚の長い鳥6種（参照なし型）。長さは cm。数値と出典は docs/model/batches/86.md。
 * 体つきの違い：コフラミンゴは細い首のS字と「へ」の字のくちばし／ベニヘラサギは首を前へ下げてへらを出す／ゴイサギは首をすくめて斜めに立つ／
 * アネハヅルは首をまっすぐ立てる／シュモクドリは首が短く水平／ヘビクイワシは黒い腿と長いふしょで高く立つ
 */
export const WADE86 = {
  koflamingo: {
    seg: [9, 29, 46, 8.2, 9.4], body: [15.4, 14], neck: [6.6, 3.3, 3], head: [4.9, 3.9],
    bill: [[0, 1.5, 1.5, 1.15], [0.3, 1.45, 1.75, 1.2], [0.52, 1.3, 1.7, 1.05], [0.78, 0.8, 0.95, 0.65], [1, 0.12, 0.12, 0.12]],
    pitch: [[-0.2, 4], [0.1, 9], [0.6, 22], [0.92, 46], [1.06, 82], [1.24, 112], [1.44, 108], [1.62, 82], [1.8, 70], [1.93, 58], [2.06, 26], [2.3, -4], [3, -26], [3.3, -36], [3.52, -78], [4, -112]],
    n: [8], rings: { body: 6, neck: 9, head: 5, bill: 6 }, cuts: [2.8, 3.62],
    color: (z, u, d, h) => (u > 3.62 ? mix(0x1a1214, 0x2c1e20, h) : u > 3 ? mix(0x6a1420, 0x4c0e18, h) : u > 2.8 && d > 40 ? mix(0x8a2030, 0x701624, h) : u > 0.9 ? mix(0xf4a4b4, 0xec8ca0, h) : mix(0xf6b4c0, 0xf09cae, h)),
    eye: { u: 2.6, deg: 64, r: 0.4, hex: 0xf08a1c, pupil: 0.45, ring: 0x9a2434, ringK: 1.6 },
    wing: { end: 7.5, tip: 8, n: 3, rows: 5, prim: 0x1c1618, hex: (x, y, h, k) => (y > 0.36 && y < 0.8 && k ? mix(0xd8304c, 0xe85a74, h) : mix(0xf4a0b2, 0xec849a, h)) },
    tail: { w: 1.9, n: 2, spread: 10, hex: () => 0xf08ca0 },
    leg: { t: 21, ex: 17, r: 0.62, toe: 7, hind: 0.16, lobe: 1.1, lean: 2.6, hex: 0xe0506a, claw: 0x3a1a20 },
  },
  beniherasagi: {
    seg: [10, 28.5, 19, 7.4, 16.6], body: [15.8, 14.6], neck: [7.4, 4.5, 4.2], head: [4.9, 4.5],
    bill: [[0, 1.05, 1, 1.25], [0.4, 0.55, 0.55, 1], [0.66, 0.42, 0.42, 1.25], [0.82, 0.36, 0.36, 2.55], [0.93, 0.3, 0.3, 2.5], [1, 0.12, 0.12, 1.3]],
    pitch: [[-0.2, 2], [0.1, 5], [0.6, 14], [0.92, 34], [1.12, 74], [1.35, 92], [1.62, 78], [1.86, 46], [2.1, 6], [2.5, -18], [3, -26], [4, -34]],
    n: [4, 4], rings: { body: 6, neck: 5, head: 5, bill: 7 }, cuts: [0.86, 2.08, 2.26], edges: [[[0, 84], [4, 84]]],
    color: (z, u, d, h) => (u > 3 ? (h > 0.78 ? 0x6e7468 : mix(0xb2b8a4, 0x949a88, h)) : u > 2.26 ? mix(0xb4bc98, 0x98a27e, h) : u > 2.08 ? (z ? mix(0xa0a880, 0x8a926c, h) : 0x1e1c1c) : u > 0.86 ? snow(h) : u < 0.12 ? mix(0xe85a72, 0xd8405c, h) : mix(0xf49ab0, 0xee7e98, h)),
    eye: { u: 2.62, deg: 64, r: 0.38, hex: 0xc81c20, pupil: 0.45 },
    wing: { end: 7.6, tip: 9, n: 3, rows: 5, prim: 0xe8607e, hex: (x, y, h) => (x < 0.62 && y > 0.18 && y < 0.42 ? mix(0xd81c46, 0xc01438, h) : mix(0xf48ca6, 0xea6c8a, h)) }, // 肩から走る濃い紅の帯
    tail: { w: 2, n: 2, spread: 8, hex: () => 0xe89a5c },
    leg: { t: 11, ex: 7, r: 0.62, toe: 8, hind: 0.42, lean: 2.6, hex: 0xb83240, claw: 0x2a1418, plume: (h) => mix(0xf49ab0, 0xee7e98, h) },
    extra: ({ plume }) => ({ trunk: both((q) => [0, 1, 2].map((i) => plume(0.96 - 0.04 * i, 150 + 10 * i, q, { dir: [-0.5, 0.5, -0.7], len: 4.4, w: 0.8, hex: 0xee6a88 }))) }), // 胸の桃色の房
  },
  goisagi: {
    seg: [10.5, 26, 9.5, 9.2, 7.4], body: [16.4, 14.6], neck: [11.4, 9, 7.8], head: [7.2, 5.9], bill: [[0, 1.3, 1.2, 0.95], [0.4, 0.98, 0.86, 0.68], [0.8, 0.5, 0.42, 0.34], [1, 0.06, 0.06, 0.06]],
    pitch: [[-0.2, 30], [0.1, 36], [0.6, 50], [0.95, 62], [1.3, 70], [1.6, 52], [1.9, 28], [2.2, 4], [2.6, -6], [4, -16]],
    n: [4, 5], rings: { body: 7, neck: 4, head: 6, bill: 3 }, cuts: [0.98, 2.06], edges: [[[0, 58], [0.9, 62], [1.05, 60], [2, 52], [2.4, 50], [2.8, 52], [3, 70], [4, 88]]],
    color: (z, u, d, h) => {
      if (u > 3) return z ? mix(0x2c2e30, 0x44484a, h) : mix(0x17191c, 0x26282c, h);
      if (z) return u < 0.9 ? mix(0xe8eaec, 0xd0d4d8, h) : snow(h);
      return u > 2.06 || (u < 0.98 && u > 0.12) ? mix(0x1f2c40, h > 0.6 ? 0x34486a : 0x182232, h) : mix(0xb4bcc4, 0x9ca6b0, h);
    },
    eye: { u: 2.64, deg: 64, r: 0.7, hex: 0xe02018, pupil: 0.4 },
    wing: { end: 7, tip: 8.6, n: 3, rows: 4, prim: 0x98a2ac, hex: (x, y, h) => (y < (x < 0.4 ? 0.5 : 0.25) && x > 0.08 && x < 0.72 ? mix(0x1f2c40, 0x2c3c58, h) : mix(0xb2bac2, 0x98a2ac, h)) },
    tail: { w: 2.1, n: 2, spread: 8, hex: () => 0x98a2ac },
    leg: { t: 7.6, ex: 2.6, r: 0.68, toe: 7, hind: 0.55, lean: 2, hex: 0xe8c23c, claw: 0x3a3424, plume: snow },
    extra: ({ plume }) => ({ head: both((s) => [[5, 20, -6], [16, 17, -5]].map(([deg, len, curl]) => plume(2.16, deg, s, { dir: [-1, 0, 0], len, w: 0.5, curl, hex: 0xfbfcfc, prof: [1, 1, 0.8, 0.2] }))) }), // 後頭から垂れる白い糸のような羽
  },
  anehazuru: {
    seg: [15, 37, 32, 8.2, 6.8], body: [17.6, 16], neck: [8.6, 4.8, 4.4], head: [5.8, 4.7], bill: spear(1, 0.9, 0.72),
    pitch: [[-0.2, 6], [0.1, 9], [0.6, 16], [0.92, 38], [1.12, 80], [1.4, 96], [1.75, 84], [1.96, 52], [2.25, 6], [3, -4], [4, -8]],
    n: [4, 4], rings: { body: 6, neck: 6, head: 6, bill: 3 }, cuts: [0.9, 2.1], edges: [[[0, 90], [0.76, 100], [0.86, 112], [0.98, 86], [1.2, 62], [1.6, 52], [2, 44], [2.3, 34], [2.8, 28], [3, 60], [4, 80]]],
    color: (z, u, d, h) => {
      if (u > 3) return u > 3.6 ? mix(0xe08a4a, 0xc87038, h) : mix(0x9a9a6a, 0x80805a, h);
      if (z && u > 0.8) return mix(0x17181b, 0x2a2b30, h);
      return z ? mix(0xb0b8c0, 0x98a2ac, h) : mix(0xa0a9b3, 0x868f9b, h);
    },
    eye: { u: 2.62, deg: 62, r: 0.4, hex: 0xc8281c, pupil: 0.45 },
    wing: { end: 16, tip: 13, n: 3, rows: 4, droop: 0.4, prim: 0x26282c, hex: (x, y, h) => (x > 0.8 ? mix(0x34373e, 0x24262c, h) : mix(0xa4adb7, 0x89939f, h)) },
    tail: { len: 13, w: 2.4, n: 2, spread: 10, hex: (r) => (r > 0.8 ? 0x2a2c30 : 0x868f9b) },
    leg: { t: 17.6, ex: 10.5, r: 0.68, toe: 7, hind: 0.25, lean: 3.2, hex: 0x232326, claw: 0x101012, plume: (h) => mix(0xb0b8c0, 0x98a2ac, h) },
    extra: ({ frame, K, plume }) => ({
      head: both((s) => [[2.46, 72, 10, -5.4], [2.4, 62, 9, -4], [2.4, 82, 8.4, -5.4]].map(([u, deg, len, curl]) => plume(u, deg, s, { dir: [-1, 0.34, -0.1], len, w: 0.72, curl, hex: 0xfbfcfc, prof: [0.6, 1, 0.8, 0.15] }))), // 目の後ろから垂れる白い飾り羽
      trunk: both((q) => [
        ...[0, 1, 2].map((k) => feather([[34 - 2.4 * k, -5, 0.7 + 0.9 * k], [32.5 - 2.6 * k, -10, 0.9 + 0.9 * k], [28.5 - 2.6 * k, -15 + k, 0.9 + 0.8 * k], [24 - 2.6 * k, -20 + 2.4 * k, 0.6 + 0.6 * k]].map(([s, u, z]) => beside(frame, s * K, u * K, z * K, q)), 1.9 * K, frame(0).t, (j) => (j ? 0x191a1e : 0x26272c), [0.8, 1, 0.7, 0.12])), // 胸から垂れる黒い羽
        ...[0, 1].map((k) => feather([[8, 6 - 2 * k, 5], [-8, 5 - 3 * k, 4.6], [-20, 0.5 - 3 * k, 3], [-30 + 4 * k, -5.5 - 2.4 * k, 1.8]].map(([s, u, z]) => beside(frame, s * K, u * K, z * K, q)), 1.4 * K, frame(0).n, (j) => (j > 1 ? 0x2a2c32 : 0x939daa), [0.6, 1, 0.7, 0.12])), // 尾をおおって長く垂れる三列風切
      ]),
    }),
  },
  shumokudori: {
    seg: [14, 21, 6.4, 7, 8.4], body: [11.8, 11], neck: [7.6, 6, 5.6], head: [6, 5], bill: [[0, 1.5, 1.35, 0.85], [0.35, 1.35, 1.1, 0.55], [0.75, 0.95, 0.7, 0.34], [0.94, 0.62, 0.5, 0.2], [1, 0.05, 0.5, 0.06]],
    pitch: [[-0.2, 4], [0.1, 8], [0.6, 20], [0.94, 40], [1.35, 64], [1.75, 48], [2.1, 10], [2.5, -4], [3.7, -10], [4, -34]],
    n: [8], rings: { body: 6, neck: 3, head: 6, bill: 4 },
    color: (z, u, d, h) => (u > 3 ? mix(0x1c1816, 0x322a26, h) : d > 125 && u > 1.2 ? mix(0x8e7058, 0x7a5e48, h) : h > 0.7 ? 0x6e5248 : mix(0x74563e, 0x5a4030, h)),
    eye: { u: 2.6, deg: 66, r: 0.4, hex: 0x140e0c }, mouth: { hex: 0x4a4038, w: 0.14 },
    wing: { end: 7, tip: 8, n: 3, rows: 4, prim: 0x4a3426, hex: (x, y, h) => (h > 0.75 ? 0x66484a : mix(0x6c4e38, 0x50382a, h)) },
    tail: { w: 1.9, n: 2, spread: 8, hex: (r, k) => (r > 0.84 ? 0x2e2018 : (Math.round(r * 9) + k) % 2 ? 0x8a6a50 : 0x5a4030) },
    leg: { t: 7.2, ex: 3, r: 0.5, toe: 5, hind: 0.5, lean: 1.8, hex: 0x1e1a18, claw: 0x0e0c0b },
    extra: ({ plume }) => ({ head: both((s) => [[2.44, 8, 13, 1.5, -3.4], [2.34, 22, 13, 1.6, -3.4], [2.26, 40, 11, 1.6, -2.6], [2.2, 60, 8.4, 1.4, -1.6]].map(([u, deg, len, w, curl]) => plume(u, deg, s, { dir: [-1, -0.04, 0.1], crest: true, len, w, curl, hex: (j) => [0x74563e, 0x664a36, 0x503a2a][j] ?? 0x503a2a, prof: [0.9, 1, 0.68, 0.12] }))) }), // 真後ろへ伸びる厚い冠羽（くちばしと合わせて金づちの形）
  },
  hebikuiwashi: {
    seg: [54, 40, 18, 10, 6], body: [22, 20], neck: [13, 8.6, 7.6], head: [8.2, 6.8], bill: [[0, 2, 1.7, 1.5], [0.35, 1.9, 1.3, 1.1], [0.7, 1.2, 0.7, 0.6], [1, 0.08, 0.12, 0.08]],
    pitch: [[-0.2, 0], [0.1, 4], [0.6, 18], [0.92, 42], [1.15, 78], [1.5, 92], [1.82, 72], [2.05, 30], [2.4, 2], [3, -14], [3.5, -46], [4, -92]],
    n: [8], rings: { body: 6, neck: 4, head: 6, bill: 4 }, cuts: [2.52, 3.3],
    color: (z, u, d, h) => (u > 3.3 ? mix(0x6e7c88, 0x4c5862, h) : u > 3 ? mix(0xe8c028, 0xd8ac1c, h) : u > 2.52 && d > 34 && d < 122 ? mix(0xee6426, 0xdc4e18, h) : u < 0.2 ? mix(0x1c1c20, 0x2c2c30, h) : d > 110 ? mix(0xd8dcde, 0xc0c6ca, h) : mix(0xb2b9c0, 0x98a1aa, h)),
    eye: { u: 2.7, deg: 62, r: 0.52, hex: 0x4a2c18 }, mouth: { hex: 0x4a4038, w: 0.2, at: [[2.86, 104], [3.1, 104], [3.4, 108]] },
    wing: { end: 12, tip: 15, n: 3, rows: 5, prim: 0x17171a, hex: (x, y, h) => ((y > 0.58 && x > 0.18) || x > 0.76 ? mix(0x19191c, 0x2a2a2e, h) : mix(0xaeb6be, 0x949ea8, h)) },
    tail: { len: 34, w: 2.8, n: 2, spread: 6, round: 0.2, hex: (r) => (r > 0.92 ? 0xf0f0ee : r > 0.68 ? 0x1c1c1f : 0x8c949c) },
    leg: { t: 31, r: 1.15, toe: 7.6, hind: 0.5, talon: 0.3, sit: 2.1, thigh: 5.6, lean: 2.4, hex: 0xdcb0a0, claw: 0x1c1a1a, plume: (h) => mix(0x1c1c20, 0x2e2e34, h) }, // 羽の生えた腿は黒い
    extra: ({ plume, line, frame, K }) => ({
      head: both((s) => [
        ...[[2.4, 8, 12, 1.5], [2.3, 22, 15, -2], [2.2, 36, 18, -5], [2.06, 28, 20, -9], [1.92, 44, 17, -10]].map(([u, deg, len, curl]) => plume(u, deg, s, { dir: [-1, 0.5, 0.1], len, w: 1, curl, hex: 0x18181b, prof: [0.35, 0.5, 1, 0.7] })), // 後頭の黒い冠羽（先が広い）
        line([[2.8, 48], [2.68, 45], [2.54, 48]], 0.3, { hex: 0x17130f, side: s, lift: 0.0026 }), // まつげ
      ]),
      trunk: both((q) => [feather([0, 0.3, 0.62, 0.84, 0.95, 1].map((r) => beside(frame, -(1 + 52 * r) * K, (0.8 - 7 * r * r) * K, (0.8 + 0.7 * r) * K, q)), 1.5 * K, V(0, 0.2, 1), (j) => (j === 3 ? 0x1c1c1f : j === 4 ? 0xf0f0ee : 0x9aa2aa), [0.9, 1, 1, 1, 0.9, 0.4])]), // 中央の長い2枚の尾羽
    }),
  },
};
