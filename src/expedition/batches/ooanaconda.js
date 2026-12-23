import { mix, smooth } from '../creatureKit.js';
import { fitLength } from '../creatureSpineKit.js';
import { eyeRings } from '../creatureCephKit.js';
import { oval, strip } from '../creatureZone.js';
import { centerZ, curve, done, hash3, skull, spined, trunk, zoned } from './herp74.js';

/**
 * オオアナコンダ Eunectes murinus（参照なし型）。数値と出典は docs/model/batches/74.md。
 * 体の長さを1（尾 0.12）、+X が頭、y = 0 が地面。深い S 字に曲がって休む姿勢（とぐろは横から見ると帯が重なって斑と頭が読めないので選ばない）。
 * S 字のぶん前後の長さは 0.7 ほどに縮む。太さは体の長さに対して決めてあるので、伸ばして 1 にそろえない。
 */
const R = curve([[-0.5, 1.2], [-0.47, 6], [-0.42, 13.5], [-0.38, 19], [-0.32, 24], [-0.2, 30.5], [-0.05, 33], [0.1, 32.5], [0.24, 28], [0.36, 21], [0.43, 14.5], [0.463, 11.8]]);
const BODY = [-0.5, -0.47, -0.42, -0.38, -0.32, -0.2, -0.05, 0.1, 0.24, 0.36, 0.43, 0.463].map((s) => [s, trunk(R(s) * 0.95, R(s) * 0.86, R(s) * 1.06, 0.8, 0.95)]);
const KEYS = [
  ...BODY,
  [0.4715, skull(11, [9.6, 7.4], [15.2, 0.5], [15.8, -3], [12.6, -7], -10)], [0.479, skull(11.2, [9.8, 8.2], [15.6, 0.5], [16.2, -3], [12.6, -6.8], -9.4)], [0.486, skull(10.4, [8.6, 8.2], [12, 0.5], [12.5, -3], [10.4, -6.4], -8.4)],
  [0.4915, skull(7.8, [6.8, 5.6], [9.6, 0], [10, -3], [8.2, -5.8], -7.4)], [0.4965, skull(6, [5.8, 3.8], [7.6, -0.6], [7.8, -3], [6.4, -5], -6.2)], [0.5, skull(2.6, [3.4, 0.8], [4.6, -1.4], [4.7, -3], [3.9, -4.2], -4.8)],
];
const HEIGHT = [...[-0.5, -0.42, -0.32, -0.2, -0.05, 0.1, 0.24, 0.34, 0.4].map((s) => [s, (R(s) * 0.86) / 1000 + 0.0002]), [0.44, 0.0215], [0.47, 0.027], [0.5, 0.0275]];
const yaw = (s) => 63 * Math.sin((0.45 - s) * Math.PI * 2 * 1.42) * smooth(0.475, 0.36, s) * (1 - 0.25 * smooth(-0.3, -0.5, s));
const RINGS = [-0.5, -0.485, -0.465, ...Array.from({ length: 39 }, (_, i) => -0.44 + i * 0.0232), 0.4545, 0.463, 0.4715, 0.4755, 0.479, 0.4825, 0.486, 0.4885, 0.4915, 0.494, 0.4965, 0.5];

export function ooanaconda(c) {
  const olive = mix(c.colors.body, 0x5c6432, 0.45);
  const moss = mix(c.colors.body, 0x38401f, 0.6);
  const black = mix(c.colors.fin, 0x0d0e0a, 0.6);
  const cream = mix(c.colors.belly, 0xd8c56c, 0.4);
  const gold = 0xd9b23c;
  const sk = spined({ from: -0.5, to: 0.5, height: HEIGHT, yaw, keys: KEYS });
  const { S, on } = sk;
  const inHead = (s) => s > 0.4635;
  const parts = [zoned(S, RINGS, [
    { n: 3, to: (s) => (inHead(s) ? 48 : 58), hex: (s, d, h) => (inHead(s) ? mix(moss, 0x2c3220, 0.25 + 0.35 * h) : mix(olive, moss, 0.15 + 0.5 * h)) },
    { n: 2, to: (s) => (inHead(s) ? 93 : 112), hex: (s, d, h) => (inHead(s) ? mix(olive, 0x7a7a48, 0.2 + 0.3 * h) : mix(olive, 0x7c7a40, 0.15 + 0.4 * h)) },
    { n: 3, to: () => 180, hex: (s, d, h) => mix(cream, olive, d < 130 ? 0.3 + 0.15 * h : 0.12 * h) },
  ])];

  const wide = (s) => Math.min(1.15, R(s) / 28); // 斑の大きさは体の太さに合わせる
  // 背の黒い丸い斑：2列。左右は並ぶ所と半分ずれる所がある
  for (let i = 0; i < 38; i++) {
    const s0 = 0.446 - i * 0.0238;
    for (const q of [1, -1]) {
      const s = s0 - (q > 0 ? 0 : 0.012 * smooth(0.2, 0.9, 0.5 + 0.5 * Math.sin(i * 0.55)));
      const k = wide(s) * (0.92 + 0.2 * hash3(i, q, 1));
      parts.push(oval(S, { u: s, deg: 31 + 3 * hash3(i, q, 4), ru: 0.0082 * k, rd: 19 + 2.5 * hash3(i, q, 7), side: q, n: 7, wob: 0.07, seed: i + q, hex: black, lift: 0.0011 }));
    }
  }
  // 脇の斑：中が黄色い、黒いふちの丸
  for (let i = 0; i < 34; i++) for (const q of [1, -1]) {
    const s = 0.428 - i * 0.0252 - (q > 0 ? 0 : 0.008);
    const k = wide(s);
    const o = { u: s, deg: 91 + 5 * (i % 2), side: q, wob: 0.06, seed: i * 1.7 };
    parts.push(oval(S, { ...o, ru: 0.0063 * k, rd: 12.5, n: 7, hex: black, lift: 0.0011 }), oval(S, { ...o, ru: 0.0036 * k, rd: 7, n: 6, hex: gold, lift: 0.0017 }));
  }
  for (let i = 0; i < 30; i++) for (const q of [1, -1]) if (hash3(i, q, 9) > 0.35) parts.push(oval(S, { u: 0.42 - i * 0.027, deg: 124 + 14 * hash3(i, q, 2), ru: 0.0042 * wide(0.42 - i * 0.027), rd: 6, side: q, n: 5, hex: black, lift: 0.001 })); // 腹の黒い点

  for (const q of [1, -1]) {
    // 目の後ろの橙の筋と、上下の黒いふち
    const U = [0.4845, 0.4795, 0.474, 0.468, 0.461, 0.453];
    const bar = (a, b, hex, lift) => parts.push(strip(S, U.map((s, k) => [s, a[k]]), U.map((s, k) => [s, b[k]]), { hex, side: q, lift }));
    bar([44, 46, 50, 55, 62, 70], [84, 86, 90, 94, 96, 90], black, 0.0007);
    bar([52, 55, 60, 66, 72, 78], [72, 74, 79, 84, 86, 82], (i) => mix(0xd9822e, gold, i / 5), 0.0011);
    const e = on(0.4872, 41, q, -0.0009); // 目は頭の上寄り
    parts.push(eyeRings(e.p, e.n, [[0.0037, -0.0004, moss], [0.0029, 0.0013, 0x6e6430], [0.0022, 0.0018, 0x8c7a34]], { k: 9 }));
    parts.push(eyeRings(e.p.clone().addScaledVector(e.n, 0.0021), e.n, [[0.0019, 0, 0x0a0a08], [0.0013, 0.0005, 0x0a0a08]], { k: 7, stretch: 0.5, glint: 0.0005 }));
    const n = on(0.4962, 26, q, 0.0002); // 鼻の穴も上向き
    parts.push(eyeRings(n.p, n.n, [[0.0015, 0, moss], [0.0009, 0.0004, 0x080806]], { k: 6 }));
  }
  parts.push(sk.mouth([[0.5, 101], [0.4965, 101], [0.491, 101], [0.485, 101], [0.479, 101], [0.472, 99]], 0.0008, 0x14140c, 0.0005));
  centerZ(parts);
  recenterX(parts);
  return done(parts);
}

/** 前後のまん中を x = 0 へ（長さは変えない） */
function recenterX(parts) {
  const xs = parts.map((g) => { g.computeBoundingBox(); return [g.boundingBox.min.x, g.boundingBox.max.x]; });
  const [a, b] = [Math.min(...xs.map((v) => v[0])), Math.max(...xs.map((v) => v[1]))];
  fitLength(parts, b - a);
}
