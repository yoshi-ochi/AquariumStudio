import { mix } from '../creatureKit.js';
import { surfOf, zoned } from '../creatureZone.js';
import { rows } from '../creatureSoftPinniped.js';
import { X, done, slant } from './sea72.js';
import { face, foreFlipper, hairRows, hindFlipper, headRows, muzzle, stub } from './azarashi72.js';

/** クラカケアザラシ（オスの成獣）。参照なし型。数値と出典・推定した値は docs/model/batches/72.md。全長（鼻先〜後ろあしの先）を1 */
const P = rows([
  ...headRows([
    [0, 0.04, 0.0166, 0.013], [0.004, 0.047, 0.0076, 0.026], [0.011, 0.051, -0.0004, 0.036], [0.02, 0.054, -0.0044, 0.042], [0.03, 0.06, -0.0059, 0.043],
    [0.04, 0.072, -0.0059, 0.046], [0.051, 0.085, -0.0064, 0.052], [0.064, 0.094, -0.0084, 0.058], [0.08, 0.099, -0.0134, 0.061], [0.096, 0.0964, -0.0213, 0.061],
    [0.114, 0.0867, -0.034, 0.06], [0.134, 0.0781, -0.0501, 0.062], [0.158, 0.0765, -0.065, 0.069], [0.2, 0.082, -0.081, 0.084],
  ]),
  [0.26, 0, 0.0912, 0.094, 0.1025], [0.33, 0, 0.0996, 0.1034, 0.1119], [0.41, 0, 0.1006, 0.1034, 0.1128], [0.49, 0, 0.0949, 0.0968, 0.1062],
  [0.57, 0, 0.0827, 0.0846, 0.094], [0.65, 0, 0.0658, 0.0677, 0.0771], [0.72, 0, 0.0513, 0.0523, 0.062], [0.78, 0, 0.0387, 0.0387, 0.0486], [0.83, 0, 0.028, 0.028, 0.037], [0.87, 0, 0.018, 0.018, 0.026],
]);
const NECK = [0.118, 0.186]; // 首の帯
const HIP = [0.6, 0.705]; // 腰の帯
const RING = { s: 0.342, deg: 96, out: [0.128, 56], in: [0.086, 35] }; // 前あしをかこむ輪（外と内の、前後の半分・角度の半分）
const [o0, o1, i0, i1] = [RING.s - RING.out[0], RING.s + RING.out[0], RING.s - RING.in[0], RING.s + RING.in[0]];
const US = [0, 0.004, 0.01, 0.018, 0.027, 0.036, 0.046, 0.057, 0.071, 0.087, 0.103, NECK[0], 0.14, 0.163, NECK[1], o0, o0 + 0.006, o0 + 0.02, i0, i0 + 0.005, i0 + 0.02, i0 + 0.045, RING.s, i1 - 0.045, i1 - 0.02, i1 - 0.005, i1, o1 - 0.02, o1 - 0.006, o1, 0.505, 0.54, 0.572, HIP[0], 0.635, 0.67, HIP[1], 0.74, 0.78, 0.825, 0.87].map(X);

export function kurakakeazarashi(c, { solid }) {
  const BLACK = 0x2a2422;
  const WHITE = 0xe3e0d6;
  const S = surfOf(P, muzzle(0.053, 64, { pad: 0.18 }));
  const near = (s, a, k) => Math.max(0, 1 - Math.abs(s - a) / k);
  // 首の帯は後頭部から胸へ後ろ下がり、腰の帯は背で後ろ・腹で前
  const skinS = slant(S, (s, deg) => {
    const v = (deg - 90) / 90;
    const n = Math.max(near(s, NECK[0], 0.028), near(s, NECK[1], 0.03), s > NECK[0] && s < NECK[1] ? 1 : 0);
    const h = Math.max(near(s, HIP[0], 0.09), near(s, HIP[1], 0.08), s > HIP[0] && s < HIP[1] ? 1 : 0);
    return n * 0.011 * v - h * (0.03 * v + 0.008 * Math.cos(v * Math.PI));
  });
  const edge = (r, sign) => (x) => {
    const t = (0.5 - x - RING.s) / r[0];
    return RING.deg + sign * r[1] * Math.sqrt(Math.max(0, 1 - t * t));
  };
  const is = (u, [a, b]) => 0.5 - u > a && 0.5 - u < b;
  const coat = (u, deg, h) => (is(u, NECK) || is(u, HIP) ? mix(WHITE, 0xc9c5ba, h * 0.35) : mix(BLACK, h > 0.5 ? 0x3d3532 : 0x1f1a19, Math.abs(h - 0.5) * 0.7));
  const band = (u, deg, h) => (is(u, [o0, o1]) ? mix(WHITE, 0xc9c5ba, h * 0.35) : coat(u, deg, h));
  const parts = [zoned(skinS, US, [
    { n: 4, to: edge(RING.out, -1), hex: coat }, { n: 1, to: edge(RING.in, -1), hex: band }, { n: 2, to: edge(RING.in, 1), hex: coat }, { n: 1, to: edge(RING.out, 1), hex: band }, { n: 4, hex: coat },
  ])];
  parts.push(...face(solid, S, {
    eye: [0.053, 64, 0.012], rim: 0x5e544e, lip: 0x0d0b0a, nose: [0.004, 42, 0.003, 11], noseHex: 0x080707, ear: [0.084, 76], hairs: hairRows(0.85, 0.042),
    mouth: [[0.0025, 126, 0.0018], [0.011, 120, 0.0024], [0.021, 114, 0.0024], [0.032, 106, 0.001]],
  }));
  for (const s of [1, -1]) {
    parts.push(...foreFlipper(S, s, { from: [0.262, 108], to: [0.335, 124], w: 0.022, len: 0.06, hex: 0x463d39, web: 0x2a2422, claw: 0x141110 }));
    parts.push(...hindFlipper(s, { s0: 0.838, s1: 0.905, z: 0.017, root: [0.0235, 0.0165], palm: 0.026, spread: 0.05, hex: 0x463d39, web: 0x2a2422, claw: 0x141110 }));
  }
  parts.push(stub(BLACK));
  return done(parts, 0);
}
