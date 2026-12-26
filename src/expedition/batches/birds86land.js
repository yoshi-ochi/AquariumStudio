import { loft, mix } from '../creatureKit.js';
import { both } from '../creatureZone.js';
import { beside, feather } from '../creatureBirdKit.js';
import { beak, foot, parrot, perky, snow } from './birds86kit.js';

/**
 * 第86弾の森と草原の鳥7種（参照なし型）。長さは cm。数値と出典は docs/model/batches/86.md。
 * 体つきの違い：オウギバトは水平で小さな頭／コガネメキシコインコは細身で尾が長い／モモイロインコはずんぐり・尾が短い／オオサイチョウは大きなくちばしと長い尾／
 * コキンチョウは細身で尾がとがる／カンムリシロムクは脚が長い／ブンチョウは丸い胸と太いくちばし
 */
/** オオサイチョウの角質突起：頭の上からくちばしの中ほどへ載る。上は平らで中央がくぼみ、前は二又に終わる */
function casque({ frame, sOf, K }) {
  const T = [[2.3, 1.6, 3.4, 4.6], [2.46, 2.7, 2.8, 6.6], [2.75, 3.1, 2.4, 7.4], [3.05, 3.1, 1.8, 7.4], [3.24, 2.9, 1.4, 6.8], [3.36, 2.5, 1.4, 5.6]]; // [u, 半幅, 下, 上]
  const rings = T.map(([u, w, lo, hi], i) => {
    const s = sOf(u);
    const lean = (y) => s + ((i > 3 ? 0.16 : i ? 0 : -0.1) * (y - lo)) * K; // 前の端は上ほど前へ出る
    const at = (y, x) => beside(frame, lean(y), y * K, Math.abs(x) * K, x < 0 ? -1 : 1).toArray();
    const mid = (lo + hi) / 2;
    return [at(lo, w * 0.8), at(mid, w), at(hi, w * 0.92), at(hi - 0.7, 0), at(hi, -w * 0.92), at(mid, -w), at(lo, -w * 0.8), at(lo - 0.6, 0)];
  });
  return loft(rings, (j, i) => (j === 4 || (j === 0 && i !== 2 && i !== 3) ? 0x1c1a18 : i === 2 || i === 3 ? 0xf0b428 : j % 2 ? 0xf4cc3c : 0xeec030), { capStart: true, capEnd: true });
}

export const LAND86 = {
  ougibato: {
    seg: [27, 31, 7.4, 5.4, 3.3], body: [19, 17.4], neck: [9.4, 5.6, 4.8], head: [4.8, 3.9], bill: [[0, 0.72, 0.62, 0.55], [0.55, 0.55, 0.42, 0.36], [1, 0.08, 0.1, 0.08]],
    pitch: [[-0.2, -6], [0.1, -2], [0.6, 16], [0.92, 44], [1.2, 78], [1.6, 84], [1.92, 50], [2.2, 8], [2.7, -4], [4, -14]],
    n: [4, 4], rings: { body: 7, neck: 4, head: 4, bill: 2 }, cuts: [0.44, 1.02], edges: [[[0, 84], [0.44, 86], [0.8, 74], [1, 70], [1.1, 80], [4, 90]]],
    color: (z, u, d, h) => (u > 3 ? mix(0x5a6470, 0x444c58, h) : z && u > 0.44 && u < 1.02 ? mix(0x7e2c42, 0x621e34, h) : z ? mix(0x5a7ca6, 0x486690, h) : mix(0x587ca8, 0x44628c, h)),
    eye: { u: 2.56, deg: 64, r: 0.36, hex: 0xd01c1c, pupil: 0.45 },
    wing: { end: 10, tip: 12, n: 3, rows: 5, low: -10, prim: 0x3a5478, hex: (x, y, h) => (x > 0.33 && x < 0.57 && y > 0.2 ? (x > 0.45 ? mix(0x7e2c42, 0x662238, h) : mix(0xc4d6e6, 0xa8c0d8, h)) : mix(0x5478a4, 0x40608c, h)) }, // 淡い青の帯と、その後ろのえび茶
    tail: { w: 3, n: 3, spread: 6, round: 0.12, hex: (r) => (r > 0.86 ? 0xa8c0d8 : 0x46668f) },
    leg: { t: 9, ex: 1, r: 0.85, toe: 5.6, hind: 0.5, lean: 2.2, sit: 1, thigh: 3.6, hex: 0x9a4a5c, claw: 0x2a2226, plume: (h) => mix(0x5a7ca6, 0x486690, h) },
    extra: ({ line, oval, plume }) => ({ head: both((s) => [
      oval({ u: 2.6, deg: 66, ru: 1.05, rd: 20, hex: 0x141a26, side: s, n: 9, lift: 0.0005 }), line([[3.02, 84], [2.86, 76], [2.66, 68]], 0.9, { hex: 0x141a26, side: s, lift: 0.0008 }), // 顔の黒い仮面
      ...[0.42, 0.18, -0.06, -0.32, -0.6, -0.94, -1.4, -2.1].map((f, i) => plume(2.74 - 0.066 * i, 3 + 3 * (i % 2), s, { dir: [f, 1, 0], crest: true, len: 10.4 - 0.35 * Math.abs(i - 3), w: 1.25, curl: 0, lift: -0.002, hex: (j) => [0x5c84b4, 0x7098c4, 0xf2f6fa][j], prof: [0.14, 0.24, 1, 0.8] })), // レースの扇：細い軸と、先の白い広がり
    ]) }),
  },
  koganemekishiko: {
    seg: [13.6, 9.1, 2.6, 3.5, 2], body: [5.9, 5.5], neck: [4.5, 3.9, 3.8], head: [4, 3.4], bill: beak(1.05, 0.95, 0.6), pitch: parrot(56, 26),
    n: [4, 4], rings: { body: 6, neck: 3, head: 6, bill: 4 }, cuts: [0.5, 2.3], edges: [[[0, 78], [0.9, 82], [2, 74], [2.6, 40], [3, 30], [4, 70]]],
    color: (z, u, d, h) => (u > 3 ? mix(0x1c1a1a, 0x343030, h) : z ? (u > 2.3 ? mix(0xf07a22, 0xe45e1a, h) : u > 0.7 ? mix(0xf8b826, 0xf09a22, h) : mix(0xf07e24, 0xe4601c, h)) : mix(0xf8cc24, 0xf0b41a, h)),
    eye: { u: 2.64, deg: 60, r: 0.24, hex: 0x2a1610, ring: 0xe0e0dc, ringK: 1.7 },
    wing: { end: 4, tip: 6.6, n: 3, rows: 5, low: -6, prim: 0x1c4a9c, hex: (x, y, h) => (x > 0.7 || (y > 0.78 && x > 0.34) ? mix(0x2a5cb0, 0x1c4490, h) : x > 0.5 || (y > 0.56 && x > 0.3) ? mix(0x3c9c44, 0x2a7e36, h) : mix(0xf8c824, 0xeeae1a, h)) },
    tail: { w: 0.8, n: 3, spread: 4, round: 0.5, hex: (r) => (r > 0.72 ? 0x2a56a0 : 0x6e8c34) },
    leg: { t: 1.5, r: 0.23, toe: 2.2, zygo: true, lean: 0.3, sit: 0.96, thigh: 0.9, hex: 0x6a6668, claw: 0x2a2628, plume: (h) => mix(0xf07e24, 0xe4601c, h) },
    extra: ({ oval }) => ({ head: both((s) => [oval({ u: 2.34, deg: 82, ru: 0.7, rd: 20, hex: 0xec6420, side: s, n: 9 })]) }), // 耳のあたりの赤み
  },
  momoiroinko: {
    seg: [11.6, 13.6, 3, 4.9, 2.5], body: [9.6, 9.2], neck: [7.4, 6.3, 6], head: [5.8, 5.2], bill: beak(1.35, 1.25, 0.8), pitch: parrot(44, 28),
    n: [4, 5], rings: { body: 6, neck: 3, head: 6, bill: 4 }, cuts: [0.24, 2.16], edges: [[[0, 74], [0.9, 78], [1.3, 66], [1.8, 58], [2.2, 54], [3, 50], [4, 70]]],
    color: (z, u, d, h) => (u > 3 ? mix(0xe8dcc4, 0xd0c4a8, h) : z ? (u < 0.24 ? mix(0xc4c6ca, 0xacb0b6, h) : mix(0xe8607e, 0xd84a6c, h)) : u > 2.16 ? mix(0xf6c4cc, 0xf0aebc, h) : u > 1.5 ? mix(0xeca0b0, 0xe48a9e, h) : mix(0xb2b6bc, 0x969ca4, h)),
    eye: { u: 2.62, deg: 60, r: 0.31, hex: 0x1c100c, ring: 0xc89aa0, ringK: 1.6 },
    wing: { end: 5.4, tip: 8.2, n: 3, rows: 5, prim: 0x5c6068, hex: (x, y, h) => (x > 0.7 ? mix(0x787c84, 0x62666e, h) : mix(0xb0b4ba, 0x949aa2, h)) },
    tail: { len: 13.8, w: 1.6, n: 2, spread: 7, hex: (r) => (r > 0.7 ? 0x5c6068 : 0x9ca0a8) },
    leg: { t: 2.4, r: 0.4, toe: 3.6, zygo: true, lean: 0.5, sit: 0.96, thigh: 1.5, hex: 0x7a787c, claw: 0x2c2a2c, plume: (h) => mix(0xe8607e, 0xd84a6c, h) },
    extra: ({ plume }) => ({ head: both((s) => [0, 1, 2, 3].map((i) => plume(2.76 - 0.13 * i, 6 + 5 * i, s, { dir: [-1, 0.22 + 0.06 * i, 0], crest: true, len: 4.8 - 0.4 * i, w: 0.9, curl: 0.2, hex: (j) => (j ? 0xf8d4d8 : 0xf2b8c4), prof: [0.8, 1, 0.8, 0.2] }))) }), // 低くねた淡い桃色の冠羽
  },
  oosaichou: {
    seg: [37, 34, 15, 10.6, 21], body: [18.6, 17], neck: [11, 8.2, 7.8], head: [9, 7.6],
    bill: [[0, 3.1, 3.1, 2.1], [0.25, 2.7, 2.6, 1.8], [0.55, 2.1, 1.9, 1.3], [0.82, 1.2, 1, 0.75], [1, 0.12, 0.12, 0.12]],
    pitch: [[-0.2, 8], [0.1, 12], [0.55, 34], [0.95, 52], [1.35, 72], [1.75, 66], [2.05, 30], [2.4, 6], [3, -6], [3.5, -20], [4, -44]],
    n: [4, 4], rings: { body: 7, neck: 4, head: 6, bill: 5 }, cuts: [0.2, 0.98, 2.42, 3.06], edges: [[[0, 80], [2, 84], [3, 84], [4, 92]]],
    color: (z, u, d, h) => {
      const black = mix(0x171619, 0x2a282c, h);
      if (u > 3) return u < 3.06 ? black : z ? mix(0xf4e4ac, 0xe8d088, h) : mix(0xf4c434, 0xe8ac20, h);
      if (u > 2.42) return black;
      return u > 0.98 ? mix(0xf6efd4, u > 1.5 ? 0xf0dc9c : 0xf2d47c, h) : u < 0.2 ? snow(h) : black;
    },
    eye: { u: 2.66, deg: 70, r: 0.72, hex: 0xe03420, pupil: 0.42, ring: 0x6a4644, ringK: 1.5 }, mouth: { hex: 0x3a2a18, w: 0.3, at: [[3.02, 98], [3.3, 96], [3.6, 95], [3.9, 95]] },
    wing: { end: 11, tip: 13, n: 3, rows: 5, low: -6, prim: (k, j) => (j > 2 ? 0xf4ecd0 : 0x18171a), hex: (x, y, h) => (x > 0.3 && x < 0.58 && y > 0.18 ? mix(0xf6e8b4, 0xecd48c, h) : x > 0.88 && y > 0.5 ? 0xf2ead0 : mix(0x18171a, 0x2a292d, h)) },
    tail: { w: 3.6, n: 2, spread: 6, round: 0.1, hex: (r) => (r > 0.66 && r < 0.9 ? 0x18171a : 0xf6f4ea) },
    leg: { t: 7, r: 0.95, toe: 6, hind: 0.6, lean: 1.6, sit: 0.94, thigh: 3.4, hex: 0x7c8468, claw: 0x26241f, plume: snow },
    extra: (ctx) => ({ head: [casque(ctx), ...both((s) => [[2.2, 14], [2.06, 34], [1.9, 20]].map(([u, deg]) => ctx.plume(u, deg, s, { dir: [-1, 0.3, 0], len: 5.6, w: 1, curl: -1.6, hex: 0xf4e4ac, prof: [0.8, 1, 0.7, 0.1] })))] }), // 首の後ろの毛羽立った羽
  },
  kokinchou: {
    seg: [4.2, 4.6, 1.4, 1.95, 1.1], body: [3.6, 3.4], neck: [2.7, 2.35, 2.25], head: [2.3, 2.1], bill: [[0, 0.48, 0.42, 0.42], [0.45, 0.32, 0.27, 0.27], [1, 0.03, 0.03, 0.03]], pitch: perky(44, 26),
    n: [4, 4], rings: { body: 6, neck: 3, head: 7, bill: 2 }, cuts: [0.24, 0.74, 1.22, 1.86, 2.04, 2.18, 3.6], edges: [[[0, 74], [0.9, 80], [1.3, 80], [1.9, 92], [2.6, 112], [3, 122], [4, 90]]],
    color: (z, u, d, h) => {
      if (u > 3) return u > 3.6 ? 0xd8402c : mix(0xf0ead8, 0xdcd4bc, h);
      if (u > 2.18) return z ? mix(0x17171a, 0x28282c, h) : mix(0xe4281e, 0xc81c14, h); // 赤い顔と黒いのど
      if (u > 2.04) return 0x17171a;
      if (u > 1.86) return mix(0x4cc8e0, 0x34b0d0, h); // 空色の輪
      if (!z) return u < 0.24 ? mix(0x50b8d8, 0x389cc4, h) : mix(0x52ac40, 0x3c9234, h);
      return u > 1.22 ? mix(0x7a3cb0, 0x642c98, h) : u > 0.74 ? mix(0x8a44bc, 0x7032a4, h) : u > 0.24 ? mix(0xf8dc2c, 0xeec41c, h) : snow(h);
    },
    eye: { u: 2.62, deg: 62, r: 0.18, hex: 0x140c0a, ring: 0xc8a8a0, ringK: 1.4 },
    wing: { end: 1.5, tip: 2.3, n: 3, rows: 4, prim: 0x4a4238, hex: (x, y, h) => (y > 0.74 && x > 0.5 ? 0x5a5040 : mix(0x4ea43c, 0x388a32, h)) },
    tail: { len: 3, w: 0.42, n: 2, spread: 6, round: 0.3, hex: () => 0x17171a },
    leg: foot(1.4, 0.08, 1.2, 0xe0a898, { plume: (h) => mix(0xf8dc2c, 0xeec41c, h) }),
    extra: ({ frame, K }) => ({ trunk: both((q) => [feather([0, 0.4, 0.75, 1].map((r) => beside(frame, -(0.1 + 4.1 * r) * K, (0.12 + 0.1 * r) * K, (0.1 + 0.12 * r) * K, q)), 0.2 * K, frame(0).b, () => 0x1c1c20, [1, 0.9, 0.5, 0.12])]) }), // 中央の針のような2枚
  },
  shiromuku: {
    seg: [7.4, 9.4, 2.2, 3.4, 2.6], body: [6.6, 6.2], neck: [4.7, 3.9, 3.7], head: [3.7, 3.2], bill: [[0, 0.46, 0.42, 0.36], [0.5, 0.34, 0.28, 0.22], [1, 0.04, 0.04, 0.04]], pitch: perky(40, 14),
    n: [8], rings: { body: 6, neck: 3, head: 5, bill: 3 }, cuts: [3.5],
    color: (z, u, d, h) => (u > 3.5 ? mix(0xe8c860, 0xd8b448, h) : u > 3 ? mix(0x8a8c88, 0x747670, h) : snow(h)),
    eye: { u: 2.6, deg: 64, r: 0.25, hex: 0x3a2a22 },
    wing: { end: 2.8, tip: 4.6, n: 3, rows: 5, prim: (k, j) => (j > 1 ? 0x1a1a1e : 0xf2f4f4), hex: (x, y, h) => snow(h * (0.6 + 0.8 * y)) },
    tail: { w: 0.95, n: 2, spread: 8, round: 0.06, hex: (r) => (r > 0.8 ? 0x1a1a1e : 0xf4f6f6) },
    leg: { t: 3.4, ex: 0.2, r: 0.2, toe: 2.6, hind: 0.7, lean: 1, sit: 0.96, thigh: 1, hex: 0x8a9cb0, claw: 0x3a3e46, plume: snow },
    extra: ({ oval, line, plume }) => ({ head: both((s) => [
      oval({ u: 2.58, deg: 66, ru: 0.72, rd: 21, hex: 0x2c78dc, side: s, n: 11, lift: 0.0006 }), line([[2.52, 68], [2.32, 74], [2.14, 78]], [0.95, 0.6, 0.08], { hex: 0x2c78dc, side: s, lift: 0.0009 }), line([[2.62, 66], [2.8, 74], [2.96, 82]], [0.7, 0.4, 0.1], { hex: 0x2c78dc, side: s, lift: 0.0009 }), // 目のまわりの青い皮膚
      ...[[2.56, 6, 4.6, -1.8], [2.44, 14, 5.4, -2.4], [2.32, 8, 5.8, -3], [2.2, 24, 5.2, -3]].map(([u, deg, len, curl]) => plume(u, deg, s, { dir: [-1, 0.62, 0], crest: true, len, w: 0.5, curl, hex: 0xf8fafa, prof: [0.8, 1, 0.8, 0.15] })), // 後ろへ垂れる長い冠羽
    ]) }),
  },
  bunchou: {
    seg: [5, 5.3, 1.5, 2.1, 1.6], body: [4.5, 4.3], neck: [3.3, 2.9, 2.75], head: [2.75, 2.5], bill: [[0, 0.78, 0.66, 0.62], [0.35, 0.68, 0.52, 0.5], [0.72, 0.38, 0.27, 0.27], [1, 0.03, 0.03, 0.03]], pitch: perky(34, 2),
    n: [3, 2, 3], rings: { body: 6, neck: 3, head: 7, bill: 3 }, cuts: [0.22, 0.66, 1.74, 2.12], plump: 0.57,
    edges: [[[0, 74], [0.9, 80], [1.8, 70], [2.1, 66], [2.3, 58], [2.6, 78], [2.9, 98], [3, 104], [4, 70]], [[0, 100], [0.9, 104], [1.8, 120], [2.1, 132], [2.35, 140], [2.6, 134], [2.9, 110], [3, 108], [4, 110]]],
    color: (z, u, d, h) => {
      if (u > 3) return mix(0xee6a78, 0xdc4c60, h);
      if (u > 1.74) return z === 1 && u > 1.9 ? snow(h * 0.6) : mix(0x17181c, 0x2a2b30, h); // 黒い頭に白いほお
      if (u < 0.22) return z ? snow(h) : mix(0x1c1d21, 0x2c2d32, h);
      return z && u < 0.66 ? mix(0xdcb0ac, 0xc89a98, h) : z ? mix(0x9aa6b2, 0x8492a0, h) : mix(0x8c99a8, 0x74828f, h);
    },
    eye: { u: 2.58, deg: 62, r: 0.19, hex: 0x2a100c, ring: 0xe04858, ringK: 1.6 },
    wing: { end: 1.7, tip: 2.6, n: 3, rows: 4, prim: 0x2c2e34, hex: (x, y, h) => mix(0x8896a5, 0x6e7c8b, h) },
    tail: { w: 0.55, n: 2, spread: 6, round: 0.1, hex: () => 0x17181c },
    leg: foot(1.8, 0.11, 1.5, 0xeaa0a0, { thigh: 0.55, plume: (h) => mix(0xdcb0ac, 0xc89a98, h) }),
  },
};
