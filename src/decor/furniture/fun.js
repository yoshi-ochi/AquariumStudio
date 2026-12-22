import { t } from '../../i18n/i18n.js';
import { times, rng } from './kit.js';
import { WOOD, DARKWOOD, STEEL, IRON, WHITE, NAVY, SEA, plush, shell, text, fish, ground, disc } from './parts.js';

const PI = Math.PI;
const RICE = 0xfbf8ee;
/** にぎり寿司。kind：tuna / salmon / shrimp / egg / ikura */
function nigiri(k, kind, s, x, y, z, o = {}) {
  const small = s < 0.3; // 小さく並べる物は面を減らす
  k.at(x, y, z, { ...o, s }, () => {
    if (kind !== 'ikura') k.soft(0.9, 0.36, 0.46, RICE, 0, 0, 0, { r: 0.16 });
    const rand = rng(5);
    if (!small && kind !== 'ikura') times(46, () => {
      const a = rand() * PI * 2;
      k.ball(0.036, RICE, Math.cos(a) * 0.43 * (0.8 + rand() * 0.2), 0.05 + rand() * 0.22, Math.sin(a) * 0.22, { s: [1.5, 0.8, 0.8], ry: rand() * 3, seg: 6, rows: 4 });
    });
    if (kind === 'ikura') {
      k.surf(small ? 14 : 30, 1, (u, v) => [Math.cos(u * PI * 2) * 0.48, v * 0.5, Math.sin(u * PI * 2) * 0.27], 0x18241c);
      times(small ? 14 : 38, (i, n) => k.ball(small ? 0.09 : 0.062, 0xff6a24, Math.cos(i * 2.4) * 0.38 * Math.sqrt(i / n), 0.46 + (i % 3) * 0.02, Math.sin(i * 2.4) * 0.19 * Math.sqrt(i / n), { m: 'gloss', seg: small ? 5 : 8, rows: small ? 4 : 6 }));
      return;
    }
    if (kind === 'egg') return void k.soft(1.05, 0.2, 0.5, 0xf8cc4a, 0, 0.33, 0, { r: 0.04 }).box(0.14, 0.56, 0.52, 0x18241c, 0, 0, 0);
    // しなったネタ（筋の色を替える）
    const N = small ? 16 : 48;
    const [c, line] = { tuna: [0xc8283a, 0xd84a56], salmon: [0xff8a4a, 0xffc8a0], shrimp: [0xffe4d4, 0xf0683c] }[kind];
    const top = (lift) => (u, v) => {
      const a = (u - 0.5) * 1.16;
      const b = (v - 0.5) * 0.6;
      return [a, lift + 0.5 - a * a * 0.42 - b * b * 1.1, b * (kind === 'shrimp' ? 1 - u * 0.25 : 1)];
    };
    const col = (u, v) => (Math.sin((u * 1.6 + v * 0.35) * 26) > 0.72 ? line : c);
    k.surf(N, 6, top(0), col, 0, 0, 0, { m: 'gloss' }).surf(N, 6, top(-0.09), c);
    k.surf(N, 1, (u, v) => top(-0.09 * v)(u, 1), c).surf(N, 1, (u, v) => top(-0.09 * v)(u, 0), c);
    k.surf(1, 6, (u, v) => top(-0.09 * u)(0, v), c).surf(1, 6, (u, v) => top(-0.09 * u)(1, v), c);
    if (kind === 'shrimp') for (const s of [-1, 1]) k.ball(0.11, 0xe8502c, 0.64, 0.33, s * 0.07, { s: [1.3, 0.25, 0.6], ry: -s * 0.4, seg: 8 });
  });
}
const plateOf = (k, r, x, y, z, c) => k.lathe([[0.001, 0], [r * 0.55, 0], [r, r * 0.16], [r * 0.98, r * 0.2], [r * 0.5, r * 0.06], [0.001, r * 0.06]], c, x, y, z, { seg: 24 });

/** 赤い機械の箱に透明なカプセルの窓 */
function capsuleMachine(k, x, y, c, seed) {
  k.soft(0.42, 0.66, 0.4, c, x, y, 0, { r: 0.03 }).box(0.36, 0.3, 0.02, 0x20262c, x, y + 0.32, 0.195).box(0.34, 0.28, 0.01, 0xe2f4fc, x, y + 0.33, 0.212, { m: 'glass' });
  const rand = rng(seed);
  times(13, (i) => k.ball(0.042, [0xff6a7a, 0xffd05a, 0x5ac8f0, 0x8ad87a, 0xc89af0][Math.floor(rand() * 5)], x - 0.13 + (i % 4) * 0.086 + rand() * 0.01, y + 0.37 + Math.floor(i / 4) * 0.066, 0.2, { s: [1, 1, 0.4], seg: 8, m: 'gloss' }));
  k.cyl(0.065, 0.03, WHITE, x - 0.07, y + 0.19, 0.2, { rx: PI / 2 }).box(0.11, 0.028, 0.03, 0x8a9298, x - 0.07, y + 0.176, 0.225).box(0.12, 0.11, 0.02, 0x20262c, x + 0.1, y + 0.05, 0.195);
}

export const FUN = {
  sushi(k) {
    // 寿司下駄に4貫
    k.soft(2.1, 0.08, 1.2, WOOD, 0, 0.16, 0, { r: 0.02 });
    for (const x of [-0.7, 0.7]) k.box(0.12, 0.16, 1.14, DARKWOOD, x, 0, 0);
    nigiri(k, 'tuna', 0.86, -0.52, 0.24, -0.27, { ry: 0.25 });
    nigiri(k, 'salmon', 0.86, 0.5, 0.24, -0.27, { ry: 0.25 });
    nigiri(k, 'shrimp', 0.8, -0.5, 0.24, 0.28, { ry: 0.25 });
    nigiri(k, 'ikura', 0.72, 0.36, 0.24, 0.28, { ry: 0.25 });
    k.ball(0.12, 0x8ac05a, 0.86, 0.28, 0.36, { s: [1, 0.7, 1] });
    times(4, (i) => k.surf(8, 2, (u, v) => [Math.cos(u * 5) * (0.06 + v * 0.07), v * 0.06 + i * 0.012, Math.sin(u * 5) * (0.06 + v * 0.07)], 0xffc4c0, 0.88, 0.24, 0.06 + i * 0.03));
  },
  sushiLane(k) {
    // 長円のレーン。まわりにカウンター
    const oval = (a, b, n = 40) => [...Array(n)].map((_, i) => {
      const q = (i / n) * PI * 2;
      const c = Math.cos(q);
      return [Math.sign(c) * (b - a) + (c * a), Math.sin(q) * a];
    });
    const lay = (pts, h, c, y, o) => k.slab(pts, h, c, 0, y + h / 2, 0, { rx: -PI / 2, ...o });
    lay(oval(0.86, 1.46), 0.74, [NAVY, NAVY], 0);
    lay(oval(0.9, 1.5), 0.05, WOOD, 0.74);
    lay(oval(0.6, 1.2), 0.18, 0xf4efe4, 0.79);
    lay(oval(0.58, 1.18), 0.012, 0x2a3036, 0.97);
    lay(oval(0.26, 0.86), 0.05, WOOD, 0.98);
    const kinds = ['tuna', 'egg', 'salmon', 'ikura', 'shrimp'];
    const cols = [0xe8604c, 0x4aa8d4, 0xf2c84a, 0x6ac07a, WHITE];
    times(10, (i) => {
      const q = (i / 10) * PI * 2 + 0.2;
      const c = Math.cos(q);
      const x = Math.sign(c) * 0.6 + c * 0.42;
      const z = Math.sin(q) * 0.42;
      plateOf(k, 0.12, x, 0.985, z, cols[i % 5]);
      for (const s of [-1, 1]) nigiri(k, kinds[i % 5], 0.13, x + s * 0.03, 1, z, { ry: PI / 2 });
    });
    // 真ん中の旗と提灯色の看板
    k.cyl(0.02, 0.36, DARKWOOD, 0, 1.03, 0).soft(0.7, 0.24, 0.05, 0xd8402c, 0, 1.15, 0, { r: 0.02 });
    for (const back of [0, 1]) k.art(0.66, 0.2, 0, 1.27, back ? -0.027 : 0.027, (g, W, H) => text(g, t('まわる水族寿司'), W / 2, H * 0.54, H * 0.62, '#ffffff', { max: W * 0.92 }), { clear: true, ry: back ? PI : 0 });
    for (const x of [-0.5, 0.5]) k.cyl(0.05, 0.1, 0x3a5a3a, x, 1.03, 0).cyl(0.035, 0.09, 0x20262c, x + 0.13, 1.03, 0, { top: 0.02 });
  },
  kaisendon(k) {
    // どんぶり型のテーブル。具は天板の下に見える大きな飾り
    k.lathe([[0.001, 0], [0.34, 0], [0.34, 0.08], [0.5, 0.2], [0.66, 0.5], [0.69, 0.72], [0.65, 0.72], [0.6, 0.6], [0.001, 0.6]], [0x1f3f7a, 0x3a6ab0], 0, 0, 0, { seg: 36, m: 'gloss' });
    k.ring(0.672, 0.02, 0xe8b84a, 0, 0.66, 0, { rx: PI / 2, seg: 40, m: 'metal' }).cyl(0.62, 0.1, RICE, 0, 0.58, 0, { seg: 30 });
    const put = (c, line, a, r) => times(3, (i) => k.surf(16, 4, (u, v) => [(u - 0.5) * 0.3, 0.05 - (u - 0.5) ** 2 * 0.4, (v - 0.5) * 0.2], (u, v) => (Math.sin((u + v * 0.2) * 34) > 0.7 ? line : c), Math.cos(a + i * 0.3) * r, 0.7 + i * 0.018, Math.sin(a + i * 0.3) * r, { ry: -a - i * 0.3, rz: 0.2 }));
    put(0xc8283a, 0xdc5a62, 0.2, 0.38);
    put(0xff8a4a, 0xffd0a8, 1.7, 0.38);
    put(0xfff4ec, 0xffc8c0, 3.1, 0.38);
    times(40, (i) => k.ball(0.034, 0xff6a24, Math.cos(4.7) * 0.36 + Math.cos(i * 2.4) * 0.15 * Math.sqrt(i / 40), 0.71 + (i % 3) * 0.014, Math.sin(4.7) * 0.36 + Math.sin(i * 2.4) * 0.15 * Math.sqrt(i / 40), { m: 'gloss', seg: 7, rows: 5 }));
    k.tube([[-0.1, 0.74, 0.05], [0, 0.84, 0], [0.12, 0.78, -0.02], [0.18, 0.72, 0.06]], 0.045, 0xf6a080, { n: 14 }).ball(0.06, 0x8ac05a, 0.02, 0.75, 0.2, { s: [1, 0.6, 1] });
    for (const s of [-1, 1]) k.surf(6, 5, (u, v) => [(u - 0.5) * 0.24 * Math.sin((v * 0.9 + 0.1) * PI) ** 0.7, v * 0.26, Math.sin(u * PI) * 0.03], 0x4f9a48, s * 0.1 - 0.1, 0.72, -0.22, { rz: s * 0.25 });
    // 丸いガラスの天板と湯のみ
    k.cyl(0.7, 0.02, 0xd4f1ff, 0, 0.99, 0, { m: 'glass', seg: 40 }).ring(0.69, 0.012, STEEL, 0, 1, 0, { rx: PI / 2, seg: 44, m: 'metal' });
    times(3, (i) => k.cyl(0.014, 0.28, STEEL, Math.cos(i * 2.1 + 0.9) * 0.655, 0.71, Math.sin(i * 2.1 + 0.9) * 0.655, { m: 'metal' }));
    k.cyl(0.035, 0.08, 0x6a7a5a, 0.4, 1.01, 0.25);
  },
  plushWagon(k, { w, d }) {
    k.box(w - 0.1, 0.5, d - 0.25, WOOD, 0, 0.3, 0);
    times(8, (i) => k.box(0.012, 0.44, 0.01, DARKWOOD, -w / 2 + 0.15 + i * ((w - 0.3) / 7), 0.33, d / 2 - 0.122));
    k.box(w - 0.06, 0.06, d - 0.2, DARKWOOD, 0, 0.8, 0);
    for (const sx of [-1, 1]) for (const z of [-1, 1]) k.at(sx * (w / 2 - 0.3), 0.2, z * (d / 2 - 0.09), {}, () => {
      k.ring(0.18, 0.02, 0xf4efe4, 0, 0, 0, { seg: 26 }).cyl(0.03, 0.05, DARKWOOD, 0, 0, -0.025, { rx: PI / 2 });
      times(4, (i) => k.rod([Math.cos((i * PI) / 4) * -0.17, Math.sin((i * PI) / 4) * -0.17, 0], [Math.cos((i * PI) / 4) * 0.17, Math.sin((i * PI) / 4) * 0.17, 0], 0.01, 0xf4efe4));
    });
    for (const sx of [-1, 1]) for (const z of [-1, 1]) k.cyl(0.02, 1.1, 0xf4efe4, sx * (w / 2 - 0.07), 0.85, z * (d / 2 - 0.14));
    // しま模様の屋根
    times(8, (i) => {
      const x0 = i / 8;
      k.surf(1, 6, (u, v) => [(x0 + u / 8 - 0.5) * w, 2.14 - Math.abs(v - 0.5) * 0.44, (v - 0.5) * d], i % 2 ? WHITE : 0x4aa8d4);
      for (const s of [-1, 1]) k.cyl(w / 16, 0.012, i % 2 ? WHITE : 0x4aa8d4, (x0 + 1 / 16 - 0.5) * w, 1.925, s * (d / 2 - 0.006), { rx: s * PI / 2, seg: 12 });
    });
    // ぬいぐるみの山
    const kinds = ['shark', 'seal', 'penguin', 'whale'];
    times(5, (i) => plush(k, kinds[i % 4], 0.26, -0.56 + i * 0.28, 0.86, 0.17, { ry: (i - 2) * 0.12 }));
    times(4, (i) => plush(k, kinds[(i + 2) % 4], 0.27, -0.43 + i * 0.29, 0.93, -0.12, { ry: (i - 1.5) * -0.2 }));
    times(3, (i) => plush(k, kinds[(i + 1) % 4], 0.25, -0.3 + i * 0.3, 1.12, -0.02, { ry: (i - 1) * 0.3 }));
    plush(k, 'seal', 0.24, 0, 1.29, -0.04);
  },
  gachaRow(k, { w }) {
    k.box(w - 0.04, 0.08, 0.44, IRON, 0, 0, 0);
    const cols = [0xe8485a, 0x3a94d4, 0xf2b83a, 0x52b47a];
    times(4, (i) => times(2, (j) => capsuleMachine(k, (i - 1.5) * 0.435, 0.08 + j * 0.67, cols[(i + j * 2) % 4], i * 3 + j + 1)));
  },
  stampDesk(k, { w, d }) {
    k.box(w, 0.04, d, WOOD, 0, 0.78, 0).box(w - 0.12, 0.78, d - 0.14, 0xf4efe4, 0, 0, -0.02).box(w - 0.1, 0.08, d - 0.12, SEA, 0, 0, -0.02);
    k.box(w - 0.06, 0.62, 0.03, NAVY, 0, 0.88, -d / 2 + 0.03);
    k.art(w - 0.1, 0.58, 0, 1.19, -d / 2 + 0.047, (g, W, H) => {
      ground(g, W, H, '#fff8e8');
      text(g, t('記念スタンプ'), W / 2, H * 0.14, H * 0.15, '#c0392b', { max: W * 0.9 });
      disc(g, W / 2, H * 0.6, H * 0.3, null, ['#c0392b', H * 0.022]);
      disc(g, W / 2, H * 0.6, H * 0.255, null, ['#c0392b', H * 0.01]);
      fish(g, W / 2, H * 0.6, H * 0.38, '#c0392b', { eye: '#fff8e8' });
    });
    k.cyl(0.05, 0.03, DARKWOOD, -0.2, 0.82, 0.06).cyl(0.018, 0.07, DARKWOOD, -0.2, 0.85, 0.06).ball(0.03, DARKWOOD, -0.2, 0.935, 0.06);
    k.box(0.16, 0.025, 0.11, 0x2a3036, 0.02, 0.82, 0.08).box(0.13, 0.004, 0.08, 0xc0392b, 0.02, 0.845, 0.08);
    k.box(0.2, 0.012, 0.15, WHITE, 0.24, 0.82, 0.08, { ry: 0.2 }).ring(0.04, 0.004, 0xc0392b, 0.24, 0.834, 0.08, { rx: PI / 2, rs: 4 });
  },
  faceBoard(k, { w, h }) {
    // サメに乗った人の顔出し。穴は本当に開いている
    const pts = [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.8]];
    times(13, (i) => pts.push([w / 2 - (w * i) / 12, h * 0.8 + Math.sin((i / 12) * PI) * h * 0.19]));
    const holes = [[-0.33, 1.22, 0.13], [0.36, 1.02, 0.12]];
    k.slab(pts, 0.04, 0xd8c4a0, 0, 0, 0, { holes });
    k.art(w, h, 0, h / 2, 0.022, (g, W, H) => {
      const X = (x) => (x / w + 0.5) * W;
      const Y = (y) => (1 - y / h) * H;
      const S = W / w;
      g.beginPath();
      pts.forEach(([x, y]) => g.lineTo(X(x), Y(y)));
      g.clip();
      ground(g, W, H, '#8fdcf4', '#1f6fa8');
      for (const [x, y, r] of [[-0.6, 0.3, 0.05], [0.62, 0.35, 0.04], [0.1, 1.6, 0.05], [0.62, 1.45, 0.06], [-0.62, 1, 0.04]]) disc(g, X(x), Y(y), r * S, null, ['#ffffff', S * 0.01]);
      // 人（体）とサメ
      g.fillStyle = '#ff9a4a';
      g.fillRect(X(-0.47), Y(1.1), 0.28 * S, 0.42 * S);
      disc(g, X(0.36), Y(1.02), 0.21 * S, '#ffd05a');
      times(8, (i) => disc(g, X(0.36 + Math.cos(i * 0.785) * 0.2), Y(1.02 + Math.sin(i * 0.785) * 0.2), 0.05 * S, '#ff8a5a'));
      disc(g, X(-0.33), Y(1.22), 0.18 * S, '#5a3a28');
      fish(g, X(0), Y(0.5), 1.3 * S, '#5f86a4', { tall: 0.46 });
      g.fillStyle = '#ffffff';
      times(5, (i) => (g.beginPath(), g.moveTo(X(-0.6 + i * 0.06), Y(0.42)), g.lineTo(X(-0.57 + i * 0.06), Y(0.36)), g.lineTo(X(-0.54 + i * 0.06), Y(0.42)), g.fill()));
      g.globalCompositeOperation = 'destination-out';
      for (const [x, y, r] of holes) disc(g, X(x), Y(y), r * S, '#000');
    }, { clear: true });
    for (const sx of [-1, 1]) k.rod([sx * 0.5, 0, -0.55], [sx * 0.5, 1.1, -0.02], 0.02, WOOD).rod([sx * 0.5, 0.02, -0.55], [sx * 0.5, 0.02, 0], 0.02, WOOD);
  },
  medalMachine(k, { w, d }) {
    k.soft(w, 1.3, d, 0xb8323c, 0, 0, 0, { r: 0.04 }).box(w + 0.004, 0.1, d + 0.004, 0x5a1a20, 0, 0.02, 0);
    k.box(w * 0.8, 0.42, 0.02, 0x20262c, 0, 0.8, d / 2);
    times(8, (i) => k.cyl(0.052, 0.012, i % 3 ? 0xe8b83a : 0xc8d0d6, (i % 4 - 1.5) * 0.13, 0.92 + Math.floor(i / 4) * 0.17, d / 2 + 0.02, { rx: PI / 2, m: 'metal', seg: 20 }).ball(0.024, 0xffe08a, (i % 4 - 1.5) * 0.13, 0.92 + Math.floor(i / 4) * 0.17, d / 2 + 0.032, { s: [1.3, 0.7, 0.3], seg: 8, m: 'metal' }));
    k.box(0.05, 0.12, 0.02, STEEL, 0.22, 0.55, d / 2, { m: 'metal' }).box(0.2, 0.12, 0.02, 0x20262c, -0.1, 0.36, d / 2);
    k.cyl(0.2, 0.05, 0xe8b83a, 0, 1.54, 0.1, { rx: PI / 2, m: 'metal', seg: 32 }).box(0.1, 0.1, 0.06, 0x5a1a20, 0, 1.28, 0.1);
    k.art(0.32, 0.32, 0, 1.54, 0.152, (g, W) => {
      disc(g, W / 2, W / 2, W * 0.48, '#c8921c');
      disc(g, W / 2, W / 2, W * 0.42, '#f4cc58');
      fish(g, W / 2, W * 0.42, W * 0.5, '#a87410');
      text(g, t('記念メダル'), W / 2, W * 0.68, W * 0.14, '#7a5208', { max: W * 0.66 });
    }, { clear: true });
  },
  sharkBench(k) {
    // 上を向いて口を開けたサメの頭。口の中が座面
    const skin = [0x9ab0be, 0x5a7890];
    const arch = (R, y, z) => (u) => [Math.cos(PI * (1 - u)) * R, y + Math.sin(PI * u) * R * 0.95, z];
    k.surf(24, 10, (u, v) => {
      const a = PI * (1 - u);
      const r = 0.98 - v * v * 0.6;
      return [Math.cos(a) * r, 0.35 + Math.sin(a) * (1.4 - v * 0.75) * (0.9 + v * 0.1), 0.45 - v * 1.15];
    }, (u) => (Math.abs(u - 0.5) < 0.42 ? 0x5a7890 : 0x8aa2b2));
    k.surf(24, 8, (u, v) => {
      const a = PI * (1 - u);
      const r = 0.86 - v * 0.42;
      return [Math.cos(a) * r, 0.4 + Math.sin(a) * (1.22 - v * 0.75), 0.42 - v * 0.95];
    }, (u, v) => (v > 0.6 ? 0x6a2430 : 0xc85060));
    k.surf(24, 1, (u, v) => {
      const a = PI * (1 - u);
      return [Math.cos(a) * (0.98 - v * 0.12), 0.35 + v * 0.05 + Math.sin(a) * (1.26 - v * 0.04), 0.45 + Math.sin(v * PI) * 0.03];
    }, 0xe8a0a4);
    // 鼻先
    k.ball(0.5, skin, 0, 1.36, 0.22, { s: [1.3, 0.62, 1.1], rx: -0.35 });
    for (const s of [-1, 1]) k.ball(0.075, 0x101418, s * 0.62, 1.34, 0.3, { m: 'gloss' }).ball(0.022, WHITE, s * 0.645, 1.375, 0.355, { m: 'glow', seg: 6 });
    // 下あごと舌の座面
    k.soft(1.96, 0.36, 1.1, 0xe4ebee, 0, 0, 0.1, { r: 0.14 }).soft(1.4, 0.12, 0.8, 0xe0707c, 0, 0.32, 0.12, { r: 0.05 });
    times(15, (i) => {
      const [x, y, z] = arch(0.88, 0.42, 0.45)((i + 0.5) / 15);
      if (y > 0.62) k.cyl(0.055, 0.17, WHITE, x, 0.4 + (y - 0.42) * 1.44, z, { top: 0.002, seg: 6, rz: PI + ((7 - i) / 15) * 2.4, m: 'gloss' });
    });
    times(12, (i) => k.cyl(0.05, 0.14, WHITE, -0.82 + (i * 1.64) / 11, 0.33, 0.58 - Math.abs(i - 5.5) * 0.02, { top: 0.002, seg: 6, m: 'gloss' }));
    for (const s of [-1, 1]) k.slab([[0, 0], [0.34, 0.1], [0.05, 0.46]], 0.06, 0x5a7890, s * 0.72, 0.4, -0.35, { ry: s > 0 ? 0.5 : PI - 0.5 });
  },
  pearlBench(k) {
    shell(k, 1.7, 1.1, (u, v) => (v > 0.86 ? 0xf6d8e6 : 0xe8b4cc), 0, 0.36, -0.42, { ribs: 7, deep: 0.26 });
    shell(k, 1.75, 1.15, (u) => (Math.cos(u * 7 * PI * 2) > 0.4 ? 0xffe8f2 : 0xf2bcd4), 0, 0.42, -0.36, { ribs: 7, deep: 0.24, rx: -1.35 });
    k.cyl(0.55, 0.14, 0xe0a8c0, 0, 0, 0, { top: 0.4, seg: 24 }).cyl(0.62, 0.12, 0xfff0f6, 0, 0.36, 0.02, { s: [1.15, 1, 0.72], seg: 30 });
    k.ball(0.17, 0xfffaf4, 0.5, 0.66, -0.14, { m: 'gloss', seg: 20, rows: 14 });
    for (const x of [-0.5, -0.36]) k.ball(0.05, 0xfff4ec, x, 0.53, -0.12, { m: 'gloss' });
  },
  kotatsu(k) {
    // こたつ布団はすそが広がる
    k.surf(48, 6, (u, v) => {
      const a = u * PI * 2;
      const q = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      const r = (0.42 + v * v * 0.24) * Math.min(q, 1.28);
      return [Math.cos(a) * r, 0.37 - v * 0.35, Math.sin(a) * r];
    }, (u, v) => ((Math.floor(u * 24) + Math.floor(v * 6)) % 2 ? 0xc8443c : 0xe8705c));
    k.soft(0.9, 0.035, 0.9, WOOD, 0, 0.37, 0, { r: 0.015 }).box(1.88, 0.012, 1.88, 0xc8c08a, 0, 0, 0);
    for (let i = 0; i < 4; i++) k.soft(0.36, 0.06, 0.34, [0x3a5a8a, 0x5a8a5a][i % 2], Math.sin((i * PI) / 2) * 0.76, 0.012, Math.cos((i * PI) / 2) * 0.76, { ry: (i * PI) / 2, r: 0.028 });
    plateOf(k, 0.16, 0, 0.405, 0, 0x8a5a34);
    for (const [x, y, z] of [[-0.05, 0.05, 0.03], [0.05, 0.05, 0.04], [0, 0.05, -0.05], [0, 0.12, 0]]) k.ball(0.048, 0xff9a2a, x, 0.405 + y, z, { s: [1, 0.8, 1], seg: 10 }).ball(0.009, 0x4a7a3a, x, 0.444 + y, z, { seg: 5 });
    k.cyl(0.03, 0.07, 0x4a6a8a, 0.28, 0.405, 0.2).cyl(0.03, 0.07, 0x8a4a4a, -0.28, 0.405, -0.22);
  },
  hammock(k, { w }) {
    for (const s of [-1, 1]) k.rod([s * 0.5, 0.05, 0], [s * (w / 2 - 0.04), 1.2, 0], 0.04, WOOD, { m: 'solid' }).box(0.1, 0.05, 0.96, DARKWOOD, s * 0.62, 0, 0).rod([s * 0.62, 0.05, s * 0.4], [s * 0.93, 0.5, 0], 0.025, WOOD).rod([s * 0.62, 0.05, -s * 0.4], [s * 0.93, 0.5, 0], 0.025, WOOD);
    k.box(1.5, 0.06, 0.09, DARKWOOD, 0, 0.03, 0);
    const y = (u) => 0.98 - Math.sin(u * PI) * 0.46;
    k.surf(30, 8, (u, v) => [(u - 0.5) * 2, y(u) + (v - 0.5) ** 2 * 0.5 * Math.sin(u * PI), (v - 0.5) * 0.86 * (0.85 + Math.sin(u * PI) * 0.15)], (u) => [0x3a94c4, WHITE, 0xf2c84a, WHITE][Math.floor(u * 15) % 4]);
    for (const s of [-1, 1]) times(7, (i) => k.rod([s * (w / 2 - 0.07), 1.14, 0], [s, y(s > 0 ? 1 : 0), (i / 6 - 0.5) * 0.72], 0.005, 0xf4efe4, { seg: 4 }));
    k.soft(0.36, 0.12, 0.5, 0xffb07a, -0.62, 0.68, 0, { r: 0.05, rz: -0.55 });
  },
};
