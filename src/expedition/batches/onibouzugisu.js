import { mix, smooth } from '../creatureKit.js';
import { Faces, line, onSurf, strip } from '../creatureZone.js';
import { eyeRings } from '../creatureCephKit.js';
import { FIN } from '../finTag.js';
import { V, crest, fang, gaper, hide, mesh, pack, rays, slices } from './gape70.js';

/**
 * オニボウズギス（Chiasmodon niger）。参照なし型（2026-12-23、第70弾）。数値の表と出典は docs/model/batches/70.md。
 * 全長1、+X が頭。s は吻の先からの距離。獲物をのんで胃がふくらんだ姿（胃の袋の皮がのびて、折りたたまれた獲物の影が透ける）。
 */
const CORNER = 0.165;
const TRUNK = [[0.21, 0.066, -0.02, 0.046], [0.27, 0.067, -0.012, 0.046], [0.35, 0.065, -0.006, 0.044], [0.45, 0.059, 0, 0.04], [0.55, 0.051, 0.001, 0.033], [0.65, 0.041, 0.002, 0.025], [0.75, 0.029, 0.002, 0.016], [0.82, 0.0205, 0.002, 0.01], [0.875, 0.0195, 0.001, 0.0045]];
const UP = slices([
  [0, 0.026, 0.017, 0.008], [0.008, 0.035, 0.014, 0.02], [0.025, 0.045, 0.009, 0.029], [0.055, 0.056, 0, 0.037], [0.09, 0.062, -0.01, 0.042], [0.13, 0.0645, -0.021, 0.0445], [CORNER, 0.0655, -0.031, 0.0455], ...TRUNK,
]);
const LO = slices([
  [0, -0.062, -0.05, 0.008], [0.008, -0.071, -0.05, 0.02], [0.025, -0.08, -0.049, 0.029], [0.055, -0.086, -0.046, 0.037], [0.09, -0.087, -0.042, 0.042], [0.13, -0.085, -0.037, 0.0445], [CORNER, -0.082, -0.031, 0.0455],
  [0.21, -0.079, 0, 0], [0.27, -0.076, 0, 0], [0.35, -0.071, 0, 0], [0.45, -0.062, 0, 0], [0.55, -0.051, 0, 0], [0.65, -0.039, 0, 0], [0.75, -0.027, 0, 0], [0.82, -0.0185, 0, 0], [0.875, -0.0185, 0, 0],
], { shift: (s) => -0.008 * smooth(CORNER, 0, s) });

/** 胃の袋：s 0.22〜0.6 の腹に下がる。角度は体と同じ（0° 上 → 180° 下） */
const sac = (s, deg, side = 1) => {
  const k = Math.min(1, Math.max(0, (s - 0.215) / 0.375));
  const r = Math.sqrt(Math.max(0, 1 - (2 * k ** 0.92 - 1) ** 2));
  const a = (deg * Math.PI) / 180;
  return V(0.5 - s, -0.062 - 0.026 * r + Math.cos(a) * (a > Math.PI / 2 ? 0.112 : 0.075) * r, side * Math.sin(a) * 0.079 * r);
};

export function onibouzugisu() {
  const parts = [];
  const fins = [];
  const skin = (t, deg, h) => hide(0x1a1617, 0x4a4142, 0.3 + 0.26 * smooth(70, 5, deg) + 0.12 * Math.sin(t * 34 + deg * 0.05), h);
  const g = gaper({
    up: UP, lo: LO, corner: CORNER, ts: [0, 0.004, 0.012, 0.025, 0.043, 0.065, 0.09, 0.115, 0.14, CORNER, 0.195, 0.23, 0.27, 0.32, 0.38, 0.44, 0.5, 0.56, 0.62, 0.68, 0.74, 0.8, 0.875],
    A: [0, 20, 40, 58, 75, 90], B: [90, 108, 126, 144, 162, 180], skin,
    mouth: (k, h) => mix(mix(0x4a3234, 0x150d0e, smooth(0, 0.85, k)), 0x0a0607, h * 0.35),
    lip: (up, h) => mix(0x4c4243, 0x2b2526, h), throat: [0.29, -0.02, 0], thick: [0.76, 0.88],
  });
  parts.push(g.geo);

  // 胃の袋：上は体の色、下ほど皮がのびて淡い
  const f = new Faces();
  const degs = [22, 44, 64, 84, 102, 120, 138, 158, 180];
  const loop = [...degs.map((d) => [d, 1]), ...[...degs].reverse().slice(1).map((d) => [d, -1])];
  const ss = [0.2155, 0.223, 0.24, 0.268, 0.305, 0.35, 0.4, 0.45, 0.5, 0.54, 0.568, 0.584, 0.5895];
  mesh(f, ss.map((s) => loop.map(([d, side]) => sac(s, d, side))), (j, i, h) => {
    const d = (loop[i][0] + loop[i + 1][0]) / 2;
    return mix(hide(0x1f1a1b, 0x4a4142, 0.35, h), hide(0x5a4c4b, 0x857371, 0.4, h), smooth(74, 128, d) * smooth(0.215, 0.27, ss[j]) * smooth(0.592, 0.53, ss[j]));
  }, (m) => m.clone().sub(V(m.x, -0.09, 0)));
  for (const side of [1, -1]) {
    // 透けて見える獲物：袋の中で「つ」の字に折れた魚の影と、その目
    const prey = [[0.318, 97, 5], [0.335, 93, 11], [0.365, 90, 15], [0.41, 89, 16], [0.455, 93, 15], [0.488, 103, 13], [0.502, 118, 12], [0.488, 133, 10], [0.45, 142, 7.5], [0.405, 145, 4.5], [0.38, 145, 3], [0.352, 142, 8]];
    const K = 0.0017; // 角度1度の、袋の面での長さの目安
    const edge = (sg) => prey.map(([s, d, w], i) => {
      const [p, q] = [prey[Math.max(0, i - 1)], prey[Math.min(prey.length - 1, i + 1)]];
      const [x, y] = [q[0] - p[0], (q[1] - p[1]) * K];
      const l = Math.hypot(x, y);
      return [s - (sg * y * w * K) / l, d + (sg * x * w) / l];
    });
    parts.push(strip(sac, edge(1), edge(-1), { hex: (i) => (i % 2 ? 0x453b3c : 0x3e3536), side, lift: 0.003, k: 3, eps: 0.004 }));
    const q = onSurf(sac, 0.338, 95, side, 0.0044, 0.004);
    parts.push(eyeRings(q.p, q.n, [[0.0062, 0, 0x8a7d7a], [0.0034, 0.0004, 0x1d1819]], { k: 7 }));
    for (const [d, e] of [[110, 0.02], [128, 0.03], [152, 0.03]]) parts.push(line(sac, [0.262, 0.285, 0.31].map((s, i) => [s, d + i * e * 100]), [0.001, 0.0024, 0.001], { hex: 0x3a3132, side, lift: 0.0014, eps: 0.004 })); // のびた皮のしわ
  }

  // 牙：各あごの前の3本が大きく、2本目が最大。その後ろに細い歯の列
  const white = (i, tip) => (tip ? 0xf2f3f2 : [0xbdbfbf, 0xdedfde, 0xcccfcf, 0xe4e6e5][i]);
  for (const side of [1, -1]) {
    const row = (high, list) => list.forEach(([t, l]) => {
      const p = g.rim(high, t, side, 0.42);
      const d = V(-0.16, high ? -1 : 1, -side * 0.14).normalize();
      fang(f, p, p.clone().addScaledVector(d, l), 0.0014 + l * 0.055, V(l * 0.09, 0, side * l * 0.04), white, 3);
    });
    row(true, [[0.004, 0.026], [0.013, 0.039], [0.025, 0.024], ...Array.from({ length: 9 }, (_, i) => [0.038 + i * 0.0135, 0.015 - i * 0.0008])]);
    row(false, [[0.003, 0.028], [0.0085, 0.041], [0.019, 0.026], ...Array.from({ length: 9 }, (_, i) => [0.031 + i * 0.0137, 0.016 - i * 0.0009])]);
    const e = g.on(0.066, 49, side, 0.0004, 0.004);
    parts.push(eyeRings(e.p, e.n, [[0.0168, -0.0024, 0x2b2425], [0.0144, 0.0028, 0x7b8a92], [0.0112, 0.0042, 0x56646c], [0.0074, 0.005, 0x08090b]], { k: 11, glint: 0.0024 }));
    parts.push(line(g.S, [[0.022, 38], [0.026, 42], [0.03, 44]], [0.002, 0.0046, 0.002], { hex: 0x0c0a0a, side, lift: 0.0014, eps: 0.004 })); // 鼻孔
    parts.push(line(g.S, [[0.205, 52], [0.219, 72], [0.226, 94], [0.219, 116], [0.2, 134]], [0.0015, 0.0045, 0.005, 0.0045, 0.0015], { hex: 0x0b0909, side, lift: 0.0015, eps: 0.004 })); // えらぶたの縁
    parts.push(line(g.S, [0.235, 0.3, 0.37, 0.44, 0.51, 0.58, 0.65, 0.72, 0.79, 0.86].map((t) => [t, 64 + 22 * smooth(0.25, 0.7, t)]), 0.0028, { hex: 0x6a5f60, side, lift: 0.0015, eps: 0.004 })); // 側線
    const base = [[0.236, 92], [0.243, 98], [0.247, 105], [0.248, 111]].map(([t, d]) => g.on(t, d, side, -0.002, 0.004).p.toArray());
    const tips = [[0.112, 0.014, 0.05], [0.142, -0.006, 0.062], [0.134, -0.026, 0.062], [0.1, -0.036, 0.052]].map(([x, y, z], i) => [base[i][0] - x, base[i][1] + y, base[i][2] + side * z]);
    fins.push([rays(base, tips, 13, (i) => (i % 2 ? 0x332c2d : 0x625759), { notch: 0.9 }), FIN.PAIRED, base]);
    const pb = [[0.212, 146], [0.219, 153], [0.226, 160]].map(([t, d]) => g.on(t, d, side, -0.002, 0.004).p.toArray());
    const pt = [[0.036, -0.034, 0.03], [0.04, -0.042, 0.022], [0.03, -0.042, 0.014]].map(([x, y, z], i) => [pb[i][0] - x * 0.3, pb[i][1] + y, pb[i][2] + side * z]);
    fins.push([rays(pb, pt, 5, (i) => (i % 2 ? 0x332c2d : 0x625759), { notch: 0.86 }), FIN.PELVIC, pb]);
  }
  parts.push(f.build(true));

  const ray = (i) => (i % 2 ? 0x2e2829 : 0x61575a);
  const [d1, t1] = crest(g.S, 0, [[0.265, 0.03, 0.012], [0.295, 0.05, 0.02], [0.335, 0.05, 0.024], [0.375, 0.034, 0.022], [0.41, 0.012, 0.014]]);
  fins.push([rays(d1, t1, 11, ray, { notch: 0.72 }), FIN.DORSAL, d1]);
  const [d2, t2] = crest(g.S, 0, [[0.445, 0.034, 0.012], [0.475, 0.058, 0.022], [0.54, 0.052, 0.028], [0.62, 0.04, 0.028], [0.71, 0.03, 0.026], [0.79, 0.022, 0.024]]);
  fins.push([rays(d2, t2, 28, ray, { notch: 0.86 }), FIN.DORSAL, d2]);
  const [a1, u1] = crest(g.S, 180, [[0.548, 0.034, 0.014], [0.572, 0.052, 0.024], [0.62, 0.044, 0.028], [0.69, 0.033, 0.027], [0.79, 0.022, 0.024]]);
  fins.push([rays(a1, u1, 27, ray, { notch: 0.86 }), FIN.ANAL, a1]);
  const cb = [[-0.368, 0.019, 0], [-0.375, 0.0005, 0], [-0.368, -0.018, 0]];
  fins.push([rays(cb, [[-0.5, 0.083, 0], [-0.474, 0.05, 0], [-0.444, 0.022, 0], [-0.432, 0.0005, 0], [-0.444, -0.021, 0], [-0.474, -0.05, 0], [-0.5, -0.083, 0]], 17, ray, { notch: 0.95 }), FIN.CAUDAL, cb]);
  return { parts: pack(parts, fins), mode: 0 };
}
