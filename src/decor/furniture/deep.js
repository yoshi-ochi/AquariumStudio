import { t } from '../../i18n/i18n.js';
import { times, rng } from './kit.js';
import { STEEL, IRON, WHITE, text, lines, ground, disc } from './parts.js';
import { rack } from './specimen.js';

const PI = Math.PI;
const YEL = 0xf2b423;

/** カップ麺の容器。crush：つぶれ具合（0〜1） */
function cup(k, x, y, crush) {
  const s = 1 - crush * 0.62;
  k.surf(28, 10, (u, v) => {
    const a = u * PI * 2;
    const r = (0.075 + v * 0.03) * s * (1 + crush * 0.13 * Math.sin(a * 5 + v * 9) * Math.sin(v * PI));
    return [Math.cos(a) * r, v * 0.21 * s, Math.sin(a) * r];
  }, (u, v) => (v > 0.88 || v < 0.2 ? WHITE : v > 0.6 && v < 0.68 ? 0xf2c84a : 0xd8402c), x, y, 0);
  k.cyl(0.103 * s, 0.006, 0xf4efe4, x, y + 0.2 * s, 0, { seg: 24 });
}

export const DEEP = {
  pressureCase(k, { w, h, d }) {
    k.box(w, 0.82, d, [0x14283a, 0x1f4058], 0, 0, 0).box(w + 0, 0.03, d, STEEL, 0, 0.82, 0, { m: 'metal' });
    k.box(w - 0.04, h - 0.87, d - 0.04, 0xd4f1ff, 0, 0.85, 0, { m: 'glass' });
    for (const s of [-1, 1]) for (const z of [-1, 1]) k.box(0.018, h - 0.86, 0.018, STEEL, s * (w / 2 - 0.02), 0.85, z * (d / 2 - 0.02), { m: 'metal' });
    k.box(w, 0.02, d, IRON, 0, h - 0.02, 0).box(w - 0.2, 0.008, 0.03, 0xe8f8ff, 0, h - 0.032, 0, { m: 'glow' });
    times(4, (i) => {
      const x = -0.42 + i * 0.28;
      k.cyl(0.115, 0.03, 0x20262c, x, 0.85, 0, { seg: 24 });
      if (i < 3) cup(k, x, 0.88, i / 2);
    });
    // 発泡スチロールの頭部：そのままと縮んだもの
    k.cyl(0.05, 0.08, WHITE, 0.42, 0.88, 0).ball(0.09, WHITE, 0.42, 1.04, 0, { s: [0.82, 1.15, 0.95] });
    k.art(w - 0.1, 0.4, 0, 0.55, d / 2 + 0.003, (g, W, H) => {
      ground(g, W, H, '#0f3550', '#071c2e');
      text(g, t('水圧でつぶれたカップ'), W / 2, H * 0.2, H * 0.19, '#ffffff', { max: W * 0.92 });
      ['0 m', '1000 m', '6500 m', ''].forEach((s, i) => text(g, s, W * (0.118 + i * 0.255), H * 0.52, H * 0.15, '#7fdcff', { max: W * 0.22 }));
      lines(g, W * 0.06, H * 0.7, W * 0.88, 2, H * 0.13, 'rgba(255,255,255,.5)');
    }, { lit: true });
  },
  submersible(k) {
    // 架台
    for (const x of [-0.75, 0.75]) k.box(0.1, 0.42, 1, IRON, x, 0, 0).box(0.14, 0.05, 1.3, IRON, x, 0, 0);
    k.box(1.9, 0.08, 0.08, IRON, 0, 0.2, 0);
    // 白い胴体と黄色い上部
    k.surf(28, 20, (u, v) => {
      const a = u * PI * 2;
      const q = Math.sin(Math.min(1, v * 1.04) * PI) ** 0.42;
      return [-1.5 + v * 2.9, 1.1 + Math.sin(a) * 0.6 * q, Math.cos(a) * 0.56 * q * (1 - v * 0.15)];
    }, (u, v) => (Math.sin(u * PI * 2) > 0.45 ? YEL : v > 0.3 && Math.abs(Math.sin(u * PI * 2) - 0.36) < 0.1 ? 0x1f4a7a : WHITE), 0, 0, 0, { m: 'gloss' });
    k.soft(0.8, 0.46, 0.44, YEL, 0.1, 1.6, 0, { r: 0.12 }).cyl(0.14, 0.12, WHITE, 0.0, 2.04, 0).cyl(0.012, 0.2, IRON, 0.32, 2.02, 0);
    // 観察窓
    k.ball(0.3, 0x2a3a48, -1.28, 0.98, 0, { m: 'gloss', seg: 20 }).ring(0.27, 0.045, STEEL, -1.4, 0.98, 0, { ry: PI / 2, m: 'metal', seg: 28 }).cyl(0.13, 0.02, 0x9fe8ff, -1.585, 0.98, 0, { rz: PI / 2, m: 'glow' });
    for (const s of [-1, 1]) {
      k.cyl(0.07, 0.1, IRON, -1.2, 1.5, s * 0.3, { rz: PI / 2, seg: 12 }).cyl(0.058, 0.01, 0xfff4c8, -1.3, 1.5, s * 0.3, { rz: PI / 2, m: 'glow', seg: 12 });
      // マニピュレーター
      k.rod([-1.1, 0.68, s * 0.34], [-1.38, 0.5, s * 0.44], 0.035, STEEL, { m: 'metal' }).ball(0.05, IRON, -1.38, 0.5, s * 0.44).rod([-1.38, 0.5, s * 0.44], [-1.52, 0.66, s * 0.38], 0.028, STEEL, { m: 'metal' });
      for (const b of [-1, 1]) k.rod([-1.52, 0.66, s * 0.38], [-1.59, 0.7 + b * 0.05, s * 0.38], 0.012, IRON);
      // 推進器
      k.ring(0.17, 0.035, YEL, 0.95, 1.2, s * 0.68, { ry: PI / 2, seg: 24 }).ball(0.05, IRON, 0.95, 1.2, s * 0.68, { s: [1.6, 1, 1] }).rod([0.95, 1.2, s * 0.5], [0.95, 1.2, s * 0.66], 0.03, IRON);
      times(4, (i) => k.box(0.015, 0.15, 0.05, IRON, 0.95, 1.2, s * 0.68, { rx: i * 1.57 }));
      k.box(1.9, 0.07, 0.1, IRON, 0, 0.45, s * 0.36);
    }
    // 尾
    k.slab([[0, -0.1], [0.42, -0.42], [0.55, -0.42], [0.5, 0], [0.55, 0.62], [0.36, 0.62], [0, 0.2]], 0.05, YEL, 1.03, 1.15, 0).soft(0.34, 0.05, 1.1, YEL, 1.3, 1.15, 0, { r: 0.02 });
    k.ring(0.2, 0.03, IRON, 1.42, 1.1, 0, { ry: PI / 2 });
  },
  rov(k) {
    k.box(1.1, 0.06, 0.8, 0x20262c, 0, 0, 0);
    for (const s of [-1, 1]) k.box(0.05, 0.4, 0.05, IRON, s * 0.35, 0.04, 0);
    // 黄色い浮力材と黒いフレーム
    k.soft(1.3, 0.34, 0.82, YEL, 0, 1.02, 0, { r: 0.08 }).box(0.7, 0.004, 0.3, 0x20262c, 0, 1.36, 0);
    for (const s of [-1, 1]) {
      for (const x of [-0.58, 0, 0.58]) k.box(0.05, 0.62, 0.05, 0x2a3036, x, 0.42, s * 0.36);
      k.box(1.3, 0.06, 0.07, 0x2a3036, 0, 0.4, s * 0.36).box(1.24, 0.05, 0.05, 0x2a3036, 0, 0.72, s * 0.36);
      k.ring(0.14, 0.03, 0x20262c, -0.3, 0.62, s * 0.42, { seg: 20 }).ball(0.045, YEL, -0.3, 0.62, s * 0.42);
      times(3, (i) => k.box(0.045, 0.13, 0.012, STEEL, -0.3, 0.62, s * 0.42, { rz: i * 2.09, m: 'metal' }));
      k.cyl(0.06, 0.08, IRON, 0.6, 0.86, s * 0.26, { rz: -PI / 2 }).cyl(0.05, 0.01, 0xf4fbff, 0.68, 0.86, s * 0.26, { rz: -PI / 2, m: 'glow' });
      // アーム
      k.rod([0.5, 0.55, s * 0.26], [0.68, 0.46, s * 0.3], 0.03, STEEL, { m: 'metal' }).rod([0.68, 0.46, s * 0.3], [0.72, 0.64, s * 0.22], 0.024, STEEL, { m: 'metal' }).ball(0.04, IRON, 0.68, 0.46, s * 0.3);
    }
    k.soft(0.7, 0.3, 0.46, 0x3a464e, -0.05, 0.46, 0, { r: 0.05 }).cyl(0.1, 0.16, 0x20262c, 0.36, 0.72, 0, { rz: -PI / 2 }).cyl(0.075, 0.01, 0x4ab8e8, 0.525, 0.72, 0, { rz: -PI / 2, m: 'glow' });
    k.tube([[-0.3, 1.34, 0], [-0.36, 1.46, 0.05], [-0.56, 1.42, 0.2], [-0.68, 1.0, 0.44], [-0.62, 0.3, 0.46], [-0.4, 0.09, 0.32]], 0.022, 0xe8602c, { n: 40 });
  },
  chimney(k) {
    k.rock(0.74, [0x2a2826, 0x4a443c], 0, 0.12, 0, { s: [1.05, 0.5, 0.98], detail: 2, seed: 4 });
    const r = rng(9);
    const tower = (x, z, h, w) => {
      times(6, (i) => k.rock(w * (1 - i * 0.11), i % 2 ? [0x5a4a38, 0x7a6248] : [0x3a3430, 0x6a5a48], x + (r() - 0.5) * 0.06, 0.2 + (h * i) / 6.4, z + (r() - 0.5) * 0.06, { s: [1, 1.5, 1], seed: i + 3, detail: 2, rough: 0.45 }));
      k.cyl(w * 0.4, 0.04, 0xff8a3a, x, h + 0.0, z, { m: 'glow', seg: 10 });
      times(7, (i) => k.ball(w * (0.4 + i * 0.13), 0x1c1c22, x + Math.sin(i * 1.3) * 0.05 * i * 0.6, h + 0.08 + i * w * 0.62, z + Math.cos(i * 1.7) * 0.03 * i * 0.6, { m: 'glass', seg: 10, rows: 7 }));
    };
    tower(-0.1, -0.1, 1.55, 0.25);
    tower(0.38, 0.12, 0.95, 0.18);
    // チューブワーム
    times(20, (i) => {
      const a = 0.4 + r() * 2.6;
      const R = 0.5 + r() * 0.16;
      const [x, z, h] = [Math.cos(a) * R, Math.sin(a) * R, 0.36 + r() * 0.34];
      k.rod([x, 0.1, z], [x * 1.08, h, z * 1.08], 0.018, WHITE, { seg: 6 }).ball(0.034, 0xe0303c, x * 1.08, h + 0.03, z * 1.08, { s: [0.7, 1.4, 0.7], seg: 7, rows: 5 });
    });
    times(9, (i) => k.ball(0.04, 0xf4efe4, -0.5 + r() * 0.5, 0.24 + r() * 0.1, 0.42 + r() * 0.12, { s: [1.5, 0.6, 1], ry: i, seg: 8 }));
  },
  sonarPanel(k, { w, h }) {
    k.box(w, 0.72, 0.6, [0x2a343a, 0x3a474e], 0, 0, -0.12);
    k.slab([[0.45, 0], [-0.3, 0], [-0.3, 0.98], [-0.18, 0.98], [0.45, 0.12]].map(([a, b]) => [a, b]), w, 0x4a5860, 0, 0.7, 0, { ry: -PI / 2 });
    k.box(w, h - 1.6, 0.14, 0x3a474e, 0, 1.6, -0.24);
    k.at(0, 1.335, 0.075, { rx: -0.63 }, () => {
      k.cyl(0.32, 0.03, IRON, -0.44, 0, -0.012, { rx: PI / 2, seg: 36 });
      k.art(0.56, 0.56, -0.44, 0, 0.021, (g, W) => {
        const c = W / 2;
        disc(g, c, c, c * 0.98, '#04241a');
        for (const r of [0.32, 0.64, 0.94]) disc(g, c, c, c * r, null, ['#2ad08a', W * 0.006]);
        g.strokeStyle = '#1a8a5a';
        for (const [a, b] of [[c, 0], [0, c]]) (g.beginPath(), g.moveTo(c - a, c - b), g.lineTo(c + a, c + b), g.stroke());
        g.fillStyle = 'rgba(80,255,170,.45)';
        g.beginPath();
        g.moveTo(c, c);
        g.arc(c, c, c * 0.94, -1.3, -0.6);
        g.fill();
        for (const [x, y, r] of [[0.64, 0.3, 0.025], [0.72, 0.38, 0.018], [0.3, 0.62, 0.022], [0.42, 0.22, 0.014]]) disc(g, W * x, W * y, W * r, '#b8ffd8');
      }, { lit: true, clear: true });
      k.box(0.72, 0.44, 0.02, 0x14181c, 0.4, -0.16, 0);
      k.art(0.68, 0.4, 0.4, 0.06, 0.022, (g, W, H) => {
        ground(g, W, H, '#0a2f52', '#04101e');
        text(g, 'DEPTH 6500 m', W * 0.05, H * 0.14, H * 0.13, '#7fdcff', { align: 'left' });
        g.fillStyle = '#c8a060';
        g.beginPath();
        g.moveTo(0, H);
        times(21, (i) => g.lineTo((W * i) / 20, H * (0.74 + Math.sin(i * 0.9) * 0.07 + Math.sin(i * 2.3) * 0.04)));
        g.lineTo(W, H);
        g.fill();
        g.fillStyle = '#ffd05a';
        g.fillRect(W * 0.46, H * 0.44, W * 0.09, H * 0.07);
      }, { lit: true });
      times(9, (i) => k.cyl(0.024, 0.02, [0xe0483c, 0x4ad07a, 0xf2b83a, 0x4ab8f0][i % 4], 0.08 + i * 0.08, -0.29, 0, { rx: PI / 2, m: 'glow', seg: 12 }));
    });
    times(4, (i) => k.cyl(0.075, 0.03, 0xc89a4a, -0.6 + i * 0.4, 0.42, 0.18, { rx: PI / 2, m: 'metal' }).cyl(0.062, 0.004, WHITE, -0.6 + i * 0.4, 0.42, 0.21, { rx: PI / 2 }).box(0.008, 0.05, 0.004, 0xe0342c, -0.6 + i * 0.4, 0.42, 0.214, { rz: i - 1.4 }));
    for (const s of [-1, 1]) k.box(0.03, 0.1, 0.03, IRON, s * 0.82, 0.8, 0.4).ball(0.035, 0xe0483c, s * 0.82, 0.92, 0.4);
  },
  jarRackBig(k, size) {
    rack(k, size, 3, 8, 0.13);
  },
  divingSuit(k) {
    const cloth = [0x9a7a4a, 0xb8965c];
    const brass = 0xc8923a;
    k.cyl(0.42, 0.08, 0x3a2a1c, 0, 0, 0, { seg: 30 });
    for (const s of [-1, 1]) {
      k.soft(0.17, 0.13, 0.34, 0x6a4a2a, s * 0.14, 0.08, 0.05, { r: 0.05 }).box(0.175, 0.03, 0.35, 0x8a8f94, s * 0.14, 0.08, 0.05);
      k.lathe([[0.08, 0], [0.105, 0.1], [0.095, 0.34], [0.13, 0.66]], cloth, s * 0.135, 0.18, 0);
      k.tube([[s * 0.24, 1.36, 0], [s * 0.36, 1.2, 0.01], [s * 0.4, 1, 0.05], [s * 0.37, 0.82, 0.12]], 0.075, 0xa8874f, { n: 14, seg: 10 }).ball(0.075, 0x6a4a2a, s * 0.365, 0.77, 0.14, { s: [0.8, 1.15, 1] }).ring(0.078, 0.014, brass, s * 0.375, 0.86, 0.1, { rx: PI / 2 - 0.4, m: 'metal' });
    }
    k.lathe([[0.001, 0.74], [0.2, 0.74], [0.255, 0.86], [0.245, 1.1], [0.27, 1.32], [0.17, 1.42], [0.001, 1.42]], cloth, 0, 0, 0, { s: [1, 1, 0.78] });
    k.cyl(0.26, 0.07, 0x4a3220, 0, 0.9, 0, { s: [1, 1, 0.8] }).box(0.09, 0.09, 0.02, brass, 0, 0.89, 0.205, { m: 'metal' });
    for (const s of [-1, 1]) k.soft(0.13, 0.15, 0.05, 0x6a6e72, s * 0.11, 1.08, 0.2, { m: 'metal', r: 0.015 });
    // 真鍮のヘルメット
    k.lathe([[0.3, 1.36], [0.27, 1.42], [0.17, 1.47], [0.16, 1.5]], brass, 0, 0, 0, { m: 'metal', s: [1, 1, 0.85] }).ball(0.225, [0xa87428, 0xe0b056], 0, 1.68, 0, { m: 'metal', seg: 24, rows: 16 });
    k.ring(0.17, 0.02, brass, 0, 1.5, 0, { rx: PI / 2, m: 'metal' });
    const port = (ry, r) => k.at(0, 1.69, 0, { ry }, () => {
      k.cyl(r, 0.05, brass, 0, 0, 0.195, { rx: PI / 2, m: 'metal' }).cyl(r * 0.8, 0.004, 0x1c3a4a, 0, 0, 0.245, { rx: PI / 2, m: 'gloss' });
      times(3, (i) => k.rod([(i - 1) * r * 0.5, -r * 0.8, 0.252], [(i - 1) * r * 0.5, r * 0.8, 0.252], 0.005, brass, { seg: 5 }));
    });
    port(0, 0.095);
    port(1.45, 0.07);
    port(-1.45, 0.07);
    k.cyl(0.05, 0.05, brass, 0, 1.9, 0, { m: 'metal' }).tube([[0.1, 1.76, -0.19], [0.2, 1.84, -0.32], [0.34, 1.5, -0.34], [0.36, 0.8, -0.3], [0.2, 0.12, -0.26]], 0.022, 0x7a3a2a, { n: 30, seg: 8 });
  },
};
