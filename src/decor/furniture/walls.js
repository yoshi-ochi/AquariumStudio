import { times, rng } from './kit.js';
import { DARKWOOD, WHITE, WOOD, frond } from './parts.js';
import { leaf } from './plants.js';

/** 壁・擬岩パネル（コインで買える物。ガチャには入れない）。横に並べると岩肌がつながる */
const PI = Math.PI;
const GREY = [0x55524c, 0x7c776e, 0x9a9488];
const BROWN = [0x5c4838, 0x86694e, 0xa88a68];

/** 割れた岩肌。x は px 区画ごとに繰り返す（隣のパネルとつながる）。(x, y) → { d: 出っぱり 0〜1, crack: 割れ目に近いほど 1, tone: 区画ごとの明るさ } */
function crag(seed, px, rows = 16) {
  const r = rng(seed);
  const cells = Array.from({ length: rows }, () => Array.from({ length: px }, () => ({ x: 0.15 + r() * 0.7, y: 0.15 + r() * 0.7, h: r(), a: (r() - 0.5) * 0.9, b: (r() - 0.35) * 0.9, tone: r() })));
  return (x, y) => {
    const [X, Y] = [x * px, y];
    const [i, j] = [Math.floor(X), Math.floor(Y)];
    let [f1, f2, near] = [9, 9, null];
    for (let m = -1; m <= 1; m++) for (let n = -1; n <= 1; n++) {
      const c = cells[(((j + m) % rows) + rows) % rows][(((i + n) % px) + px) % px];
      const [dx, dy] = [X - i - n - c.x, Y - j - m - c.y];
      const q = Math.max(Math.abs(dx), Math.abs(dy)) * 0.6 + Math.hypot(dx, dy) * 0.4;
      if (q < f1) [f2, f1, near] = [f1, q, { c, dx, dy }];
      else if (q < f2) f2 = q;
    }
    const crack = Math.max(0, 1 - (f2 - f1) * 7);
    const d = 0.25 + near.c.h * 0.6 + near.dx * near.c.a * 0.5 + near.dy * near.c.b * 0.5 - crack * 0.22;
    return { d: Math.min(1, Math.max(0, d)), crack, tone: near.c.tone };
  };
}
/** 大きな割れと細かい割れを重ねる */
const rocky = (seed, px, ky) => {
  const [big, small] = [crag(seed, px), crag(seed + 7, px * 3)];
  return (x, y) => {
    const [A, B] = [big(x, y * ky), small(x, y * ky * 3)];
    return { d: A.d * 0.76 + B.d * 0.24, crack: Math.max(A.crack, B.crack * 0.45), tone: A.tone * 0.65 + B.tone * 0.35 };
  };
};
const mix = (a, b, t) => [16, 8, 0].reduce((n, q) => n | (Math.round(((a >> q) & 255) * (1 - t) + ((b >> q) & 255) * t) << q), 0);
/** 割れ目は暗く、面は区画ごとに少しずつ違う明るさ。moss（0〜1）で苔色に寄せる */
const tint = ([dark, mid, light], { crack, tone, d }, moss = 0) => {
  const base = mix(mid, light, tone * 0.6 + d * 0.4);
  return mix(moss > 0.5 ? mix(0x567a36, 0x86a24e, tone) : base, dark, crack * 0.75);
};

/** 両面が岩肌の板。上の端はでこぼこ */
function cliff(k, { w, h, d }, colors, seed, moss) {
  const rock = rocky(seed, 4, 2.1);
  const N = 44;
  const M = Math.round(h * 20);
  const spot = (u) => {
    const i = Math.round(u * (2 * N + 2));
    const back = i > N && i < 2 * N + 2; // 最後は手前の左端へ戻って閉じる
    return { x: i === 2 * N + 2 ? 0 : back ? 1 - (i - N - 1) / N : i / N, back };
  };
  const at = (x, y, back) => rock(x, y * h + (back ? 5 : 0));
  k.surf(2 * N + 2, M + 1, (u, v) => {
    const { x, back } = spot(u);
    const j = Math.round(v * (M + 1));
    const y = Math.min(1, j / M);
    const rim = rock(0, y * h).d; // 左右の端は表と裏で同じ厚み
    const edge = Math.min(1, Math.min(x, 1 - x) * 9);
    const e = rim + (at(x, y, back).d - rim) * edge;
    const z = j > M ? 0 : (0.08 + (d / 2 - 0.08) * e) * (1 - 0.25 * y ** 5);
    return [(x - 0.5) * w, y * h * (0.88 + 0.12 * rock(x, 9).d), back ? -z : z];
  }, (u, v) => {
    const { x, back } = spot(u);
    const y = Math.min(1, v);
    const q = at(x, y, back);
    return tint(colors, q, moss ? q.tone * 0.55 + y * 0.35 : 0);
  }, 0, 0, 0, { m: 'rock' });
}

export const WALLS = {
  rockPanel: (k, s) => cliff(k, s, GREY, 5),
  rockPanelBrown: (k, s) => cliff(k, s, BROWN, 17),
  rockPanelMoss(k, s) {
    cliff(k, s, BROWN, 29, true);
    for (const [x, y] of [[-0.72, 1.5], [-0.2, 0.9], [0.35, 1.75], [0.74, 1.15], [0.1, 0.35], [-0.6, 0.45]]) for (const f of [1, -1]) times(6, (i) => frond(k, 0.24, 0.07, i % 2 ? 0x5a9a44 : 0x74b454, x * f, y, f * 0.13, { ry: (i - 2.5) * 0.45 + (f < 0 ? PI : 0), lean: 0.75, bend: 1.2, n: 7 }));
  },
  rockPanelLow: (k, s) => cliff(k, s, GREY, 5),
  rockPillar(k, { w, h }) {
    const rock = rocky(41, 5, 2.1);
    k.surf(48, 66, (u, v) => {
      const r = (w / 2) * (0.62 + 0.38 * rock(u, v * h).d) * (0.8 + 0.2 * Math.abs(v * 2 - 1) ** 2.2);
      return [-Math.cos(u * PI * 2) * r, v * h, Math.sin(u * PI * 2) * r];
    }, (u, v) => tint(GREY, rock(u, v * h)), 0, 0, 0, { m: 'rock' });
  },
  rockArch(k, { w, h, d }) {
    // くぐれる岩のアーチ
    const rock = rocky(61, 4, 2.1);
    const R = 0.38;
    const path = (t) => {
      const c = Math.cos(PI * t);
      return [-(w / 2 - R) * Math.sign(c) * Math.abs(c) ** 0.42, (h - R) * Math.sin(PI * t) ** 0.62];
    };
    k.surf(30, 110, (u, v) => {
      const [x, y] = path(v);
      const [ax, ay] = path(Math.max(0, v - 0.01));
      const [bx, by] = path(Math.min(1, v + 0.01));
      const L = Math.hypot(bx - ax, by - ay) || 1;
      const q = 0.62 + 0.38 * rock(u, v * 7).d;
      const a = u * PI * 2;
      return [x - ((by - ay) / L) * Math.cos(a) * R * q, y + ((bx - ax) / L) * Math.cos(a) * R * q, Math.sin(a) * (d / 2) * q];
    }, (u, v) => {
      const q = rock(u, v * 7);
      return tint(BROWN, q, q.tone * 0.45 + Math.cos(u * PI * 2) * 0.25 * Math.sin(PI * v) + 0.12);
    }, 0, 0, 0, { m: 'rock' });
  },
  greenWall(k, { w, h }) {
    k.box(w, h, 0.08, 0x24482c, 0, 0, 0);
    for (const s of [-1, 1]) k.box(0.05, h, 0.12, DARKWOOD, s * (w / 2 - 0.025), 0, 0);
    k.box(w, 0.1, 0.12, DARKWOOD, 0, 0, 0).box(w, 0.05, 0.12, DARKWOOD, 0, h - 0.05, 0);
    const r = rng(14);
    const wave = (x, y) => 0.5 + 0.28 * Math.sin(x * 7 + Math.sin(y * 2.3) * 1.6) + 0.22 * Math.sin(y * 3.1 + x * 4);
    // 種類ごとに波形のまとまりで植える
    const KINDS = [
      (x, y, z, ry) => times(5, (i) => leaf(k, 0.17, 0.13, i % 2 ? 0x4f9a42 : 0x65b04e, x, y, z, { form: 'heart', ry: ry + (i - 2) * 0.55, rx: 1 + r() * 0.8, n: 2 })),
      (x, y, z, ry) => times(6, (i) => leaf(k, 0.21, 0.055, i % 2 ? 0x8cc860 : 0xb4d878, x, y, z, { ry: ry + (i - 2.5) * 0.4, rx: 0.7 + r() * 0.9, droop: 0.6, n: 3 })),
      (x, y, z, ry) => times(5, (i) => leaf(k, 0.17, 0.11, i % 3 ? 0x2f6e38 : 0x3f8644, x, y, z, { ry: ry + (i - 2) * 0.6, rx: 1 + r() * 0.7, n: 2 })),
      (x, y, z, ry) => times(5, (i) => leaf(k, 0.16, 0.1, i % 2 ? 0x9a3f58 : 0xc05a70, x, y, z, { ry: ry + (i - 2) * 0.55, rx: 0.9 + r() * 0.7, n: 2 })),
    ];
    for (const f of [1, -1]) times(13, (i) => times(16, (j) => {
      const x = (i / 12 - 0.5) * (w - 0.3) + (r() - 0.5) * 0.06;
      const y = 0.14 + (j / 15) * (h - 0.34) + (r() - 0.5) * 0.05;
      const q = wave(x / w + 0.5, y * 1.3 + (f < 0 ? 7 : 0));
      KINDS[q < 0.36 ? 2 : q < 0.55 ? 0 : q < 0.7 ? 1 : 3](x, y, f * 0.04, f < 0 ? PI : 0);
    }));
  },
  woodWall(k, { w, h, d }) {
    const n = 16;
    k.box(w, h, d * 0.4, 0x5a3e28, 0, 0, 0);
    times(n, (i) => k.box(w / n - 0.014, h - 0.1, d * 0.9, [WOOD, 0xb88654, 0x9c6c42][(i * 5) % 3], (i + 0.5) * (w / n) - w / 2, 0.08, 0));
    k.box(w, 0.08, d, DARKWOOD, 0, 0, 0).box(w, 0.04, d, DARKWOOD, 0, h - 0.04, 0);
  },
  brickWall(k, { w, h, d }) {
    k.box(w, h - 0.05, d * 0.86, 0xb8aea0, 0, 0, 0);
    const [bw, bh] = [0.25, 0.1];
    const rows = Math.floor((h - 0.05) / bh);
    const r = rng(31);
    const C = [0xa8573e, 0x96492f, 0xb86a4c, 0x8a4430];
    times(rows, (j) => {
      const off = j % 2 ? bw / 2 : 0;
      times(Math.round(w / bw) + (off ? 1 : 0), (i) => {
        const x0 = Math.max(0, i * bw - off);
        const x1 = Math.min(w, (i + 1) * bw - off);
        k.box(x1 - x0 - 0.012, bh - 0.012, d, C[Math.floor(r() * 4)], (x0 + x1) / 2 - w / 2, j * bh + 0.004, 0);
      });
    });
    k.box(w, 0.05, d, WHITE, 0, h - 0.05, 0);
  },
};
