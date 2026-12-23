import * as THREE from 'three';
import { FIN } from '../finTag.js';
import { rod } from '../creatureKit.js';
import { Faces } from '../creatureZone.js';
import { assemble, eyeball, jaws, rayedFin } from '../creatureReliefKit.js';
import { paw } from './sea72.js';
import { V, X, degrees, ell, hash3, mix, mold, skin, smooth, warts } from './kit93.js';

/** レッドハンドフィッシュ：指の分かれた手（胸びれ9条）と、のどの下の足（腹びれ）で底に立つ。底 y=0。標準体長 .77 */
const rows = [
  [0, 0.2, 0.135, 0.032, 1], [0.012, 0.226, 0.115, 0.053, 1], [0.04, 0.26, 0.093, 0.078, 1], [0.09, 0.3, 0.074, 0.099, 1], [0.16, 0.326, 0.06, 0.108, 1], [0.24, 0.328, 0.056, 0.103, 1], [0.33, 0.308, 0.06, 0.087, 1], [0.43, 0.275, 0.074, 0.067, 1],
  [0.54, 0.238, 0.097, 0.046, 1], [0.64, 0.211, 0.12, 0.029, 1], [0.72, 0.196, 0.133, 0.018, 1], [0.765, 0.194, 0.136, 0.01, 1],
];
/** 2本の折れ線のあいだの帯 */
function strap(A, B, hex) {
  const f = new Faces();
  for (let i = 0; i < A.length - 1; i++) {
    const [a, b, c, d] = [V(...A[i]), V(...A[i + 1]), V(...B[i]), V(...B[i + 1])];
    f.tri(a, b, c, hex, V(0, 0, 1));
    f.tri(b, d, c, hex, V(0, 0, 1));
  }
  return f.build(true);
}

export function redhandfish(c, { solid }) {
  const { body, belly, fin } = c.colors;
  const deep = mix(body, 0x8a1a18, 0.45);
  const rim = 0xb8c8e4; // ひれの縁の青白い帯
  const M = mold({ rows, sh: 0.1, fine: 1.15, add: [[ell([0.482, 0.152, 0], [0.026, 0.022, 0.044]), 0.02], [ell([0.44, 0.235, 0.05], [0.03, 0.028, 0.03]), 0.03], [ell([0.3, 0.115, 0.085], [0.075, 0.05, 0.035]), 0.04]] });
  const parts = [];
  const fins = [];
  const tone = (p, h) => mix(mix(body, mix(belly, 0xe8604c, 0.4), smooth(0.15, 0.06, p.y) * 0.7), h > 0.5 ? 0xf07a5c : deep, Math.abs(h - 0.5) * 0.6);
  parts.push(skin(M, [0, 0.01, 0.022, 0.036, 0.052, 0.068, 0.084, 0.1, 0.125, 0.155, 0.19, 0.23, 0.275, 0.325, 0.38, 0.44, 0.5, 0.56, 0.62, 0.68, 0.72, 0.765], degrees(12), (p, { h }) => tone(p, h)));
  parts.push(...jaws(M.front, { w: 0.05, y: (k) => 0.158 - 0.02 * Math.abs(k) ** 1.8, gape: () => 0.005, r: 0.0072, up: () => mix(body, 0xf0907c, 0.3), lo: () => mix(body, 0xf4a894, 0.42), inner: 0x3c0e10 }));
  const bumps = [];
  for (const s of [-1, 1]) {
    const e = M.side(0.068, 0.236, s, -0.001);
    e.n.lerp(V(0.55, 0.25, s), 0.35).normalize();
    parts.push(...eyeball(e, 0.0165, { rim: mix(body, 0xf08a70, 0.35), ring: 1.45, iris: [0xe8a838, 0xb05a24], pupil: 0x0a0807, open: 0.56, bulge: 1.05, m: 12 }));
    for (let k = 0; k < 43; k++) { // 小さく平たいいぼが、すき間なく並ぶ
      const u = 0.03 + 0.66 * ((k * 0.7549 + (s > 0 ? 0 : 0.37)) % 1);
      const p = M.S(X(u), 8 + 142 * ((k * 0.5698 + (s > 0 ? 0 : 0.21)) % 1), s);
      if (p.distanceTo(e.p) < 0.029 || p.x > 0.468) continue;
      const r = (0.0085 + 0.004 * hash3(k, 1, 2)) * (u > 0.5 ? 0.75 : 1);
      bumps.push([{ p, n: M.normal(p) }, r * 1.15, r * 0.4, tone(p, 0.35), k % 3 ? 0xe2503c : 0xec7862]);
    }
    // 手：太い腕の先に、9本の指を扇に開いて底につける
    const S0 = M.S(X(0.31), 122, s);
    const wrist = V(X(0.338), 0.034, s * 0.158);
    const arm = [[S0.clone().addScaledVector(M.normal(S0), -0.022), 0.032, 0.034, 0.024], [S0.clone().lerp(wrist, 0.45).add(V(0, 0.012, s * 0.008)), 0.03, 0.03, 0.021], [S0.clone().lerp(wrist, 0.8).add(V(0, 0.006, s * 0.004)), 0.031, 0.031, 0.016], [wrist, 0.036, 0.036, 0.011]];
    const tips = Array.from({ length: 9 }, (_, i) => {
      const a = (62 - i * 18.5) * (Math.PI / 180); // 前から後ろへ
      const L = 0.112 * (0.8 + 0.2 * Math.sin(((i + 0.6) / 9.2) * Math.PI));
      return V(wrist.x + Math.sin(a) * L * 0.95, 0.0045, wrist.z + s * Math.cos(a) * L * 0.86);
    });
    const hand = paw({ arm, c: V(1, 0, 0), n: V(0, 1, s * 0.25).normalize(), tips, web: 0.52, thick: 0.0045, hex: (kind, j) => (kind === 'arm' ? mix(body, 0xf0806a, 0.18 + 0.1 * (j % 2)) : j >= 5 ? (kind === 'toe' ? rim : mix(fin, rim, 0.3)) : kind === 'web' ? mix(fin, deep, 0.35) : mix(fin, 0xf08a74, 0.25)) });
    fins.push(...hand.map((g) => [g, FIN.PAIRED, [S0.toArray()]]));
    // 足：のどの下の短い腹びれ。5本の指
    const F0 = M.S(X(0.15), 146, s);
    const ankle = V(X(0.13), 0.02, s * 0.078);
    const leg = [[F0.clone().add(V(0, 0.016, -s * 0.004)), 0.016, 0.018, 0.015], [F0.clone().lerp(ankle, 0.55), 0.015, 0.015, 0.012], [ankle, 0.018, 0.018, 0.0075]];
    const toes = [48, 24, 0, -24, -46].map((d, i) => V(ankle.x + Math.sin((d * Math.PI) / 180 + 0.35) * 0.05, 0.004, ankle.z + s * Math.cos((d * Math.PI) / 180 + 0.35) * (0.046 - 0.002 * i)));
    fins.push(...paw({ arm: leg, c: V(1, 0, 0), n: V(0, 1, s * 0.3).normalize(), tips: toes, web: 0.45, thick: 0.004, hex: (kind, j) => (kind === 'arm' ? mix(body, belly, 0.3) : j >= 4 ? (kind === 'toe' ? rim : mix(fin, rim, 0.3)) : mix(fin, belly, 0.25)) }).map((g) => [g, FIN.PELVIC, [F0.toArray()]]));
  }
  parts.push(warts(bumps, 5));
  // 誘引突起：額の短く太い竿と、半分の長さの大きな房
  const o = M.over(0.05, 0, -0.004).p;
  const k = o.clone().add(V(0.03, 0.05, 0));
  parts.push(rod(solid, 0.0075, 0.0055, o.toArray(), k.toArray(), mix(body, 0xf0907c, 0.2), 6));
  for (const [dx, dy, dz, r] of [[0.01, 0.016, 0, 0.0135], [0.02, 0.006, 0.006, 0.0095], [0.018, 0.008, -0.007, 0.009], [0.012, 0.028, 0.002, 0.0085]]) parts.push(solid(new THREE.IcosahedronGeometry(r, 1), mix(0xf4b09c, body, r * 20), new THREE.Matrix4().setPosition(k.x + dx, k.y + dy, dz)));
  // 背びれ：額の後ろから立つ高い膜と、尾の付け根まで続く第2背びれ（17条）
  const web = (i, r) => (r ? (i % 2 ? mix(fin, 0xf08a74, 0.2) : mix(fin, deep, 0.2)) : i % 2 ? mix(fin, deep, 0.25) : mix(fin, deep, 0.5));
  const on = (F, l) => l.map(([s, h, back = 0]) => [X(s + back), F(s) + h, 0]);
  const put = (base, tips, n, kind, notch = 0.93) => {
    fins.push([rayedFin(base, tips, n, web, { notch }), kind, base]);
    const T = tips.map((t, i) => { const b = base[Math.round((i / (tips.length - 1)) * (base.length - 1))]; const d = V(...t).sub(V(...b)).normalize().multiplyScalar(0.011); return [t[0] + d.x, t[1] + d.y, 0]; });
    fins.push([strap(tips, T, rim), kind, base]); // 縁の青白い帯
  };
  put(on(M.top, [[0.105, -0.006], [0.15, -0.006], [0.2, -0.006]]), on(M.top, [[0.105, 0.118, 0.012], [0.15, 0.11, 0.022], [0.2, 0.066, 0.03]]), 4, FIN.DORSAL, 1);
  put(on(M.top, [[0.2, -0.006], [0.33, -0.007], [0.47, -0.006], [0.6, -0.005], [0.71, -0.004]]), on(M.top, [[0.2, 0.066, 0.03], [0.3, 0.112, 0.045], [0.42, 0.122, 0.06], [0.55, 0.11, 0.07], [0.65, 0.086, 0.07], [0.71, 0.05, 0.055]]), 17, FIN.DORSAL, 1);
  put(on(M.bot, [[0.48, 0.006], [0.58, 0.005], [0.68, 0.004]]), on(M.bot, [[0.48, -0.034, 0.03], [0.56, -0.066, 0.05], [0.64, -0.066, 0.06], [0.68, -0.03, 0.05]]), 9, FIN.ANAL, 1);
  put([[X(0.758), 0.193, 0], [X(0.764), 0.165, 0], [X(0.758), 0.137, 0]], [[X(0.93), 0.245, 0], [X(0.978), 0.205, 0], [X(0.988), 0.165, 0], [X(0.978), 0.125, 0], [X(0.93), 0.09, 0]], 9, FIN.CAUDAL, 1);
  return { parts: assemble(parts, fins), mode: 0 };
}
