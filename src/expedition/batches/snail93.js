import { FIN } from '../finTag.js';
import { assemble, eyeball, jaws, rayedFin } from '../creatureReliefKit.js';
import { V, X, degrees, disc, ell, mix, mold, skin, smooth, warts } from './kit93.js';

/** バンピー・スネイルフィッシュ：丸い頭・大きな目・にこやかな口・こぶの肌・上の4条が長い胸びれ。頭 .234、尾びれまでで全長 */
const rows = [
  [0, 0.045, -0.05, 0.05, 1], [0.02, 0.078, -0.072, 0.082, 1], [0.06, 0.104, -0.09, 0.105, 1], [0.12, 0.116, -0.099, 0.114, 1], [0.18, 0.112, -0.096, 0.107, 1], [0.25, 0.096, -0.08, 0.086, 1], [0.33, 0.077, -0.06, 0.062, 1],
  [0.45, 0.056, -0.042, 0.041, 1], [0.58, 0.039, -0.029, 0.027, 1], [0.72, 0.024, -0.018, 0.016, 1], [0.87, 0.011, -0.009, 0.008, 1],
];
export function bumpysnailfish(c) {
  const { body, belly, fin } = c.colors;
  const rose = mix(body, 0xe0788c, 0.35);
  const M = mold({ rows, sh: 0.11, fine: 1.15, add: [[ell([0.478, -0.036, 0], [0.036, 0.034, 0.062]), 0.03], [ell([0.425, -0.02, 0.07], [0.05, 0.036, 0.04]), 0.03]], bump: (x, y, z) => 0.0026 * Math.sin(x * 88) * Math.cos(y * 80) * Math.cos(z * 74) * smooth(-0.1, 0.2, x) });
  const parts = [];
  const fins = [];
  const tone = (p, h, s = 0) => mix(mix(body, mix(belly, 0xffffff, 0.2), smooth(0.03, -0.08, p.y) * 0.8), h > 0.5 ? 0xffe6e6 : rose, Math.abs(h - 0.5) * 0.55 + 0.2 * smooth(0.3, 0.8, s) * (h < 0.5));
  parts.push(skin(M, [0, 0.01, 0.022, 0.036, 0.051, 0.067, 0.085, 0.11, 0.13, 0.155, 0.18, 0.21, 0.245, 0.285, 0.33, 0.38, 0.44, 0.51, 0.59, 0.68, 0.77, 0.87], degrees(15), (p, { s, h }) => tone(p, h, s)));
  // にこやかな口：幅が広く、口角が上がる
  parts.push(...jaws(M.front, { w: 0.077, y: (k) => -0.042 + 0.03 * Math.abs(k) ** 1.8, gape: (k) => 0.006 * (1 - k * k) + 0.001, r: 0.0068, up: () => mix(rose, body, 0.35), lo: (j, i) => mix(body, 0xffe0e0, 0.2 + 0.1 * (i % 2)), inner: 0x5a2430, ks: [-1, -0.86, -0.68, -0.46, -0.23, 0, 0.23, 0.46, 0.68, 0.86, 1] }));
  const bumps = [];
  for (const s of [-1, 1]) {
    const e = M.side(0.078, 0.036, s, -0.004);
    e.n.lerp(V(0.55, 0.1, s), 0.45).normalize();
    parts.push(...eyeball(e, 0.0285, { rim: mix(body, 0xffe8e8, 0.35), ring: 1.32, iris: [0x3c4a60, 0x1e2838], pupil: 0x07080c, open: 0.72, bulge: 1, m: 14 }));
    parts.push(disc(M.front(0.012, s * 0.024, 0.001), 0.0036, 0x8a3c4c, { k: 6 }));
    for (let k = 0; k < 46; k++) { // こぶ：頭と体の前のほうに多い
      const u = 0.03 + 0.42 * ((k * 0.7549 + (s > 0 ? 0 : 0.37)) % 1) ** 1.25;
      const p = M.S(X(u), 6 + 132 * ((k * 0.5698 + (s > 0 ? 0 : 0.21)) % 1), s);
      if (p.distanceTo(e.p) < 0.044 || (p.x > 0.43 && p.y < 0.012)) continue;
      const r = 0.0068 + 0.0045 * ((k * 0.37) % 1);
      bumps.push([{ p, n: M.normal(p) }, r * 1.15, r * 0.5, tone(p, 0.35 + 0.3 * (k % 2)), mix(body, 0xffe0e0, 0.45)]);
    }
    // 胸びれ：上の4条だけ糸のように長く、切れ込みの下は小さな扇（22条）
    const skinHex = (i, r) => mix(i % 2 ? mix(fin, 0xffdcdc, 0.35) : mix(fin, rose, 0.4), 0xffe4e4, r * 0.2);
    const hi = M.root([[0.23, 88], [0.24, 102]], s);
    fins.push([rayedFin(hi, [[X(0.62), -0.028, s * 0.15], [X(0.6), -0.075, s * 0.162], [X(0.53), -0.115, s * 0.168]], 4, skinHex, { notch: 0.6 }), FIN.PAIRED, hi]);
    const lo = M.root([[0.24, 102], [0.238, 126], [0.205, 146], [0.165, 158]], s);
    fins.push([rayedFin(lo, [[X(0.4), -0.07, s * 0.165], [X(0.375), -0.108, s * 0.165], [X(0.325), -0.132, s * 0.14], [X(0.27), -0.143, s * 0.108], [X(0.2), -0.132, s * 0.07]], 18, skinHex, { notch: 0.95, bulge: [0, 0, s * 0.008] }), FIN.PAIRED, lo]);
  }
  parts.push(warts(bumps, 5));
  parts.push(disc(M.under(0.13, 0, 0.003), 0.024, mix(rose, body, 0.4), { long: 0.85, k: 12 }), disc(M.under(0.13, 0, 0.0045), 0.0165, mix(belly, 0xffffff, 0.3), { long: 0.85, k: 10 })); // 腹の吸盤
  // 背びれ（43条）・尻びれ（40条）が、尾びれ（8条）へ続く
  const web = (i, r) => mix(i % 2 ? mix(fin, 0xffdcdc, 0.42) : mix(fin, body, 0.3), 0xffe8e8, r * 0.3);
  const on = (F, l) => l.map(([s, h, back = 0]) => [X(s + back), F(s) + h, 0]);
  const put = (F, b, t, n, kind) => { const base = on(F, b); fins.push([rayedFin(base, on(F, t), n, web, { notch: 0.96 }), kind, base]); };
  put(M.top, [[0.22, -0.006], [0.35, -0.005], [0.5, -0.004], [0.68, -0.003], [0.868, -0.002]], [[0.22, 0.008, 0.02], [0.35, 0.04, 0.04], [0.5, 0.05, 0.05], [0.68, 0.045, 0.05], [0.868, 0.02, 0.05]], 43, FIN.DORSAL);
  put(M.bot, [[0.3, 0.005], [0.45, 0.004], [0.62, 0.003], [0.868, 0.002]], [[0.3, -0.01, 0.02], [0.45, -0.042, 0.045], [0.62, -0.046, 0.05], [0.868, -0.02, 0.05]], 40, FIN.ANAL);
  const tail = [[X(0.862), 0.011, 0], [X(0.869), 0.001, 0], [X(0.862), -0.009, 0]];
  fins.push([rayedFin(tail, [[X(0.965), 0.026, 0], [X(1), 0.001, 0], [X(0.965), -0.024, 0]], 8, web, { notch: 0.95 }), FIN.CAUDAL, tail]);
  return { parts: assemble(parts, fins), mode: 0 };
}
