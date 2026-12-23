import { FIN } from '../finTag.js';
import { Faces, line } from '../creatureZone.js';
import { assemble, eyeball, rayedFin } from '../creatureReliefKit.js';
import { V, X, degrees, disc, lobe, mix, mold, shingles, skin, smooth } from './kit93.js';

/** オーストラリアハイギョ：太い円筒の体、片側10段の大きなうろこ、葉の形の肉質のひれ、背から尻まで続くとがった尾 */
const rows = [
  [0, -0.004, -0.028, 0.032, 0.9], [0.01, 0.012, -0.038, 0.05, 0.9], [0.04, 0.031, -0.051, 0.068, 0.9], [0.09, 0.052, -0.063, 0.078, 0.92], [0.15, 0.068, -0.072, 0.081, 0.95], [0.24, 0.081, -0.08, 0.082, 0.97], [0.36, 0.087, -0.085, 0.081, 0.97],
  [0.48, 0.084, -0.082, 0.074, 1], [0.58, 0.074, -0.073, 0.061, 1], [0.68, 0.059, -0.06, 0.044, 1], [0.78, 0.043, -0.045, 0.028, 1], [0.88, 0.026, -0.028, 0.014, 1], [0.95, 0.013, -0.015, 0.007, 1], [0.985, 0.005, -0.007, 0.003, 1],
];
export function lungfish(c) {
  const { body, belly, fin } = c.colors;
  const olive = mix(body, 0x725c38, 0.45);
  const dark = mix(body, 0x23231a, 0.5);
  const under = mix(belly, 0xd8b49a, 0.35);
  const M = mold({ rows, sh: 0.07, fine: 1.2 });
  const parts = [];
  const fins = [];
  const shade = (deg, h, k = 0, under_ = smooth(112, 152, deg)) => mix(mix(mix(olive, dark, 0.34 * smooth(80, 10, deg)), under, under_ * 0.85), h > 0.5 ? 0x9a8c58 : dark, Math.abs(h - 0.5) * 0.4 + k);
  parts.push(skin(M, [0, 0.008, 0.02, 0.036, 0.053, 0.07, 0.095, 0.125, 0.155, 0.185, 0.24, 0.3, 0.37, 0.44, 0.51, 0.58, 0.65, 0.72, 0.79, 0.86, 0.93, 0.985], degrees(12), (p, { s, deg, h }) => (s < 0.17 ? shade(deg, h, 0, smooth(-0.022 - s * 0.16, -0.04 - s * 0.2, p.y)) : mix(shade(deg, 0.5), dark, deg < 125 ? 0.5 : 0.18))));
  // うろこ：1枚ずつ重なり、後ろの縁が暗い
  parts.push(shingles(M, { s0: 0.168, s1: 0.9, n: 31, rows: 10, d0: 0, d1: 180, lift: 0.0042, over: 1.3, hex: (s, deg, h, k) => (k ? shade(deg, h, 0.02) : mix(shade(deg, h), 0xb0a070, deg < 125 ? 0.16 : 0.08)) }));
  // 頭：口は下寄りの小さな弧、鼻の穴は上くちびるの縁、目は小さい
  const mouth = [-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((k) => M.front(-0.03 - 0.006 * (1 - k * k), k * 0.043, 0.0016));
  const f = new Faces();
  for (let i = 0; i < mouth.length - 1; i++) {
    const [a, b] = [mouth[i], mouth[i + 1]];
    const [w, v] = [i, i + 1].map((k) => V(0, 0.0008 + 0.0022 * Math.sin((k / 6) * Math.PI), 0));
    f.tri(a.p.clone().add(w), b.p.clone().add(v), a.p.clone().sub(w), 0x2a2018, a.n);
    f.tri(a.p.clone().sub(w), b.p.clone().add(v), b.p.clone().sub(v), 0x2a2018, a.n);
  }
  parts.push(f.build(true));
  for (const s of [-1, 1]) {
    parts.push(line(M.S, [[X(0.045), 122], [X(0.06), 114], [X(0.075), 110]], [0.006, 0.005, 0.002], { hex: 0x2a2018, side: s, lift: 0.0014 }));
    const e = M.side(0.078, 0.012, s, -0.001);
    parts.push(...eyeball(e, 0.0088, { rim: mix(olive, dark, 0.3), ring: 1.5, iris: [0x8a7438, 0x54451f], pupil: 0x0a0a08, open: 0.62, bulge: 0.8, m: 10 }));
    parts.push(disc(M.front(-0.022, s * 0.022, 0.0015), 0.0032, 0x1c1610, { k: 6 }));
    parts.push(line(M.S, [[X(0.152), 58], [X(0.166), 78], [X(0.171), 100], [X(0.162), 122], [X(0.14), 142]], [0.002, 0.006, 0.0075, 0.006, 0.002], { hex: dark, side: s, lift: 0.0024 })); // えらぶたの縁
    // 葉の形のひれ：肉質の柄（うろこ付き）のまわりを、うすい縁が囲む
    const leaf = (s0, deg, dir, len, w, kind) => {
      const o = M.S(X(s0), deg, s);
      const n = M.normal(o);
      const root = o.clone().addScaledVector(n, -0.014);
      const tip = o.clone().addScaledVector(V(dir[0], dir[1], s * dir[2]).normalize(), len);
      const width = V(0.35, 0.9, s * 0.2);
      const base = [root.toArray()];
      const L = [[0, 0.34, 0.34], [0.14, 0.42, 0.42], [0.3, 0.74, 0.72], [0.46, 0.98, 0.95], [0.62, 1, 1], [0.78, 0.76, 0.8], [0.91, 0.38, 0.42], [1, 0.03, 0.04]];
      fins.push([lobe(root, tip, width, L.map(([k, a, b]) => [k, a * w, b * w, 0.0028]), (j, i) => mix(mix(fin, olive, 0.4), (j + i) % 2 ? 0x8a7a50 : dark, 0.26)), kind, base]);
      fins.push([lobe(root, root.clone().lerp(tip, 0.8), width, [[0, 0.5, 0.5, 0.016], [0.2, 0.5, 0.5, 0.014], [0.5, 0.52, 0.52, 0.0105], [0.8, 0.32, 0.32, 0.007], [1, 0.05, 0.05, 0.003]].map(([k, a, b, t]) => [k, a * w, b * w, t]), (j, i) => shade(i < 3 ? 86 : 120, (j * 0.37 + i * 0.29) % 1)), kind, base]);
    };
    leaf(0.196, 122, [-0.72, -0.4, 0.62], 0.172, 0.034, FIN.PAIRED);
    leaf(0.66, 138, [-0.8, -0.42, 0.42], 0.145, 0.027, FIN.PELVIC);
  }
  // 背の中ほどから尾の先を回って尻まで続く、1枚のひれ
  const web = (i, r) => mix(mix(fin, olive, 0.45 - r * 0.2), i % 2 ? dark : 0x94855a, 0.2);
  const on = (F, l) => l.map(([s, h, back = 0]) => [X(s + back), F(s) + h, 0]);
  const put = (F, b, t, n, kind) => { const base = on(F, b); fins.push([rayedFin(base, on(F, t), n, web, { notch: 0.985 }), kind, base]); };
  put(M.top, [[0.46, -0.006], [0.6, -0.005], [0.74, -0.004], [0.88, -0.003], [0.984, -0.003]], [[0.46, 0.002, 0.01], [0.55, 0.026, 0.02], [0.66, 0.042, 0.022], [0.78, 0.046, 0.022], [0.89, 0.034, 0.02], [0.984, 0.001, 0.016]], 30, FIN.DORSAL);
  put(M.bot, [[0.745, 0.005], [0.83, 0.004], [0.91, 0.003], [0.984, 0.003]], [[0.745, -0.004, 0.01], [0.81, -0.036, 0.02], [0.87, -0.036, 0.02], [0.984, -0.001, 0.016]], 17, FIN.ANAL);
  return { parts: assemble(parts, fins), mode: 0 };
}
