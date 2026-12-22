import { t } from '../../i18n/i18n.js';
import { times, rng } from './kit.js';
import { WOOD, DARKWOOD, STEEL, WHITE, text, fish, ground, disc } from './parts.js';
import { boots } from './backyard.js';

const PI = Math.PI;
const ROPE = 0xc8a868;
/** 綱でしばったガラスの浮き球 */
function float(k, r, c, x, y, z, seed = 0) {
  k.ball(r, c, x, y, z, { m: 'glass', seg: 22, rows: 14 }).ball(r * 0.95, c, x, y, z, { m: 'glass', seg: 18, rows: 12 });
  k.at(x, y, z, { ry: seed, rz: 0.3, rx: seed * 0.4 }, () => {
    times(4, (i) => k.ring(r * 1.015, r * 0.028, ROPE, 0, 0, 0, { ry: (i * PI) / 4, rs: 5, seg: 26 }));
    for (const s of [-1, 1]) k.ring(r * 0.8, r * 0.028, ROPE, 0, s * r * 0.62, 0, { rx: PI / 2, rs: 5, seg: 22 }).ball(r * 0.1, ROPE, 0, s * r * 1.02, 0, { seg: 8 });
    k.ring(r * 1.02, r * 0.028, ROPE, 0, 0, 0, { rx: PI / 2, rs: 5, seg: 26 });
  });
}
/** 巻いた綱 */
const coil = (k, R, x, y, z, n = 4, c = ROPE) => times(n, (i) => k.ring(R - (i % 2) * 0.015, 0.024, c, x, y + 0.024 + i * 0.04, z, { rx: PI / 2, rs: 7, seg: 26 }));

export const PORT = {
  ukidama(k, { w, h }) {
    for (const s of [-1, 1]) k.cyl(0.03, h, WOOD, s * (w / 2 - 0.05), 0, -0.22).box(0.07, 0.04, 0.5, DARKWOOD, s * (w / 2 - 0.05), 0, -0.1);
    k.rod([-w / 2, h - 0.06, -0.22], [w / 2, h - 0.06, -0.22], 0.025, WOOD);
    // 掛けた網（ひし形の目）
    const at = (u, v) => [(u - 0.5) * (w - 0.16), h - 0.07 - v * (1.15 + Math.sin(u * PI) * 0.2) - Math.sin(u * PI * 3) ** 2 * 0.07 * (1 - v), -0.22 + Math.sin(u * 9) * 0.025 * v + v * v * 0.28];
    times(29, (i) => { for (const s of [-1, 1]) {
      const pts = [];
      times(9, (j) => { const u = (i - 6) / 16 + (s * j) / 16 + (s < 0 ? 0.25 : 0); if (u >= 0 && u <= 1) pts.push(at(u, j / 8)); });
      if (pts.length > 1) k.tube(pts, 0.0045, 0x4a7a70, { n: pts.length * 2, seg: 3 });
    } });
    float(k, 0.2, 0x4ab890, -0.36, 0.21, 0.08, 1);
    float(k, 0.16, 0x3aa0c0, 0.05, 0.17, 0.14, 2);
    float(k, 0.12, 0x6ac8a0, 0.33, 0.13, 0.18, 3);
    float(k, 0.13, 0x5ab8c8, 0.42, 0.95, -0.08, 4);
    float(k, 0.11, 0x4ab890, -0.18, 1.1, -0.1, 5);
    for (const [x, y] of [[0.42, 1.08], [-0.18, 1.21]]) k.rod([x, y, -0.09], [x, h - 0.07, -0.2], 0.006, ROPE);
    times(7, (i) => k.ball(0.045, 0xe8803a, ...at((i + 0.5) / 7, 0), { s: [1.5, 1, 1], seg: 8 }));
    coil(k, 0.12, 0.55, 0, 0.1, 3);
  },
  torobako(k) {
    const box = (x, y, z, ry, fill) => k.at(x, y, z, { ry }, () => {
      k.box(0.62, 0.015, 0.4, WOOD, 0, 0, 0);
      for (const s of [-1, 1]) k.box(0.62, 0.075, 0.014, 0xc49a66, 0, 0.012, s * 0.193).box(0.62, 0.075, 0.014, WOOD, 0, 0.095, s * 0.193).box(0.014, 0.16, 0.38, 0xb88c58, s * 0.303, 0.012, 0).box(0.08, 0.025, 0.02, DARKWOOD, s * 0.303, 0.12, 0, { ry: PI / 2 });
      if (!fill) return;
      const r = rng(4);
      times(46, () => k.box(0.05, 0.04, 0.05, 0xdff4ff, (r() - 0.5) * 0.52, 0.09, (r() - 0.5) * 0.32, { ry: r() * 3, rx: r(), m: 'gloss' }));
      times(4, (i) => k.at((i - 1.5) * 0.13, 0.165, 0, { ry: PI / 2 + 0.12 }, () => {
        k.ball(0.14, [WHITE, i % 2 ? 0x3a6a94 : 0xe0604c], 0, 0, 0, { s: [1.1, 0.34, 0.3], seg: 12, m: 'gloss' }).slab([[0, 0], [0.07, 0.05], [0.055, 0], [0.07, -0.05]], 0.012, i % 2 ? 0x3a6a94 : 0xe0604c, 0.14, 0, 0, { rx: PI / 2 }).ball(0.013, 0x15181c, -0.12, 0.025, 0.02, { seg: 6 }).ball(0.013, 0x15181c, -0.12, 0.025, -0.02, { seg: 6 });
      }));
    });
    times(5, (i) => box(-0.33, i * 0.172, -0.1, (i % 2 ? 1 : -1) * 0.04, i === 4));
    times(3, (i) => box(0.34, i * 0.172, -0.14, (i % 2 ? -1 : 1) * 0.05, i === 2));
    boots(k, 0.42, 0.24, 0x24282c, { ry: -0.3 });
    coil(k, 0.13, 0.02, 0, 0.27, 3, 0x4a90b8);
  },
  tairyobata(k, { w, h }) {
    for (const s of [-1, 1]) k.cyl(0.026, h, WOOD, s * (w / 2 - 0.06), 0, 0).box(0.09, 0.05, 0.4, DARKWOOD, s * (w / 2 - 0.06), 0, 0).ball(0.04, 0xe8b83a, s * (w / 2 - 0.06), h - 0.03, 0, { m: 'metal' });
    k.rod([-w / 2 + 0.03, h - 0.14, 0], [w / 2 - 0.03, h - 0.14, 0], 0.018, WOOD);
    k.art(w - 0.24, 1.36, 0, h - 0.84, 0, (g, W, H) => {
      ground(g, W, H, '#1a4aa0', '#1a4aa0');
      // 朝日の光
      times(18, (i) => {
        g.fillStyle = i % 2 ? '#f2c02c' : '#d8242c';
        g.beginPath();
        g.moveTo(W * 0.5, H * 0.5);
        g.arc(W * 0.5, H * 0.5, W, PI + (i * PI) / 18, PI + ((i + 1) * PI) / 18);
        g.fill();
      });
      disc(g, W * 0.5, H * 0.5, H * 0.27, '#ffffff');
      disc(g, W * 0.5, H * 0.5, H * 0.245, '#d8242c');
      // 波
      for (const [y, c] of [[0.56, '#2a7ad0'], [0.68, '#1a4aa0'], [0.82, '#123478']]) {
        g.beginPath();
        g.moveTo(0, H);
        times(61, (i) => g.lineTo((W * i) / 60, H * (y + Math.abs(Math.sin((i / 60) * PI * 5 + y * 9)) * -0.07)));
        g.lineTo(W, H);
        g.fillStyle = c;
        g.fill();
        g.strokeStyle = '#ffffff';
        g.lineWidth = H * 0.012;
        g.stroke();
      }
      fish(g, W * 0.5, H * 0.72, W * 0.42, '#ffffff', { eye: '#ffffff', tall: 0.5 });
      fish(g, W * 0.5, H * 0.72, W * 0.395, '#e8342c', { tall: 0.5 });
      text(g, t('大漁'), W * 0.5, H * 0.27, H * 0.36, '#ffffff', { max: W * 0.8, weight: 900 });
      g.strokeStyle = '#1a2a50';
      g.lineWidth = H * 0.01;
      g.strokeText(t('大漁'), W * 0.5, H * 0.27, W * 0.8);
    }, { both: true, bend: (u) => Math.sin(u * PI * 4) * 0.035 });
    times(12, (i) => k.surf(1, 3, (u, v) => [(u - 0.5) * 0.09, -v * 0.13, Math.sin(v * 3 + i) * 0.015], [0xd8242c, 0xf2c02c, WHITE][i % 3], -w / 2 + 0.2 + i * ((w - 0.4) / 11), h - 1.52, 0));
  },
  tetraBench(k) {
    const block = (x, z, s, ry) => k.at(x, 0, z, { ry, s }, () => {
      const c = [0x9a9c98, 0xc0c2bc];
      const o = [0, 0.38, 0];
      for (const p of [[0, 0.82, 0], [0.42, 0.11, 0], [-0.21, 0.11, 0.364], [-0.21, 0.11, -0.364]]) k.rod(o, p, 0.2, c, { top: 0.145, seg: 18 }).ball(0.143, 0xb4b6b0, ...p, { s: [1, p[1] > 0.5 ? 0.3 : 0.75, 1], seg: 14 });
      k.ball(0.215, 0xacaea8, ...o, { seg: 16 });
    });
    block(-0.3, 0.16, 0.76, 0.3);
    block(0.33, 0.2, 0.72, 1.5);
    block(0.02, -0.26, 0.9, 0.9);
    // 渡した座板
    k.soft(1.1, 0.06, 0.34, WOOD, 0, 0.6, 0.18, { r: 0.015 }).box(1.1, 0.004, 0.008, DARKWOOD, 0, 0.659, 0.18);
    for (const [x, y, z] of [[-0.52, 0.2, 0.33], [0.5, 0.18, 0.42], [0.1, 0.24, 0.02]]) k.cyl(0.03, 0.022, 0xe8e4d8, x, y, z, { top: 0.014, seg: 7 }).cyl(0.022, 0.018, 0xd8d4c8, x + 0.045, y - 0.01, z, { top: 0.01, seg: 7 });
  },
  helmWheel(k) {
    k.box(0.6, 0.06, 0.46, DARKWOOD, 0, 0, 0).lathe([[0.001, 0], [0.13, 0], [0.13, 0.06], [0.07, 0.14], [0.06, 0.55], [0.1, 0.62], [0.1, 0.7], [0.001, 0.7]], DARKWOOD, 0, 0.06, -0.08).box(0.18, 0.4, 0.14, DARKWOOD, 0, 0.7, -0.08);
    k.at(0, 1, 0.05, {}, () => {
      k.ring(0.36, 0.035, WOOD, 0, 0, 0, { seg: 40 }).ring(0.36, 0.012, 0xd8a83a, 0, 0, 0.034, { seg: 40, m: 'metal' }).cyl(0.085, 0.1, DARKWOOD, 0, 0, -0.05, { rx: PI / 2 }).cyl(0.05, 0.02, 0xd8a83a, 0, 0, 0.05, { rx: PI / 2, m: 'metal' });
      times(8, (i) => {
        const [c, s] = [Math.cos((i * PI) / 4 + PI / 8), Math.sin((i * PI) / 4 + PI / 8)];
        const p = (r) => [c * r, s * r, 0];
        k.rod(p(0.07), p(0.36), 0.018, WOOD).rod(p(0.39), p(0.51), 0.016, WOOD, { top: 0.026 }).ball(0.027, WOOD, ...p(0.515), { seg: 10 }).ball(0.022, DARKWOOD, ...p(0.22), { seg: 8 });
      });
    });
    k.cyl(0.04, 0.12, 0xd8a83a, 0.2, 0.06, 0.12, { m: 'metal', top: 0.05 }).cyl(0.055, 0.02, 0xd8a83a, 0.2, 0.18, 0.12, { m: 'metal' });
  },
  anchor(k) {
    const c = [0x3a4a5a, 0x55687a];
    k.box(0.8, 0.08, 0.56, DARKWOOD, 0, 0, 0);
    times(4, (i) => k.box(0.8, 0.006, 0.12, WOOD, 0, 0.08, (i - 1.5) * 0.138));
    k.at(0, 0.09, 0, { rx: -0.1 }, () => {
      k.rod([0, 0.1, 0], [0, 1.38, 0], 0.05, c, { top: 0.04, seg: 12 }).ring(0.095, 0.022, c[1], 0, 1.47, 0, { ry: PI / 2 });
      k.rod([-0.36, 1.2, 0], [0.36, 1.2, 0], 0.032, WOOD, { seg: 10 }).ball(0.05, WOOD, -0.37, 1.2, 0).ball(0.05, WOOD, 0.37, 1.2, 0);
      k.tube([[-0.5, 0.5, 0], [-0.4, 0.24, 0], [-0.2, 0.09, 0], [0, 0.05, 0], [0.2, 0.09, 0], [0.4, 0.24, 0], [0.5, 0.5, 0]], 0.05, c[0], { n: 30, seg: 10 });
      for (const s of [-1, 1]) k.slab([[0, 0.24], [-0.12, 0], [0, -0.05], [0.12, 0]], 0.05, c[1], s * 0.485, 0.47, 0, { rz: -s * 0.25 });
      // 絡む鎖
      times(17, (i) => k.ring(0.042, 0.012, STEEL, Math.cos(i * 0.62) * 0.085, 1.36 - i * 0.072, Math.sin(i * 0.62) * 0.085, { ry: i * 0.62 + (i % 2) * 1.57, s: [0.8, 1.25, 1], m: 'metal', rs: 6, seg: 14 }));
    });
    times(12, (i) => k.ring(0.042, 0.012, STEEL, 0.1 + Math.cos(i * 0.5) * 0.22, 0.1 + (i % 2) * 0.012, 0.16 + Math.sin(i * 0.5) * 0.1, { rx: PI / 2, ry: -i * 0.5, s: [0.8, 1.25, 1], m: 'metal', rs: 6, seg: 14 }));
  },
};
