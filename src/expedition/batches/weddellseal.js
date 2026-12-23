import { mix } from '../creatureKit.js';
import { surfOf, zoned } from '../creatureZone.js';
import { at, rows } from '../creatureSoftPinniped.js';
import { X, done } from './sea72.js';
import { face, foreFlipper, hairRows, hindFlipper, muzzle, spots, stub } from './azarashi72.js';

/** ウェッデルアザラシ（成獣）。参照なし型。数値と出典・推定した値は docs/model/batches/72.md。全長（鼻先〜後ろあしの先）を1 */
const P = rows([
  [0, 0, 0.009, 0.011, 0.014], [0.003, 0, 0.016, 0.019, 0.025], [0.009, 0.001, 0.022, 0.025, 0.032], [0.018, 0.002, 0.027, 0.029, 0.037], [0.029, 0.004, 0.034, 0.033, 0.041], [0.041, 0.005, 0.04, 0.037, 0.045], [0.056, 0.005, 0.045, 0.042, 0.049],
  [0.074, 0.004, 0.049, 0.049, 0.055], [0.1, 0.002, 0.058, 0.061, 0.067], [0.135, 0, 0.0738, 0.0788, 0.0868], [0.18, 0, 0.0934, 0.0993, 0.108], [0.235, 0, 0.1085, 0.1151, 0.1245], [0.3, 0, 0.1172, 0.1237, 0.1348], [0.38, 0, 0.1209, 0.1265, 0.1386], [0.46, 0, 0.1172, 0.1209, 0.133],
  [0.54, 0, 0.1042, 0.107, 0.119], [0.62, 0, 0.0837, 0.0856, 0.0967], [0.69, 0, 0.0645, 0.0655, 0.0759], [0.76, 0, 0.0461, 0.0461, 0.0569], [0.82, 0, 0.032, 0.032, 0.042], [0.87, 0, 0.02, 0.02, 0.028],
]);
const US = [0, 0.003, 0.009, 0.017, 0.027, 0.038, 0.05, 0.064, 0.08, 0.1, 0.125, 0.153, 0.185, 0.22, 0.26, 0.305, 0.35, 0.395, 0.44, 0.485, 0.53, 0.575, 0.62, 0.665, 0.71, 0.76, 0.815, 0.87].map(X);
const rnd = (i, k) => { const v = Math.sin(i * 73.3 + k * 31.9) * 43758.5453; return v - Math.floor(v); };

export function weddellseal(c, { solid }) {
  const BACK = 0x3d4145;
  const FLANK = 0x5b5f61;
  const BELLY = 0x9d9e99;
  const S = surfOf(P, muzzle(0.038, 53, { pad: 0.12 }));
  const low = at([[0, 92], [0.03, 98], [0.08, 106], [0.2, 112], [0.4, 116], [0.6, 114], [0.87, 104]]);
  const g = (a, h) => mix(a, h > 0.5 ? 0x8a8d8e : 0x2b2e31, Math.abs(h - 0.5) * 0.22);
  const parts = [zoned(S, US, [
    { n: 6, to: low, hex: (u, deg, h) => g(mix(BACK, FLANK, (deg - 35) / 75), h) }, { n: 1, to: (x) => low(x) + 14, hex: (u, deg, h) => g(mix(FLANK, BELLY, 0.5), h) }, { n: 4, hex: (u, deg, h) => mix(BELLY, 0xb4b4ae, h * 0.5) },
  ])];
  parts.push(...face(solid, S, {
    eye: [0.038, 53, 0.0098], rim: 0x25282b, lip: 0x17181a, nose: [0.0035, 42, 0.0027, 11], ear: [0.07, 64], hairs: hairRows(0.7, 0.026), lid: { up: 24, hex: 0x83878a },
    mouth: [[0.002, 134, 0.0016], [0.009, 128, 0.0024], [0.018, 119, 0.0026], [0.026, 107, 0.0024], [0.031, 96, 0.001]], // 後ろの端が上がる
  }));
  const w = (s) => P(X(s)).w;
  for (const s of [1, -1]) {
    // 白いまだら：脇から腹へ下るほど大きく多い。腹には暗い斑も混ざる
    const pale = [];
    for (let i = 0; i < 64; i++) {
      const deg = 48 + 104 * Math.sqrt((i * 0.5698 + (s > 0 ? 0 : 0.27)) % 1);
      const u = 0.12 + 0.66 * ((i * 0.7549 + (s > 0 ? 0 : 0.4)) % 1);
      const r = (0.003 + 0.0125 * rnd(i, 1) ** 1.6 * (deg / 130)) * Math.min(1, w(u) / 0.09);
      pale.push([u, deg, r, deg > 118 ? (i % 3 ? 0xd6d6d0 : 0x55595b) : mix(0x8f9394, 0xd0d1cc, (deg - 48) / 70)]);
    }
    parts.push(...spots(S, w, pale, s));
    parts.push(...foreFlipper(S, s, { from: [0.225, 114], to: [0.29, 130], w: 0.02, len: 0.05, hex: 0x4a4e52, web: 0x303337, claw: 0x141516 }));
    parts.push(...hindFlipper(s, { s0: 0.838, s1: 0.905, z: 0.018, root: [0.026, 0.018], palm: 0.028, spread: 0.052, hex: 0x4a4e52, web: 0x303337, claw: 0x141516 }));
  }
  parts.push(stub(BACK));
  return done(parts, 0);
}
