import { times, rng } from './kit.js';
import { WOOD, DARKWOOD, STEEL, WHITE, SEA, palm, shell, whelk, coral, blade, text } from './parts.js';
import { creamSoda } from './rest.js';

const PI = Math.PI;
const SAND = 0xe8d4a4;
const BAMBOO = [0xb89858, 0xd8bc7a];
/** ハイビスカス */
export function hibiscus(k, s, c, x, y, z, o = {}) {
  k.at(x, y, z, { ...o, s }, () => {
    times(5, (i) => k.surf(4, 4, (u, v) => {
      const a = (i / 5) * PI * 2 + (u - 0.5) * 1.35 * Math.sin((v * 0.75 + 0.25) * PI * 0.75);
      return [Math.cos(a) * v, Math.sin(a) * v, Math.sin(v * PI * 0.8) * 0.22 + (u - 0.5) ** 2 * 0.2];
    }, (u, v) => (v < 0.25 ? 0x8a1a3a : c)));
    k.rod([0, 0, 0], [0, 0.1, 0.75], 0.04, 0xffe08a, { seg: 5 });
  });
}
/** 帆布の寝いす */
function deckChair(k, x, z, ry, c) {
  k.at(x, 0, z, { ry }, () => {
    for (const s of [-1, 1]) k.rod([s * 0.27, 0.0, 0.42], [s * 0.27, 0.88, -0.4], 0.018, WOOD).rod([s * 0.24, 0, -0.38], [s * 0.24, 0.42, 0.46], 0.018, WOOD);
    k.surf(8, 14, (u, v) => [(u - 0.5) * 0.48, 0.88 - v * 0.48 - Math.sin(v * PI) * 0.2, -0.4 + v * 0.85], (u) => (Math.floor(u * 8) % 2 ? WHITE : c));
    k.rod([-0.27, 0.88, -0.4], [0.27, 0.88, -0.4], 0.018, WOOD).rod([-0.27, 0.41, 0.45], [0.27, 0.41, 0.45], 0.018, WOOD);
  });
}

export const TROPIC = {
  clamBench(k) {
    const rim = (u, v) => (v > 0.84 ? 0x2ab0b8 : v > 0.7 ? 0x5a4ab0 : 0xf4ecdc);
    k.rock(0.5, 0xc8b898, 0, 0.1, -0.05, { s: [1.4, 0.36, 0.95], detail: 2 });
    shell(k, 1.75, 1.0, rim, 0, 0.4, -0.45, { ribs: 5, wave: 0.12, deep: 0.3 });
    shell(k, 1.75, 0.92, rim, 0, 0.42, -0.42, { ribs: 5, wave: 0.12, deep: 0.26, rx: -1.15 });
    // 外とう膜の柄のクッション
    k.surf(40, 8, (u, v) => {
      const a = u * PI * 2;
      const r = v * (1 + 0.05 * Math.cos(a * 5));
      return [Math.cos(a) * 0.62 * r, 0.5 - v ** 6 * 0.1, 0.02 + Math.sin(a) * 0.33 * r];
    }, (u, v) => (Math.sin(u * PI * 26) * Math.sin(v * 20) > 0.45 ? 0x7af0d8 : 0x2468b8));
  },
  palmPlanter(k, { h }) {
    k.cyl(0.42, 0.42, [0x9a7448, 0xc49a66], 0, 0, 0, { top: 0.48, seg: 28 }).ring(0.465, 0.02, DARKWOOD, 0, 0.34, 0, { rx: PI / 2 }).ring(0.435, 0.02, DARKWOOD, 0, 0.1, 0, { rx: PI / 2 }).cyl(0.45, 0.02, SAND, 0, 0.41, 0, { seg: 28 });
    palm(k, h, 0, 0, { y: 0.42, lean: 0.18, len: 0.95 });
    hibiscus(k, 0.09, 0xf0406a, 0.24, 0.5, 0.26, { ry: 0.6, rx: -0.4 });
    hibiscus(k, 0.08, 0xffb03a, -0.24, 0.48, 0.28, { ry: -0.6, rx: -0.4 });
    times(6, (i) => blade(k, 0.3, 0.09, 0x4f9a48, Math.cos(i * 1.05) * 0.26, 0.42, Math.sin(i * 1.05) * 0.26, { ry: i * 1.9, lean: 0.4, bend: 1 }));
  },
  beachRug(k, { w, d }) {
    const r = rng(2);
    k.surf(48, 6, (u, v) => {
      const a = u * PI * 2;
      const R = v * (1 + Math.sin(a * 3) * 0.05 + Math.sin(a * 5 + 1) * 0.03);
      return [Math.cos(a) * w * 0.46 * R, 0.035 * (1 - v ** 4) + 0.004, -Math.sin(a) * d * 0.46 * R];
    }, (u, v) => (v > 0.9 ? 0xf4e8c4 : Math.sin(v * 40 + Math.sin(u * 19) * 2) > 0.4 ? 0xe0c890 : SAND));
    // 流木
    k.tube([[-0.75, 0.1, -0.35], [-0.35, 0.13, -0.28], [0.1, 0.1, -0.36], [0.5, 0.16, -0.24]], 0.06, 0xb4a48c, { n: 18, seg: 8 }).tube([[-0.2, 0.12, -0.3], [0.02, 0.24, -0.2], [0.16, 0.32, -0.22]], 0.032, 0xa8977e, { n: 9 }).tube([[-0.5, 0.12, -0.31], [-0.62, 0.24, -0.24]], 0.026, 0xa8977e);
    for (const [x, y, z, a] of [[-0.75, 0.1, -0.35, 1], [0.5, 0.16, -0.24, 1], [0.16, 0.32, -0.22, 0.52]]) k.ball(0.06 * a, 0xc4b69e, x, y, z, { seg: 8 });
    // ヒトデ・貝・ビーチサンダル
    const star = [];
    times(10, (i) => star.push([Math.sin((i * PI) / 5) * (i % 2 ? 0.045 : 0.12), Math.cos((i * PI) / 5) * (i % 2 ? 0.045 : 0.12)]));
    k.slab(star, 0.025, 0xf0825a, -0.42, 0.05, 0.22, { rx: -PI / 2, rz: 0.3 });
    whelk(k, 0.1, 0xd8905a, 0.05, 0.03, 0.4, { rz: 1.2 });
    shell(k, 0.17, 0.12, 0xf6c8c0, 0.24, 0.08, 0.1, { deep: 0.03, ry: 0.6 });
    for (const s of [0, 1]) k.soft(0.09, 0.018, 0.24, 0x3ab0c8, 0.56 + s * 0.12, 0.034, 0.28 + s * 0.03, { r: 0.008, ry: 0.2 }).tube([[0.53 + s * 0.12, 0.05, 0.26], [0.565 + s * 0.12, 0.085, 0.32], [0.6 + s * 0.12, 0.05, 0.25]], 0.007, 0xffd05a);
    times(14, () => k.ball(0.014, r() > 0.5 ? WHITE : 0xd8a88a, (r() - 0.5) * 1.5, 0.036, (r() - 0.3) * 0.7, { seg: 5, rows: 4 }));
  },
  parasol(k, { h }) {
    k.cyl(0.22, 0.07, WHITE, 0, 0, 0, { seg: 24 }).cyl(0.022, h - 0.08, WHITE, 0, 0.06, 0);
    k.surf(48, 6, (u, v) => {
      const a = u * PI * 2;
      const r = v * 1.08 * (1 - 0.05 * Math.sin(((u * 8) % 1) * PI) * v);
      return [Math.cos(a) * r, h - 0.04 - v * v * 0.34, Math.sin(a) * r];
    }, (u) => (Math.floor(u * 7.999) % 2 ? WHITE : 0xff7a5a)).ball(0.035, WHITE, 0, h - 0.035, 0);
    times(8, (i) => k.rod([0, h - 0.35, 0], [Math.cos((i * PI) / 4) * 0.62, h - 0.16, Math.sin((i * PI) / 4) * 0.62], 0.006, STEEL, { seg: 4 }));
    k.cyl(0.26, 0.025, WHITE, 0, 0.52, 0, { seg: 28 });
    creamSoda(k, 0.12, 0.545, 0.1);
    creamSoda(k, -0.12, 0.545, 0.1);
    deckChair(k, -0.62, 0.15, 0.2, 0x3ab0c8);
    deckChair(k, 0.62, 0.15, -0.2, 0xffc04a);
  },
  hammockChair(k) {
    k.ring(0.5, 0.03, BAMBOO, 0, 0.05, 0, { rx: PI / 2, seg: 36 }).tube([[0, 0.05, -0.5], [0, 0.7, -0.6], [0, 1.5, -0.52], [0, 1.95, -0.25], [0, 1.98, 0]], 0.035, 0xc8a868, { n: 26, seg: 9 });
    k.rod([-0.42, 1.55, 0], [0.42, 1.55, 0], 0.02, WOOD);
    for (const s of [-1, 1]) k.rod([0, 1.97, 0], [s * 0.4, 1.55, 0], 0.008, 0xf4efe4).rod([s * 0.4, 1.55, 0], [s * 0.4, 0.72, 0.32], 0.007, 0xf4efe4).rod([s * 0.4, 1.55, 0], [s * 0.38, 1.12, -0.18], 0.007, 0xf4efe4);
    k.surf(14, 18, (u, v) => {
      const a = v * 2.0;
      const x = (u - 0.5) * 0.8;
      return [x, 1.12 - Math.sin(a) * 0.62 + (v > 0.78 ? (v - 0.78) * 0.25 : 0) + x * x * 0.5, -0.18 + v * 0.52 + Math.sin(v * PI) * 0.04];
    }, (u, v) => [0x3ab0c8, WHITE, 0xffb04a, WHITE][Math.floor(v * 18) % 4]);
    k.soft(0.36, 0.34, 0.11, 0xff8a6a, 0, 0.72, -0.02, { r: 0.05, rx: -0.35 });
    times(17, (i) => k.rod([(i - 8) * 0.049, 0.6 + ((i - 8) * 0.05) ** 2 * 0.5, 0.34], [(i - 8) * 0.049, 0.46 + ((i - 8) * 0.05) ** 2 * 0.5, 0.35], 0.006, WHITE, { seg: 4 }));
  },
  surfRack(k, { w }) {
    for (const s of [-1, 1]) k.box(0.07, 1.1, 0.07, WOOD, s * (w / 2 - 0.04), 0, -0.05).box(0.08, 0.05, 0.66, WOOD, s * (w / 2 - 0.04), 0, 0);
    k.box(w, 0.07, 0.05, WOOD, 0, 1, -0.05).box(w, 0.05, 0.3, WOOD, 0, 0.05, 0.1);
    const board = (x, h, c1, c2) => k.surf(20, 24, (u, v) => {
      const a = u * PI * 2;
      const b = 0.23 * Math.sin(Math.min(1, v * 0.93 + 0.07) * PI) ** 0.55;
      return [Math.cos(a) * b, v * h, Math.sin(a) * 0.028 * Math.sin(v * PI) ** 0.4 + (v > 0.8 ? (v - 0.8) ** 2 * 1.6 : 0)];
    }, (u, v) => (Math.abs(Math.cos(u * PI * 2)) < 0.14 ? WHITE : v > 0.62 && v < 0.74 ? c2 : v < 0.24 ? c2 : c1), x, 0.1, 0.13, { rx: -0.08, m: 'gloss' });
    board(-0.5, 2.05, 0xffd05a, 0xff6a5a);
    board(0, 1.9, 0x5ac8d8, 0x1f6fa8);
    // 浮き輪
    const ring = (y, a, b) => times(8, (i) => k.ring(0.21, 0.085, i % 2 ? a : b, 0.51, y, 0.13, { arc: PI / 4 + 0.01, rz: (i * PI) / 4, seg: 5, rs: 12, m: 'gloss' }));
    ring(1.22, 0xff6a7a, WHITE);
    ring(0.48, 0x3ab0c8, 0xffe08a);
    k.cyl(0.02, 0.2, WOOD, 0.51, 1.38, -0.03, { rx: PI / 2 });
  },
  tropicBar(k, { w, h }) {
    // 竹のカウンターと茅ぶき屋根
    times(33, (i) => k.cyl(0.036, 0.98, i % 3 ? BAMBOO : [0xa88848, 0xc8aa68], -w / 2 + 0.36 + i * 0.065, 0, 0.36, { seg: 8 }));
    for (const s of [-1, 1]) times(8, (i) => k.cyl(0.036, 0.98, BAMBOO, s * (w / 2 - 0.36), 0, 0.3 - i * 0.07, { seg: 8 }));
    k.box(w - 0.5, 0.05, 0.5, DARKWOOD, 0, 0.98, 0.32);
    for (const y of [0.2, 0.78]) k.rod([-w / 2 + 0.34, y, 0.4], [w / 2 - 0.34, y, 0.4], 0.018, DARKWOOD);
    for (const s of [-1, 1]) for (const z of [0.36, -0.55]) k.cyl(0.045, 2.1, BAMBOO, s * (w / 2 - 0.36), 0, z, { seg: 10 });
    times(3, (j) => k.surf(80, 2, (u, v) => {
      const a = u * PI * 2;
      const q = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      const e = Math.min(q, 1.22);
      const r = 0.12 + (j + v) * 0.31;
      return [Math.cos(a) * e * r * (w / 2) * 0.93, h - (j + v) * 0.24 - (v === 1 ? (Math.floor(u * 80) % 2) * 0.05 : 0) + (v === 0 ? 0.03 : 0), -0.08 + Math.sin(a) * e * r * 0.8];
    }, (u, v) => (Math.floor(u * 80) % 3 ? (v > 0.6 ? 0xb8944c : 0xd8b870) : 0xc4a25a)));
    k.cyl(0.16, 0.08, DARKWOOD, 0, h - 0.06, -0.08, { top: 0.05 });
    // 奥の棚とびん
    k.box(w - 0.76, 0.9, 0.24, WOOD, 0, 0, -0.55).box(w - 0.76, 0.04, 0.24, DARKWOOD, 0, 1.3, -0.55);
    times(12, (i) => { for (const y of [0.9, 1.34]) k.cyl(0.032, 0.17, [0x3ab0c8, 0xf2b83a, 0xe8604c, 0x52b47a, 0xf4efe4][(i + (y > 1 ? 2 : 0)) % 5], -0.88 + i * 0.16, y, -0.55, { m: 'gloss', seg: 10 }).cyl(0.012, 0.07, WHITE, -0.88 + i * 0.16, y + 0.17, -0.55, { seg: 8 }); });
    // カウンターの上：パイナップル・ココナツ・飲み物
    k.ball(0.09, 0xe0a030, -0.7, 1.15, 0.3, { s: [1, 1.35, 1], seg: 12 });
    times(7, (i) => blade(k, 0.2, 0.05, 0x4f9a48, -0.7, 1.25, 0.3, { ry: i * 0.9, lean: 0.15 + (i % 2) * 0.3, bend: 0.7 }));
    k.ball(0.08, 0x6a4a2a, 0.15, 1.1, 0.36, { seg: 12 }).cyl(0.05, 0.01, WHITE, 0.15, 1.165, 0.36).rod([0.16, 1.16, 0.36], [0.21, 1.32, 0.36], 0.006, 0xff6a7a);
    creamSoda(k, 0.5, 1.03, 0.36);
    creamSoda(k, 0.64, 1.03, 0.32);
    hibiscus(k, 0.1, 0xf0406a, -w / 2 + 0.36, 1.78, 0.42);
    hibiscus(k, 0.1, 0xffb03a, w / 2 - 0.36, 1.78, 0.42);
    k.box(0.9, 0.26, 0.03, DARKWOOD, 0, 0.42, 0.42);
    k.art(0.84, 0.22, 0, 0.55, 0.437, (g, W, H) => text(g, 'TROPICAL BAR', W / 2, H * 0.55, H * 0.6, '#ffe08a', { max: W * 0.94 }), { clear: true });
    for (const x of [-0.75, 0, 0.75]) k.cyl(0.16, 0.06, 0xd8bc7a, x, 0.64, 0.72, { seg: 18 }).cyl(0.03, 0.62, BAMBOO, x, 0.02, 0.72).cyl(0.14, 0.03, DARKWOOD, x, 0, 0.72);
  },
  seaglassLamp(k, { h }) {
    // 流木の輪からシーグラスが連なる
    const cols = [0x7fe0d0, 0xa8ecf4, 0xc8f4d8, 0x5ab8d8, 0xe8fbff];
    const y0 = h - 0.65;
    k.ring(0.42, 0.028, 0xb4a48c, 0, y0, 0, { rx: PI / 2, seg: 30 }).ring(0.22, 0.02, 0xb4a48c, 0, y0 - 0.02, 0, { rx: PI / 2, seg: 22 });
    times(3, (i) => k.rod([Math.cos(i * 2.09) * 0.42, y0, Math.sin(i * 2.09) * 0.42], [0, h - 0.1, 0], 0.006, 0xf4efe4, { seg: 4 }));
    k.cyl(0.08, 0.05, WHITE, 0, h - 0.05, 0).rod([0, y0 - 0.12, 0], [0, h - 0.04, 0], 0.006, 0x3a4046).ball(0.075, 0xfff0c0, 0, y0 - 0.16, 0, { m: 'glow' });
    const r = rng(7);
    for (const [R, n, len] of [[0.42, 22, 6], [0.22, 11, 8]]) times(n, (i) => {
      const a = (i / n) * PI * 2;
      const m = len - (i % 3);
      k.rod([Math.cos(a) * R, y0, Math.sin(a) * R], [Math.cos(a) * R, y0 - m * 0.095, Math.sin(a) * R], 0.0025, 0xf4efe4, { seg: 3 });
      times(m, (j) => k.ball(0.034, cols[Math.floor(r() * 5)], Math.cos(a) * R, y0 - 0.06 - j * 0.095, Math.sin(a) * R, { s: [0.9, 1.15, 0.45], ry: r() * 3, seg: 7, rows: 5, m: 'glow' }));
    });
  },
  coralTable(k) {
    k.cyl(0.26, 0.03, 0xf4ecdc, 0, 0.5, 0, { seg: 28 }).cyl(0.2, 0.03, 0xf4ecdc, 0, 0, 0, { seg: 24 });
    times(3, (i) => k.tube([[Math.cos(i * 2.09) * 0.16, 0.02, Math.sin(i * 2.09) * 0.16], [Math.cos(i * 2.09 + 0.6) * 0.05, 0.26, Math.sin(i * 2.09 + 0.6) * 0.05], [Math.cos(i * 2.09 + 1.2) * 0.17, 0.5, Math.sin(i * 2.09 + 1.2) * 0.17]], 0.018, 0xf0927a, { n: 12 }));
    k.cyl(0.07, 0.03, WHITE, 0, 0.53, 0);
    coral(k, 0.62, [0xff9a8a, 0xffd0b8], 0, 0.55, 0, { seed: 5, r: 0.025, m: 'glow', depth: 3 });
    shell(k, 0.13, 0.09, SEA, 0.15, 0.56, 0.1, { deep: 0.02 });
  },
};
