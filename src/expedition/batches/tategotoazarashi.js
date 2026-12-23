import { mix } from '../creatureKit.js';
import { oval, surfOf, zoned } from '../creatureZone.js';
import { at, rows } from '../creatureSoftPinniped.js';
import { X, done, slant } from './sea72.js';
import { face, foreFlipper, hairRows, hindFlipper, muzzle, spots, stub } from './azarashi72.js';

/** タテゴトアザラシ（オスの成獣）。参照なし型。数値と出典・推定した値は docs/model/batches/72.md。全長（鼻先〜後ろあしの先）を1 */
const P = rows([
  [0, -0.007, 0.007, 0.01, 0.012], [0.004, -0.007, 0.014, 0.017, 0.023], [0.012, -0.006, 0.019, 0.023, 0.031], [0.025, -0.004, 0.023, 0.028, 0.035], [0.039, -0.001, 0.03, 0.033, 0.04], [0.052, 0.003, 0.043, 0.039, 0.051], [0.07, 0.005, 0.051, 0.044, 0.057],
  [0.092, 0.005, 0.056, 0.05, 0.061], [0.12, 0.003, 0.061, 0.059, 0.068], [0.155, 0.001, 0.0687, 0.0706, 0.0775], [0.2, 0, 0.0814, 0.0842, 0.0918], [0.26, 0, 0.0918, 0.0954, 0.1035], [0.33, 0, 0.0999, 0.1035, 0.1125], [0.41, 0, 0.1008, 0.1035, 0.1134], [0.49, 0, 0.0945, 0.0963, 0.1062],
  [0.57, 0, 0.081, 0.0828, 0.0927], [0.65, 0, 0.0639, 0.0657, 0.0747], [0.72, 0, 0.0502, 0.0511, 0.0606], [0.78, 0, 0.0385, 0.0385, 0.0483], [0.83, 0, 0.028, 0.028, 0.037], [0.87, 0, 0.018, 0.018, 0.026],
]);
const FACE = 0.082; // 黒い顔の後ろの端（目のすぐ後ろ）
const US = [0, 0.004, 0.011, 0.02, 0.031, 0.044, 0.058, 0.07, FACE, 0.1, 0.122, 0.148, 0.176, 0.205, 0.232, 0.255, 0.278, 0.3, 0.324, 0.35, 0.378, 0.41, 0.445, 0.48, 0.515, 0.55, 0.585, 0.615, 0.645, 0.672, 0.7, 0.735, 0.775, 0.82, 0.87].map(X);

export function tategotoazarashi(c, { solid }) {
  const SILVER = 0xb9bab6;
  const BLACK = 0x262425;
  const BELLY = 0xcfcec7;
  const base = surfOf(P, muzzle(0.05, 58));
  const S = base;
  // 顔の黒の後ろの端と、肩の竪琴の前の端を、背で前・脇で後ろへ傾ける
  const skinS = slant(S, (s, deg) => {
    const f = Math.max(0, 1 - Math.abs(s - FACE) / 0.02);
    const h = Math.max(0, 1 - Math.abs(s - 0.232) / 0.026);
    return f * (0.016 * Math.sin((deg / 180) * Math.PI) + 0.0035 * Math.sin(deg * 0.21 + 1)) + h * 0.018 * (Math.min(75, deg) / 70 - 0.55);
  });
  // 竪琴：肩の間でつながり、左右の脇へ弧を描いて下り、腰の手前で細くなって終わる
  const inner = at([[0, 36], [0.2, 30], [0.255, 16], [0.278, 14], [0.3, 27], [0.35, 48], [0.41, 60], [0.48, 65], [0.55, 61], [0.62, 52], [0.7, 46], [0.87, 48]]);
  const outer = at([[0, 74], [0.2, 66], [0.232, 60], [0.278, 78], [0.35, 95], [0.41, 101], [0.48, 99], [0.55, 88], [0.62, 70], [0.69, 52], [0.7, 50], [0.75, 70], [0.87, 78]]);
  const low = at([[0, 112], [0.2, 118], [0.41, 124], [0.6, 122], [0.87, 116]]);
  const fur = (u, deg, h) => mix(mix(SILVER, 0x8f908d, Math.max(0, 0.55 - deg / 120)), h > 0.5 ? 0xd4d4cf : 0x9d9e9a, Math.abs(h - 0.5) * 0.35);
  const head = (u) => 0.5 - u < FACE;
  const harp = (u) => 0.5 - u > 0.232 && 0.5 - u < 0.7;
  const ink = (h) => mix(BLACK, 0x3a3637, h * 0.5);
  const parts = [zoned(skinS, US, [
    { n: 3, to: inner, hex: (u, deg, h) => (head(u) || (harp(u) && 0.5 - u < 0.29) ? ink(h) : fur(u, deg, h)) },
    { n: 3, to: outer, hex: (u, deg, h) => (head(u) || harp(u) ? ink(h) : fur(u, deg, h)) },
    { n: 3, to: low, hex: (u, deg, h) => (head(u) ? ink(h) : fur(u, deg, h)) },
    { n: 3, hex: (u, deg, h) => (head(u) ? ink(h) : mix(BELLY, 0xb9b8b1, h * 0.35)) },
  ])];
  parts.push(...face(solid, S, {
    eye: [0.05, 58, 0.0105], rim: 0x3f3b3a, lip: 0x0c0b0b, nose: [0.0045, 42, 0.003, 11], ear: [0.088, 64], hairs: hairRows(0.92, 0.042), noseHex: 0x080707,
    mouth: [[0.0025, 128, 0.0018], [0.012, 122, 0.0024], [0.024, 116, 0.0024], [0.037, 108, 0.001]],
  }));
  const w = (s) => P(X(s)).w;
  const DOT = 0x54514f;
  // 若いときの斑の残り：脇腹に少しだけ。左右で違う
  const L = [[0.17, 96, 0.0055], [0.285, 112, 0.005], [0.36, 122, 0.006], [0.45, 116, 0.0055], [0.53, 108, 0.006], [0.6, 96, 0.005], [0.72, 82, 0.0055], [0.44, 30, 0.0055], [0.57, 24, 0.005], [0.69, 104, 0.0045]];
  for (const s of [1, -1]) {
    parts.push(...spots(S, w, L.map(([u, d, r], i) => [u + (s < 0 ? 0.017 * Math.cos(i * 2) : 0), d + (s < 0 ? 8 * Math.sin(i * 3) : 0), r, DOT]), s));
    const FLIP = 0x9a9996;
    parts.push(...foreFlipper(S, s, { from: [0.232, 112], to: [0.31, 130], w: 0.0225, len: 0.062, hex: FLIP, web: 0x7d7b78, claw: 0x171515 }));
    parts.push(...hindFlipper(s, { s0: 0.838, s1: 0.905, z: 0.017, root: [0.0235, 0.0165], palm: 0.026, spread: 0.05, hex: 0x6d6b69, web: 0x474544, claw: 0x171515 }));
    parts.push(oval(S, { u: X(0.835), deg: 70, ru: 0.02, rd: 34, hex: 0x3a3736, side: s, n: 9, lift: 0.0014 })); // 後ろあしの付け根の黒い斑
  }
  parts.push(stub(SILVER));
  return done(parts, 0);
}
