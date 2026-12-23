import { profile, hull } from '../creatureHerpKit.js';
import { V, Faces, hash3, mix, noise, peg, smooth, whisker, ball, spot, sole, settle, finish, stalk } from './kit87.js';

/**
 * 第87弾：タカラガイの形（ホシダカラ・ウミウサギ）。参照なし型。値と出典は docs/model/batches/87.md。
 * 殻は巻きが外から見えない卵形なので、hull で張る。外套膜は左右のふちから背へかぶさる2枚の膜で、背の中央は殻がのぞく。
 */
const D = Math.PI / 180;

/** 外套膜：殻の面から少し浮かせた膜。top(x, side) が上のふちの角度（背 0°〜腹 180°）。突起は papilla で */
function cloak(f, S, xs, { top, lift, hex, rim, rows = 6, low = 138 }) {
  for (const side of [-1, 1]) {
    const P = xs.map((x) => Array.from({ length: rows + 1 }, (_, k) => { const t = k / rows; const deg = low + (top(x, side) - low) * t; const e = lift * (1 + 0.35 * Math.sin(x * 60 + k * 1.7) * (t > 0.6 ? 1 : 0.4)); return S.at(x, deg, side, k === rows ? 0.001 : e); }));
    for (let i = 0; i < xs.length - 1; i++) for (let k = 0; k < rows; k++) {
      const [a, b, c, d] = [P[i][k], P[i + 1][k], P[i][k + 1], P[i + 1][k + 1]];
      const h = (q) => (k === rows - 1 ? rim : hex((xs[i] + xs[i + 1]) / 2, k / rows, side, q));
      if ((i + k) % 2) { f.tri(a.p, b.p, c.p, h(0), a.n); f.tri(b.p, d.p, c.p, h(1), a.n); } else { f.tri(a.p, b.p, d.p, h(0), a.n); f.tri(a.p, d.p, c.p, h(1), a.n); }
    }
  }
}

/** 足：背が殻の底に付く、低く長い台。後ろは殻より少し出る */
const slab = ({ w, h, skin, pale, under, k }) => sole([[-0.57, 0.006, 0.05], [-0.53, 0.028, 0.14], [-0.44, 0.09, w * 0.86], [-0.33, h, w], [-0.1, h + 0.01, w * 1.04], [0.2, h + 0.005, w], [0.36, h, w * 0.84], [0.46, 0.1, w * 0.66], [0.53, 0.04, w * 0.48], [0.56, 0.007, w * 0.24]],
  [-0.57, -0.53, -0.47, -0.4, -0.32, -0.22, -0.11, 0, 0.11, 0.22, 0.31, 0.39, 0.46, 0.52, 0.56], ({ x, y, z, deg }) => (deg > 105 ? under : mix(skin, pale, noise(x * k, y * k, z * k))), { ruffle: 0.07, half: [0, 26, 50, 72, 90, 112, 180] });

const grid = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/** 頭：短い吻と触角、付け根の目。前へ出る水管 */
function face(f, { x, y, skin, pale, feel, r, feelHex, siphonHex, tipHex, siphonAt }) {
  for (const s of [-1, 1]) {
    whisker(f, [[x, y, s * r * 0.7], [x + feel * 0.45, y + 0.035, s * (r * 0.7 + 0.06)], [x + feel, y + 0.03, s * (r * 0.7 + 0.12)]], [r * 0.3, r * 0.2, 0.0015], (j) => (j > 3 ? tipHex : feelHex), 5, 7);
    ball(f, V(x + 0.012, y + 0.022, s * (r * 0.95)), 0.014, 0x0e0e10);
  }
  whisker(f, siphonAt, [0.036, 0.034, 0.03], (j, i) => (j >= 4 ? 0x2a2420 : mix(siphonHex, pale, 0.3 * hash3(i, j, 1))), 8, 5);
  return stalk([[x - 0.14, y - 0.02, 0], [x, y, 0], [x + 0.06, y - 0.035, 0]], [[r * 0.9, r], [r * 0.85, r], [r * 0.5, r * 0.6]], (j, i) => mix(skin, pale, 0.5 * hash3(i, j, 2)), 8, 6);
}

export function hoshidakara(c) {
  const f = new Faces();
  const { body, belly, fin } = c.colors;
  const cream = mix(body, 0xf6efe2, 0.4);
  const base = 0.065;
  // 殻：後ろ（-X）が太い卵形。底は平たく白い
  const P = profile([[-0.5, base + 0.15, 0.03, 0.03, 0.03], [-0.475, base + 0.15, 0.12, 0.08, 0.12], [-0.4, base + 0.14, 0.24, 0.115, 0.225], [-0.27, base + 0.13, 0.335, 0.125, 0.305], [-0.1, base + 0.13, 0.375, 0.13, 0.335], [0.08, base + 0.13, 0.35, 0.13, 0.32], [0.25, base + 0.13, 0.275, 0.125, 0.265], [0.38, base + 0.13, 0.185, 0.11, 0.185], [0.46, base + 0.13, 0.1, 0.085, 0.11], [0.5, base + 0.13, 0.03, 0.03, 0.035]]);
  const xs = [-0.5, -0.485, -0.45, -0.4, -0.34, -0.27, -0.19, -0.1, -0.01, 0.08, 0.17, 0.25, 0.32, 0.38, 0.43, 0.47, 0.5];
  const S = hull(P, xs, [0, 14, 28, 42, 56, 70, 84, 98, 112, 135, 160, 180], ({ x, y, z, deg }) => (deg > 118 ? 0xfaf8f4 : mix(mix(cream, 0xc8d4dc, 0.3 * smooth(50, 100, deg)), 0xe0b088, 0.4 * Math.max(0, noise(x * 5, y * 5, z * 5) - 0.35))));
  const girth = (x) => (P(x).top + P(x).w) * 0.5 * D;
  // 斑：大きさのちがう、ほぼ丸い黒褐色の点。にじんだ褐色のふち
  const dark = mix(fin, 0x1c1210, 0.72);
  const halo = mix(fin, 0xa06a40, 0.6);
  const put = [];
  for (let k = 0; k < 1600 && put.length < 104; k++) {
    const x = -0.45 + 0.9 * hash3(k, 1, 7);
    const deg = -92 + 184 * hash3(k, 2, 3);
    const r = 0.017 + 0.024 * hash3(k, 3, 5) ** 1.5;
    const p = S.at(x, Math.abs(deg), Math.sign(deg) || 1).p;
    if (Math.abs(deg) < 3 || put.some((q) => q.p.distanceTo(p) < (q.r + r) * 1.08)) continue;
    put.push({ x, deg, r, p });
  }
  put.forEach(({ x, deg, r }, k) => { const s = Math.sign(deg); const a = Math.abs(deg); if (a > 56) return; spot(f, S.at, x, a, s, r * 1.24, girth(x), halo, { n: 7, lift: 0.003, seed: k }); spot(f, S.at, x, a, s, r, girth(x), dark, { n: 7, lift: 0.006, seed: k + 0.4 }); });
  // 外套膜：灰褐色の地に細い筋。先の白い突起が立つ
  const gray = 0x8a7a66;
  const top = (x, side) => 50 + 9 * Math.sin(x * 9 + side) + 5 * Math.sin(x * 27 + side * 2) + 46 * smooth(0.36, 0.5, Math.abs(x));
  cloak(f, S, grid(-0.475, 0.475, 26), { top, lift: 0.014, rim: 0x5a4c3e, hex: (x, t, side, q) => mix(gray, noise(x * 30, t * 5, side + 2) > 0.52 ? 0x4c4034 : 0xc0b098, 0.55 + 0.1 * q) });
  for (let k = 0; k < 84; k++) {
    const side = k % 2 ? 1 : -1;
    const x = -0.44 + 0.88 * hash3(k, 4, 1);
    const t = 0.1 + 0.85 * hash3(k, 5, 2);
    const deg = 106 + (top(x, side) - 106) * t;
    const { p, n } = S.at(x, deg, side, 0.01);
    const L = 0.045 + 0.05 * hash3(k, 6, 3);
    const d = n.clone().add(V(0.25 * (hash3(k, 7, 1) - 0.5), 0.25, 0)).normalize();
    const w = 0.0075;
    peg(f, [p, p.clone().addScaledVector(d, L * 0.72), p.clone().addScaledVector(d, L)], [w, w * 0.75, w * 0.9], (j) => (j ? 0xfaf8f0 : 0xa89a84), 4, k);
  }
  const skin = 0x7c7062;
  const pale = 0xc4b8a4;
  const foot = slab({ w: 0.31, h: 0.165, skin, pale, under: 0xd8ccb8, k: 28 });
  const head = face(f, { x: 0.5, y: 0.1, r: 0.055, skin, pale, feel: 0.2, feelHex: 0x9a8c78, tipHex: 0xf0ece0, siphonHex: 0x8a7a66, siphonAt: [[0.44, 0.15, -0.02], [0.52, 0.185, -0.02], [0.575, 0.215, -0.02]] });
  return finish(settle([S.geo, foot.geo, head, f.build(true)], { span: [S.geo] }), []);
}

export function umiusagi(c) {
  const f = new Faces();
  const { body, belly } = c.colors;
  const white = mix(body, 0xffffff, 0.3);
  const black = mix(belly, 0x0c0a10, 0.4);
  const base = 0.06;
  // 殻：中央がふくらみ、両端が管のようにのびてとがる
  const P = profile([[-0.5, base + 0.17, 0.012, 0.012, 0.012], [-0.46, base + 0.16, 0.042, 0.035, 0.042], [-0.4, base + 0.145, 0.085, 0.07, 0.085], [-0.32, base + 0.13, 0.19, 0.105, 0.19], [-0.2, base + 0.12, 0.3, 0.12, 0.28], [-0.05, base + 0.12, 0.35, 0.12, 0.315], [0.1, base + 0.12, 0.32, 0.12, 0.29], [0.24, base + 0.12, 0.225, 0.115, 0.215], [0.35, base + 0.12, 0.125, 0.09, 0.125], [0.43, base + 0.12, 0.065, 0.055, 0.065], [0.5, base + 0.125, 0.026, 0.026, 0.03]]);
  const xs = [-0.5, -0.46, -0.42, -0.37, -0.32, -0.26, -0.19, -0.11, -0.03, 0.05, 0.13, 0.2, 0.27, 0.33, 0.39, 0.45, 0.5];
  const S = hull(P, xs, [0, 15, 30, 45, 60, 76, 92, 108, 130, 155, 180], ({ x, y, z }) => mix(white, 0xe4e6ee, 0.25 * noise(x * 6, y * 6, z * 6)));
  const top = (x, side) => 33 + 7 * Math.sin(x * 11 + side) + 4 * Math.sin(x * 31 + side * 3) + 62 * smooth(0.27, 0.42, Math.abs(x + 0.03));
  cloak(f, S, grid(-0.4, 0.42, 28), { top, lift: 0.013, rim: 0x3a3440, hex: (x, t, side, q) => mix(black, 0x2c2632, 0.4 * hash3(Math.floor(x * 30), Math.floor(t * 6), side + q)) });
  // 白い点：小さく、いぼのように少し盛り上がる
  const girth = (x) => (P(x).top + P(x).w) * 0.5 * D;
  const put = [];
  for (let k = 0; k < 900 && put.length < 150; k++) {
    const side = hash3(k, 9, 1) > 0.5 ? 1 : -1;
    const x = -0.37 + 0.76 * hash3(k, 1, 4);
    const t = top(x, side) + 6;
    const deg = t + (106 - t) * hash3(k, 2, 6);
    if (deg < t) continue;
    const r = 0.0075 + 0.006 * hash3(k, 3, 8);
    const p = S.at(x, deg, side).p;
    if (put.some((q) => q.p.distanceTo(p) < (q.r + r) * 1.7)) continue;
    put.push({ p, r });
    spot(f, S.at, x, deg, side, r, girth(x), 0xf6f4ee, { n: 6, lift: 0.021, seed: k });
  }
  const skin = 0x1e1a22;
  const pale = 0x3a3440;
  const foot = slab({ w: 0.28, h: 0.155, skin, pale, under: 0xb8b0b4, k: 18 });
  for (let k = 0; k < 44; k++) { const s = k % 2 ? 1 : -1; const x = -0.44 + 0.9 * hash3(k, 1, 9); const { p, n } = foot.at(x, 40 + 44 * hash3(k, 2, 9), s, 0.003); const a = V(1, 0, 0).addScaledVector(n, -n.x).normalize(); const b = n.clone().cross(a); const r = 0.0085; const q = [0, 1, 2, 3, 4].map((i) => p.clone().addScaledVector(a, Math.cos(i * 1.2566) * r).addScaledVector(b, Math.sin(i * 1.2566) * r)); for (let i = 1; i < 4; i++) f.tri(q[0], q[i], q[i + 1], 0xf0eee8, n); }
  const head = face(f, { x: 0.49, y: 0.095, r: 0.05, skin, pale, feel: 0.2, feelHex: 0x2a2430, tipHex: 0xf4f0e8, siphonHex: 0x28222e, siphonAt: [[0.44, 0.14, -0.01], [0.53, 0.165, -0.01], [0.585, 0.19, -0.01]] });
  return finish(settle([S.geo, foot.geo, head, f.build(true)], { span: [S.geo] }), []);
}
