import { mix } from './creatureKit.js';
import { both } from './creatureZone.js';
import { thorns, V } from './creatureSpineKit.js';
import { beside, feather } from './creatureBirdKit.js';

/**
 * 脚の長い水辺の鳥8種（第56弾。参照なし型）。組み立ては creatureBirdBuild.js。長さは cm。
 * 出典：全長・体重は Wikipedia（英語版の本文を確認）、尾・くちばし・ふしょ・色の並びは Gemini の調べ（Featherbase・Animal Diversity Web・東京ズーネットなど）。
 * | 種 | 全長 | 体重 kg | 尾 | くちばし | ふしょ |
 * |---|---|---|---|---|---|
 * | タンチョウ | 101〜150 | 4.8〜10.5 | 21.5〜30 | 13.5〜17.7 | 23.7〜31.9 |
 * | コウノトリ | 100〜129 | 2.8〜5.9 | 22.5 | 20〜22.5 | 24〜25.4 |
 * | トキ（冬羽） | 55〜78.5 | 1.5〜2 | 13.8〜15.4 | 15.3〜18.6 | 7.3〜8.3 |
 * | ダイサギ（夏羽） | 80〜104 | 0.7〜1.5 | 13〜19.5 | 10.5〜13 | 13.5〜17.5 |
 * | アオサギ | 84〜102 | 1.0〜2.1 | 15.2〜19.5 | 12.3〜15.2 | 15.7〜21 |
 * | クロツラヘラサギ（夏羽） | 60〜80 | 1.0〜2.2 | 10〜11.5 | 19.5〜23.1 | 14〜16.3 |
 * | ショウジョウトキ | 55〜63 | 0.6〜0.9（Gemini。Wikipedia は 1.4） | 8〜10.4 | 12〜15.6 | 7.5〜9.7 |
 * | ホオジロカンムリヅル | 100〜110 | 3〜4 | 23.5〜26.5 | 5.2〜7.1 | 17〜21.5 |
 * 推定：胴の太さ（体重から）、首の太さと曲がり、羽から出たすねの長さ。
 */
const snow = (h) => mix(0xf7f8f8, 0xd2d8dc, h * 0.35);
/** 首をまっすぐ立てる／S字にたたむ背骨の向き */
const TALL = [[-0.2, 10], [0.1, 13], [0.6, 20], [0.92, 38], [1.1, 72], [1.4, 94], [1.8, 88], [2.02, 46], [2.3, 4], [3, -4], [4, -7]];
const FOLD = [[-0.2, 14], [0.1, 17], [0.6, 26], [0.94, 46], [1.1, 98], [1.3, 122], [1.48, 104], [1.64, 62], [1.84, 56], [2.06, 26], [2.4, 0], [4, -5]];
const CURVED = [[-0.2, 8], [0.1, 11], [0.6, 19], [0.94, 40], [1.2, 74], [1.55, 84], [1.88, 62], [2.2, 10], [2.8, -14], [3, -20], [3.5, -38], [4, -58]];
const spear = (t, b, w) => [[0, t, b, w], [0.35, t * 0.68, b * 0.7, w * 0.66], [0.75, t * 0.34, b * 0.34, w * 0.34], [1, 0.08, 0.08, 0.08]];

export const WADE = {
  tancho: {
    seg: [24, 50, 45, 10.5, 15], body: [24, 22], neck: [12, 6.6, 6], head: [7.4, 6], bill: spear(1.5, 1.35, 1.1), pitch: TALL,
    n: [2, 3, 4], rings: { neck: 7, head: 8 }, cuts: [2.3, 2.84],
    edges: [[[0, 40], [1, 40], [2, 34], [2.3, 40], [3, 44], [4, 50]], [[0, 180], [1.1, 180], [1.2, 104], [1.45, 58], [2, 56], [2.3, 80], [2.55, 88], [2.84, 92], [3, 96], [4, 100]]],
    color: (z, u, d, h) => {
      if (u > 3) return mix(0x8c9468, 0x6e7650, h);
      if (u < 1.15) return snow(h);
      if (z === 2) return mix(0x18191b, 0x2c2c2e, h);
      if (u > 2.84) return 0x1c1c1e;
      return z === 0 && u > 2.3 ? mix(0xd02a20, 0xb01c18, h) : snow(h);
    },
    eye: { u: 2.6, deg: 66, r: 0.46, hex: 0x1c120e }, mouth: { hex: 0x4a5034, w: 0.2 },
    wing: { end: 25, tip: 17, droop: 0.42, prim: 0xf2f4f4, hex: (x, y, h) => (x > 0.66 || (y > 0.82 && x > 0.35) ? mix(0x17181a, 0x323234, h) : snow(h)) },
    tail: { len: 18, w: 3, n: 3, spread: 10, hex: () => 0xf2f4f4 },
    leg: { t: 28, ex: 15, r: 0.95, toe: 11.5, hind: 0.22, lean: 5, hex: 0x26262a, claw: 0x121214, plume: snow },
    extra: ({ frame, K }) => ({ trunk: both((q) => [0, 1, 2].map((k) => feather([[14, 8 - 1.5 * k, 6], [0, 9 - 3 * k, 6.6], [-13, 4.5 - 3.4 * k, 4.6], [-24 + 2 * k, -4 - 3 * k, 2.4]].map(([s, u, z]) => beside(frame, s * K, u * K, z * K, q)), 3 * K, frame(0).n, (j) => (j ? 0x1a1b1d : 0x2c2c30), [0.6, 1, 0.8, 0.2]))) }), // 尾をおおって垂れる黒い三列風切
  },
  kounotori: {
    seg: [21, 42, 27, 9, 21], body: [19.5, 18], neck: [11, 6.4, 5.8], head: [6.6, 5.6], bill: [[0, 1.9, 1.95, 1.4], [0.35, 1.45, 1.5, 1], [0.75, 0.75, 0.85, 0.55], [1, 0.1, 0.1, 0.1]],
    pitch: [[-0.2, 8], [0.1, 11], [0.6, 18], [0.92, 38], [1.15, 74], [1.5, 88], [1.82, 72], [2.06, 34], [2.4, 0], [3, -5], [4, 1]],
    n: [9], rings: { neck: 6 }, color: (z, u, d, h) => (u > 3 ? mix(0x1c1d20, 0x34363a, h) : u > 2.9 && d > 110 ? 0xc03a2a : snow(h)),
    eye: { u: 2.6, deg: 68, r: 0.44, hex: 0xf0e8d0, pupil: 0.45, ring: 0xc8382a, ringK: 1.9 }, mouth: { hex: 0x5a5c60, w: 0.2 },
    wing: { end: 16, tip: 17, prim: 0x17181b, hex: (x, y, h) => (y > 0.5 || x > 0.72 ? (h > 0.7 ? 0x24443c : mix(0x17181b, 0x303236, h)) : snow(h)) },
    tail: { w: 2.8, n: 3, spread: 10, hex: () => 0xf2f4f4 },
    leg: { t: 24.7, ex: 13, r: 0.95, toe: 8.5, hind: 0.35, lean: 4.5, hex: 0xc8402e, claw: 0x4a2a24, plume: snow },
  },
  toki: {
    seg: [14.6, 28, 13, 7.6, 17], body: [15, 14], neck: [8.6, 5.4, 5], head: [5.8, 5], bill: [[0, 1.15, 1.05, 1], [0.4, 0.8, 0.75, 0.7], [0.85, 0.48, 0.48, 0.42], [1, 0.12, 0.12, 0.12]], pitch: CURVED,
    n: [9], cuts: [2.52, 3.92], rings: { bill: 6 },
    color: (z, u, d, h) => (u > 3.92 ? 0xd03a26 : u > 3 ? mix(0x1c1a1c, 0x36302f, h) : u > 2.52 ? mix(0xc83022, 0xa8241a, h) : u < 0.35 ? mix(0xf6e2da, 0xf0c8b8, h) : snow(h)),
    eye: { u: 2.7, deg: 64, r: 0.42, hex: 0xe8a030, pupil: 0.45 },
    wing: { end: 9, tip: 12, prim: (k) => mix(0xf0b49e, 0xe89c84, 0.2 * k), hex: (x, y, h) => (y > 0.6 ? mix(0xf2bca8, 0xe8a48c, h) : mix(0xf8f0ec, 0xf0d4c8, h)) },
    tail: { w: 2.2, n: 3, spread: 10, hex: () => 0xf2c0ac },
    leg: { t: 8, ex: 3.4, r: 0.62, toe: 7, hind: 0.42, hex: 0xb8382a, claw: 0x4a2a24, plume: snow },
    extra: ({ plume }) => ({ head: both((s) => [0, 1, 2].map((i) => plume(2.34 - 0.09 * i, 8 + 13 * i, s, { dir: [-1, 0.42, 0], len: 8.5 - 0.8 * i, w: 0.85, curl: -4.5, hex: (j) => (j ? 0xf4f2f0 : 0xe8dcd6) }))) }), // 後頭の長い冠羽
  },
  daisagi: {
    seg: [14.5, 31, 33, 8.4, 11.6], body: [11.4, 10.4], neck: [5.4, 3.5, 3.2], head: [4, 3.3], bill: spear(0.85, 0.75, 0.62), pitch: FOLD,
    n: [7], rings: { neck: 9 }, cuts: [2.76],
    color: (z, u, d, h) => (u > 3 ? mix(0x1c1d1e, 0x343432, h) : u > 2.76 && d < 118 && d > 34 ? mix(0x3aa890, 0x2a8c78, h) : snow(h)),
    eye: { u: 2.68, deg: 72, r: 0.36, hex: 0xf0d43c, pupil: 0.45 }, mouth: { hex: 0x4a4c46, w: 0.14, at: [[2.5, 106], [2.8, 102], [3.1, 99], [3.5, 98]] },
    wing: { end: 10, tip: 11, prim: 0xf4f6f6, hex: (x, y, h) => snow(h * (0.6 + 0.8 * y)) },
    tail: { w: 1.9, n: 3, spread: 8, hex: () => 0xf4f6f6 },
    leg: { t: 15.8, ex: 9, r: 0.5, toe: 9, hind: 0.6, lean: 3.4, hex: 0x232324, claw: 0x101012, plume: snow },
    extra: ({ frame, K }) => ({ trunk: both((q) => [0, 1, 2, 3].map((k) => feather([[17, 4.6, 0.8 + 0.7 * k], [4, 5.6 - 0.4 * k, 1.8 + 0.7 * k], [-9, 4.4 - 0.8 * k, 2 + 0.7 * k], [-20 + 2 * k, 0.6 - 1.4 * k, 1.8 + 0.8 * k]].map(([s, u, z]) => beside(frame, s * K, u * K, z * K, q)), 0.5 * K, frame(0).b, () => mix(0xffffff, 0xe0e6e8, 0.25 * k), [0.7, 1, 0.7, 0.2]))) }), // 背から垂れる蓑羽
  },
  aosagi: {
    seg: [17, 32, 29, 8.6, 13], body: [14, 12.6], neck: [6.4, 4.2, 3.9], head: [4.6, 3.8], bill: spear(1.05, 0.95, 0.75), pitch: FOLD,
    n: [2, 2, 3], rings: { body: 7, neck: 7 }, edges: [[[0, 60], [0.9, 70], [1, 60], [2, 30], [2.4, 34], [3, 40], [4, 60]], [[0, 104], [0.9, 104], [2, 60], [2.3, 66], [2.62, 62], [2.7, 40], [3, 40], [4, 100]]],
    color: (z, u, d, h) => {
      if (u > 3) return mix(0xe89a34, 0xd07c24, h);
      if (u > 2.08) return z === 1 ? mix(0x17181c, 0x2a2c34, h) : snow(h);
      if (u > 0.96) return z === 2 && d > 150 ? snow(h * 0.4) : mix(0xe4e6e8, 0xc4cad0, h);
      return z === 0 ? mix(0x8a97a4, 0x74828f, h) : z === 1 && u > 0.5 ? mix(0x1c1e24, 0x30343c, h) : snow(h);
    },
    eye: { u: 2.66, deg: 70, r: 0.4, hex: 0xf0cc34, pupil: 0.45 }, mouth: { hex: 0x9a5a1c, w: 0.15 },
    wing: { end: 11, tip: 13, prim: 0x24262c, hex: (x, y, h) => (x < 0.12 ? 0x1c1e24 : y > 0.84 && x > 0.3 ? mix(0x2a2c34, 0x444a54, h) : mix(0x929eaa, 0x76838f, h)) },
    tail: { w: 2.2, n: 3, spread: 8, hex: () => 0x808d9a },
    leg: { t: 18, ex: 8, r: 0.62, toe: 9.5, hind: 0.6, lean: 3.6, hex: 0x8a7a50, claw: 0x3a3424, plume: snow },
    extra: ({ frame, K, plume, streaks }) => ({
      head: both((s) => [...streaks({ n: 11, u: [1.08, 1.86], deg: [152, 176], len: 0.055, w: 0.36, hex: 0x1c1e24, side: s }), // 前頸の黒い縦斑
        plume(2.24, 52, s, { dir: [-1, 0.12, 0], len: 11, w: 0.34, curl: -4.4, hex: 0x17181c }), plume(2.2, 60, s, { dir: [-1, 0.2, 0], len: 8, w: 0.3, curl: -3.4, hex: 0x1c1e24 })]),
      trunk: both((q) => [...[0, 1, 2].map((k) => feather([[27 - k, -4.2 - 0.6 * k, 1 + 1.2 * k], [23 - k, -8 - 0.3 * k, 1.3 + 1.2 * k], [19 - k, -11, 1.4 + 1.1 * k]].map(([s, u, z]) => beside(frame, s * K, u * K, z * K, q)), 0.5 * K, frame(0).b, () => 0xe8ebee, [0.8, 1, 0.2])), // 胸の飾り羽
        ...[0, 1, 2].map((k) => feather([[17, 5.6, 2 + 1.3 * k], [4, 6.6 - 0.7 * k, 2.6 + 1.2 * k], [-9, 4.4 - 1.4 * k, 2.4 + 0.9 * k]].map(([s, u, z]) => beside(frame, s * K, u * K, z * K, q)), 0.6 * K, frame(0).b, () => 0xb4bec8, [0.7, 1, 0.2]))]),
    }),
  },
  herasagi: {
    seg: [11, 28, 16, 7.6, 20.5], body: [14, 13], neck: [7.4, 4.8, 4.4], head: [5, 4.6],
    bill: [[0, 1.05, 1, 1.25], [0.4, 0.55, 0.55, 1], [0.68, 0.42, 0.42, 1.15], [0.84, 0.36, 0.36, 2.4], [0.94, 0.3, 0.3, 2.35], [1, 0.12, 0.12, 1.2]],
    pitch: [[-0.2, 8], [0.1, 11], [0.6, 19], [0.94, 42], [1.2, 76], [1.55, 88], [1.88, 66], [2.2, 8], [2.7, -14], [4, -26]],
    n: [8], rings: { bill: 7 }, cuts: [0.9, 1.06, 2.7],
    color: (z, u, d, h) => (u > 2.7 ? mix(0x18181a, 0x32302f, h) : u > 0.9 && u < 1.06 && d > 60 ? mix(0xe8c070, 0xd8a850, h) : snow(h)),
    eye: { u: 2.64, deg: 70, r: 0.4, hex: 0xb02418, pupil: 0.45 },
    wing: { end: 8, tip: 10, prim: 0xf4f6f6, hex: (x, y, h) => snow(h * (0.6 + 0.8 * y)) },
    tail: { w: 2, n: 3, spread: 8, hex: () => 0xf4f6f6 },
    leg: { t: 15, ex: 7, r: 0.6, toe: 8, hind: 0.4, lean: 3.2, hex: 0x1e1e20, claw: 0x0e0e10, plume: snow },
    extra: ({ plume }) => ({ head: both((s) => [0, 1, 2].map((i) => plume(2.32 - 0.08 * i, 8 + 14 * i, s, { dir: [-1, 0.4, 0], len: 9 - i, w: 0.8, curl: -4.2, hex: (j) => (j ? 0xe8cc88 : 0xf0e4c4) }))) }),
  },
  shojotoki: {
    seg: [9.6, 21.5, 12, 6, 14], body: [11, 10.2], neck: [6, 3.8, 3.5], head: [4.2, 3.6], bill: [[0, 0.8, 0.72, 0.68], [0.4, 0.55, 0.52, 0.46], [0.85, 0.32, 0.32, 0.27], [1, 0.08, 0.08, 0.08]], pitch: CURVED,
    n: [9], rings: { bill: 6 }, cuts: [2.72],
    color: (z, u, d, h) => (u > 3 ? mix(0x2c2424, 0x4a3632, h * 0.6 + (u < 3.3 ? 0.4 : 0)) : u > 2.72 ? mix(0xe07060, 0xc85a4c, h) : mix(0xe62c1c, 0xc41a12, h)),
    eye: { u: 2.62, deg: 66, r: 0.32, hex: 0x1c1210 },
    wing: { end: 6.5, tip: 9, prim: (k, j) => (j > 2 ? 0x1a2030 : 0xd02418), hex: (x, y, h) => mix(0xe83020, 0xc01c14, h * 0.8 + 0.2 * y) },
    tail: { w: 1.5, n: 3, spread: 9, hex: () => 0xd42618 },
    leg: { t: 8.6, ex: 4.8, r: 0.42, toe: 5.6, hind: 0.42, hex: 0xe0604c, claw: 0x5a2a24, plume: (h) => mix(0xe62c1c, 0xc41a12, h) },
  },
  kanmurizuru: {
    seg: [25, 38, 35, 8.8, 6], body: [18.4, 17], neck: [10.5, 6, 5.4], head: [6.6, 5.6], bill: spear(1.1, 1, 0.85), pitch: TALL,
    n: [3, 5], rings: { neck: 7, head: 7 }, cuts: [2.12], edges: [[[0, 60], [2, 60], [2.12, 58], [2.5, 60], [3, 64], [4, 70]]],
    color: (z, u, d, h) => (u > 3 ? mix(0x1e1e20, 0x363638, h) : u > 2.12 ? (z ? (d > 128 ? 0x2a2a2c : snow(h * 0.4)) : mix(0x141416, 0x26262a, h)) : u > 0.95 ? mix(0xa4b0bc, 0x8794a2, h) : z ? mix(0x8e9ba8, 0x707d8a, h) : mix(0x6c7884, 0x586470, h)),
    eye: { u: 2.62, deg: 58, r: 0.42, hex: 0xc4d8e0, pupil: 0.45 },
    wing: { end: 23, tip: 15, droop: 0.4, prim: 0x1c1c1e, hex: (x, y, h) => (x > 0.72 ? (h > 0.45 ? mix(0x7a3a1c, 0x5c2814, h) : 0xd8a83c) : y > 0.84 && x > 0.35 ? 0x5a2c18 : mix(0xf4f3ee, 0xdcd8cc, h)) },
    tail: { len: 19, w: 3, n: 3, spread: 10, hex: () => 0x18181a },
    leg: { t: 19.5, ex: 12, r: 0.8, toe: 9.5, hind: 0.4, lean: 3.8, hex: 0x26262a, claw: 0x121214 },
    extra: ({ on, sOf, K, oval, frame }) => {
      const gold = [];
      for (let i = 0; i < 28; i++) { // 後頭から放射状に立つ金色の剛毛
        const [q, r] = [i % 2 ? 1 : -1, Math.floor(i / 2)];
        const { p, n, f } = on(sOf(2.14 + 0.055 * (r % 5)), 5 + 11 * (r % 4), q, -0.002);
        gold.push({ p, n: f, dir: n.clone().add(V(-0.75 + 0.2 * (r % 5), 0.3, q * 0.16 * (r % 4))), len: (7.6 - 0.35 * (r % 4)) * K, w: 0.22 * K, hex: r % 3 ? 0xe8bc3c : 0xc8922a, flat: 0.8 });
      }
      return {
        head: [thorns(gold), ...both((s) => [oval({ u: 2.36, deg: 66, ru: 0.8, rd: 9, hex: 0xc8281e, side: s, n: 8, lift: 0.0012 })]), feather([[2.72, 0], [2.7, -2.4], [2.68, -4.6]].map(([u, y]) => on(sOf(u), 178, 1).p.add(V(0, y * K, 0))), 0.9 * K, V(1, 0, 0), () => 0xc8281e, [0.5, 1, 0.6])], // 白い頬の上の赤い斑、のどの赤い肉垂
        trunk: both((q) => [0, 1, 2].map((k) => feather([[10, 6 - 1.5 * k, 5], [-4, 6.4 - 2.6 * k, 5], [-15, 2.4 - 2.6 * k, 3.6], [-24 + 2 * k, -4.5 - 2.6 * k, 2.2]].map(([s, u, z]) => beside(frame, s * K, u * K, z * K, q)), 2 * K, frame(0).n, () => [0x6a3018, 0xd8a83c, 0x5a2814][k], [0.6, 1, 0.8, 0.2]))),
      };
    },
  },
};
