import { t } from '../../i18n/i18n.js';
import { times, rng } from './kit.js';
import { WOOD, STEEL, IRON, WHITE, SEA, legs, plush, text } from './parts.js';
import { boots } from './backyard.js';

const PI = Math.PI;
const ICE = [0x8fd0ee, 0xe8f8ff];

export const POLAR = {
  iceStool(k) {
    k.soft(0.56, 0.42, 0.5, ICE, 0, 0, 0, { m: 'ice', r: 0.05 }).rock(0.17, WHITE, -0.05, 0.2, 0, { m: 'mist', s: [1.3, 0.8, 1] });
    k.soft(0.5, 0.05, 0.44, WHITE, 0, 0.42, 0, { r: 0.024 });
    times(5, (i) => k.ball(0.014, WHITE, -0.16 + i * 0.08, 0.13 + (i % 3) * 0.08, 0.12 - (i % 2) * 0.1, { seg: 6, rows: 4 }));
    for (const s of [-1, 1]) k.rock(0.07, ICE, s * 0.24, 0.03, 0.22, { m: 'ice', seed: s + 4 });
  },
  icePillar(k) {
    const r = rng(6);
    k.rock(0.5, [0xb8e0f2, WHITE], 0, 0.08, 0, { s: [1.15, 0.28, 0.8], detail: 2 });
    for (const [x, z, h, w, a] of [[0, -0.05, 2, 0.2, 0.02], [-0.27, 0.04, 1.35, 0.15, 0.1], [0.27, 0.05, 1.5, 0.16, -0.08], [0.1, 0.2, 0.8, 0.12, -0.05], [-0.13, 0.22, 0.62, 0.1, 0.12], [-0.44, 0, 0.55, 0.09, 0.22], [0.45, -0.02, 0.7, 0.1, -0.2]]) {
      const n = 6;
      k.surf(n, 5, (u, v) => {
        const q = u * PI * 2 + x * 9;
        const R = w * (1 - v ** 1.6 * 0.93);
        return [Math.cos(q) * R + a * -h * v, v * h, -Math.sin(q) * R];
      }, (u, v) => [0x7ac4ea, 0x9ed8f2, 0xbfe8fa, 0xdcf4ff, 0xf4fcff, WHITE][Math.round(v * 5)], x, 0.05, z, { m: 'ice' });
    }
    times(16, () => k.ball(0.02 + r() * 0.025, WHITE, (r() - 0.5) * 1.1, 0.16, (r() - 0.5) * 0.7, { seg: 6, rows: 4 }));
    k.cyl(0.3, 0.02, 0x6ad0ff, 0, 0.2, 0, { m: 'glow', seg: 20 });
  },
  iceTouch(k, { w, d }) {
    k.box(w, 0.68, d, [0x1f4a6a, 0x3a86ac], 0, 0, 0).box(w - 0.1, 0.03, 0.012, 0x9fe8ff, 0, 0.56, d / 2 + 0.002, { m: 'glow' });
    for (const s of [-1, 1]) k.box(w, 0.14, 0.05, STEEL, 0, 0.68, s * (d / 2 - 0.025), { m: 'metal' }).box(0.05, 0.14, d, STEEL, s * (w / 2 - 0.025), 0.68, 0, { m: 'metal' });
    k.box(w - 0.1, 0.09, d - 0.1, [0x3aa0c8, 0x9fe0f4], 0, 0.68, 0, { m: 'gloss' });
    for (const [x, z, r, s] of [[-0.4, -0.05, 0.36, 2], [0.32, 0.05, 0.3, 5], [0.62, -0.2, 0.2, 8], [-0.05, 0.27, 0.17, 11], [-0.7, 0.24, 0.13, 3]]) k.rock(r, [0x9ad6f0, WHITE], x, 0.78 + r * 0.25, z, { m: 'ice', s: [1.1, 0.85, 0.85], seed: s, detail: 1 }).rock(r * 0.9, WHITE, x, 0.8 + r * 0.72, z, { s: [0.9, 0.22, 0.7], seed: s });
    plush(k, 'seal', 0.26, 0.3, 1.02, 0.03, { ry: 0.4 });
    k.cyl(0.018, 0.5, STEEL, -0.8, 0.8, -0.44, { m: 'metal' }).soft(0.36, 0.2, 0.03, SEA, -0.73, 1.14, -0.42, { r: 0.015 });
    k.art(0.33, 0.17, -0.73, 1.24, -0.403, (g, W, H) => text(g, t('さわってみよう'), W / 2, H * 0.52, H * 0.5, '#ffffff', { max: W * 0.92 }), { clear: true });
  },
  polarBase(k, { w }) {
    const H = 1.9;
    // 高床の赤いコンテナ
    for (const x of [-1.3, 0, 1.3]) for (const z of [-0.85, 0.55]) k.cyl(0.05, 0.42, STEEL, x, 0, z, { m: 'metal', seg: 10 }).cyl(0.12, 0.03, IRON, x, 0, z);
    k.box(w, 0.1, 1.8, IRON, 0, 0.4, -0.2).soft(w, H, 1.8, [0xc83a2c, 0xe0503c], 0, 0.48, -0.2, { r: 0.09 });
    times(20, (i) => k.box(0.05, H - 0.24, 0.02, 0xb83426, -w / 2 + 0.13 + i * 0.155, 0.6, -1.105));
    k.soft(w - 0.04, 0.07, 1.76, WHITE, 0, 0.48 + H - 0.01, -0.2, { r: 0.035 });
    k.box(w + 0.004, 0.14, 1.804, WHITE, 0, 1.94, -0.2);
    // 扉・窓・階段
    k.soft(0.68, 1.5, 0.08, 0xe8eef0, 0.75, 0.54, 0.7, { r: 0.05 }).soft(0.3, 0.3, 0.02, 0xffe6a8, 0.75, 1.5, 0.735, { m: 'glow', r: 0.03 }).box(0.04, 0.22, 0.05, IRON, 0.5, 1.14, 0.75);
    for (const x of [-1.05, -0.2]) k.cyl(0.25, 0.05, 0xe8eef0, x, 1.38, 0.69, { rx: PI / 2, seg: 28 }).cyl(0.2, 0.02, 0xffe6a8, x, 1.38, 0.73, { rx: PI / 2, m: 'glow', seg: 28 }).box(0.4, 0.02, 0.02, 0xe8eef0, x, 1.37, 0.745).box(0.02, 0.4, 0.02, 0xe8eef0, x, 1.18, 0.745);
    times(3, (i) => k.box(0.8, 0.04, 0.17, STEEL, 0.75, 0.42 - i * 0.14, 0.78 + i * 0.15, { m: 'metal' }));
    for (const s of [-1, 1]) k.rod([0.75 + s * 0.4, 0.05, 1.16], [0.75 + s * 0.4, 0.5, 0.72], 0.02, IRON).rod([0.75 + s * 0.4, 0.8, 1.14], [0.75 + s * 0.4, 1.3, 0.72], 0.018, 0xf2b83a).rod([0.75 + s * 0.4, 0.06, 1.14], [0.75 + s * 0.4, 0.8, 1.14], 0.018, 0xf2b83a);
    k.art(1.2, 0.13, -0.62, 2.01, 0.706, (g, W, h) => text(g, 'POLAR STATION', W / 2, h * 0.55, h * 0.9, '#1f3a5a', { max: W * 0.96 }), { clear: true });
    // 屋根の上：パラボラ・風速計・つらら
    k.cyl(0.04, 0.24, STEEL, -1.0, 2.4, -0.4, { m: 'metal' }).surf(22, 5, (u, v) => [Math.cos(u * PI * 2) * v * 0.26, v * v * 0.1, Math.sin(u * PI * 2) * v * 0.26], WHITE, -1.0, 2.62, -0.36, { rx: 0.9 }).rod([-1.0, 2.64, -0.36], [-1.0, 2.76, -0.18], 0.01, IRON);
    k.cyl(0.014, 0.42, STEEL, 1.2, 2.4, -0.5, { m: 'metal' });
    times(3, (i) => k.rod([1.2, 2.82, -0.5], [1.2 + Math.cos(i * 2.09) * 0.13, 2.82, -0.5 + Math.sin(i * 2.09) * 0.13], 0.006, STEEL).ball(0.035, 0xe0503c, 1.2 + Math.cos(i * 2.09) * 0.14, 2.82, -0.5 + Math.sin(i * 2.09) * 0.14, { seg: 8 }));
    times(15, (i) => k.cyl(0.02, 0.1 + (i % 4) * 0.05, ICE, -1.45 + i * 0.2, 2.42, 0.69, { rx: PI, top: 0.002, seg: 6 }));
  },
  parkaRack(k, { w }) {
    for (const s of [-1, 1]) k.cyl(0.018, 1.72, STEEL, s * (w / 2 - 0.05), 0.05, 0, { m: 'metal' }).box(0.05, 0.04, 0.54, STEEL, s * (w / 2 - 0.05), 0.02, 0, { m: 'metal' });
    k.rod([-w / 2 + 0.03, 1.72, 0], [w / 2 - 0.03, 1.72, 0], 0.016, STEEL, { m: 'metal' }).box(w - 0.1, 0.02, 0.4, STEEL, 0, 0.16, 0, { m: 'metal' });
    [0xe8602c, 0x2a6ab0, 0xd8303c].forEach((c, i) => k.at((i - 1) * 0.42, 0, 0, { ry: 0.55 }, () => {
      k.ring(0.03, 0.005, IRON, 0, 1.72, 0, { ry: PI / 2, rs: 4 }).rod([-0.2, 1.56, 0], [0, 1.68, 0], 0.01, WOOD).rod([0.2, 1.56, 0], [0, 1.68, 0], 0.01, WOOD);
      times(5, (j) => k.soft(0.44 + j * 0.012, 0.17, 0.2 + j * 0.008, c, 0, 1.4 - j * 0.15, 0, { r: 0.07 }));
      for (const s of [-1, 1]) times(4, (j) => k.ball(0.085, c, s * (0.25 + j * 0.022), 1.46 - j * 0.15, 0.01, { s: [0.85, 1.2, 0.95], seg: 10 }));
      for (const s of [-1, 1]) k.ball(0.06, 0x24282c, s * 0.335, 0.87, 0.02, { seg: 8 });
      // ふちの毛皮のフード
      k.ball(0.13, c, 0, 1.6, -0.04, { s: [1, 1.05, 0.8], seg: 12 });
      times(12, (j) => k.ball(0.036, 0xe8dcc4, Math.cos((j / 12) * PI * 2) * 0.12, 1.6 + Math.sin((j / 12) * PI * 2) * 0.12, 0.06, { seg: 6, rows: 4 }));
      k.box(0.012, 0.72, 0.01, STEEL, 0, 0.8, 0.118).box(0.44, 0.03, 0.012, 0xf4f0c0, 0, 1.12, 0.112);
    }));
    boots(k, -0.4, 0, 0x3a4a5a, { y: 0.18 });
    boots(k, 0.05, 0, 0x8a4a3a, { y: 0.18 });
    k.soft(0.22, 0.1, 0.18, 0xe8dcc4, 0.45, 0.18, 0, { r: 0.04 });
  },
  aurora(k, { w, h }) {
    // 台の上の投影機と、揺れる光の幕（3枚）
    k.box(1, 0.36, 0.6, [0x14202c, 0x24384a], 0, 0, 0.1).soft(0.5, 0.2, 0.36, 0x2a3036, 0, 0.36, 0.1, { r: 0.04 });
    for (const x of [-0.15, 0, 0.15]) k.cyl(0.055, 0.05, STEEL, x, 0.55, 0.08, { rx: -0.35, m: 'metal' }).cyl(0.045, 0.01, 0xa8ffe0, x, 0.6, 0.064, { rx: -0.35, m: 'glow' });
    legs(k, 0.9, 0.5, 0.02, 0.03, IRON);
    const cols = [[0x18c890, 0x1a7ac8], [0x30e0a0, 0x7a3ac8], [0x20b0a0, 0xb03a90]];
    times(3, (n) => k.surf(60, 14, (u, v) => {
      const x = (u - 0.5) * (w - 0.2 - n * 0.4);
      return [x, 0.72 + v * (h - 0.95) + Math.sin(u * 7 + n * 2) * 0.09 + Math.sin(u * 17 + n) * 0.03, -0.1 - n * 0.14 + Math.sin(u * 9 + n * 2.1) * 0.13 + Math.sin(u * 21 + n) * 0.035];
    }, (u, v) => {
      // 下の縁が明るい緑、上へ行くほど紫になって消える
      const a = (v < 0.1 ? v / 0.1 : (1 - v) ** 1.3) * Math.sin(u * PI) ** 0.6 * (0.62 + 0.38 * Math.sin(u * 70 + Math.sin(u * 23) * 3)) * 0.8;
      const [p, q] = cols[n];
      const mix = (s) => Math.round((((p >> s) & 255) * (1 - v) + ((q >> s) & 255) * v) * a);
      return (mix(16) << 16) | (mix(8) << 8) | mix(0);
    }, 0, 0, 0, { m: 'aurora' }));
  },
};
