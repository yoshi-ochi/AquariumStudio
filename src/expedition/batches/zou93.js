import { line } from '../creatureZone.js';
import { hairRows, foreFlipper, hindFlipper, stub } from './azarashi72.js';
import { whiskers } from '../creatureSoftPinniped.js';
import { scratches } from './kit103.js';
import { done } from './sea72.js';
import { eyeball } from '../creatureReliefKit.js';
import { V, X, cone, degrees, disc, ell, mix, mold, skin, smooth } from './kit93.js';

/** ミナミゾウアザラシ（おとなのオス）。鼻の先〜後ろあしの先を1、体の中心が原点 */
const rows = [
  [0.03, 0.03, -0.026, 0.03, 1], [0.055, 0.056, -0.036, 0.046, 1], [0.09, 0.076, -0.046, 0.058, 1], [0.13, 0.08, -0.066, 0.068, 1], [0.17, 0.086, -0.092, 0.084, 1], [0.22, 0.104, -0.12, 0.108, 1], [0.28, 0.126, -0.143, 0.138, 1], [0.35, 0.135, -0.149, 0.149, 1],
  [0.43, 0.132, -0.142, 0.145, 1], [0.51, 0.115, -0.12, 0.124, 1], [0.59, 0.097, -0.099, 0.104, 1], [0.67, 0.075, -0.076, 0.081, 1], [0.74, 0.055, -0.055, 0.06, 1], [0.8, 0.038, -0.038, 0.044, 1], [0.86, 0.021, -0.021, 0.029, 1],
];
export function minamizouazarashi(c) {
  const { body, belly, fin } = c.colors;
  const dark = mix(body, 0x2e2822, 0.45);
  const M = mold({
    rows, sh: 0.115, fine: 1.25,
    add: [
      [cone([0.42, 0.07, 0], [0.476, 0.064, 0], 0.027, 0.035), 0.03], [cone([0.476, 0.064, 0], [0.506, 0.014, 0], 0.035, 0.03), 0.018], [ell([0.508, -0.022, 0], [0.024, 0.031, 0.031], 0.35), 0.016], // 垂れる鼻
      [ell([0.452, -0.008, 0.018], [0.026, 0.022, 0.027]), 0.014], [ell([0.436, -0.037, 0], [0.036, 0.018, 0.032]), 0.012], // ひげの頬と下あご
      [cone([0.3, -0.06, 0], [0.22, -0.1, 0], 0.045, 0.05), 0.06], // 厚い胸
    ],
    bump: (x, y, z) => 0.0035 * Math.sin(x * 150 + y * 30) * smooth(0.12, 0.2, x) * smooth(0.42, 0.34, x) + 0.0022 * Math.sin((x * 0.5 - y) * 330) * smooth(0.455, 0.475, x) * smooth(0.0, 0.02, y), // 首のしわ、鼻の横じわ
  });
  const parts = [];
  parts.push(skin(M, [0, 0.005, 0.011, 0.018, 0.026, 0.035, 0.045, 0.056, 0.068, 0.081, 0.097, 0.115, 0.128, 0.141, 0.154, 0.168, 0.182, 0.198, 0.216, 0.238, 0.264, 0.295, 0.33, 0.37, 0.415, 0.465, 0.52, 0.575, 0.63, 0.685, 0.74, 0.8, 0.86], degrees(16), (p, { s, deg, h }) => {
    const k = mix(mix(body, dark, 0.45 * smooth(90, 10, deg)), mix(belly, 0xb8a488, 0.4), smooth(96, 158, deg) * 0.75);
    const chest = smooth(0.14, 0.2, s) * smooth(0.34, 0.24, s) * smooth(60, 120, deg); // 闘いで硬くなった胸の皮
    const nose = smooth(0.455, 0.49, p.x) * smooth(-0.03, 0.01, p.y);
    return mix(mix(mix(k, 0xa8806c, chest * 0.4), dark, nose * 0.22), h > 0.5 ? 0xb8a890 : 0x2a231d, Math.abs(h - 0.5) * 0.26);
  }));
  for (const s of [-1, 1]) {
    const e = M.side(0.093, 0.04, s, -0.002);
    e.n.lerp(V(0.6, 0.25, s), 0.4).normalize();
    parts.push(...eyeball(e, 0.0118, { rim: mix(dark, 0x15110e, 0.4), ring: 1.45, iris: [0x1c1512, 0x120e0c], pupil: 0x060505, open: 0.72, bulge: 1.05, m: 11 }));
    parts.push(disc(M.front(-0.03, s * 0.012, 0.0012), 0.007, 0x120d0b, { long: 0.62, k: 8 })); // 鼻の穴
    const lip = [[0.036, -0.026], [0.05, -0.0275], [0.066, -0.025], [0.082, -0.019], [0.095, -0.011]].map(([u, y]) => { const q = M.side(u, y, s, 0.0016); return q; });
    parts.push(ribbon(lip, [0.0036, 0.004, 0.004, 0.0034, 0.0012], 0x1a1310));
    parts.push(disc(M.side(0.125, 0.03, s, 0.0012), 0.0034, 0x1c1613, { k: 6 })); // 耳の穴（耳たぶは無い）
    const hair = whiskers(M.S, hairRows(1, 1).map(([, d], i) => [0.044 + (i % 3) * 0.006, 88 + (d - 95) * 0.8, 0.03 + 0.006 * (i % 2)]), 0x3a302a, s, 0.0011);
    parts.push(hair);
    parts.push(...foreFlipper(M.S, s, { from: [0.262, 118], to: [0.318, 134], w: 0.026, len: 0.062, hex: mix(fin, dark, 0.35), web: mix(dark, 0x1a1613, 0.4), claw: 0x15110f, thick: 0.015 }));
    parts.push(...hindFlipper(s, { s0: 0.832, s1: 0.9, z: 0.019, root: [0.03, 0.021], palm: 0.032, spread: 0.072, hex: mix(fin, dark, 0.3), web: mix(dark, 0x1a1613, 0.35), claw: 0x15110f }));
  }
  // 首と胸の、線のような古傷と、赤みの残る新しい傷
  parts.push(...scratches(M.S, 15, [0.15, 0.33], [52, 158], 0xd0bca4, { len: 0.05, w: 0.0042, seed: 3 }));
  parts.push(...scratches(M.S, 5, [0.16, 0.27], [80, 140], 0x9c5044, { len: 0.036, w: 0.0046, seed: 40 }));
  parts.push(stub(dark, 0.852, 0.014));
  return done(parts, 0);
}

/** 面の点をつなぐ細い帯 */
function ribbon(P, w, hex) {
  return line((u, deg, side) => { // line は面の関数を取るので、点の列をそのまま面に見立てる
    const k = Math.min(P.length - 1.0001, Math.max(0, u));
    const i = Math.floor(k);
    const [a, b] = [P[i], P[i + 1]];
    const n = a.n.clone().lerp(b.n, k - i).normalize();
    const t = b.p.clone().sub(a.p).normalize();
    return a.p.clone().lerp(b.p, k - i).addScaledVector(n.clone().cross(t), (deg - 90) * 0.0004 * side);
  }, P.map((_, i) => [i, 90]), w, { hex, lift: 0, eps: 0.05 });
}
