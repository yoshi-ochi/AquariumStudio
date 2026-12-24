import { PI, add, clamp, cross, gain, hash, mixc, noise, sm, unit, veil } from './goldfishKit.js';

/**
 * 金魚の品種（第95弾）の共有部品 2：尾・ひれ・目・肉瘤・水泡・鼻の房。
 * L は標準体長に対する比。色の関数は veil（goldfishKit.js）と同じ ({ v, s, i, side, p }) → 色。
 */

/** 一枚尾（フナ尾・吹き流し・ハート形）。len 上下の葉の長さ、mid 切れ込みの底の長さ、up 葉の開き、round 葉先の丸み、droop 垂れ */
export function singleTail(m, b, col, { len, mid, up = 0.6, round = 0.1, droop = 0, low = 1, n = 18, pleat = 0.012 }) {
  const [L, x] = [b.SL, b.x(1) + 0.018 * b.SL];
  const [y1, y0] = [b.yt(1), b.yb(1)];
  const at = (v) => [x, y1 + (y0 - y1) * v, 0];
  const key = (v, d, l, g = 0) => [v, { b: at(v), d: [-1, d, 0], l: l * L, g: [0, (-droop - g) * L, 0] }];
  veil(m, [
    key(0, up * 1.12, len * 0.5),
    key(0.1, up, len),
    key(0.1 + round, up * 0.72, len * (0.74 + round * 1.2)),
    key(0.5, 0, mid),
    key(0.9 - round, -up * 0.72 * low, len * low * (0.74 + round * 1.2)),
    key(0.9, -up * low, len * low),
    key(1, -up * 1.12 * low, len * low * 0.5),
  ], col, { n, rows: 4, pleat });
}

/** 開き尾の型。方向 [後ろ, 上, 外] と長さ、g は先へ向かう反り。v 0 上の葉（まん中）→ 1 下の葉（外） */
const FORKS = {
  // 短い四つ尾：らんちゅう型。張りがあり、上の葉が立つ
  short: [[0, [-1, 0.95, 0.12], 0.62], [0.14, [-1, 0.8, 0.22], 1], [0.34, [-1, 0.42, 0.46], 0.8], [0.52, [-1, 0.02, 0.7], 0.56], [0.7, [-1, -0.3, 0.95], 0.8], [0.88, [-0.85, -0.5, 1], 1], [1, [-0.6, -0.6, 0.95], 0.62]],
  // 長い四つ尾：琉金・オランダ型。先が垂れる
  long: [[0, [-1, 0.74, 0.08], 0.5], [0.14, [-1, 0.56, 0.24], 1], [0.34, [-1, 0.24, 0.44], 0.76], [0.52, [-1, -0.04, 0.6], 0.5], [0.7, [-1, -0.3, 0.76], 0.76], [0.87, [-0.92, -0.5, 0.86], 1], [1, [-0.76, -0.68, 0.8], 0.46]],
  // 孔雀尾：地金。上下の葉が立ち、後ろから見て X
  peacock: [[0, [-0.72, 1, 0.3], 0.72], [0.16, [-0.8, 0.95, 0.5], 1], [0.34, [-1, 0.6, 0.62], 0.86], [0.5, [-1, 0, 0.6], 0.5], [0.66, [-1, -0.6, 0.62], 0.86], [0.84, [-0.8, -0.95, 0.5], 1], [1, [-0.72, -1, 0.3], 0.72]],
  // 平付け反転尾：土佐錦魚。水平に開き、外の先が前へ反る
  curl: [[0, [-1, 0.24, 0], 0.95], [0.2, [-1, 0.16, 0.28], 1], [0.42, [-1, 0.08, 0.62], 0.94], [0.62, [-0.72, 0.02, 1], 0.92], [0.8, [-0.26, -0.02, 1], 0.96], [0.93, [0.05, -0.02, 1], 0.86], [1, [0.2, -0.06, 1], 0.5]],
  // 蝶尾：上から見て、蝶のはねの形
  wing: [[0, [-1, 0.34, 0.05], 0.66], [0.14, [-1, 0.26, 0.3], 0.94], [0.32, [-1, 0.16, 0.6], 0.86], [0.46, [-0.9, 0.08, 0.86], 0.72], [0.62, [-0.6, 0.02, 1], 0.92], [0.82, [-0.2, -0.06, 1], 1.04], [1, [0.12, -0.12, 1], 0.6]],
  // 平付けの丸尾：大阪らんちゅう
  flat: [[0, [-1, 0.3, 0.04], 0.86], [0.2, [-1, 0.22, 0.3], 1], [0.42, [-1, 0.1, 0.6], 0.98], [0.64, [-0.8, 0, 0.9], 0.98], [0.84, [-0.5, -0.1, 1], 0.94], [1, [-0.24, -0.16, 1], 0.6]],
  // 切れ込みの無い尾：ベール・ばら尾
  veil: [[0, [-1, 0.6, 0.06], 0.7], [0.14, [-1, 0.42, 0.26], 0.96], [0.36, [-1, 0.12, 0.48], 1], [0.56, [-1, -0.16, 0.66], 1], [0.78, [-0.95, -0.44, 0.8], 1], [0.92, [-0.85, -0.6, 0.82], 0.9], [1, [-0.7, -0.74, 0.7], 0.5]],
};

/** 開き尾。type は FORKS の名前。left/right を別々に張る。droop 垂れ、curl 外の葉を前へ反らせる量、open 開き、fork 切れ込みの深さ（1 で表のまま） */
export function pairedTail(m, b, col, { type, len, droop = 0, curl = 0, open = 1, fork = 1, n = 17, rows = 5, pleat = 0.03 }) {
  const L = b.SL;
  const x = b.x(1) + 0.02 * L;
  const [y1, y0] = [b.yt(1), b.yb(1)];
  for (const side of [1, -1]) {
    const keys = FORKS[type].map(([v, d, l]) => {
      const cut = 1 - (1 - l) * fork;
      const outer = sm(0.45, 1, v);
      return [v, {
        b: [x + 0.03 * L * v, y1 + (y0 - y1) * v, 0.012 * L * Math.sin(v * PI * 0.8)],
        d: [d[0], d[1], d[2] * open],
        l: cut * len * L,
        g: [curl * outer * L, (-droop * (0.5 + 0.5 * v) + curl * 0.35 * outer) * L, 0],
      }];
    });
    veil(m, keys, col, { n, rows, pleat, side });
  }
}

/** 背びれ。t0〜t1 の間に立つ。h は前の高さ、back は後ろの高さ（h に対する比）、lean 後ろへの倒れ */
export function dorsal(m, b, col, { t0 = 0.36, t1 = 0.8, h, back = 0.45, lean = 0.5, n = 12, rows = 3, peak = 0.14 }) {
  const root = (v) => { const t = t0 + (t1 - t0) * v; return [b.x(t), b.yt(t) - 0.012, 0]; };
  const L = b.SL;
  const key = (v, l, d) => [v, { b: root(v), d: [-d, 1, 0], l: l * h * L, g: [-lean * 0.16 * h * L, 0, 0] }];
  veil(m, [key(0, 0.55, lean * 1.1), key(peak, 1, lean), key(0.4, 0.82, lean * 1.15), key(0.72, back + 0.08, lean * 1.4), key(1, back, lean * 2)], col, { n, rows, pleat: 0.03, tip: 0.02 });
}

/** 尻びれ。pair で左右2枚 */
export function anal(m, b, col, { t = 0.8, w = 0.12, h, pair = true, droop = 0, n = 5, open = 0.22 }) {
  const L = b.SL;
  for (const side of pair ? [1, -1] : [1]) {
    const root = (v) => { const u = t + w * v; return [b.x(u), b.yb(u) + 0.012, pair ? 0.02 * L : 0]; };
    const z = pair ? open : 0;
    const key = (v, l, d) => [v, { b: root(v), d: [-d, -1, z], l: l * h * L, g: [-0.1 * h * L, -droop * L, 0] }];
    veil(m, [key(0, 0.7, 0.55), key(0.25, 1, 0.75), key(1, 0.5, 1.5)], col, { n, rows: 3, pleat: 0.03, side });
  }
}

/** 胸びれ・腹びれ（左右の対）。t・a は付け根の場所、dir は [後ろ, 上, 外]、w は付け根の幅 */
export function paired(m, b, col, { t, a, dir, h, w = 0.05, fan = 0.55, n = 7, rows = 3 }) {
  const L = b.SL;
  h *= 1.3;
  for (const side of [1, -1]) {
    const c = b.at(t, a, 1);
    const key = (v, l, k) => [v, { b: [c[0] - (v - 0.3) * w * L, c[1] - (v - 0.3) * w * 0.5 * L, c[2] - 0.006], d: [dir[0] + k * fan * 0.4, dir[1] + k * fan, dir[2]], l: l * h * L, g: [-0.08 * h * L, -0.06 * h * L, 0] }];
    veil(m, [key(0, 0.82, -0.55), key(0.25, 1, -0.2), key(0.6, 0.9, 0.35), key(1, 0.55, 0.9)], col, { n, rows, pleat: 0.03, side });
  }
}

/** だ円の塊。rough で表面を粒立たせる。col(k, u) は (高さの割合 -1〜1, むら 0〜1) → 色 */
export function blob(m, c, [rx, ry, rz], col, { nu = 8, nv = 6, rough = 0, seed = 1, axis = null } = {}) {
  const [ex, ey, ez] = axis ?? [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const pt = (i, j) => {
    const ph = (i / nv) * PI;
    const th = (((j % nu) + (i % 2) * 0.5) / nu) * 2 * PI;
    const k = i === 0 || i === nv ? 1 : 1 + rough * (hash(i, j % nu, seed) - 0.5) * 2;
    const q = [Math.sin(ph) * Math.cos(th) * rx * k, Math.cos(ph) * ry * k, Math.sin(ph) * Math.sin(th) * rz * k];
    return add(add(add(c, ex, q[0]), ey, q[1]), ez, q[2]);
  };
  for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) {
    const o = i % 2;
    const u = hash(i, j, seed + 3);
    const h = Math.cos(((i + 0.5) / nv) * PI);
    if (i < nv - 1) m.tri(pt(i, j), pt(i + 1, j + o), pt(i + 1, j + o - 1), col(h, u));
    if (i > 0) m.tri(pt(i, j), pt(i, j + 1), pt(i + 1, j + o), col(h, 1 - u));
  }
}

/** 目の面：中心 c から向き n に、まぶた → 虹彩 → ひとみの輪を重ねる */
export function eyeDisc(m, c, n, r, { iris = 0xd8a83a, rim = 0x3a2a20, pupil = 0x0c0c10, bulge = 0.5, N = 12, pup = 0.56 }) {
  const u = unit(cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n));
  const w = cross(n, u);
  const ring = (k, h) => Array.from({ length: N }, (_, i) => {
    const th = (i / N) * 2 * PI;
    return add(add(add(c, u, Math.cos(th) * r * k), w, Math.sin(th) * r * k), n, h * r * bulge);
  });
  const R = [ring(1.12, -0.3), ring(0.98, 0.36), ring(pup, 0.84), ring(pup * 0.5, 1)];
  const C = [rim, iris, pupil];
  for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const c1 = k === 1 ? gain(iris, 0.86 + 0.28 * hash(i, 3)) : C[k];
    m.tri(R[k][i], R[k][j], R[k + 1][i], c1);
    m.tri(R[k][j], R[k + 1][j], R[k + 1][i], c1);
  }
  const top = add(c, n, r * bulge * 1.04);
  for (let i = 0; i < N; i++) m.tri(R[3][i], R[3][(i + 1) % N], top, pupil);
  // 光の点（上寄りに1つ）
  const g = add(add(c, n, r * bulge * 1.1), w[1] > 0 ? w : w.map((v) => -v), r * 0.3);
  m.tri(add(g, u, r * 0.13), add(g, w, r * 0.15), add(g, u, -r * 0.13), 0xf4f8fa);
}

/** 目。kind：normal 普通 / tele 出目（左右へ突き出す） / up 頂天眼（突き出して真上を向く） / bubble 水泡眼（やや上向き） */
export function eyes(m, b, skin, { kind = 'normal', t = 0.125, a = 1.18, r = 0.031, out = 0.07, ...rest }) {
  const L = b.SL;
  for (const side of [1, -1]) {
    const base = b.at(t, a, side);
    const n0 = b.nrm(t, a, side);
    if (kind === 'normal') { eyeDisc(m, add(base, n0, 0.004 * L), unit([n0[0] * 0.6, n0[1] * 0.5, n0[2]]), r * L, { rim: gain(skin({ t, a, side, p: base }), 0.62), ...rest }); continue; }
    const look = { tele: [0.18, 0.06, side], up: [0.1, 1, side * 0.16], bubble: [0.12, 0.72, side * 0.7] }[kind];
    const n = unit(look);
    const go = unit(kind === 'up' ? [0.05, 0.36, side] : kind === 'bubble' ? [0.05, 0.5, side] : [0.1, 0.1, side]);
    const c = add(base, go, out * L);
    // 眼の柄：付け根が太く、先が丸い筒
    const u = unit(cross([0, 1, 0], go));
    const w = cross(go, u);
    const N = 10;
    const ring = (h, k) => Array.from({ length: N }, (_, i) => { const th = ((i + (h > 0 ? 0.5 : 0)) / N) * 2 * PI; return add(add(add(base, go, h * L), u, Math.cos(th) * k * L), w, Math.sin(th) * k * L); });
    const R = [ring(-0.02, r * 1.75), ring(out * 0.45, r * 1.42), ring(out * 0.95, r * 1.24)];
    for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const col = gain(skin({ t, a, side, p: R[k][i] }), 0.92 + 0.14 * hash(i, k));
      m.tri(R[k][i], R[k][j], R[k + 1][i], col);
      m.tri(R[k][j], R[k + 1][j], R[k + 1][i], col);
    }
    blob(m, c, [r * 1.22 * L, r * 1.22 * L, r * 1.22 * L], (h, q) => gain(skin({ t, a, side, p: c }), 0.94 + q * 0.12), { nu: 9, nv: 6 });
    eyeDisc(m, add(c, n, r * 0.94 * L), n, r * 0.84 * L, { bulge: 0.62, rim: gain(skin({ t, a, side, p: c }), 0.7), ...rest });
  }
}

/**
 * 肉瘤：頭を覆う粒の殻。amp 厚み、cap(t, a) 0〜1 で覆う範囲。
 * 粒は大きなむら＋1点おきの高低で作り、くぼみを暗くする
 */
export function wen(m, b, col, { amp = 0.05, cap, t0 = 0.015, t1 = 0.3, a1 = 2.3, nt = 12, na = 12, seed = 2 }) {
  const L = b.SL;
  const grid = [];
  for (let i = 0; i <= nt; i++) {
    const row = [];
    for (let j = -na; j <= na; j++) {
      const t = t0 + (t1 - t0) * (i / nt);
      const a = Math.abs((j + (i % 2) * 0.5) / na) * a1;
      const side = j + (i % 2) * 0.5 >= 0 ? 1 : -1;
      const k = clamp(cap(t, Math.min(a, a1)));
      const bump = 0.6 + 0.5 * noise([t * 34, a * 5, side], 1, seed) + 0.56 * (hash(i, j, seed) - 0.5);
      row.push({ p: b.out(t, Math.min(a, PI), side, (k * amp * bump - (k < 0.04 ? 0.012 : 0)) * L), t, a, side, k, bump });
    }
    grid.push(row);
  }
  const tri = (A, B, C) => {
    if (A.k + B.k + C.k < 0.06) return;
    const h = (A.bump + B.bump + C.bump) / 3;
    m.tri(A.p, B.p, C.p, gain(col({ t: A.t, a: A.a, side: A.side, p: A.p }), 0.66 + 0.4 * h));
  };
  for (let i = 0; i < nt; i++) for (let j = 0; j < na * 2; j++) {
    const [A, B, C, D] = [grid[i][j], grid[i][j + 1], grid[i + 1][j], grid[i + 1][j + 1]];
    if (i % 2) { tri(A, B, D); tri(A, D, C); } else { tri(A, B, C); tri(B, D, C); }
  }
}

/** 肉瘤の範囲：頭のてっぺん（high）・ほほと えらぶた（cheek）・口先（snout） */
export const hood = ({ high = 1, cheek = 0.8, snout = 0.5, end = 0.27 }) => (t, a) => {
  const edge = 1 - sm(end - 0.06, end, t + 0.02 * Math.sin(a * 2));
  const top = high * (1 - sm(0.85, 1.35, a)) * sm(0.03, 0.09, t);
  const side = cheek * sm(0.95, 1.3, a) * (1 - sm(1.95, 2.25, a)) * sm(0.035, 0.09, t);
  const front = snout * (1 - sm(0.06, 0.12, t)) * (1 - sm(1.15, 1.5, a));
  const eye = 1 - 0.95 * (1 - sm(0.022, 0.05, Math.hypot(t - 0.125, (a - 1.18) * 0.12)));
  return (top + side + front) * edge * eye;
};

/** 口と、えらぶたの線 */
export function face(m, b, skin, { lip = 0xe8b0a0, size = 1, gill = 0.26, dark = 0.72 }) {
  const L = b.SL;
  const c = b.at(0.012, PI / 2, 1);
  const r = (0.022 + 0.014 * b.W) * size;
  for (const k of [1, -1]) blob(m, [c[0] + 0.004, c[1] + k * r * 0.42, 0], [r * 0.75, r * 0.42, r * 1.05], (h, q) => gain(lip, 0.9 + q * 0.14), { nu: 7, nv: 4 });
  blob(m, [c[0] + r * 0.5, c[1], 0], [r * 0.3, r * 0.14, r * 0.7], () => 0x4a2620, { nu: 6, nv: 3 });
  const arc = (q) => [gill + 0.035 * Math.sin((q * 0.9 + 0.05) * PI), 0.62 + q * 1.7];
  for (const side of [1, -1]) for (let i = 0; i < 9; i++) {
    const [[t0, a0], [t1, a1]] = [arc(i / 9), arc((i + 1) / 9)];
    const w = 0.011 * Math.sin(((i + 0.5) / 9) * PI) + 0.003;
    const q = [b.out(t0, a0, side, 0.0035 * L), b.out(t1, a1, side, 0.0035 * L), b.out(t0 + w, a0, side, 0.002 * L), b.out(t1 + w, a1, side, 0.002 * L)];
    const col = gain(skin({ t: t0, a: a0, side, p: q[0] }), dark);
    m.tri(q[0], q[1], q[2], col);
    m.tri(q[1], q[3], q[2], col);
  }
}

/** 目の下の水泡（左右）。透ける膜は別の部品に作る（film）。芯は内側の淡い色 */
export function bubbles(film, b, col, { t = 0.13, a = 1.62, r = 0.12, sag = 0.02 }) {
  const L = b.SL;
  for (const side of [1, -1]) {
    const p = b.at(t, a, side);
    blob(film, [p[0] + 0.012 * L, p[1] - sag * L, p[2] + side * r * 0.5 * L], [r * 0.96 * L, r * 0.9 * L, r * L], (h, q) => mixc(gain(col, 0.9 + q * 0.12), 0xffffff, 0.12 + 0.3 * sm(0.1, 0.9, h)), { nu: 14, nv: 9, rough: 0.012 });
  }
}

/** 鼻の房（左右のポンポン） */
export function poms(m, b, col, { t = 0.045, a = 0.75, r = 0.042 }) {
  const L = b.SL;
  for (const side of [1, -1]) {
    const p = b.out(t, a, side, r * 0.72 * L);
    blob(m, [p[0] + r * 0.3 * L, p[1], p[2]], [r * L, r * L, r * L], (h, q) => gain(col, 0.74 + q * 0.4), { nu: 11, nv: 8, rough: 0.2, seed: side + 5 });
  }
}
