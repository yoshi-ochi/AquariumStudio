import { FIN } from '../finTag.js';
import { Faces, line } from '../creatureZone.js';
import { assemble, eyeball, rayedFin } from '../creatureReliefKit.js';
import { V, X, curve, degrees, disc, ell, mix, mold, skin, slices, smooth, warts } from './kit93.js';

/** サカバンバスピス：話題になったヘルシンキの復元模型の顔（前を向く丸い目・2つの鼻の穴・開いた三角の口）。頭甲 .29・尾は下へのびる */
const droop = (s) => -0.055 * smooth(0.5, 1, s);
const rows = [
  [0, 0.05, -0.05, 0.078, 0.86], [0.006, 0.058, -0.06, 0.088, 0.86], [0.03, 0.068, -0.075, 0.102, 0.88], [0.09, 0.076, -0.09, 0.116, 0.92], [0.17, 0.079, -0.094, 0.12, 0.94], [0.25, 0.076, -0.086, 0.113, 0.95],
  [0.29, 0.071, -0.077, 0.102, 0.96], [0.31, 0.062, -0.066, 0.088, 1], [0.4, 0.051, -0.053, 0.063, 1], [0.5, 0.041, -0.042, 0.044, 1], [0.62, 0.031, -0.031, 0.029, 1], [0.74, 0.021, -0.021, 0.018, 1], [0.86, 0.013, -0.013, 0.01, 1], [0.94, 0.007, -0.007, 0.005, 1],
].map(([s, t, b, w, p]) => [s, t + droop(s), b + droop(s), w, p]);

/** 輪の s の列 */
const BANDS = [0, 0.008, 0.02, 0.034, 0.048, 0.06, 0.07, 0.09, 0.12, 0.155, 0.19, 0.225, 0.26, 0.284, 0.29, 0.31, 0.33, 0.35, 0.37, 0.39, 0.41, 0.43, 0.45, 0.47, 0.492, 0.515, 0.54, 0.565, 0.592, 0.62, 0.65, 0.68, 0.712, 0.745, 0.78, 0.82, 0.88, 0.94];

export function sacabambaspis(c) {
  const { body, belly, fin } = c.colors;
  const pale = mix(belly, 0xffffff, 0.12);
  const dark = mix(body, 0x3a2f24, 0.45);
  const mouthCut = ell([0.5, -0.032, 0], [0.03, 0.026, 0.034]);
  const M = mold({ rows, sh: 0.07, fine: 1.1, add: [[ell([0.49, 0.022, 0.05], [0.026, 0.034, 0.034]), 0.03], [ell([0.485, -0.066, 0], [0.03, 0.014, 0.045]), 0.02]], cut: [[mouthCut, 0.008]] });
  const parts = [];
  const fins = [];
  const shield = 0.295;
  const edge = curve([[0, 96], [0.1, 98], [0.2, 101], [0.3, 104]]);
  parts.push(skin(M, BANDS, degrees(14), (p, { s, deg, h }) => {
    if (s < shield) { // 頭甲：上の甲は暗く平ら、下の甲は淡い
      const k = smooth(edge(s) - 14, edge(s) + 16, deg);
      return mix(mix(mix(body, dark, 0.25 + 0.4 * h), mix(pale, body, 0.12 + 0.28 * h), k), 0x000000, s > 0.284 ? 0.18 : 0);
    }
    const v = BANDS.findIndex((b) => b > s) % 2; // 体側の山形に並ぶ、細長いうろこの帯
    return mix(mix(body, v ? dark : pale, v ? 0.3 : 0.16), pale, smooth(100, 165, deg) * 0.55 + (h - 0.5) * 0.12);
  }, (s, deg) => 0.03 * smooth(0.31, 0.36, s) * smooth(0.94, 0.8, s) * (1 - Math.abs(deg - 90) / 90)));

  // ---- 顔 ----
  for (const s of [-1, 1]) {
    const e = M.front(0.024, s * 0.05, -0.002);
    e.n.lerp(V(1, 0.02, s * 0.12), 0.75).normalize();
    parts.push(...eyeball(e, 0.0215, { rim: mix(body, dark, 0.6), ring: 1.3, iris: [0xf2ead6, 0xe2d6b8], pupil: 0x0b0a0a, open: 0.66, bulge: 1.1, m: 14 }));
    parts.push(disc(M.front(0.006, s * 0.0125, 0.0016), 0.0052, 0x1c1410, { k: 7 }));
  }
  // 口：上がとがり下が広い、開いたままの三角。暗い口の中と、下くちびるの細い板の列
  const f = new Faces();
  const rim = [[-0.0125, 0], [-0.0195, 0.013], [-0.032, 0.0255], [-0.045, 0.0335], [-0.0515, 0.027], [-0.0535, 0]];
  const loop = [...rim, ...rim.slice(1, -1).reverse().map(([y, z]) => [y, -z])];
  const out = loop.map(([y, z]) => M.front(y, z, 0.0022));
  const lip = loop.map(([y, z]) => M.front(-0.036 + (y + 0.036) * 1.26, z * 1.24, 0.001));
  const deep = V(0.486, -0.036, 0);
  loop.forEach((_, i) => {
    const j = (i + 1) % loop.length;
    f.tri(out[i].p, out[j].p, lip[i].p, mix(body, pale, 0.5), V(1, 0, 0));
    f.tri(lip[i].p, out[j].p, lip[j].p, mix(body, pale, 0.42), V(1, 0, 0));
    f.tri(out[i].p, out[j].p, deep, i % 2 ? 0x2a1614 : 0x38201c, V(1, 0, 0));
  });
  for (let k = -3; k <= 3; k++) { // 下くちびる：細長い小板の束
    const [a, b] = [M.front(-0.0515 + Math.abs(k) * 0.0006, k * 0.0082, 0.002), M.front(-0.069, k * 0.0105, 0.0012)];
    const w = V(0, 0, 0.0034);
    f.tri(a.p.clone().add(w), a.p.clone().sub(w), b.p.clone().sub(w), mix(pale, body, k % 2 ? 0.2 : 0.42), V(1, -0.2, 0));
    f.tri(a.p.clone().add(w), b.p.clone().sub(w), b.p.clone().add(w), mix(pale, body, k % 2 ? 0.2 : 0.42), V(1, -0.2, 0));
  }
  parts.push(f.build(true));

  // ---- 頭甲：側面のひし形の鰓板の列と、甲のふち・背の低い稜・粒 ----
  const g = new Faces();
  for (const side of [1, -1]) for (let k = 0; k < 12; k++) {
    const s = 0.075 + k * 0.0172;
    const at = (u, d) => M.side(s + u, 0, side) && M.S(X(s + u), edge(s) + d, side);
    const [a, b, d, e] = [at(-0.0082, 1.5), at(0.001, -7), at(0.0086, -1.5), at(-0.001, 7)];
    const n = V(0, -0.1, side);
    const m = a.clone().add(d).multiplyScalar(0.5).addScaledVector(n, 0.0052);
    [a, b, d, e].forEach((q, i, L) => g.tri(q.clone().addScaledVector(n, 0.0008), L[(i + 1) % 4].clone().addScaledVector(n, 0.0008), m, i < 2 ? mix(pale, body, 0.22) : mix(pale, body, 0.55), n));
  }
  parts.push(g.build(true));
  for (const side of [1, -1]) parts.push(line(M.S, [0, 1, 2, 3, 4, 5, 6].map((k) => [X(0.29), 6 + k * 28]), 0.006, { hex: dark, side, lift: 0.0014 }));
  const beads = [];
  for (let k = 0; k < 40; k++) {
    const [s, deg, side] = [0.075 + 0.205 * ((k * 0.7549) % 1), 6 + 72 * ((k * 0.5698) % 1), k % 2 ? 1 : -1];
    const p = M.S(X(s), deg, side);
    beads.push([{ p, n: M.normal(p) }, 0.0056, 0.0022, mix(body, pale, 0.35), mix(body, pale, 0.5)]);
  }
  parts.push(warts(beads, 4));

  // ---- 尾：下へのびる芯と、上が大きい膜、先の小さなひれ ----
  const web = (i, r) => mix(mix(fin, body, 0.4), pale, (i % 2 ? 0.34 : 0.08) + r * 0.16);
  const put = (base, tips, n, kind) => fins.push([rayedFin(base, tips, n, web, { notch: 0.95 }), kind, base]);
  const on = (F, l) => l.map(([s, h, back = 0]) => [X(s + back), F(s) + h, 0]);
  put(on(M.top, [[0.7, -0.004], [0.76, -0.003], [0.83, -0.003], [0.9, -0.002]]), on(M.top, [[0.7, 0.004, 0.02], [0.76, 0.034, 0.035], [0.83, 0.044, 0.04], [0.9, 0.02, 0.035]]), 9, FIN.CAUDAL);
  put(on(M.bot, [[0.77, 0.003], [0.83, 0.003], [0.9, 0.002]]), on(M.bot, [[0.77, -0.004, 0.015], [0.83, -0.02, 0.03], [0.9, -0.012, 0.03]]), 6, FIN.CAUDAL);
  put([[X(0.925), M.top(0.925), 0], [X(0.938), M.axis(0.938).y, 0], [X(0.925), M.bot(0.925), 0]], [[X(0.972), M.axis(0.94).y + 0.022, 0], [X(1), M.axis(0.94).y - 0.006, 0], [X(0.972), M.axis(0.94).y - 0.028, 0]], 6, FIN.CAUDAL);
  return { parts: assemble(parts, fins), mode: 0 };
}
