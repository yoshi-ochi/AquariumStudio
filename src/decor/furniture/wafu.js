import { times, rng } from './kit.js';
import { WOOD, DARKWOOD, WHITE, legs, lantern, blade } from './parts.js';

const PI = Math.PI;
const BAMBOO = [0x7a9a4a, 0x9ab45a];
const RED = 0xc4242c;

/** 金魚（頭は +x） */
function goldfish(k, s, c, x, y, z, ry) {
  k.at(x, y, z, { ry, s }, () => {
    k.ball(0.5, c, 0, 0, 0, { s: [1.2, 0.72, 0.62], seg: 12, m: 'gloss' });
    for (const a of [-0.5, 0, 0.5]) k.surf(4, 4, (u, v) => [-0.45 - v * 0.75, (u - 0.5) * (0.15 + v * 0.5), a * v + Math.sin(u * 6) * 0.05], (u, v) => (v > 0.6 ? 0xfff0e0 : c));
    k.slab([[-0.3, 0], [0.2, 0], [-0.15, 0.32]], 0.04, c, 0, 0.3, 0);
    for (const q of [-1, 1]) k.ball(0.07, 0x15181c, 0.42, 0.08, q * 0.2, { seg: 6 });
  });
}
/** 開いた和傘。o で傾ける */
function umbrella(k, R, c, x, y, z, o) {
  k.at(x, y, z, o, () => {
    k.surf(72, 6, (u, v) => {
      const a = u * PI * 2;
      return [Math.cos(a) * v * R, -v * R * 0.36 - v * v * R * 0.06, Math.sin(a) * v * R];
    }, (u, v) => (v > 0.5 && v < 0.7 ? 0xf8f0e0 : v < 0.12 || v > 0.94 ? 0x2a1814 : c));
    times(24, (i) => k.rod([0, -0.012, 0], [Math.cos((i * PI) / 12) * R * 0.98, -R * 0.425, Math.sin((i * PI) / 12) * R * 0.98], 0.0035, 0xc8a868, { seg: 3 }));
    times(12, (i) => k.rod([0, -R * 0.62, 0], [Math.cos((i * PI) / 6) * R * 0.55, -R * 0.235, Math.sin((i * PI) / 6) * R * 0.55], 0.003, 0xc8a868, { seg: 3 }));
    k.rod([0, -R * 1.25, 0], [0, 0.05, 0], 0.011, DARKWOOD).cyl(0.03, 0.05, 0x2a1814, 0, -0.01, 0, { top: 0.018 });
  });
}

export const WAFU = {
  endai(k, { w, d }) {
    k.box(w, 0.04, d, WOOD, 0, 0.38, 0);
    legs(k, w - 0.16, d - 0.1, 0.38, 0.03, DARKWOOD);
    for (const z of [-1, 1]) k.box(w - 0.2, 0.05, 0.03, DARKWOOD, 0, 0.3, z * (d / 2 - 0.08));
    // 毛氈は左右に木を残し、前後へ垂れる
    k.box(w - 0.3, 0.012, d + 0, RED, 0, 0.42, 0);
    for (const z of [-1, 1]) k.box(w - 0.3, 0.2, 0.01, RED, 0, 0.23, z * (d / 2 - 0.005));
    // 団子と湯のみ
    k.box(0.34, 0.02, 0.24, DARKWOOD, 0.3, 0.432, 0.05).lathe([[0.001, 0], [0.05, 0], [0.09, 0.014], [0.001, 0.01]], WHITE, 0.24, 0.452, 0.05);
    for (const z of [0.025, 0.075]) (k.rod([0.14, 0.478, z], [0.36, 0.478, z], 0.003, WOOD), [0xf4a8b8, WHITE, 0x9ac07a].forEach((c, i) => k.ball(0.021, c, 0.2 + i * 0.04, 0.48, z, { seg: 8 })));
    k.cyl(0.03, 0.065, 0x5a7a6a, 0.41, 0.452, 0.05).cyl(0.026, 0.002, 0x9ab04a, 0.41, 0.516, 0.05);
  },
  tatamiBench(k, { w, h, d }) {
    k.box(w, 0.09, d, DARKWOOD, 0, h - 0.13, 0).box(w - 0.08, 0.05, d - 0.08, 0xc8c08a, 0, h - 0.05, 0);
    for (const x of [-0.5, 0, 0.5]) k.box(0.03, 0.004, d - 0.08, 0x2a3a2a, x * (w - 0.14), h, 0);
    times(30, (i) => k.box(0.003, 0.002, d - 0.09, 0xb0a874, -w / 2 + 0.08 + i * ((w - 0.16) / 29), h, 0));
    for (const s of [-1, 1]) k.box(0.07, h - 0.13, d - 0.08, DARKWOOD, s * (w / 2 - 0.16), 0, 0);
    k.soft(0.42, 0.06, 0.42, 0x3a4a7a, -0.36, h, 0, { r: 0.028 }).soft(0.42, 0.06, 0.42, 0x8a3a44, 0.36, h, 0, { r: 0.028 });
  },
  wagasa(k, { h }) {
    // 高さと傾きを変えた3本
    for (const [x, y, z, R, c, rx, rz] of [[-0.66, 2.72, 0.02, 0.52, 0xc4302c, 0.35, 0.22], [0.1, 3.12, -0.08, 0.5, 0x2a4a8a, 0.3, -0.12], [0.68, 2.7, 0.06, 0.5, 0xd8902c, 0.4, -0.25]]) {
      umbrella(k, R, c, x, y, z, { rx, rz });
      k.rod([x, y, z], [x, h, z], 0.005, DARKWOOD, { seg: 4 }).ball(0.045, 0xffe2a0, x, y - 0.2, z, { m: 'glow', seg: 8 });
    }
    k.rod([-1.1, h - 0.03, 0], [1.1, h - 0.03, 0], 0.02, DARKWOOD);
  },
  chochinArch(k, { w, h }) {
    for (const s of [-1, 1]) {
      k.box(0.12, h - 0.16, 0.12, RED, s * (w / 2 - 0.26), 0, 0).box(0.24, 0.22, 0.24, 0x24282c, s * (w / 2 - 0.26), 0, 0);
      for (const y of [1.55, 1.1]) lantern(k, 0.14, s * (w / 2 - 0.26), y, 0.22, 0xfff0d0);
    }
    k.surf(20, 1, (u, v) => [(u - 0.5) * w, h - 0.16 + (u - 0.5) ** 2 * 0.36 + v * 0.02, 0.1], RED);
    k.slab([[-w / 2, 0.16], [-w / 4, 0.04], [0, 0], [w / 4, 0.04], [w / 2, 0.16], [w / 2, 0.26], [w / 4, 0.13], [0, 0.1], [-w / 4, 0.13], [-w / 2, 0.26]], 0.2, 0x24282c, 0, h - 0.28, 0);
    k.box(w - 0.4, 0.09, 0.09, RED, 0, 2.18, 0);
    times(7, (i) => lantern(k, 0.13, (i - 3) * 0.31, 1.98, 0, i % 2 ? 0xfff0d0 : 0xff5a3c));
    times(6, (i) => lantern(k, 0.1, (i - 2.5) * 0.31, 2.37, 0, i % 2 ? 0xff5a3c : 0xfff0d0));
  },
  andon(k, { w, h, d }) {
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.025, h, 0.025, DARKWOOD, x * (w / 2 - 0.02), 0, z * (d / 2 - 0.02));
    k.box(w - 0.07, h - 0.24, d - 0.07, [0xffe0a0, 0xfff2d0], 0, 0.16, 0, { m: 'glow' });
    for (const y of [0.13, h - 0.09]) k.box(w, 0.03, d, DARKWOOD, 0, y, 0);
    for (const z of [-1, 1]) for (const a of [0, PI / 2]) k.at(0, 0, 0, { ry: a }, () => {
      times(2, (i) => k.box(0.008, h - 0.24, 0.006, DARKWOOD, (i - 0.5) * 0.12, 0.16, z * (w / 2 - 0.032)));
      times(4, (i) => k.box(w - 0.05, 0.008, 0.006, DARKWOOD, 0, 0.28 + i * 0.13, z * (w / 2 - 0.032)));
    });
  },
  takeToro(k) {
    // 斜めに切った竹。切り口と窓が光る
    for (const [x, z, h, r] of [[-0.27, -0.04, 1, 0.085], [-0.04, -0.12, 0.8, 0.08], [0.13, 0.08, 0.56, 0.085], [0.32, -0.04, 0.7, 0.075], [-0.14, 0.14, 0.4, 0.075]]) {
      k.surf(20, 5, (u, v) => {
        const a = u * PI * 2;
        return [Math.cos(a) * r, v * (h - r - Math.sin(a) * r * 1.6), -Math.sin(a) * r];
      }, (u, v) => (v < 0.5 ? BAMBOO[0] : BAMBOO[1]), x, 0, z);
      k.surf(20, 1, (u, v) => {
        const a = u * PI * 2;
        return [Math.cos(a) * r * 0.9 * v, h - r - 0.012 - Math.sin(a) * r * 1.6 * v, -Math.sin(a) * r * 0.9 * v];
      }, (u, v) => (v > 0.8 ? 0xffd890 : 0xfff2c0), x, 0, z, { m: 'glow' });
      times(Math.round(h / 0.24), (i) => k.ring(r * 1.01, 0.007, 0x5a7a34, x, 0.14 + i * 0.24, z, { rx: PI / 2, rs: 5, seg: 18 }));
      times(3, (i) => k.cyl(0.012, 0.006, 0xffe8a8, x + Math.sin((i - 1) * 0.5) * r, h * 0.45 + (i % 2) * 0.06, z + Math.cos((i - 1) * 0.5) * r, { rx: PI / 2, ry: (i - 1) * 0.5, m: 'glow', seg: 8 }));
    }
    const r = rng(3);
    times(26, () => k.ball(0.035, [0x8a8c88, 0xa4a6a0][r() > 0.5 ? 1 : 0], (r() - 0.5) * 0.78, 0.015, (r() - 0.5) * 0.44, { s: [1.2, 0.6, 1], seg: 6, rows: 4 }));
  },
  shishiodoshi(k, { w, d }) {
    // 白砂の枯山水マット
    const [cx, cz] = [0.45, 0.12];
    k.box(w, 0.07, d, DARKWOOD, 0, 0, 0);
    k.surf(110, 60, (u, v) => {
      const [x, z] = [(u - 0.5) * (w - 0.1), (0.5 - v) * (d - 0.1)];
      const q = Math.hypot((x - cx) / 1.1, z - cz);
      const s = q < 0.52 ? Math.sin(q * 75) : Math.sin((z + Math.sin(x * 2.2) * 0.08) * 75);
      return [x, 0.082 + s * 0.006, z];
    }, 0xeae6da);
    for (const [x, z, r, s] of [[cx, cz, 0.24, 1], [cx + 0.24, cz + 0.12, 0.13, 6], [-0.25, 0.5, 0.11, 9]]) k.rock(r, [0x5a5e5a, 0x8a8e88], x, 0.09, z, { s: [1.15, s === 1 ? 1.25 : 0.8, 0.9], seed: s, detail: 2 });
    k.cyl(0.4, 0.02, 0x6a8a3e, cx, 0.075, cz, { seg: 22, top: 0.34 });
    // 手水鉢と鹿威し
    k.lathe([[0.001, 0], [0.22, 0], [0.26, 0.14], [0.25, 0.3], [0.17, 0.3], [0.14, 0.2], [0.001, 0.2]], 0x8a8c86, -0.68, 0.07, -0.3, { m: 'rock', seg: 14 }).cyl(0.165, 0.008, 0x6ab8d0, -0.68, 0.34, -0.3, { m: 'gloss' });
    for (const s of [-1, 1]) k.cyl(0.018, 0.5, BAMBOO, -0.22, 0.07, -0.3 + s * 0.075, { seg: 8 });
    k.rod([-0.22, 0.5, -0.4], [-0.22, 0.5, -0.2], 0.01, DARKWOOD).rod([0.1, 0.42, -0.3], [-0.52, 0.56, -0.3], 0.042, BAMBOO, { seg: 12 }).ring(0.043, 0.006, 0x5a7a34, -0.05, 0.454, -0.3, { ry: PI / 2 });
    k.rock(0.09, 0x6a6e6a, 0.1, 0.12, -0.3, { s: [1, 1.4, 1] });
    k.cyl(0.035, 0.78, BAMBOO, -0.95, 0.07, -0.45, { seg: 10 }).rod([-0.95, 0.78, -0.45], [-0.62, 0.68, -0.33], 0.024, BAMBOO, { seg: 10 }).rod([-0.62, 0.67, -0.33], [-0.61, 0.41, -0.32], 0.007, 0xbfeaf8, { m: 'glass' });
    times(9, (i) => blade(k, 0.3, 0.028, 0x5a8a3a, -0.95 + Math.cos(i * 2) * 0.06, 0.07, -0.58 + Math.sin(i * 2) * 0.05, { ry: i * 0.7, lean: 0.15, bend: 0.9 }));
  },
  suirenbachi(k) {
    // 信楽焼：灰色がかった茶に緑の釉が流れる
    k.surf(48, 14, (u, v) => {
      const a = u * PI * 2;
      const p = [[0, 0.24], [0.12, 0.28], [0.55, 0.39], [0.85, 0.4], [0.93, 0.42], [1, 0.4]];
      const i = Math.max(1, p.findIndex(([q]) => q >= v));
      const f = (v - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
      const r = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f;
      return [Math.cos(a) * r, v * 0.46, -Math.sin(a) * r];
    }, (u, v) => (v > 0.72 + Math.sin(u * 44) * 0.09 + Math.sin(u * 19) * 0.08 ? 0x5a7a5a : Math.sin(u * 60 + v * 30) > 0.7 ? 0x9a6a48 : 0xb07a54), 0, 0, 0, { m: 'gloss' });
    k.cyl(0.24, 0.01, 0x7a5238, 0, 0, 0).cyl(0.385, 0.01, 0x24505a, 0, 0.39, 0, { m: 'gloss', seg: 32 });
    for (const [x, z, r, a] of [[-0.18, 0.1, 0.12, 0.5], [0.12, 0.19, 0.1, 2], [0.2, -0.1, 0.13, 4], [-0.1, -0.2, 0.1, 5.4]]) k.surf(18, 3, (u, v) => [Math.cos(a + u * 5.8) * r * v, 0.408 + v * v * 0.008, -Math.sin(a + u * 5.8) * r * v], (u, v) => (v > 0.9 ? 0x7a5a4a : 0x4a8a44), x, 0, z);
    k.at(0, 0.42, 0, {}, () => {
      for (const [n, len, tilt, c] of [[9, 0.13, 1.05, 0xf8b8d0], [8, 0.12, 0.7, 0xfcd0e0], [6, 0.1, 0.35, 0xffe4ee]]) times(n, (i) => blade(k, len, 0.05, c, 0, 0, 0, { ry: (i / n) * PI * 2 + tilt, lean: tilt, bend: -0.5 }));
      k.ball(0.022, 0xffc83a, 0, 0.03, 0, { seg: 8 });
    });
    goldfish(k, 0.09, 0xf05a2a, -0.02, 0.405, 0.24, 0.3);
    goldfish(k, 0.075, 0xf8f0e4, 0.26, 0.405, 0.08, 1.9);
    times(5, (i) => k.rod([-0.3 + i * 0.02, 0.38, -0.14 + i * 0.02], [-0.32 + i * 0.035, 0.6 + (i % 3) * 0.02, -0.16 + i * 0.02], 0.006, 0x5a8a3a, { seg: 5 }));
  },
  kioke(k) {
    times(28, (i) => {
      const a = (i / 28) * PI * 2;
      k.box(0.088, 0.36, 0.025, i % 3 ? 0xd0a070 : 0xc08e5c, Math.sin(a) * 0.365, 0, Math.cos(a) * 0.365, { ry: a });
    });
    k.cyl(0.36, 0.03, WOOD, 0, 0.02, 0, { seg: 28 }).cyl(0.355, 0.01, 0x7accdc, 0, 0.28, 0, { m: 'gloss', seg: 28 });
    for (const y of [0.09, 0.27]) k.ring(0.382, 0.012, 0xb8843a, 0, y, 0, { rx: PI / 2, seg: 36, m: 'metal' });
    [[0.1, 0.12, 0.4, 0xf0502a], [-0.16, 0.05, 2.4, 0xf0502a], [0.02, -0.17, 4.2, 0xf8f0e4], [-0.08, 0.22, 5.4, 0x2a2a30], [0.2, -0.08, 1.4, 0xf07a2a]].forEach(([x, z, a, c]) => goldfish(k, 0.075, c, x, 0.292, z, a));
    // 縁に掛けたポイ
    k.ring(0.075, 0.008, 0x4aa8d4, 0.28, 0.395, 0.18, { rx: PI / 2 - 0.25, ry: 0.4 }).cyl(0.07, 0.002, WHITE, 0.28, 0.395, 0.18, { rx: -0.25, ry: 0.4 }).rod([0.31, 0.41, 0.25], [0.35, 0.438, 0.36], 0.008, 0x4aa8d4);
  },
};
