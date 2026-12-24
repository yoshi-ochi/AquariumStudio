import { V, Faces, hash3, mix, noise, TAU, D, bend, pipe, grid, slab, bead, blob, settle, done, clamp } from './kit82.js';

/**
 * 第82弾の巻貝のうち、巻きが目立たない3種（クロアワビ・ホシダカラ・ウミウサギ）。参照なし型（写真をなぞらない）。殻の長さが1、頭が +X、足の裏が y=0。
 *
 * | 種 | 項目 | 値 | 出典・確かさ（◎ 自分でページを開いた／△ 検索結果の要旨／推 推定） |
 * |---|---|---|---|
 * | クロアワビ | 殻長・形 | 100〜150mm、細長い | ◎ en.wikipedia「Haliotis discus」 |
 * | | 開いた孔 | 4〜5個 | △ 神奈川県立生命の星・地球博物館の資料（アワビ全般） |
 * | | 殻の内側 | 青銅色がかった緑と赤銅色の金属光沢 | ◎ en.wikipedia |
 * | | 殻の幅÷長さ（0.7）・頂の位置（後ろの右）・高さ（0.24） | — | 推（同じ属の形） |
 * | ホシダカラ | 形 | 卵形。背は白〜淡い青みの白〜黄褐色、丸い暗褐色の斑が多数。正中にぼやけた赤い線があることがある。腹は白 | ◎ en.wikipedia「Cypraea tigris」 |
 * | | 外套膜 | 針のような突起が多数。先は白い | ◎ 同 |
 * | ウミウサギ | 殻 | 平均 65〜70mm。卵形でなめらかな純白 | ◎ en.wikipedia「Ovula ovum」 |
 * | | 外套膜 | 黒く、小さい白い点が散る。ふだんは殻をおおう | ◎ 同 |
 * | | 殻の両端が突き出る量・外套膜の開き具合（殻が見えるよう半分引いた姿） | — | 推 |
 */
export function kuroawabi(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const moss = mix(body, 0x46503e, 0.4);
  const deep = mix(fin, 0x231f1c, 0.4);
  const rust = 0x6e4a38;
  const pearl = 0xc4d8cc;
  // 殻：頂（後ろの右）から広がる低い耳形。輪は頂へ寄せて並べる
  const ax = V(-0.33, 0, 0.13);
  const edge = (a) => { const q = 1 + 0.02 * Math.sin(a * 11) + 0.012 * Math.sin(a * 23); const x = Math.cos(a); return V(0.5 * x * q, 0, 0.35 * Math.sin(a) * q * (1 + 0.1 * x)); };
  const top = (x, z) => { const r = Math.min(1, Math.hypot(x / 0.5, z / 0.35)); return 0.065 + 0.165 * Math.max(0, 1 - r ** 2.3) ** 0.62; };
  const spiral = (d, a) => { const v = Math.log(Math.max(0.02, d) / 0.46) / Math.log(6.5) - a / TAU; return v - Math.floor(v); }; // 巻きの位相（0 が縫合線）
  const at = (a, k, lift = 0) => {
    const p = ax.clone().lerp(edge(a), k);
    const w = Math.atan2(p.z - ax.z, p.x - ax.x);
    const s = k < 0.6 ? spiral(Math.hypot(p.x - ax.x, p.z - ax.z), w) : 1;
    const coil = 0.03 * Math.exp(-((k / 0.17) ** 2)); // 頂の小さい高まり
    p.y = top(p.x, p.z) + coil - (s < 0.18 ? 0.016 * (1 - k) : 0) + 0.008 * Math.sin(k * 26 + Math.sin(a * 3)) * k;
    return p.setY(p.y + lift);
  };
  const M = 30;
  const ks = [0.03, 0.09, 0.16, 0.25, 0.36, 0.48, 0.6, 0.72, 0.84, 0.93, 1];
  grid(f, ks.map((k, j) => Array.from({ length: M }, (_, i) => at(((i + (j % 2) * 0.5) / M) * TAU, k))), (j, i, g) => {
    const s = spiral(Math.hypot(g.x - ax.x, g.z - ax.z), Math.atan2(g.z - ax.z, g.x - ax.x));
    const n = noise(g.x * 9 + 4, 2, g.z * 9 + 4);
    if (j === ks.length - 2) return mix(moss, pearl, 0.1); // うすいふち
    return mix(mix(moss, deep, 0.25 + 0.4 * (j % 2) + 0.3 * n), j < 2 ? pearl : rust, j < 2 ? 0.3 - 0.12 * j : n > 0.55 ? 0.5 : s < 0.16 && j < 6 ? 0 : 0.12);
  }, { up: V(0, 1, 0), capA: mix(moss, pearl, 0.4) });
  // ふちの厚みと、裏の真珠光沢
  const rim = (k, dy) => Array.from({ length: M }, (_, i) => { const p = at(((i + 0) / M) * TAU, k); return p.setY(p.y + dy); });
  grid(f, [rim(1, 0), rim(1, -0.016), rim(0.8, -0.045)], (j, i) => (j ? [0x9cc4b0, 0xc8a49a, 0xb4ccc4][i % 3] : pearl), { up: V(0, -1, 0) });
  // 孔の列：左（−Z）のふちの内側を、頂から前へ。前の4つだけ開き、後ろはふさがったいぼ
  const holes = 13;
  for (let k = 0; k < holes; k++) {
    const u = k / (holes - 1);
    const a = (-166 + 116 * u ** 0.92) * D;
    const p = at(a, 0.4 + 0.42 * Math.min(1, u * 2.4) - 0.02 * u);
    const r = 0.008 + 0.0135 * u;
    const n = V(p.x * 0.5, 1, p.z * 1.6).normalize();
    const open = k >= holes - 4;
    pipe(f, [p.clone().addScaledVector(n, -0.01), p.clone().addScaledVector(n, open ? 0.02 : 0.012), p.clone().addScaledVector(n, open ? 0.021 : 0.016)], [r * 1.75, r * 1.3, open ? r * 0.85 : r * 0.4], (q) => (q === 0 ? mix(moss, pearl, 0.3) : open ? 0x080a0a : mix(moss, pearl, 0.45)), 6);
  }
  // 足：黒い。上足のふちに小さい突起が並ぶ
  const skin = mix(fin, 0x1c1e1c, 0.4);
  slab(t, [[-0.45, 0.03, 0.01, 0.03, 0.1], [-0.38, 0.035, 0.05, 0.035, 0.22], [-0.2, 0.035, 0.09, 0.035, 0.3], [0.1, 0.035, 0.1, 0.035, 0.32], [0.33, 0.035, 0.09, 0.035, 0.27], [0.46, 0.032, 0.06, 0.032, 0.16], [0.52, 0.03, 0.02, 0.03, 0.07]], [0, 60, 90, 110, 180], ({ deg, j }) => (deg > 110 ? mix(belly, 0xb8a47c, 0.5) : deg > 90 ? mix(skin, belly, 0.4) : mix(skin, 0x4a4a3e, j % 2 ? 0.4 : 0.1)), { flat: true });
  for (let i = 0; i < 46; i++) {
    const a = ((i + 0.5) / 46) * TAU;
    const e = V(Math.cos(a) * 0.5, 0.045, Math.sin(a) * 0.335);
    const o = V(Math.cos(a), 0, Math.sin(a) * 1.4).normalize();
    const l = 0.035 + 0.04 * hash3(i, 2, 2);
    pipe(t, [e.clone().addScaledVector(o, -0.05), e.clone().addScaledVector(o, l).setY(0.03 + 0.03 * hash3(i, 1, 3))], [0.016, 0], () => (i % 3 ? skin : mix(skin, 0x8a8468, 0.5)), 3);
  }
  for (const s of [-1, 1]) { pipe(t, bend([[0.42, 0.06, s * 0.06], [0.54, 0.075, s * 0.1], [0.62, 0.06, s * 0.14]], 4), [0.017, 0.014, 0.011, 0.008, 0], (k) => (k % 2 ? 0x5a5a4a : skin), 4); bead(t, V(0.5, 0.065, s * 0.12), 0.013); }
  return settle(done([f, t]), 'x', 1.08);
}

/** タカラガイの形の殻と、下から包む外套膜。side(x, s) は外套膜が届く角度（背 0°） */
function cowrie({ rows, shellHex, mantle, skin, reach, foot, papilla, dots, sole }) {
  const [f, t] = [new Faces(), new Faces()];
  const degs = [0, 18, 36, 54, 72, 90, 112, 140, 180];
  const at = slab(f, rows, degs, (q) => (q.deg > 100 ? skin(q.j) : shellHex(q)), { flat: true }); // 殻の下の面は膜の色
  // 外套膜：殻から少し浮く薄い膜。上のふちは波打つ
  const X0 = 17;
  const xs = Array.from({ length: X0 }, (_, i) => -0.485 + (0.97 * i) / (X0 - 1));
  const skirt = {};
  for (const s of [-1, 1]) {
    const row = (q) => xs.map((x, i) => { const top = reach(x, s) + 5 * Math.sin(i * 2.4 + s); const d = [138, 104, lerpDeg(104, top, 0.4), lerpDeg(104, top, 0.75), top][q]; return at(x, d, s, [0.02, 0.032, 0.032, 0.03, 0.012][q]).p; });
    skirt[s] = [0, 1, 2, 3, 4].map(row);
    grid(t, skirt[s], (j, i, g) => mantle(j, noise(g.x * 13 + 5, g.y * 13, g.z * 13 + 5)), { ring: false, up: V(0, 0.3, s) });
  }
  const under = slab(t, foot, [0, 60, 90, 112, 180], ({ deg, i, j }) => (deg > 112 ? sole : skin(i + j)), { flat: true });
  /** 膜の面の上の点。u は後ろ 0 → 前 1、v は下 0 → 上のふち 4 */
  const on = (u, v, s, lift = 0) => {
    const [a, b] = [clamp(u, 0, 0.999) * (X0 - 1), clamp(v, 0, 3.999)];
    const [i, j] = [Math.floor(a), Math.floor(b)];
    const [p, q, r, k] = [skirt[s][j][i], skirt[s][j][i + 1], skirt[s][j + 1][i], skirt[s][j + 1][i + 1]];
    const n = q.clone().sub(p).cross(r.clone().sub(p)).normalize();
    if (n.z * s < 0) n.negate();
    return { p: p.clone().lerp(q, a - i).lerp(r.clone().lerp(k, a - i), b - j).addScaledVector(n, lift), n };
  };
  papilla(t, on, under);
  dots?.(t, at, reach);
  const X = foot[foot.length - 1][0];
  for (const s of [-1, 1]) { // 触角と、その根元の目
    pipe(t, bend([[X - 0.1, 0.09, s * 0.04], [X, 0.12, s * 0.075], [X + 0.1, 0.115, s * 0.12]], 4), [0.02, 0.016, 0.012, 0.008, 0], (k) => skin(k), 4);
    bead(t, V(X - 0.045, 0.115, s * 0.075), 0.014);
  }
  pipe(t, bend([[X - 0.14, 0.12, 0], [X - 0.03, 0.17, 0], [X + 0.03, 0.2, 0]], 2), [0.04, 0.036, 0.038], (k) => (k === 2 ? 0x18120f : skin(k)), 7); // 水管
  return settle(done([f, t]), 'x', 1.06);
}
const lerpDeg = (a, b, k) => a + (b - a) * k;

export function hoshidakara(c) {
  const { body, belly, fin } = c.colors;
  const ivory = mix(body, 0xf4ecdc, 0.45);
  const spot = mix(fin, 0x2a1a14, 0.4);
  const rows = [[-0.5, 0.24, 0.02, 0.03, 0.03], [-0.475, 0.24, 0.1, 0.1, 0.12], [-0.4, 0.24, 0.215, 0.15, 0.225], [-0.27, 0.24, 0.31, 0.17, 0.305], [-0.1, 0.24, 0.355, 0.175, 0.34], [0.08, 0.24, 0.345, 0.175, 0.33], [0.25, 0.24, 0.28, 0.17, 0.275], [0.38, 0.24, 0.19, 0.15, 0.2], [0.465, 0.235, 0.09, 0.1, 0.115], [0.5, 0.235, 0.02, 0.03, 0.035]];
  const reach = (x, s) => 74 + 8 * Math.cos(x * 5 + s);
  const skin = (k) => mix(0x5c5044, 0x2c2620, k % 3 ? 0.7 : 0.25);
  return cowrie({
    rows, reach, skin, sole: 0x8a7a64,
    shellHex: ({ deg, g }) => mix(mix(ivory, 0xffffff, deg < 24 ? 0.55 : 0), 0xc89a68, deg > 60 ? 0.22 : 0.16 * noise(g.x * 8, g.y * 8, g.z * 8)), // 背のつや
    mantle: (j, n) => mix(0x7a6a56, 0x2e2822, clamp(n * 1.5 - 0.2, 0, 1) * 0.8),
    foot: [[-0.56, 0.02, 0.006, 0.02, 0.03], [-0.46, 0.025, 0.05, 0.025, 0.17], [-0.2, 0.025, 0.12, 0.025, 0.26], [0.2, 0.025, 0.12, 0.025, 0.25], [0.42, 0.025, 0.09, 0.025, 0.16], [0.53, 0.025, 0.05, 0.02, 0.08]],
    papilla: (t, on) => { // 先の白い針のような突起
      for (let i = 0; i < 62; i++) {
        const s = i % 2 ? 1 : -1;
        const { p, n } = on(0.03 + 0.94 * hash3(i, 1, 7), 0.9 + 2.9 * hash3(i, 2, 7), s, -0.004);
        const e = p.clone().addScaledVector(n, 0.05 + 0.045 * hash3(i, 3, 7)).add(V(0, 0.02, 0));
        pipe(t, [p, p.clone().lerp(e, 0.6), e], [0.011, 0.008, 0.0045], (k) => (k ? 0xf2f0ea : 0x6a5c4c), 3);
      }
    },
    dots: (t, at) => { // 殻の斑：大小の丸い黒褐色。にじんだ淡い褐色のふち
      const list = [];
      for (let i = 0; i < 400 && list.length < 44; i++) {
        const [x, d, s] = [-0.43 + 0.86 * hash3(i, 5, 1), 10 + 62 * hash3(i, 6, 1), i % 2 ? 1 : -1];
        const r = 0.018 + 0.024 * hash3(i, 7, 1) ** 1.4;
        const q = at(x, d, s, 0.004);
        if (list.some((o) => o.p.distanceTo(q.p) < o.r + r + 0.013)) continue;
        list.push({ ...q, r });
        blob(t, at(x, d, s, 0.003), r * 1.32, mix(ivory, 0xb07a4a, 0.6), 7, { rough: 0.2, seed: i });
        blob(t, at(x, d, s, 0.006), r, mix(spot, 0x5a3626, 0.35 * hash3(i, 8, 1)), 7, { rough: 0.25, seed: i });
      }
      const L = [-0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.34].map((x, i) => at(x, 4 + 3 * Math.sin(i * 2), 1, 0.0035)); // 正中のぼやけた赤い線
      for (let i = 0; i < L.length - 1; i++) { const w = V(0, 0, 0.007); f4(t, L[i].p.clone().add(w), L[i].p.clone().sub(w), L[i + 1].p.clone().add(w), L[i + 1].p.clone().sub(w), 0xd08a5c, L[i].n); }
    },
  });
}
const f4 = (f, a, b, c, d, h, n) => { f.tri(a, b, c, h, n); f.tri(b, d, c, h, n); };

export function umiusagi(c) {
  const { body, fin } = c.colors;
  const white = mix(body, 0xffffff, 0.5);
  const black = mix(fin, 0x121014, 0.5);
  // 両端がくちばしのように突き出る卵形。いちばん太い所は後ろ寄り
  const rows = [[-0.56, 0.31, 0.022, 0.02, 0.025], [-0.47, 0.29, 0.04, 0.035, 0.042], [-0.4, 0.27, 0.085, 0.07, 0.09], [-0.27, 0.26, 0.25, 0.14, 0.23], [-0.1, 0.25, 0.32, 0.16, 0.29], [0.07, 0.25, 0.29, 0.16, 0.265], [0.22, 0.25, 0.21, 0.14, 0.2], [0.33, 0.25, 0.115, 0.1, 0.115], [0.41, 0.255, 0.052, 0.05, 0.056], [0.48, 0.27, 0.036, 0.034, 0.04], [0.57, 0.285, 0.022, 0.02, 0.026]];
  const reach = (x, s) => (s > 0 ? 60 : 34) + 9 * Math.cos(x * 6 + s);
  const skin = (k) => mix(black, 0x3a3440, k % 3 ? 0.1 : 0.4);
  return cowrie({
    rows, reach, skin, sole: mix(black, 0x5a5058, 0.4),
    shellHex: ({ deg }) => mix(mix(white, 0xe6e6ec, 0.9), 0xd4d4de, deg / 200),
    mantle: (j, n) => mix(black, 0x4a4450, (j === 3 ? 0.35 : 0) + 0.35 * n),
    foot: [[-0.6, 0.02, 0.006, 0.02, 0.03], [-0.48, 0.025, 0.06, 0.025, 0.16], [-0.2, 0.025, 0.14, 0.025, 0.24], [0.2, 0.025, 0.14, 0.025, 0.23], [0.42, 0.025, 0.1, 0.025, 0.15], [0.54, 0.025, 0.05, 0.02, 0.075]],
    papilla: (t, on, under) => { // 膜に散る白い点。低いいぼになって盛り上がる
      const seen = [];
      for (let i = 0; i < 500 && seen.length < 84; i++) {
        const s = i % 2 ? 1 : -1;
        const q = on(0.03 + 0.94 * hash3(i, 1, 9), 0.7 + 3 * hash3(i, 2, 9), s, 0.0025);
        if (seen.some((o) => o.distanceTo(q.p) < 0.052)) continue;
        seen.push(q.p);
        blob(t, q, 0.0125 + 0.006 * hash3(i, 3, 9), 0xf6f4f0, 5, { turn: i });
      }
      for (let i = 0; i < 18; i++) { const x = -0.42 + (0.84 * i) / 17; const s = i % 2 ? 1 : -1; blob(t, under(x, 74, s, 0.002), 0.012, 0xf6f4f0, 5); }
    },
  });
}
