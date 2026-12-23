import { mix } from '../creatureKit.js';
import { both, line as surfLine } from '../creatureZone.js';
import { beside, feather } from '../creatureBirdKit.js';
import { lattice, lay, snow, spear, wingFace } from './kit84.js';

/** 第84弾の脚の長い鳥とヤマセミ（寸法の表。組み立ては creatureBirdBuild.js の buildBird）。長さは cm。数値の出典と推定は docs/model/batches/84.md */
export const WADE84 = {
  /** コサギ（夏羽）：ダイサギより首が短く、頭の2本の長い羽、胸と背の飾り羽（背は先が上へ反る）、黒い脚に黄色い指（build84.js で塗る） */
  kosagi: {
    seg: [9.4, 20, 19, 6.8, 8.4], body: [8, 7.3], neck: [4.4, 2.6, 2.4], head: [3.2, 2.7], bill: spear(0.62, 0.55, 0.46),
    pitch: [[-0.2, 12], [0.1, 15], [0.6, 26], [0.94, 48], [1.08, 92], [1.26, 126], [1.44, 112], [1.62, 66], [1.84, 54], [2.06, 24], [2.4, 0], [4, -7]],
    n: [7], rings: { neck: 9 }, cuts: [2.74],
    color: (z, u, d, h) => (u > 3 ? mix(0x18191a, 0x2e2e2e, h) : u > 2.74 && d < 120 && d > 36 ? mix(0xd2c46a, 0xb8ac5c, h) : snow(h)),
    eye: { u: 2.66, deg: 70, r: 0.33, hex: 0xf2d83c, pupil: 0.45 }, mouth: { hex: 0x45463f, w: 0.12, at: [[2.6, 106], [2.8, 102], [3.1, 99], [3.5, 98]] },
    wing: { end: 6, tip: 7, prim: 0xf4f6f6, hex: (x, y, h) => snow(h * (0.6 + 0.8 * y)) },
    tail: { w: 1.4, n: 3, spread: 8, hex: () => 0xf4f6f6 },
    leg: { t: 10.4, ex: 5.6, r: 0.4, toe: 6.4, hind: 0.6, lean: 2.3, hex: 0x1c1c1d, claw: 0x101012, plume: snow },
    extra: ({ frame, K, plume }) => ({
      head: both((s) => [lay(plume(2.2, 14, s, { dir: [-1, 0.16, 0], len: 14 - 0.8 * s, w: 0.3, curl: -7.5, hex: (j) => (j ? 0xffffff : 0xe8ecee), prof: [0.9, 1, 0.7, 0.2] }), 42)]),
      trunk: both((q) => [
        ...[0, 1, 2, 3].map((k) => feather([[12, 3.4, 0.6 + 0.6 * k], [3, 4.4 - 0.3 * k, 1.3 + 0.6 * k], [-6, 3.6 - 0.6 * k, 1.5 + 0.55 * k], [-11.5 + k, 4 - 0.5 * k, 1.5 + 0.7 * k], [-13 + k, 5.6 - 0.4 * k, 1.5 + 0.8 * k]].map(([s, u, z]) => beside(frame, s * K, u * K, z * K, q)), 0.42 * K, frame(0).b, () => mix(0xffffff, 0xdfe5e8, 0.28 * k), [0.7, 1, 0.8, 0.5, 0.15])), // 背の飾り羽
        ...[0, 1, 2].map((k) => feather([[18.6 - 0.6 * k, -2.6 - 0.4 * k, 0.4 + 0.7 * k], [16.4 - 0.6 * k, -5.6 - 0.2 * k, 0.6 + 0.8 * k], [13.4 - 0.8 * k, -8.2, 0.7 + 0.8 * k]].map(([s, u, z]) => beside(frame, s * K, u * K, z * K, q)), 0.36 * K, frame(0).b, () => mix(0xffffff, 0xe2e8ea, 0.3 * k), [0.8, 1, 0.2])), // 胸の飾り羽
      ]),
    }),
  },
  /** ゴイサギ：ずんぐりして首が短く、頭と背が紺色、翼と尾は灰色、下は白。太い黒いくちばし、赤い目、後頭の白く長い羽が3本 */
  goisagi: {
    seg: [11, 25.5, 7.6, 9, 7.4], body: [13.8, 12.6], neck: [10, 7.8, 6.9], head: [5.8, 5], bill: [[0, 1.15, 1.02, 0.82], [0.35, 0.92, 0.78, 0.62], [0.72, 0.52, 0.46, 0.36], [1, 0.07, 0.08, 0.07]],
    pitch: [[-0.2, 22], [0.1, 27], [0.6, 42], [0.94, 58], [1.15, 76], [1.45, 76], [1.8, 52], [2.1, 26], [2.5, 2], [3, -8], [4, -14]],
    n: [4, 6], rings: { neck: 5, head: 8 }, cuts: [0.34, 1.12, 1.94, 2.92],
    edges: [[[0, 60], [0.9, 66], [1.1, 58], [1.5, 60], [1.94, 48], [2.2, 60], [2.5, 64], [2.8, 54], [3, 44], [4, 60]]],
    color: (z, u, d, h) => {
      if (u > 3) return d > 130 && u < 3.4 ? 0x3a3f42 : mix(0x17181a, 0x2c2d30, h);
      if (z) return u > 1 && u < 2 ? mix(0xeef0f0, 0xd2d8dc, h) : snow(h);
      if (u > 2.92) return 0xeceeee; // 額の白い線
      if (u > 1.94 || (u > 0.34 && u < 1.12)) return mix(0x24324a, 0x18223a, h);
      return u > 1 ? mix(0xd4dadf, 0xb8c0c8, h) : mix(0x9aa4ac, 0x838e98, h);
    },
    eye: { u: 2.64, deg: 68, r: 0.52, hex: 0xc81e16, pupil: 0.46 }, mouth: { hex: 0x5a5e60, w: 0.14 },
    wing: { end: 8, tip: 8.6, prim: 0x7c8792, hex: (x, y, h) => (y < 0.5 && x < 0.78 ? mix(0x24324a, 0x18223a, h) : mix(0xa2acb4, 0x86919b, h)) },
    tail: { w: 1.9, n: 3, spread: 8, hex: () => 0x8f9aa4 },
    leg: { t: 7.6, ex: 3, r: 0.56, toe: 7, hind: 0.5, lean: 1.8, hex: 0xd8b63a, claw: 0x3a3424, plume: snow },
    extra: ({ plume }) => ({ head: both((s) => [lay(plume(2.12, 8, s, { dir: [-1, -0.12, 0.05], len: 17 - s, w: 0.36, curl: -8, hex: (j) => (j ? 0xffffff : 0xe4e8ea), prof: [0.9, 1, 0.7, 0.2] }), 33), ...(s > 0 ? [lay(plume(2.1, 0, s, { dir: [-1, -0.02, 0], len: 14, w: 0.32, curl: -6.5, hex: 0xf6f8f8, prof: [0.9, 1, 0.7, 0.2] }), 33)] : [])]) }),
  },
  /** ベニヘラサギ：羽の無い灰緑色の頭、しゃもじ形のくちばし、白い首、桃色の体と翼、肩の深紅の帯、橙色がかった尾、赤い脚 */
  beniherasagi: {
    seg: [10, 28, 17, 7.4, 17], body: [14.2, 13.2], neck: [7.6, 4.6, 4.1], head: [4.9, 4.4],
    bill: [[0, 1.05, 1, 1.3], [0.35, 0.6, 0.6, 1.05], [0.62, 0.44, 0.44, 1.1], [0.78, 0.38, 0.38, 2.1], [0.9, 0.32, 0.32, 2.6], [0.97, 0.22, 0.22, 1.9], [1, 0.12, 0.12, 1.1]],
    pitch: [[-0.2, 6], [0.1, 9], [0.6, 18], [0.94, 44], [1.12, 92], [1.32, 112], [1.55, 92], [1.85, 60], [2.15, 6], [2.7, -20], [3, -26], [4, -32]],
    n: [4, 5], rings: { neck: 7, bill: 9 }, cuts: [0.96, 2.06, 2.2, 3.1], edges: [[[0, 90], [0.9, 92], [1.2, 90], [4, 90]]],
    color: (z, u, d, h) => {
      if (u > 3) return h > 0.8 ? 0x6e7466 : mix(0xb4b8a2, 0x949a86, h);
      if (u > 2.2) return u > 2.9 ? mix(0xa8ae88, 0x8c946e, h) : mix(0xb8c094, 0x98a274, h);
      if (u > 2.06) return mix(0x2a2826, 0x3c3834, h); // 首の上の黒い輪
      if (u > 0.96) return snow(h);
      return u < 0.16 ? mix(0xd83a5c, 0xc22a4c, h) : z ? mix(0xf6aabb, 0xee8ea4, h) : mix(0xf9d4da, 0xf2b6c2, h);
    },
    eye: { u: 2.66, deg: 68, r: 0.42, hex: 0xc82018, pupil: 0.45 }, mouth: { hex: 0x5e6452, w: 0.16, at: [[2.84, 104], [3.05, 98], [3.4, 92], [3.7, 90]] },
    wing: { end: 8, tip: 10, prim: (k) => mix(0xf08aa2, 0xe27490, 0.3 * k), rows: 7, hex: (x, y, h) => (x < 0.62 && y > 0.14 + 0.5 * x && y < 0.4 + 0.5 * x ? mix(0xd8264a, 0xc01c40, h) : mix(0xf59cb0, 0xea8099, h)) },
    tail: { w: 2, n: 3, spread: 8, hex: (r) => (r < 0.4 ? 0xd83a5c : 0xe8a062) },
    leg: { t: 11, ex: 6, r: 0.58, toe: 7.6, hind: 0.4, lean: 2.6, hex: 0xb8404e, claw: 0x2a2020, plume: (h) => mix(0xf6aabb, 0xee8ea4, h) },
    extra: ({ frame, K }) => ({ trunk: both((q) => [0, 1, 2].map((k) => feather([[25 - 0.8 * k, -3.2 - 0.6 * k, 0.5 + 1.1 * k], [22.4 - 0.8 * k, -6.2 - 0.4 * k, 0.7 + 1.2 * k], [19.6 - 0.8 * k, -8.4, 0.8 + 1.2 * k]].map(([s, u, z]) => beside(frame, s * K, u * K, z * K, q)), 0.7 * K, frame(0).b, () => [0xe86a88, 0xf08ca4, 0xe67a94][k], [0.8, 1, 0.2]))) }), // 胸の桃色の房
  },
};

/** 背・翼・尾の白黒のまだら（ヤマセミ）：升目の半分ごとに白黒が入れ替わる */
const pied = (i, h) => (i % 2 ? mix(0xf2f3f1, 0xd8dcdd, h) : mix(0x26282c, 0x3a3d42, h));
/** ヤマセミ（雄）：大きなぼさぼさの冠羽、白黒の細かいまだら、太く黒いくちばし、白いえり、黒い斑と錆色の胸の帯、とても短い足 */
WADE84.yamasemi = {
  seg: [11.4, 13.6, 2.3, 6, 6.8], body: [9.8, 9.4], neck: [8, 7, 6.8], head: [6.5, 5.7], bill: [[0, 1.02, 0.86, 0.76], [0.45, 0.7, 0.62, 0.5], [0.82, 0.32, 0.28, 0.23], [1, 0.05, 0.05, 0.05]],
  pitch: [[-0.2, 30], [0.1, 35], [0.5, 54], [0.95, 58], [1.4, 54], [1.8, 43], [2.1, 32], [2.4, 18], [2.7, 5], [4, -6]],
  n: [4, 2, 4], rings: { body: 8, neck: 4, head: 7, bill: 4 }, cuts: [0.98, 1.18, 3.82],
  edges: [[[0, 70], [0.9, 80], [1.2, 60], [1.6, 40], [2, 52], [2.3, 78], [2.7, 80], [3, 84], [4, 90]], [[0, 118], [0.8, 124], [1, 104], [1.3, 84], [1.8, 92], [2.2, 116], [2.6, 118], [3, 112], [4, 112]]],
  color: (z, u, d, h) => {
    if (u > 3) return u > 3.82 ? 0xd8d6c4 : mix(0x1c1d1f, 0x33353a, h);
    if (u > 1.9 && z === 0) return h > 0.8 ? 0xe8eaea : mix(0x26282c, 0x383b40, h);
    if (u > 1.18) return z === 0 ? pied(Math.floor(u * 9 + d / 14), h) : snow(h);
    if (u > 0.98) return z === 0 ? pied(Math.floor(u * 16 + d / 14), h) : mix(0xf0ece6, 0xd4a07c, h > 0.55 ? 0.75 : 0.1); // 胸の帯
    return z === 0 ? pied(Math.floor(u * 14 + d / 18), h) : z === 1 ? (h > 0.55 ? mix(0x9a9ea2, 0x7c8084, h) : snow(h)) : snow(h);
  },
  eye: { u: 2.62, deg: 70, r: 0.46, hex: 0x1a120e, ring: 0xe6e8e6, ringK: 1.22 }, mouth: { hex: 0x55585c, w: 0.14 },
  wing: { end: 5.4, tip: 7, low: -4, prim: (k, j) => ((j + k) % 2 ? 0xe8eaea : 0x2a2c30), hex: (x, y, h) => mix(0x2a2c31, 0x44474d, h) },
  tail: { w: 1.35, n: 3, spread: 6, round: 0.12, hex: (r, k) => (Math.round(r * 9 + 0.4 * k) % 2 ? 0xeceeee : 0x26282c) },
  leg: { t: 1.4, r: 0.3, toe: 2.5, hind: 0.55, lean: 0.4, sit: 0.93, thigh: 1.1, hex: 0x8a8676, claw: 0x2a2622, plume: snow },
  extra: (ctx) => {
    const { plume, line, oval, K } = ctx;
    const W = wingFace(ctx, WADE84.yamasemi, 0.003);
    return {
      head: both((s) => [
        // 冠羽：額から後頭まで、ぼさぼさに立つ白黒の羽
        ...[...Array(12)].map((_, i) => {
          const [r, c] = [i % 6, Math.floor(i / 6)];
          const f = r / 5;
          return plume(2.7 - 0.5 * f - 0.03 * c, 6 + 17 * c + 4 * (r % 2), s, { dir: [-0.8 - 0.6 * f, 1 - 0.75 * f - 0.18 * c, 0.2], len: 4 + 1.7 * Math.sin(f * 2.8) - 0.5 * c + 0.6 * (r % 2), w: 0.68, curl: (r % 2 ? 0.35 : -0.55), crest: true, hex: (j) => ((j + r + c) % 2 ? 0xf0f1f0 : 0x24262a), prof: [0.8, 1, 0.8, 0.12] });
        }),
        line([[2.96, 106], [2.7, 112], [2.4, 112], [2.1, 104], [1.86, 96]], [0.4, 0.6, 0.6, 0.55, 0.2], { hex: 0x2c2e32, side: s, lift: 0.0018 }), // 下くちばしの付け根からの黒い頬の線
        oval({ u: 2.86, deg: 62, ru: 0.5, rd: 7, hex: 0xf2f3f1, side: s, n: 7, lift: 0.0014 }), // 目の前の白い斑
      ]),
      trunk: both((q) => [
        ...lattice(3, 6, [0.94, 1.28], [78, 178], (u, d, i) => oval({ u, deg: d, ru: 0.34, rd: 4, hex: i % 4 === 1 ? 0xb8683c : 0x2a2c30, side: q, n: 5, lift: 0.0016 })), // 胸の帯の黒と錆色の斑
        ...lattice(11, 6, [0.13, 1.02], [2, 98], (u, k) => surfLine(W, [[u, k - 4.8], [u - 0.004, k + 4.8]], 0.32 * K, { hex: 0xf4f5f3, side: q, lift: 0 })), // 翼の細かい白い横斑
      ]),
    };
  },
};
