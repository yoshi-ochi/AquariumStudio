import { FIN } from '../finTag.js';
import { spikes } from '../creatureHerpKit.js';
import { Faces } from '../creatureZone.js';
import { body as pipe, spine } from '../creatureKit.js';
import { assemble, eyeball, rayedFin } from '../creatureReliefKit.js';
import { V, X, degrees, disc, mix, mold, skin, smooth } from './kit93.js';

/** ダウリアチョウザメ：短くとがる吻、頭の下いっぱいの三日月形の口、4本のひげ、5列の板、上が長い尾。頭 .193・体高 .134 */
const rows = [
  [0, 0.001, -0.009, 0.006, 1], [0.012, 0.009, -0.014, 0.017, 0.95], [0.035, 0.02, -0.021, 0.031, 0.92], [0.07, 0.034, -0.029, 0.043, 0.92], [0.11, 0.047, -0.037, 0.051, 0.94], [0.16, 0.058, -0.047, 0.057, 0.97], [0.23, 0.067, -0.06, 0.063, 1], [0.32, 0.07, -0.064, 0.063, 1],
  [0.43, 0.064, -0.059, 0.057, 1], [0.54, 0.053, -0.049, 0.047, 1], [0.64, 0.041, -0.037, 0.035, 1], [0.72, 0.03, -0.025, 0.023, 1], [0.785, 0.026, -0.014, 0.0155, 1], [0.84, 0.034, 0.004, 0.0115, 1], [0.9, 0.055, 0.034, 0.008, 1], [0.95, 0.077, 0.063, 0.005, 1], [0.99, 0.095, 0.089, 0.002, 1],
];
export function kaluga(c) {
  const { body, belly, fin } = c.colors;
  const back = mix(body, 0x4a5444, 0.45);
  const white = mix(belly, 0xe8e6d2, 0.45);
  const bone = mix(white, 0xaeae94, 0.6);
  const M = mold({ rows, sh: 0.06, fine: 1.3 });
  const parts = [];
  const fins = [];
  const hide = (deg, h, s) => mix(mix(mix(back, 0x2e3830, 0.3 * smooth(60, 0, deg)), white, smooth(98, 128, deg)), h > 0.5 ? 0xb4baa8 : 0x2a322a, Math.abs(h - 0.5) * (deg < 105 ? 0.3 : 0.08) + (s < 0.18 && deg < 70 && h > 0.6 ? 0.08 : 0));
  parts.push(skin(M, [0, 0.008, 0.02, 0.035, 0.048, 0.06, 0.08, 0.1, 0.125, 0.15, 0.175, 0.2, 0.24, 0.28, 0.325, 0.37, 0.42, 0.47, 0.52, 0.57, 0.62, 0.67, 0.72, 0.76, 0.8, 0.84, 0.88, 0.92, 0.96, 0.99], degrees(14), (p, { s, deg, h }) => hide(deg, h, s)));
  // 口：頭の下の、幅いっぱいの三日月形（角が後ろを向く）
  const f = new Faces();
  const N = 12;
  const ring = (k, l, w = 1) => Array.from({ length: N + 1 }, (_, i) => { const a = -1 + (2 * i) / N; return M.under(0.074 + 0.03 * a * a + k * (1 - a * a * 0.72), a * 0.0375 * w, l); });
  const [A, B, C, E] = [ring(-0.006, 0.0008, 1.06), ring(0, 0.0056, 1.02), ring(0.0165, 0.0056, 0.98), ring(0.0235, 0.0008, 1)];
  const inner = [ring(0.001, 0.0016, 0.97), ring(0.0155, 0.0016, 0.93)];
  for (let i = 0; i < N; i++) for (const [P, Q, hex, x] of [[A, B, mix(bone, 0xd8a898, 0.35), 0.6], [inner[0], inner[1], 0x5a3230, 0], [C, E, mix(bone, 0xd8a898, 0.5), -0.6], [B, inner[0], 0x8a5a50, -8], [inner[1], C, 0x8a5a50, 8]]) {
    f.tri(P[i].p, P[i + 1].p, Q[i].p, hex, V(x, -1, 0));
    f.tri(P[i + 1].p, Q[i + 1].p, Q[i].p, hex, V(x, -1, 0));
  }
  parts.push(f.build(true));
  // 板：背 13・脇 38×2・腹 10×2。後ろへ反る稜がある
  const plates = [];
  const plate = (s, deg, side, len, w, h) => { const p = M.S(X(s), deg, side); plates.push({ p, n: M.normal(p), len, w, h, hex: mix(bone, back, deg < 120 ? 0.28 : 0.08), lean: -0.55 }); };
  for (let k = 0; k < 13; k++) plate(0.186 + k * 0.0372, 0.5, 1, 0.0172 * (k ? 1 - k * 0.026 : 1.35), 0.0135 * (k ? 1 - k * 0.03 : 1.3), 0.0165 * (k ? 1 - k * 0.035 : 1.15));
  for (const side of [1, -1]) {
    for (let k = 0; k < 38; k++) plate(0.19 + k * 0.0167, 84 + 6 * smooth(0.6, 0.8, 0.19 + k * 0.0167), side, 0.0078, 0.0088 * (1 - k * 0.013), 0.0062 * (1 - k * 0.012));
    for (let k = 0; k < 10; k++) plate(0.235 + k * 0.0395, 146, side, 0.0125, 0.0095, 0.0085);
    for (let k = 0; k < 26; k++) { const s = 0.22 + 0.5 * ((k * 0.7549) % 1); plate(s, k % 2 ? 24 + 44 * ((k * 0.5698) % 1) : 100 + 34 * ((k * 0.5698) % 1), side, 0.0034, 0.0034, 0.0028); } // 列のあいだの小さな骨の粒
  }
  parts.push(spikes(plates));
  // 頭の骨板の合わせ目・えらぶた・目・鼻の穴・ひげ
  const seam = new Faces();
  const strip = (pts, w, hex) => pts.slice(1).forEach((q, i) => { const [a, b] = [pts[i], q]; const t = b.p.clone().sub(a.p).normalize().cross(a.n).multiplyScalar(w / 2); seam.tri(a.p.clone().add(t), b.p.clone().add(t), a.p.clone().sub(t), hex, a.n); seam.tri(b.p.clone().add(t), b.p.clone().sub(t), a.p.clone().sub(t), hex, a.n); });
  const pt = (s, deg, side) => { const p = M.S(X(s), deg, side); const n = M.normal(p); return { p: p.addScaledVector(n, 0.0014), n }; };
  for (const side of [1, -1]) {
    strip([[0.03, 30], [0.06, 34], [0.09, 30], [0.12, 34], [0.15, 26], [0.172, 4]].map(([s, d]) => pt(s, d, side)), 0.0026, mix(bone, back, 0.4));
    strip([[0.09, 30], [0.105, 52], [0.13, 60], [0.158, 54], [0.15, 26]].map(([s, d]) => pt(s, d, side)), 0.0024, mix(bone, back, 0.4));
    strip([[0.146, 58], [0.17, 74], [0.18, 94], [0.172, 116], [0.15, 134]].map(([s, d]) => pt(s, d, side)), 0.0055, 0x2c332c); // えらぶたの縁
    parts.push(...eyeball(M.side(0.064, 0.0135, side, -0.0006), 0.0062, { rim: back, ring: 1.4, iris: [0xb8a060, 0x7c6a38], pupil: 0x090a08, open: 0.6, bulge: 0.85, m: 10 }));
    parts.push(disc(M.side(0.049, 0.0075, side, 0.001), 0.0042, 0x1a201a, { long: 0.7, k: 7 }), disc(M.side(0.0555, 0.002, side, 0.001), 0.0036, 0x1a201a, { long: 0.7, k: 7 }));
    for (const [z, s0] of [[0.0065, 0.04], [0.0165, 0.044]]) { // ひげ：口の前に横1列の4本。平たい
      const o = M.under(s0, side * z, -0.002).p;
      parts.push(pipe(spine([o.toArray(), [o.x - 0.006, o.y - 0.014, o.z + side * 0.002], [o.x - 0.018, o.y - 0.03, o.z + side * 0.005]], [[0.0014, 0.0026], [0.0012, 0.0023], [0.0005, 0.0008]], 4), () => mix(white, 0xc8a898, 0.3), 5));
    }
  }
  parts.push(seam.build(true));
  // ひれ
  const web = (i, r) => mix(mix(fin, back, 0.4), i % 2 ? 0x9aa090 : 0x3a423a, i % 2 ? 0.24 : 0.2 + r * 0.1);
  const on = (F, l) => l.map(([s, h, back_ = 0]) => [X(s + back_), F(s) + h, 0]);
  const put = (base, tips, n, kind, o = {}) => fins.push([rayedFin(base, tips, n, web, { notch: 0.975, ...o }), kind, base]);
  put(on(M.top, [[0.655, -0.004], [0.71, -0.004], [0.765, -0.003]]), on(M.top, [[0.655, 0.012, 0.018], [0.675, 0.062, 0.05], [0.72, 0.034, 0.05], [0.765, 0.014, 0.035]]), 24, FIN.DORSAL);
  put(on(M.bot, [[0.695, 0.004], [0.725, 0.004], [0.758, 0.003]]), on(M.bot, [[0.695, -0.02, 0.02], [0.705, -0.052, 0.042], [0.73, -0.036, 0.045], [0.758, -0.014, 0.03]]), 15, FIN.ANAL);
  put(on(M.bot, [[0.79, 0.003], [0.84, 0.002], [0.9, 0.001], [0.95, 0.001], [0.988, 0]]), [[X(0.835), -0.052, 0], [X(0.9), -0.1, 0], [X(0.905), -0.055, 0], [X(0.915), -0.012, 0], [X(0.945), 0.03, 0], [X(0.975), 0.064, 0], [X(1), 0.094, 0]], 28, FIN.CAUDAL);
  put(on(M.top, [[0.82, -0.002], [0.9, -0.001], [0.98, -0.001]]), on(M.top, [[0.82, 0.006, 0.008], [0.9, 0.009, 0.008], [0.98, 0.007, 0.006]]), 12, FIN.CAUDAL);
  for (const s of [1, -1]) {
    const y = M.S(X(0.21), 134, s);
    put([[X(0.196), y.y + 0.002, y.z - s * 0.004], [X(0.216), y.y - 0.004, y.z - s * 0.008], [X(0.238), y.y - 0.008, y.z - s * 0.014]], [[X(0.262), y.y - 0.026, s * 0.146], [X(0.296), y.y - 0.032, s * 0.142], [X(0.312), y.y - 0.028, s * 0.108], [X(0.292), y.y - 0.02, s * 0.066]], 22, FIN.PAIRED, { bulge: [0, 0.004, 0] });
    const q = M.S(X(0.62), 146, s);
    put([[X(0.606), q.y + 0.003, q.z], [X(0.645), q.y + 0.006, q.z - s * 0.004]], [[X(0.645), q.y - 0.02, s * 0.068], [X(0.676), q.y - 0.018, s * 0.062], [X(0.694), q.y - 0.008, s * 0.034]], 14, FIN.PELVIC);
  }
  return { parts: assemble(parts, fins), mode: 0 };
}
