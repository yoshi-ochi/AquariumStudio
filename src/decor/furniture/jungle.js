import { times, rng } from './kit.js';
import { WOOD, DARKWOOD, STEEL, WHITE, blade, frond, pot, text, ground, disc } from './parts.js';

const PI = Math.PI;
const MOSS = [0x4a6a2a, 0x7a9a44];
const BARK = [0x4e3a26, 0x74583a];
/** 切り株の年輪 */
const rings = (k, r, x, y, z, o) => times(4, (i) => k.cyl(r * (1 - i * 0.24), 0.004 + i * 0.002, i % 2 ? 0xb08a58 : 0xd0aa74, x, y, z, { seg: 18, ...o }));
/** モンステラの葉（切れ込みのあるハート形） */
function monstera(k, s, c, x, y, z, o) {
  k.at(x, y, z, o, () => k.surf(40, 3, (u, v) => {
    const a = (u - 0.5) * PI * 2;
    const cut = Math.abs(a) > 0.35 && Math.abs(a) < 2.5 && Math.floor(u * 40) % 5 === 0 ? 0.5 : 1;
    const r = s * v * (0.5 + 0.12 * Math.cos(a) + 0.05 * Math.abs(a)) * (v > 0.5 ? cut : 1);
    return [Math.sin(a) * r, Math.cos(a) * r, -Math.abs(Math.sin(a)) * r * 0.25 - (Math.cos(a) * r) ** 2 * 0.5];
  }, c));
}
/** 垂れるツタ */
function vine(k, len, x, y, z, a, seed, c = 0x5a9a44) {
  const r = rng(seed);
  const at = (q) => [x + Math.cos(a) * (0.05 + q * 0.07) + Math.sin(q * 5 + seed) * 0.035, y - q * len + Math.sin(Math.min(1, q * 6) * PI) * 0.03, z + Math.sin(a) * (0.05 + q * 0.07)];
  k.tube([...Array(7)].map((_, i) => at(i / 6)), 0.006, 0x6a7a3a, { n: 16, seg: 4 });
  times(Math.round(len / 0.055), (i, n) => {
    const p = at((i + 0.7) / n);
    k.surf(4, 3, (u, v) => [(u - 0.5) * 0.085 * Math.sin((v * 0.86 + 0.14) * PI), -v * 0.09, Math.abs(u - 0.5) * 0.03], r() > 0.25 ? c : 0xa8c870, ...p, { ry: PI / 2 - a + (i % 2 ? 1 : -1) * (0.6 + r() * 0.6), rx: -0.35 });
  });
}

export const JUNGLE = {
  mossLog(k, { w }) {
    // 上を平らに削いだ倒木
    const L = w - 0.1;
    k.surf(28, 24, (u, v) => {
      const a = u * PI * 2;
      const r = 0.29 * (1 + Math.sin(a * 7 + v * 4) * 0.045 + Math.sin(v * 13 + a) * 0.04);
      return [(v - 0.5) * L, Math.min(0.47, 0.28 + Math.sin(a) * r), Math.cos(a) * r];
    }, (u, v) => {
      const s = Math.sin(u * PI * 2);
      return s > 0.62 ? (Math.sin(v * 60) > 0.6 ? 0xa88454 : 0xbf9862) : Math.sin(u * 23 + v * 9) + Math.sin(v * 17 + u * 11) > 0.35 ? (s > -0.2 ? 0x6a8a3c : 0x55702e) : Math.sin(u * 60) > 0 ? BARK[0] : BARK[1];
    }, 0, 0, 0, { m: 'solid' });
    for (const s of [-1, 1]) rings(k, 0.27, s * (L / 2 - 0.004), 0.28, 0, { rz: -s * PI / 2, s: [0.86, 1, 1] });
    k.rod([0.7, 0.4, -0.16], [0.86, 0.72, -0.26], 0.06, BARK, { top: 0.045 }).ball(0.045, 0xc09a62, 0.86, 0.72, -0.26, { seg: 8 });
    const r = rng(8);
    times(34, () => k.ball(0.05 + r() * 0.05, MOSS, (r() - 0.5) * L * 0.94, 0.3 + r() * 0.14, (r() > 0.5 ? 1 : -1) * (0.25 + r() * 0.02), { s: [1.3, 0.8, 0.5], seg: 8, rows: 5 }));
    times(3, (i) => k.cyl(0.012, 0.06, WHITE, -0.75 + i * 0.07, 0.42 + i * 0.01, 0.2, { seg: 6 }).dome(0.035 - i * 0.006, 0xe08a4a, -0.75 + i * 0.07, 0.47 + i * 0.01, 0.2, { seg: 10 }));
    times(7, (i) => frond(k, 0.3, 0.07, 0x5a9a44, -0.9, 0.1, -0.24, { ry: i * 0.9, lean: 0.5, n: 8 }));
  },
  logSteps(k) {
    for (const [x, z, h, r] of [[-0.33, 0, 0.18, 0.2], [0.05, -0.02, 0.3, 0.2], [0.37, 0, 0.42, 0.17]]) {
      k.cyl(r, h, BARK, x, 0, z, { seg: 18, top: r * 0.96 });
      times(13, (i) => k.box(0.02, h * 0.94, 0.02, i % 2 ? BARK[0] : BARK[1], x + Math.cos(i * 0.483) * r * 0.98, 0, z + Math.sin(i * 0.483) * r * 0.98, { ry: -i * 0.483 }));
      rings(k, r * 0.94, x, h, z);
      k.ball(0.07, MOSS, x + r * 0.6, 0.02, z + r * 0.7, { s: [1.4, 0.5, 1], seg: 8 });
    }
  },
  fernPlanter(k) {
    pot(k, 0.34, 0.44, 0x4a4e4a, 0, 0, { m: 'rock', seg: 16 });
    k.rod([0, 0.38, 0], [0, 0.66, 0], 0.1, BARK, { top: 0.075, seg: 10 });
    times(11, (i) => frond(k, 1.0, 0.2, i % 2 ? 0x4a8a3c : 0x5fa048, 0, 0.62, 0, { ry: (i / 11) * PI * 2, lean: 0.35, bend: 1.55, n: 15 }));
    times(8, (i) => frond(k, 0.75, 0.16, 0x74b454, 0, 0.64, 0, { ry: (i / 8) * PI * 2 + 0.3, lean: 0.08, bend: 1.1, n: 12 }));
    times(4, (i) => k.tube([[0, 0.64, 0], [Math.cos(i * 1.6) * 0.05, 0.86, Math.sin(i * 1.6) * 0.05], [Math.cos(i * 1.6) * 0.12, 0.93, Math.sin(i * 1.6) * 0.12], [Math.cos(i * 1.6) * 0.14, 0.87, Math.sin(i * 1.6) * 0.14]], 0.011, 0xa8c46a, { n: 12 }));
  },
  vinePlanter(k, { w, h }) {
    // 棚の上の鉢からツタが垂れ、下にモンステラ
    for (const s of [-1, 1]) for (const z of [-0.16, 0.16]) k.box(0.045, h - 0.3, 0.045, DARKWOOD, s * (w / 2 - 0.12), 0, z);
    k.box(w - 0.14, 0.05, 0.42, WOOD, 0, h - 0.32, 0).box(w - 0.14, 0.04, 0.42, WOOD, 0, 0.12, 0);
    times(3, (i) => {
      const x = (i - 1) * 0.36;
      k.lathe([[0.001, 0], [0.09, 0], [0.13, 0.17], [0.11, 0.17], [0.1, 0.14], [0.001, 0.14]], [0xc87a54, 0xb8b4a8, 0xc87a54][i], x, h - 0.27, 0);
      times(9, (j) => vine(k, 0.45 + ((i * 3 + j * 5) % 7) * 0.13, x, h - 0.12, 0, (j / 9) * PI * 2, i * 9 + j + 1, [0x5a9a44, 0x4a8a50, 0x74aa4a][i]));
      times(7, (j) => blade(k, 0.18, 0.07, 0x6aaa4c, x, h - 0.14, 0, { ry: j * 0.9, lean: 0.3, bend: 1.1 }));
    });
    k.lathe([[0.001, 0], [0.17, 0], [0.21, 0.26], [0.18, 0.26], [0.16, 0.22], [0.001, 0.22]], 0xe8e4dc, 0, 0.16, 0);
    times(8, (i) => {
      const a = i * 0.785 + 0.3;
      const [R, y] = [0.2 + (i % 3) * 0.06, 0.66 + (i % 4) * 0.13];
      k.tube([[0, 0.38, 0], [Math.cos(a) * R * 0.4, y - 0.05, Math.sin(a) * R * 0.4], [Math.cos(a) * R, y, Math.sin(a) * R]], 0.008, 0x6a8a3a, { n: 8, seg: 5 });
      monstera(k, 0.36, i % 2 ? 0x2f7a34 : 0x3f8c3c, Math.cos(a) * R, y, Math.sin(a) * R, { ry: PI / 2 - a, rx: 1.1 });
    });
  },
  campSet(k) {
    // 地図机
    k.box(0.95, 0.03, 0.62, WOOD, -0.42, 0.7, -0.25);
    for (const z of [-0.5, 0]) k.rod([-0.82, 0, z], [-0.06, 0.7, z], 0.018, DARKWOOD).rod([-0.02, 0, z], [-0.78, 0.7, z], 0.018, DARKWOOD);
    k.art(0.74, 0.48, -0.42, 0.734, -0.25, (g, W, H) => {
      ground(g, W, H, '#ead8a8', '#d8c088');
      g.fillStyle = '#a8b46a';
      for (const [x, y, r] of [[0.25, 0.3, 0.2], [0.7, 0.35, 0.24], [0.45, 0.78, 0.26]]) disc(g, W * x, H * y, H * r, '#a8b46a');
      g.strokeStyle = '#4a8ab0';
      g.lineWidth = W * 0.025;
      g.beginPath();
      times(30, (i) => g.lineTo((W * i) / 29, H * (0.52 + Math.sin(i * 0.5) * 0.14)));
      g.stroke();
      g.setLineDash([W * 0.02, W * 0.016]);
      g.strokeStyle = '#a83a2a';
      g.lineWidth = W * 0.01;
      g.beginPath();
      for (const [x, y] of [[0.1, 0.85], [0.25, 0.62], [0.45, 0.32], [0.66, 0.26], [0.82, 0.2]]) g.lineTo(x * W, y * H);
      g.stroke();
      text(g, '×', W * 0.86, H * 0.19, H * 0.2, '#a83a2a');
      text(g, 'AMAZON', W * 0.24, H * 0.12, H * 0.1, '#6a4a2a');
    }, { rx: -PI / 2 });
    // 双眼鏡・方位磁石・ランタン
    for (const s of [-1, 1]) k.cyl(0.03, 0.13, 0x2a3036, -0.16 + s * 0.035, 0.765, -0.34, { rx: PI / 2, top: 0.022 }).cyl(0.026, 0.004, 0x5a8ab0, -0.16 + s * 0.035, 0.765, -0.343, { rx: PI / 2 });
    k.box(0.05, 0.02, 0.05, 0x2a3036, -0.16, 0.76, -0.28).cyl(0.04, 0.014, 0xc8a04a, -0.65, 0.735, -0.08, { m: 'metal' }).cyl(0.033, 0.002, WHITE, -0.65, 0.749, -0.08);
    k.at(0.52, 0.5, -0.2, { s: 1.25 }, () => {
      k.lathe([[0.001, 0], [0.09, 0], [0.095, 0.05], [0.05, 0.08], [0.001, 0.08]], 0x3a6a4a, 0, 0, 0, { m: 'metal' }).lathe([[0.05, 0.08], [0.078, 0.15], [0.05, 0.24]], 0xfff4d8, 0, 0, 0, { m: 'glass' }).ball(0.028, 0xffc04a, 0, 0.13, 0, { s: [0.7, 1.5, 0.7], m: 'glow', seg: 8 });
      k.cyl(0.055, 0.05, 0x3a6a4a, 0, 0.24, 0, { top: 0.03, m: 'metal' }).ring(0.1, 0.005, STEEL, 0, 0.23, 0, { arc: PI, m: 'metal' });
      for (const s of [-1, 1]) k.rod([s * 0.085, 0.05, 0], [s * 0.085, 0.24, 0], 0.005, 0x3a6a4a);
    });
    const crate = (w, h, d, x, y, z, ry) => k.at(x, y, z, { ry }, () => {
      k.box(w - 0.02, h - 0.02, d - 0.02, 0x8a6840, 0, 0.01, 0);
      times(3, (i) => { for (const s of [-1, 1]) k.box(w, h / 3 - 0.015, 0.018, i % 2 ? 0xb08a58 : WOOD, 0, (i * h) / 3 + 0.005, s * (d / 2 - 0.009)).box(0.018, h / 3 - 0.015, d, i % 2 ? 0xb08a58 : WOOD, s * (w / 2 - 0.009), (i * h) / 3 + 0.005, 0); });
      times(4, (i) => k.box(w, 0.018, d / 4 - 0.01, WOOD, 0, h - 0.012, (i - 1.5) * (d / 4)));
      for (const s of [-1, 1]) k.box(0.05, h, 0.012, DARKWOOD, s * (w / 2 - 0.04), 0, d / 2 + 0.004);
    });
    crate(0.7, 0.5, 0.5, 0.56, 0, -0.22, 0.08);
    crate(0.44, 0.32, 0.36, 0.3, 0, 0.42, -0.25);
    // リュックと寝袋、探検帽
    k.soft(0.36, 0.44, 0.2, 0x7a8a4a, -0.5, 0, 0.42, { r: 0.07, rx: -0.12 }).soft(0.26, 0.18, 0.08, 0x647438, -0.5, 0.06, 0.54, { r: 0.03 }).cyl(0.075, 0.44, 0xc8703a, -0.72, 0.5, 0.36, { rz: -PI / 2 });
    k.cyl(0.17, 0.012, 0xd8c48a, 0.3, 0.325, 0.42, { seg: 22 }).dome(0.105, 0xd8c48a, 0.3, 0.33, 0.42, { s: [1, 0.95, 1.1] }).ring(0.106, 0.01, DARKWOOD, 0.3, 0.345, 0.42, { rx: PI / 2 });
  },
  mistRock(k) {
    const stone = [0x4a5048, 0x7a8478];
    for (const [r, x, y, z, s, seed] of [[0.52, -0.2, 0.42, -0.12, [1, 1.15, 0.85], 3], [0.4, 0.42, 0.26, -0.02, [1.05, 0.9, 0.95], 7], [0.27, -0.5, 0.14, 0.34, [1.2, 0.8, 1], 12], [0.22, 0.2, 0.12, 0.44, [1.3, 0.75, 1], 15]]) k.rock(r, stone, x, y, z, { s, seed, detail: 2, rough: 0.28 });
    const r = rng(5);
    for (const [x, y, z, n, R] of [[-0.2, 0.96, -0.1, 12, 0.24], [0.42, 0.58, 0, 10, 0.22], [-0.5, 0.33, 0.34, 5, 0.14]]) times(n, () => k.ball(0.06 + r() * 0.06, MOSS, x + (r() - 0.5) * 2 * R, y - r() * 0.08, z + (r() - 0.5) * 1.6 * R, { s: [1.3, 0.5, 1.2], seg: 8, rows: 5 }));
    for (const [x, y, z] of [[-0.56, 0.5, -0.1], [0.12, 0.44, 0.2], [0.72, 0.3, 0.12]]) times(7, (i) => frond(k, 0.32, 0.08, i % 2 ? 0x5a9a44 : 0x70b050, x, y, z, { ry: i * 0.9, lean: 0.5, n: 8 }));
    // 霧：足もとと、岩の間からあふれる
    times(20, (i) => k.ball(0.13 + r() * 0.13, WHITE, (r() - 0.5) * 1.35, 0.08 + r() * 0.13, 0.05 + r() * 0.42, { m: 'mist', s: [1.5, 0.55, 1], ry: i, seg: 10, rows: 7 }));
    times(9, (i) => k.ball(0.1 + i * 0.012, WHITE, 0.13 + Math.sin(i * 1.4) * 0.07, 0.4 + i * 0.09, 0.05 + Math.cos(i) * 0.05, { m: 'mist', s: [1.2, 0.8, 1], seg: 10, rows: 7 }));
  },
};
