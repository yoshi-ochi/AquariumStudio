import * as THREE from 'three';
import { mix } from './creatureKit.js';
import { both } from './creatureZone.js';
import { thorns, V } from './creatureSpineKit.js';
import { beside, feather } from './creatureBirdKit.js';

/**
 * 海鳥6種（第56弾。参照なし型）。組み立ては creatureBirdBuild.js。長さは cm。
 * 出典：全長・体重は Wikipedia（英語版の本文を確認）、翼長・尾・くちばし・ふしょ・色の並びは Gemini の調べ（HANZAB・Animal Diversity Web・Nelson『The Sulidae』など）。
 * | 種 | 全長 | 体重 g | 尾 | くちばし | ふしょ |
 * |---|---|---|---|---|---|
 * | アオアシカツオドリ | 76〜84（平均81） | 1,500 | 20〜22.5 | 10.2〜10.6 | 5.0〜5.2 |
 * | ツノメドリ | 36〜41 | 500 | 5.9〜6.7 | 4.7〜5.2 | 3.0〜3.4 |
 * | オオグンカンドリ | 85〜105 | 1,000〜1,450 | 31〜43（深い燕尾） | 9.2〜10.8 | 2.5〜2.8 |
 * | アカオネッタイチョウ | 95〜104（尾の飾り35を含む） | 800 | 9.6〜11.2 | 6.5〜7.0 | 2.9〜3.5 |
 * | キョクアジサシ | 33〜36 | 86〜127 | 11〜17（燕尾） | 2.5〜3.5 | 1.4〜1.8 |
 * | ユリカモメ（夏羽） | 34〜39 | 166〜400 | 10.4〜12.4 | 3.0〜3.7 | 4.2〜4.7 |
 * 推定：胴の太さ（体重から）、頭の大きさ、背骨の曲がり、立つ角度の細かい値。
 */
const snow = (h) => mix(0xf7f8f8, 0xd2d8dc, h * 0.35);

export const SEA = {
  aoashi: {
    seg: [21, 31, 9, 9, 10.4], body: [12, 11.4], neck: [8.6, 6.8, 6.2], head: [6.4, 5.4],
    bill: [[0, 1.5, 1.45, 1.35], [0.3, 1.1, 1.1, 0.95], [0.7, 0.68, 0.62, 0.55], [1, 0.12, 0.12, 0.1]],
    pitch: [[-0.2, 13], [0.1, 16], [0.6, 32], [1, 50], [1.4, 74], [1.8, 60], [2.15, 14], [2.6, -2], [4, -6]],
    n: [5, 5], edges: [[[0, 78], [0.5, 90], [0.88, 86], [0.98, 120], [1.1, 150], [1.5, 152], [2, 150], [3, 100], [4, 100]]],
    color: (z, u, d, h) => {
      if (u > 3) return mix(0x7f97b0, 0x5f7690, h * 0.6 + 0.3 * (u - 3));
      if (u > 2.72 && d > 48) return mix(0x46586c, 0x33424f, h);
      if (u > 1) return z ? mix(0xf2ece0, 0xd8c6a8, h * 0.6) : mix(0xdcccb0, 0x7a5c42, h > 0.5 ? 0.35 + 0.5 * (h - 0.5) : 0.1);
      return z ? snow(h) : h > 0.84 ? 0xcfc4b2 : mix(0x5c4636, 0x3e2e24, h);
    },
    cuts: [2.74], eye: { u: 2.62, deg: 62, r: 0.62, hex: 0xf2d848, pupil: 0.42 }, mouth: { hex: 0x35444f, w: 0.18 },
    wing: { end: 7, tip: 19, low: -4, prim: 0x2e2420, hex: (x, y, h) => (h > 0.86 && x < 0.6 ? 0xb8a890 : mix(0x5a4434, 0x36281f, h * 0.7 + 0.3 * x)) },
    tail: { w: 1.5, n: 4, spread: 7, round: 0.34, hex: (r, k) => mix(0x4a3a2e, k < 1 ? 0xb8aca0 : 0x2e2420, 0.35) },
    leg: { t: 5.4, r: 0.72, toe: 9.6, hex: 0x35a6cf, web: 0x2592c4, claw: 0x4a5a68, four: true, plume: (h) => snow(h), hip: 0.4 },
  },
  puffin: {
    seg: [6.3, 17, 4, 6.4, 4.9], body: [10, 9.6], neck: [7.4, 6.4, 6.2], head: [6.6, 5.6], plump: 0.56,
    bill: [[0, 2.15, 1.75, 0.95], [0.25, 2.2, 1.65, 0.8], [0.55, 1.75, 1.25, 0.6], [0.82, 0.95, 0.65, 0.36], [1, 0.12, 0.12, 0.1]],
    pitch: [[-0.2, 34], [0.1, 44], [0.6, 62], [1, 70], [1.5, 74], [1.9, 50], [2.2, 14], [2.6, 0], [4, -10]],
    n: [4, 3, 3], rings: { bill: 5 },
    edges: [[[0, 74], [0.4, 88], [0.9, 88], [1.1, 88], [1.9, 74], [2.15, 56], [2.5, 38], [2.9, 34], [4, 40]], [[0, 130], [0.9, 130], [1.9, 88], [2.1, 100], [2.4, 126], [2.8, 128], [3, 122], [4, 122]]],
    color: (z, u, d, h) => {
      if (u > 3) return u > 3.52 ? mix(0xd8401e, 0xb83018, h) : mix(0xf2c02a, 0xe0a81e, h);
      if (u > 2.12) return z === 1 ? snow(h * 0.6) : z ? mix(0x24221f, 0x383430, h) : mix(0x2e2a28, 0x4a4540, h * 0.6);
      return u > 0.93 || z === 0 ? mix(0x1c1a1a, 0x343030, h) : snow(h);
    },
    cuts: [0.94, 2.1, 3.5], eye: { u: 2.52, deg: 62, r: 0.42, hex: 0x3a2a20, ring: 0xc8402a, ringK: 1.35 }, mouth: { hex: 0xe87a28, w: 0.34, at: [[3.02, 108], [3.1, 105], [3.3, 100]] },
    wing: { end: 1.4, tip: 5.5, low: -14, prim: 0x1a1818, hex: (x, y, h) => mix(0x1e1c1c, 0x3a3634, h * 0.8) },
    tail: { w: 0.9, n: 3, spread: 12, hex: () => 0x1c1a1a },
    leg: { t: 3.4, r: 0.5, toe: 4.9, hex: 0xe8652a, web: 0xd8541e, claw: 0x1c1a1a, hind: 0, hip: 0.32, x: 1.6, plume: (h) => snow(h) },
    extra: ({ oval }) => ({ head: both((s) => [oval({ u: 2.53, deg: 47, ru: 0.34, rd: 6, hex: 0x3a3230, side: s, n: 7 }), oval({ u: 2.54, deg: 78, ru: 0.5, rd: 3, hex: 0x3a3230, side: s, n: 6 })]) }),
  },
  gunkandori: {
    seg: [38, 31, 8, 8.6, 10], body: [10.8, 10.4], neck: [7, 5.4, 5.2], head: [5.8, 5],
    bill: [[0, 1.25, 1.1, 1.1], [0.35, 0.8, 0.75, 0.75], [0.75, 0.7, 0.6, 0.55], [0.92, 0.75, 0.6, 0.42], [1, 0.1, 0.55, 0.15]],
    pitch: [[-0.2, 1], [0.1, 4], [0.6, 18], [1, 38], [1.4, 66], [1.8, 50], [2.2, 8], [3.7, -4], [4, -52]],
    n: [9], color: (z, u, d, h) => (u > 3 ? mix(0x8c98a6, 0x5e6874, h * 0.5 + 0.4 * (u - 3)) : d < 80 && u < 1.2 && h > 0.45 ? mix(0x1c3a34, 0x3a2c4c, h) : mix(0x16181a, 0x2a2a2c, h)),
    eye: { u: 2.55, deg: 64, r: 0.55, hex: 0x2a1c16 }, mouth: { hex: 0x3a4048, w: 0.16 },
    wing: { end: 9, tip: 30, low: -2, prim: 0x141416, hex: (x, y, h) => (y > 0.3 && y < 0.6 && x > 0.15 && x < 0.62 ? mix(0x5a4a3c, 0x3a302a, h) : h > 0.6 && y < 0.3 ? 0x1e3a36 : mix(0x17181a, 0x2c2c2e, h)) },
    tail: { len: 22, w: 1.7, n: 4, spread: 3.5, round: -0.78, hex: () => 0x17171a },
    leg: { t: 3, r: 0.55, toe: 6, hex: 0xb8604e, hind: 0.5, sit: 0.8 },
    extra: ({ solid, frame, sOf, K }) => {
      // ふくらんだ赤いのど袋：のどから胸の前へ垂れる
      const f = frame(sOf(1.62));
      const at = f.o.clone().addScaledVector(f.n, -7.4 * K);
      const g = new THREE.IcosahedronGeometry(1, 2);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; const k = 1 - 0.22 * (y > 0 ? y : 0); p.setXYZ(i, x * k * 5.6 * K, y * 7.4 * K, z * k * (5.4 - 0.7 * (1 - Math.abs(z)) * (y < 0 ? 1 : 0)) * K); }
      return { head: [solid(g, 0xd42a22, new THREE.Matrix4().makeRotationZ(0.25).setPosition(at))] };
    },
  },
  nettaicho: {
    seg: [42, 27, 6.4, 8.4, 6.7], body: [9, 8.8], neck: [7, 6, 5.8], head: [6, 5.2],
    bill: [[0, 1.15, 1.05, 0.95], [0.35, 0.95, 0.85, 0.7], [0.7, 0.62, 0.5, 0.42], [1, 0.1, 0.1, 0.08]],
    pitch: [[0, 1], [0.6, 6], [1, 24], [1.4, 40], [1.8, 26], [2.2, 4], [4, -8]],
    n: [10], color: (z, u, d, h) => (u > 3 ? mix(0xd8362a, 0xb82a20, h) : mix(0xfbf6f4, 0xecdcd8, h * 0.6)),
    eye: { u: 2.6, deg: 64, r: 0.5, hex: 0x14100e }, mouth: { hex: 0x7a1c16, w: 0.14 },
    wing: { end: 5, tip: 11, prim: (k, j) => (j < 2 ? 0xf4eeec : 0xe4dcda), hex: (x, y, h) => (x > 0.72 && y < 0.32 ? 0x22201f : mix(0xfbf6f4, 0xe6dad8, h * 0.6)) },
    tail: { len: 11, w: 1.4, n: 4, spread: 9, round: 0.3, hex: () => 0xf6f2f0 },
    leg: { t: 2.6, r: 0.4, toe: 3.6, hex: 0x9ab0c0, web: 0x22242a, claw: 0x16161a, four: true, sit: 0.62, lean: 1, hip: 0.42, plume: (h) => snow(h) },
    extra: ({ frame, K, oval }) => ({
      head: both((s) => [[2.78, 70, 1, 7], [2.64, 65, 1.5, 10], [2.46, 59, 1.4, 7], [2.3, 55, 1, 4]].map(([u, deg, ru, rd]) => oval({ u, deg, ru, rd, hex: 0x17151a, side: s, n: 8 }))), // 目を通る黒い線
      trunk: both((q) => [feather([0, 0.2, 0.45, 0.72, 1].map((r) => beside(frame, -(1 + 41 * r) * K, (0.7 + 2.6 * Math.sin(r * 2.6)) * K, (0.35 + 1.4 * r) * K, q)), 0.42 * K, frame(0).b, () => 0xc8242a, [0.9, 0.8, 0.7, 0.6, 0.25])]),
    }),
  },
  ajisashi: {
    seg: [16, 12.4, 2.6, 4, 3], body: [5, 4.8], neck: [3.7, 3.2, 3.1], head: [3.3, 2.9],
    bill: [[0, 0.52, 0.45, 0.4], [0.4, 0.4, 0.34, 0.28], [1, 0.05, 0.05, 0.05]],
    pitch: [[0, 0], [0.6, 4], [1, 20], [1.4, 34], [1.8, 24], [2.2, 4], [4, -6]],
    n: [4, 2, 4], edges: [[[0, 60], [0.5, 84], [0.95, 80], [1.3, 60], [1.62, 40], [2.0, 52], [2.4, 74], [2.7, 78], [3, 88], [4, 90]], [[0, 110], [1, 104], [1.6, 96], [2, 100], [2.5, 116], [3, 124], [4, 130]]],
    color: (z, u, d, h) => (u > 3 ? mix(0xc81e1e, 0xa81818, h) : z === 0 ? (u > 1.62 ? mix(0x141618, 0x26282a, h) : mix(0xaeb8c0, 0x9aa4ae, h)) : z === 1 && u > 1.3 ? snow(h * 0.6) : u < 0.2 ? snow(h) : mix(0xccd3d8, 0xb8c0c8, h)),
    cuts: [1.62], eye: { u: 2.62, deg: 72, r: 0.24, hex: 0x120e0c },
    wing: { end: 3.4, tip: 14.5, w: 0.1, prim: (k) => mix(0x9aa4ac, 0x5a6066, k ? 0.1 : 0.55), hex: (x, y, h) => mix(0xaab4bc, 0x98a2ac, h) },
    tail: { len: 8, w: 0.5, n: 4, spread: 3.5, round: -1, hex: (r, k) => (k > 3 ? 0xb8c0c6 : 0xf2f4f4) },
    leg: { t: 1.7, r: 0.21, toe: 1.9, hex: 0xd02a22, web: 0xb82018, sit: 0.92, plume: (h) => snow(h) },
  },
  yurikamome: {
    seg: [11.4, 14.4, 4.6, 5, 3.5], body: [7.6, 7.3], neck: [5.4, 4, 3.8], head: [4.2, 3.6],
    bill: [[0, 0.55, 0.5, 0.42], [0.55, 0.42, 0.42, 0.3], [0.85, 0.32, 0.3, 0.2], [1, 0.08, 0.08, 0.06]],
    pitch: [[0, 6], [0.5, 10], [0.9, 24], [1.3, 58], [1.7, 64], [2.0, 34], [2.3, 2], [4, -8]],
    n: [3, 5, 2], edges: [[[0, 0], [0.03, 40], [0.2, 82], [0.8, 82], [0.94, 60], [1.05, 0], [4, 0]], [[0, 180], [1.88, 180], [1.96, 150], [2.08, 90], [2.2, 40], [2.32, 0], [4, 0]]],
    color: (z, u, d, h) => (u > 3 ? mix(0x8c1c1c, 0x6c1414, h) : z === 0 ? mix(0xaab6c0, 0x98a4b0, h) : z === 1 ? snow(h) : mix(0x4c2e20, 0x382016, h)),
    rings: { neck: 6, head: 9 }, eye: { u: 2.6, deg: 66, r: 0.3, hex: 0x140e0c, ring: 0xf0ece8, ringK: 1.24 },
    wing: { end: 3.6, tip: 13, prim: (k) => (k > 1 ? 0xe8eaea : 0x17181a), hex: (x, y, h) => mix(0xaab6c0, 0x96a2ae, h) },
    tail: { w: 1.2, n: 3, spread: 8, round: 0.02, hex: () => 0xf4f6f6 },
    leg: { t: 4.6, ex: 0.8, r: 0.32, toe: 3.9, hex: 0x9c2420, web: 0x841c1a, plume: (h) => snow(h) },
  },
};

/** エトピリカ（夏羽）：体つきはツノメドリと同じ属で近い。全身が黒く、顔だけ白い。目の後ろから黄色い飾り羽が垂れる（Wikipedia「Tufted puffin」：全長 35 cm 前後・760 g） */
SEA.etopirika = {
  ...SEA.puffin, body: [10.6, 10.2],
  color: (z, u, d, h) => {
    if (u > 3) return u > 3.36 ? mix(0xe0502a, 0xc03c1c, h) : mix(0xc8b878, 0xa89a5c, h);
    if (u > 2.12 && z === 1) return snow(h * 0.6);
    return z === 2 && u < 0.93 ? mix(0x2e2a28, 0x443e3a, h) : mix(0x1e1c1c, 0x343030, h);
  },
  cuts: [0.94, 2.1, 3.36],
  eye: { u: 2.52, deg: 62, r: 0.42, hex: 0xe8d8a0, pupil: 0.45, ring: 0xd8402a, ringK: 1.35 },
  leg: { ...SEA.puffin.leg, plume: (h) => mix(0x2e2a28, 0x443e3a, h) },
  extra: ({ plume }) => ({ head: both((s) => [0, 1, 2, 3].map((i) => plume(2.4 - 0.03 * i, 44 + 9 * i, s, { dir: [-1, 0.45, 0.1], len: 6.2 - 0.5 * i, w: 0.62, curl: -3.2, hex: (j) => (j ? 0xf0dc94 : 0xe4c254) }))) }),
};
