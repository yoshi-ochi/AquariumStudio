import { mix } from './creatureKit.js';
import { both } from './creatureZone.js';
import { V } from './creatureSpineKit.js';
import { beside, feather } from './creatureBirdKit.js';

/**
 * 渡りの小鳥と身近な小鳥9種（第56弾。参照なし型）。組み立ては creatureBirdBuild.js。長さは cm。雄の成鳥。
 * 出典：全長・体重は Wikipedia（英語版の本文を確認。キビタキとサンコウチョウは Gemini）、尾・くちばし・ふしょ・色の並びは Gemini の調べ（バードリサーチ・Dibird など）。
 * | 種 | 全長 | 体重 g | 尾 | くちばし | ふしょ |
 * |---|---|---|---|---|---|
 * | ツバメ | 17〜19（尾の飾り2〜7を含む） | 16〜22 | 7.7〜11 | 0.7〜0.9 | 1.0〜1.2 |
 * | ジョウビタキ | 14〜15 | 11〜20 | 5.6〜6.8 | 1.0〜1.4 | 2.1〜2.4 |
 * | キビタキ | 12〜14 | 12〜18 | 4.8〜5.4 | 1.0〜1.3 | 1.5〜1.7 |
 * | オオルリ | 16〜17 | 25 | 5.6〜7.2 | 1.0〜1.5 | 1.4〜1.7 |
 * | メジロ | 10〜12 | 9.8〜12.8 | 3.6〜4.4 | 0.9〜1.3 | 1.7〜1.9 |
 * | スズメ | 12.5〜14 | 24 | 4.8〜5.9 | 0.9〜1.2 | 1.5〜1.9 |
 * | キレンジャク | 19〜23 | 55 | 6〜7 | 1.0〜1.2 | 2.0〜2.4 |
 * | サンコウチョウ | 35〜45 | 18〜19 | 25〜31（中央の2枚） | 1.3〜1.5 | 1.5〜1.8 |
 * | シマエナガ（冬） | 13〜15（尾7〜9を含む） | 5.5〜9.5 | 7.2〜8.8 | 0.5〜0.8 | 1.5〜1.9 |
 * 推定：羽をふくらませた胴と頭の大きさ、立つ角度。
 */
const snow = (h) => mix(0xf7f8f8, 0xd2d8dc, h * 0.35);
const peg = (t, w, tip = 0.03) => [[0, t, t, w], [0.45, t * 0.66, t * 0.62, w * 0.62], [1, tip, tip, tip]];
/** 小鳥の立ち方：a 胴の起き方（度） */
const perky = (a, tail = a * 0.3) => [[-0.2, tail], [0.1, tail + 3], [0.55, a], [0.95, a + 14], [1.4, a + 26], [1.8, a + 8], [2.2, 14], [2.7, 0], [4, -6]];
const foot = (t, r, toe, hex, more) => ({ t, r, toe, hind: 0.75, hex, claw: 0x1c1816, lean: 0.35 * t, sit: 0.95, thigh: 0.42, ...more });

export const SONG = {
  barnswallow: {
    seg: [9.6, 5.6, 1, 1.9, 0.85], body: [3.4, 3.2], neck: [2.7, 2.3, 2.15], head: [2.15, 2], bill: peg(0.2, 0.32), pitch: perky(24, 1),
    n: [4, 2, 3], rings: { neck: 3, head: 7, bill: 2 }, cuts: [1.2, 1.5, 2.74],
    edges: [[[0, 78], [0.9, 82], [1.5, 88], [2, 96], [2.6, 96], [3, 60], [4, 70]], [[0, 110], [4, 110]]],
    color: (z, u, d, h) => {
      const navy = mix(0x1a2a56, h > 0.6 ? 0x2c4a8c : 0x121c3c, h);
      if (u > 3) return 0x16161a;
      if (z === 0) return u > 2.74 && d < 60 ? mix(0x8a2e1c, 0x6e2214, h) : navy;
      if (u > 1.5) return mix(0x963420, 0x742616, h);
      return u > 1.2 ? navy : mix(0xf6f0e4, 0xe4d8c4, h);
    },
    eye: { u: 2.5, deg: 66, r: 0.17, hex: 0x100c0a },
    wing: { end: 2.6, tip: 6.4, prim: 0x1a1c24, w: 0.1, hex: (x, y, h) => (h > 0.62 ? 0x2c4a8c : mix(0x1a2a56, 0x141e3e, h)) },
    tail: { len: 4.6, w: 0.42, n: 4, spread: 8, round: -1.08, hex: (r, k) => (r > 0.35 && r < 0.62 && k > 1 && k < 4 ? 0xe8e4dc : 0x182244) },
    leg: foot(1.1, 0.075, 1.1, 0x2a2422, { plume: (h) => mix(0xf6f0e4, 0xe4d8c4, h) }),
  },
  jobitaki: {
    seg: [6.2, 5, 1, 1.9, 1.15], body: [3.7, 3.5], neck: [2.7, 2.3, 2.2], head: [2.25, 2.05], bill: peg(0.17, 0.18), pitch: perky(34, 6),
    n: [3, 3, 3], rings: { neck: 3, head: 7, bill: 2 }, cuts: [0.16, 1.1], edges: [[[0, 74], [0.9, 78], [1.4, 66], [2, 60], [2.5, 54], [2.9, 40], [3, 50], [4, 60]], [[0, 120], [4, 120]]],
    color: (z, u, d, h) => (u > 3 ? 0x17171a : u > 1.1 ? (z === 0 ? mix(0xc0c8d0, 0x98a2ac, h) : mix(0x151517, 0x28282a, h)) : z === 0 ? (u < 0.16 ? 0xd8662a : mix(0x1a1a1c, 0x2e2c2c, h)) : mix(0xe07a2e, 0xc86420, h)),
    eye: { u: 2.54, deg: 66, r: 0.17, hex: 0x0c0a0a },
    wing: { end: 1.9, tip: 2.6, prim: 0x221e1c, hex: (x, y, h) => (x > 0.42 && x < 0.66 && y > 0.5 && y < 0.84 ? 0xf4f4f2 : mix(0x1a1a1c, 0x302c2a, h)) },
    tail: { w: 0.52, n: 3, spread: 7, hex: (r, k) => (k < 1 ? 0x2a1c18 : 0xd8662a) },
    leg: foot(2.25, 0.08, 1.5, 0x17171a, { ex: 0.25, plume: (h) => mix(0xe07a2e, 0xc86420, h) }),
  },
  kibitaki: {
    seg: [5.1, 4.8, 1, 1.9, 1.1], body: [3.5, 3.3], neck: [2.6, 2.25, 2.15], head: [2.2, 2.05], bill: peg(0.18, 0.22), pitch: perky(40, 12),
    n: [3, 2, 4], rings: { neck: 3, head: 8, bill: 2 }, cuts: [0.3, 1.05],
    edges: [[[0, 74], [0.9, 78], [1.5, 70], [2.05, 34], [2.3, 30], [2.7, 26], [3, 40], [4, 60]], [[0, 100], [0.9, 98], [1.5, 100], [2.05, 60], [2.3, 52], [2.7, 48], [2.92, 60], [3, 80], [4, 100]]],
    color: (z, u, d, h) => {
      const black = mix(0x151517, 0x2a2828, h);
      if (u > 3) return 0x1c1e24;
      if (u > 2.05) return z === 1 ? mix(0xf6c82a, 0xe8b41c, h) : z && d > 128 ? mix(0xf08a1c, 0xe07a14, h) : black; // 眉の黄色とのどの橙色
      if (z === 0) return u < 0.3 ? mix(0xf2c42a, 0xe4b01c, h) : black;
      if (u > 1.05) return z === 1 ? black : mix(0xf29a1c, 0xe88a18, h);
      return u > 0.5 ? mix(0xf4b824, 0xe8a81c, h) : mix(0xf6e6a8, 0xf0ecd8, h);
    },
    eye: { u: 2.54, deg: 70, r: 0.18, hex: 0x0c0a0a },
    wing: { end: 1.7, tip: 2.6, prim: 0x201c1a, hex: (x, y, h) => (x > 0.3 && x < 0.62 && y < 0.5 && y > 0.16 ? 0xf6f6f4 : mix(0x161618, 0x2c2a2a, h)) },
    tail: { w: 0.5, n: 3, spread: 6, hex: () => 0x161618 },
    leg: foot(1.65, 0.08, 1.3, 0x3a3e48, { ex: 0.1, plume: (h) => mix(0xf6e6a8, 0xf0ecd8, h) }),
  },
  ooruri: {
    seg: [6.4, 5.8, 1.2, 2.2, 1.25], body: [4.1, 3.85], neck: [3, 2.5, 2.4], head: [2.5, 2.25], bill: peg(0.2, 0.24), pitch: perky(46, 18),
    n: [4, 5], rings: { neck: 3, head: 7, bill: 2 }, cuts: [0.72], edges: [[[0, 74], [0.72, 84], [0.95, 72], [1.5, 64], [2, 58], [2.5, 50], [2.9, 40], [3, 50], [4, 60]]],
    color: (z, u, d, h) => (u > 3 ? 0x17181c : z === 0 ? (u > 2 ? mix(0x3a82e0, 0x2866c8, h) : mix(0x2458b8, 0x1a3f94, h)) : u > 0.72 ? mix(0x14161c, 0x222a3c, h) : snow(h)),
    eye: { u: 2.54, deg: 66, r: 0.19, hex: 0x0c0a0a },
    wing: { end: 2.1, tip: 3.3, prim: 0x1c2030, hex: (x, y, h) => (y > 0.84 ? 0x1a2444 : mix(0x2a62c4, 0x1a4098, h)) },
    tail: { w: 0.6, n: 3, spread: 6, hex: (r, k) => (k > 1 && r < 0.5 ? 0xf0f2f4 : 0x1f4ca8) },
    leg: foot(1.65, 0.09, 1.5, 0x26262a, { ex: 0.1, plume: snow }),
  },
  mejiro: {
    seg: [4, 4.4, 0.9, 1.75, 1.05], body: [3.2, 3.05], neck: [2.4, 2.05, 1.95], head: [2.02, 1.85], bill: peg(0.14, 0.13), pitch: perky(30, 8),
    n: [4, 2, 3], rings: { neck: 3, head: 7, bill: 2 }, cuts: [0.14, 1.0], edges: [[[0, 74], [0.9, 82], [1.4, 92], [2.6, 104], [3, 96], [4, 90]], [[0, 118], [4, 118]]],
    color: (z, u, d, h) => (u > 3 ? 0x2c2e30 : z === 0 ? (u > 1.9 ? mix(0x9cae34, 0x86982a, h) : mix(0x8a9c30, 0x6e8026, h)) : u > 1.0 || u < 0.14 ? mix(0xf2d43a, 0xe4c42c, h) : z === 1 ? mix(0xd0b0a0, 0xb8988a, h) : mix(0xf0ece6, 0xdcd4cc, h)),
    eye: { u: 2.6, deg: 66, r: 0.17, hex: 0x5a2c14, pupil: 0.55, ring: 0xffffff, ringK: 2 },
    wing: { end: 1.5, tip: 2.3, prim: 0x4a4e2c, hex: (x, y, h) => (y > 0.84 ? 0x4e542c : mix(0x8c9e32, 0x6c7e26, h)) },
    tail: { w: 0.42, n: 3, spread: 6, round: -0.05, hex: () => 0x5e6a2c },
    leg: foot(1.75, 0.075, 1.2, 0x5a6674, { ex: 0.1, plume: (h) => mix(0xf0ece6, 0xdcd4cc, h) }),
  },
  suzume: {
    seg: [5.4, 5.1, 1, 1.95, 1.05], body: [3.95, 3.75], neck: [3, 2.55, 2.4], head: [2.45, 2.2], bill: [[0, 0.42, 0.36, 0.36], [0.5, 0.27, 0.22, 0.22], [1, 0.03, 0.03, 0.03]], pitch: perky(32, 6),
    n: [3, 3, 3], rings: { neck: 4, head: 8, bill: 2 }, cuts: [1.5, 1.66, 2.8],
    edges: [[[0, 74], [0.9, 78], [1.5, 80], [2, 62], [2.5, 54], [3, 52], [4, 60]], [[0, 112], [1.4, 112], [1.7, 128], [2.2, 134], [2.6, 116], [2.84, 78], [3, 60], [4, 100]]],
    color: (z, u, d, h) => {
      if (u > 3) return mix(0x1c1a1a, 0x32302e, h);
      if (u > 1.66) return z === 0 ? mix(0x7a3e20, 0x5e2c16, h) : z === 1 ? snow(h * 0.6) : mix(0x17151a, 0x2a2624, h);
      if (z === 0) return u > 1.5 ? 0xf0ece6 : u < 0.2 ? mix(0xa8845c, 0x8a6a46, h) : h > 0.62 ? 0x2c201a : mix(0xa06e42, 0x7e5230, h);
      return z === 1 ? mix(0xd8ccb8, 0xb8a88e, h) : mix(0xece6da, 0xd4ccbe, h);
    },
    eye: { u: 2.6, deg: 58, r: 0.17, hex: 0x120c0a },
    wing: { end: 1.8, tip: 2.3, prim: 0x4a3626, hex: (x, y, h, k) => (x > 0.3 && x < 0.42 && y > 0.16 ? 0xf0e8da : k ? mix(0xb07c4a, 0x8e5e38, h) : mix(0x4a3424, 0x34261c, h)) },
    tail: { w: 0.52, n: 3, spread: 6, round: -0.04, hex: () => 0x5c432e },
    leg: foot(1.7, 0.095, 1.45, 0xc89880, { ex: 0.05, plume: (h) => mix(0xe0d8ca, 0xc4b8a4, h) }),
    extra: ({ oval }) => ({ head: both((s) => [oval({ u: 2.34, deg: 94, ru: 0.36, rd: 15, hex: 0x1a1718, side: s, n: 9 })]) }), // 頬の黒い斑
  },
  kirenjaku: {
    seg: [6.5, 7.6, 1.8, 2.6, 1.1], body: [5.7, 5.3], neck: [4.3, 3.5, 3.2], head: [3.1, 2.75], bill: [[0, 0.3, 0.28, 0.32], [0.55, 0.22, 0.18, 0.2], [1, 0.05, 0.05, 0.05]], pitch: perky(46, 24),
    n: [3, 2, 3], rings: { neck: 3, head: 8, bill: 2 }, cuts: [0.2, 2.76],
    edges: [[[0, 74], [0.9, 80], [2, 60], [2.3, 52], [2.6, 48], [3, 40], [4, 60]], [[0, 110], [1.6, 110], [2, 84], [2.3, 76], [2.6, 78], [3, 92], [4, 100]]],
    color: (z, u, d, h) => {
      const buff = mix(0xb89a86, 0x9a7e6c, h);
      if (u > 3) return 0x1c1c1e;
      if (u > 2.08) return z === 1 ? 0x17161a : z && d > 134 ? 0x1c181a : z === 0 && u > 2.76 ? mix(0xa85a34, 0x8a4424, h) : mix(0xc49a80, 0xa87c62, h);
      if (z === 0) return u < 0.3 ? mix(0x98a0a6, 0x7e868e, h) : mix(0xa48a78, 0x86705f, h);
      return u < 0.2 ? mix(0x9a4a24, 0x7e3818, h) : u < 0.5 && z === 2 ? mix(0xb4aeaa, 0x9c9692, h) : buff;
    },
    eye: { u: 2.56, deg: 64, r: 0.2, hex: 0x4a1a14 },
    wing: { end: 2.7, tip: 4.4, prim: (k, j) => (j > 2 ? (k % 2 ? 0xf0cc28 : 0xf4f4f0) : 0x1c1a1c), hex: (x, y, h) => (y > 0.67 && x > 0.45 ? 0x201e20 : y > 0.5 && x > 0.28 && x < 0.4 ? 0xf2f2ee : mix(0xa08876, 0x857060, h)) },
    tail: { w: 0.72, n: 3, spread: 6, round: 0.02, hex: (r) => (r > 0.86 ? 0xf2cc1e : r > 0.5 ? 0x1c1c20 : 0x8a9298) },
    leg: foot(2.1, 0.12, 1.7, 0x1c1a1a, { thigh: 0.62, plume: (h) => mix(0xb4aeaa, 0x9c9692, h) }),
    extra: ({ plume, on, sOf, K, frame }) => ({
      head: both((s) => [0, 1].map((i) => plume(2.5 - 0.14 * i, 6 + 14 * i, s, { dir: [-1, 0.36, 0], crest: true, len: 3.1 - 0.5 * i, w: 0.9, curl: 0.5, prof: [0.8, 1, 0.7, 0.08], hex: (j) => (j ? 0xb0846a : 0xc49a80) }))), // とがった冠羽
      trunk: both((q) => [0, 1, 2].map((i) => feather([[1.2, 0.35 - 0.3 * i, 2.1], [0.1, 0.45 - 0.35 * i, 1.75], [-0.6, 0.45 - 0.38 * i, 1.55]].map(([s, u, z]) => beside(frame, s * K, u * K, z * K, q)), 0.12 * K, V(0, 1, 0), () => 0xd8281e, [1, 1, 0.6]))), // 次列風切の先の赤い蝋のような板
    }),
  },
  sankocho: {
    seg: [28, 5.4, 1.1, 2.1, 1.4], body: [3.5, 3.3], neck: [2.7, 2.35, 2.2], head: [2.3, 2.05], bill: peg(0.26, 0.4), pitch: [[-0.2, -8], [0.1, -4], [0.5, 22], [0.9, 48], [1.4, 60], [1.8, 40], [2.2, 14], [2.7, 0], [4, -4]],
    n: [4, 5], rings: { neck: 3, head: 7, bill: 3 }, cuts: [0.74, 3.7], edges: [[[0, 74], [0.9, 82], [4, 90]]],
    color: (z, u, d, h) => (u > 3 ? (u > 3.7 ? 0x1a1c24 : mix(0x2c7cdc, 0x2060b8, h)) : u > 1.1 ? mix(0x1c1a30, 0x2a2648, h) : z ? (u > 0.74 ? mix(0x20203a, 0x343450, h) : snow(h)) : mix(0x442838, 0x2e1a28, h)),
    eye: { u: 2.56, deg: 64, r: 0.19, hex: 0x0e0c10, ring: 0x2c84e4, ringK: 2.1 },
    wing: { end: 1.9, tip: 3, prim: 0x2a1c22, hex: (x, y, h) => mix(0x482a3a, 0x301c2a, h) },
    tail: { len: 7.6, w: 0.5, n: 3, spread: 6, round: 0.3, hex: () => 0x2c1c28 },
    leg: foot(1.65, 0.08, 1.3, 0x5a6c84, { plume: snow }),
    extra: ({ frame, K, plume }) => ({
      head: both((s) => [plume(2.36, 8, s, { dir: [-1, 0.6, 0], crest: true, len: 1.4, w: 0.55, hex: 0x201e36 })]),
      trunk: both((q) => [feather([0, 0.25, 0.5, 0.75, 0.93, 1].map((r) => beside(frame, -(0.3 + 27.4 * r) * K, (0.25 + 1.6 * Math.sin(r * 2.9)) * K, (0.2 + 0.85 * r) * K, q)), 0.5 * K, frame(0).b, (j) => mix(0x2c1c28, 0x1c1420, j / 5), [0.7, 0.75, 0.8, 0.95, 0.9, 0.3])]), // 中央の長い2枚
    }),
  },
  shimaenaga: {
    seg: [7.8, 4.6, 0.6, 2, 0.5], body: [4.7, 4.6], neck: [4.3, 4, 3.7], head: [3.35, 3.2], bill: [[0, 0.22, 0.2, 0.2], [0.5, 0.17, 0.14, 0.13], [1, 0.03, 0.03, 0.03]],
    headKeys: [[0.2, 0.7], [0.42, 1], [0.6, 1, 0.05], [0.76, 1, 0.19], [0.88, 1, 0.42], [0.96, 1, 0.72]],
    pitch: [[-0.2, -4], [0.1, 2], [0.5, 24], [0.95, 32], [1.5, 27], [2, 17], [2.5, 7], [4, -4]],
    n: [3, 2, 5], rings: { neck: 3, head: 9, bill: 2 }, cuts: [2.95], edges: [[[0, 40], [0.5, 34], [0.9, 36], [1.3, 24], [1.6, 0], [4, 0]], [[0, 100], [0.5, 80], [0.9, 72], [1.3, 40], [1.6, 0], [4, 0]]],
    color: (z, u, d, h) => (u > 3 ? 0x1a1a1c : z === 0 ? mix(0x1c1a1a, 0x322e2e, h) : z === 1 ? mix(0xd8aca4, 0xc0948c, h) : u < 0.3 && d > 120 ? mix(0xe8c8c0, 0xd8b0a8, h) : snow(h)),
    eye: { u: 2.72, deg: 66, r: 0.17, hex: 0x0c0a0a },
    wing: { end: 2.2, tip: 2.6, prim: 0x2a2422, low: -20, high: 8, hex: (x, y, h) => (y > 0.5 && x > 0.5 ? (y > 0.67 ? 0x2a2422 : 0xf2f0ee) : x < 0.5 && y < 0.6 ? mix(0xd8b0a8, 0xb89088, h) : mix(0x2c2624, 0x443c38, h)) },
    tail: { w: 0.42, n: 3, spread: 5, round: 0.34, hex: (r, k) => (k > 2 ? 0xf2f2f0 : 0x1a1818) },
    leg: foot(1.7, 0.07, 1.15, 0x2a2220, { sit: 1, thigh: 0.4, plume: snow }),
  },
};
