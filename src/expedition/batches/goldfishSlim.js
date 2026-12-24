import { PI, add, clamp, curve, gain, hash, makeBody, sm, veil } from './goldfishKit.js';
import { blob } from './goldfishParts.js';

/**
 * 金魚の品種（第95弾）：紡錘形（和金型）の体。フナ属の計測値（標準体長比）に合わせる。
 *   頭長 0.29・吻 0.09・眼径 0.06・尾柄の長さと高さ 各 0.16・背びれの起点 0.48／基底 0.36・腹びれ 0.48・尻びれ 0.745
 *   うろこの無い頭（えらぶたの後ろの縁が浮く）と、うろこの胴を別に張る。数値の出典は docs/model/batches/95.md
 */
//          吻端  .008   .02   .04   .07   .11   .16   .22   .29   .38   .47   .56   .65   .74   .82   .88   .94   尾筒
const TS = [0, 0.008, 0.02, 0.04, 0.07, 0.11, 0.16, 0.22, 0.29, 0.38, 0.47, 0.56, 0.65, 0.74, 0.82, 0.88, 0.94, 1];
export const SLIM = {
  // 和金・フナ型：ひたいから背びれの起点までなだらかに上がり、いちばん高いのは背びれの起点
  wakin: {
    T: TS,
    top: [0.05, 0.095, 0.127, 0.163, 0.205, 0.255, 0.315, 0.385, 0.455, 0.52, 0.54, 0.52, 0.47, 0.4, 0.315, 0.25, 0.215, 0.215],
    bot: [0.05, 0.09, 0.118, 0.15, 0.19, 0.24, 0.298, 0.36, 0.413, 0.455, 0.465, 0.45, 0.41, 0.34, 0.255, 0.205, 0.185, 0.2],
    wid: [0.14, 0.25, 0.35, 0.47, 0.61, 0.76, 0.89, 0.97, 1, 1, 0.98, 0.92, 0.81, 0.66, 0.5, 0.37, 0.24, 0.1],
  },
  // 胴の詰まった型：首の後ろから背が盛り上がり、尾柄が太い（地金・庄内金魚・オーロラ）
  stout: {
    T: TS,
    top: [0.045, 0.087, 0.117, 0.152, 0.195, 0.25, 0.32, 0.41, 0.48, 0.53, 0.545, 0.525, 0.475, 0.405, 0.32, 0.255, 0.22, 0.215],
    bot: [0.045, 0.083, 0.11, 0.143, 0.187, 0.242, 0.308, 0.385, 0.43, 0.455, 0.46, 0.45, 0.415, 0.345, 0.255, 0.2, 0.175, 0.185],
    wid: [0.13, 0.23, 0.33, 0.45, 0.59, 0.74, 0.88, 0.97, 1, 1, 0.97, 0.91, 0.81, 0.67, 0.5, 0.37, 0.24, 0.1],
  },
};

/** 頭の後ろの縁（えらぶたの縁）の位置：背 → えらぶたのいちばん後ろ → のど */
const edge = curve([[0, 0.232], [0.55, 0.236], [1.05, 0.272], [1.5, 0.29], [1.95, 0.282], [2.4, 0.245], [2.8, 0.2], [PI, 0.185]]);
/** えらぶたの盛り上がり（縁で止まる）。背とのどでは体の面に沿う */
const lift = (a) => sm(0.7, 1.15, a) * (1 - sm(2.2, 2.75, a));

export const slimBody = (s) => makeBody({ ...SLIM[s.shape], ...s, low: s.low ?? 1.06, box: s.box ?? 0.9 });

/** 頭：うろこの無いなめらかな面。前鰓蓋の溝・えらぶたのふくらみと縁・鼻孔・口 */
export function slimHead(m, b, paint, { lip, dark = 0.8 }) {
  const L = b.SL;
  const M = 12; // 片側の分割
  const U = [0.035, 0.085, 0.15, 0.24, 0.34, 0.45, 0.56, 0.67, 0.72, 0.81, 0.91, 1, 1.018];
  const relief = (u, a) => {
    const k = lift(a);
    const groove = -0.0035 * sm(0.62, 0.67, u) * (1 - sm(0.67, 0.72, u));
    const cheek = 0.004 * sm(0.4, 0.55, u) * (1 - sm(0.6, 0.67, u));
    const plate = 0.0065 * sm(0.67, 0.8, u) * (u > 1 ? -0.6 : 1);
    return (0.0015 + k * (groove + cheek + plate)) * (u > 1 ? 1 : sm(0.02, 0.2, u) * 0.7 + 0.3);
  };
  const P = (i, j, side) => { const a = (j / M) * PI; return b.out(U[i] * edge(a), clamp(a, 0.0001, PI - 0.0001), side, relief(U[i], a) * L); };
  const skin = (t, a, side, p) => (t < 0.05 ? paint({ t: 0.11, a: a < 1.75 ? 1.25 : 2.45, side: 1, p: b.at(0.11, a < 1.75 ? 1.25 : 2.45, 1), snout: true }) : paint({ t, a, side, p }));
  const tip = b.at(0, PI / 2, 1);
  tip[2] = 0;
  for (const side of [1, -1]) for (let j = 0; j < M; j++) {
    const a = ((j + 0.5) / M) * PI;
    for (let i = -1; i < U.length - 1; i++) {
      const [p, q] = [P(i + 1, j, side), P(i + 1, j + 1, side)];
      const k = lift(a);
      // 色は三角形ごとに取る（2枚で同じ色にすると、斑が四角く見える）
      const face = (A, B, C, du, da) => {
        const u = i < 0 ? 0.02 : U[i] + (U[i + 1] - U[i]) * du;
        const aa = ((j + da) / M) * PI;
        let c = skin(u * edge(aa), aa, side, [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3, (A[2] + B[2] + C[2]) / 3]);
        if (i === 7) c = gain(c, 1 - (1 - dark) * 0.8 * k); // 前鰓蓋の溝
        else if (i === U.length - 2) c = gain(c, 1 - (1 - dark) * 1.5 * k); // えらぶたの縁の影
        else if (i > 7) c = gain(c, 1 + 0.035 * k); // えらぶたの面
        m.tri(A, B, C, gain(c, 0.985 + 0.03 * hash(i, j, side + du)));
      };
      if (i < 0) { face(tip, p, q, 0.5, 0.5); continue; }
      const [r, s] = [P(i, j, side), P(i, j + 1, side)];
      if ((i + j) % 2) { face(r, s, p, 0.33, 0.4); face(s, q, p, 0.67, 0.6); } else { face(r, s, q, 0.33, 0.6); face(r, q, p, 0.67, 0.4); }
    }
  }
  // 口：先端にあり、口角がやや下がる。くちびるは低い
  const r = 0.0155 + 0.02 * b.W;
  const y = tip[1];
  blob(m, [tip[0] - 0.0035, y + r * 0.34, 0], [r * 0.6, r * 0.34, r * 0.92], (h, q) => gain(lip, 0.94 + q * 0.1), { nu: 8, nv: 4 });
  blob(m, [tip[0] - 0.0065, y - r * 0.4, 0], [r * 0.58, r * 0.32, r * 0.84], (h, q) => gain(lip, 0.88 + q * 0.1), { nu: 8, nv: 4 });
  for (const side of [1, -1]) {
    const line = [[0.004, 1.6, 0.0028], [0.015, 1.7, 0.0034], [0.028, 1.8, 0.003], [0.039, 1.88, 0.0008]].map(([t, a, w]) => { const p = b.out(t, a, side, 0.0032 * L); return [add(p, [0, w, 0]), add(p, [0, -w, 0])]; });
    const c = gain(skin(0.04, 1.8, side, line[1][0]), 0.52);
    for (let i = 0; i < 3; i++) { m.tri(line[i][0], line[i][1], line[i + 1][0], c); m.tri(line[i][1], line[i + 1][1], line[i + 1][0], c); }
    // 鼻孔：前後2つの孔を、皮のひだが分ける
    const n = b.out(0.066, 0.86, side, 0.001 * L);
    const sc = skin(0.066, 0.86, side, n);
    blob(m, n, [0.0088 * L, 0.0045 * L, 0.0062 * L], () => gain(sc, 0.42), { nu: 6, nv: 3 });
    blob(m, add(n, [0.0045 * L, 0.0035 * L, side * 0.001 * L]), [0.0035 * L, 0.0058 * L, 0.0055 * L], () => gain(sc, 0.96), { nu: 5, nv: 3 });
  }
}

/** うろこの胴：えらぶたの下から尾の付け根まで。ひし形1枚＝うろこ1枚（側線の上に約18枚）。後ろの端は、尾びれの根元へ丸く入る */
export function slimScales(m, b, paint, { N = 16, rows = 36, contrast = 0.07, pearl = 0 } = {}) {
  const spot = (i, j) => {
    const w = ((j + (i % 2 ? 0.5 : 0)) / N) * 2 * PI;
    let a = ((w % (2 * PI)) + 2 * PI) % (2 * PI);
    const side = a > PI ? -1 : 1;
    if (side < 0) a = 2 * PI - a;
    const from = edge(a) - 0.022;
    const to = 0.985 + 0.04 * Math.sin(a) ** 2;
    return [from + (to - from) * (i / rows), a, side];
  };
  const pt = (i, j) => {
    const [t, a, side] = spot(i, j);
    const p = b.at(Math.min(t, 1), a, side);
    if (t > 1) { p[0] -= (t - 1) * b.SL; p[2] *= 0.35; }
    return p;
  };
  for (let i = 1; i <= rows; i++) for (let j = 0; j < N; j++) {
    const o = i % 2;
    const [t, a, side] = spot(i, j + 0.5);
    const [p, q, fore] = [pt(i, j), pt(i, j + 1), pt(i - 1, j + o)];
    const mid = b.at(Math.min(t, 1), a, side);
    const c = paint({ t, a, side, p: mid });
    const k = contrast * (0.75 + 0.5 * Math.sin(a));
    const jit = 1 + (hash(i, j, side) - 0.5) * 0.05;
    const line = Math.abs(a - PI / 2) < 0.02 ? 0.86 : 1; // 側線：孔のあるうろこの列
    m.tri(p, q, fore, gain(c, (1 - k) * jit * line));
    if (i < rows) m.tri(q, p, pt(i + 1, j + o), gain(c, (1 + k * 0.6) * jit));
  }
}

/** 一枚尾：条が上下の葉へ広がってから後ろへ流れる。sweep 流れ、mid 切れ込みの底、round 葉先の丸み、droop 垂れ */
export function slimTail(m, b, col, { len, mid, up = 0.6, round = 0.1, droop = 0, low = 1, sweep = 0.12, n = 22, rows = 4, pleat = 0.01 }) {
  const L = b.SL;
  const [y1, y0] = [b.yt(1) * 0.97, b.yb(1) * 0.97];
  const at = (v) => [b.x(1) + 0.012 * L - 0.028 * L * Math.sin(v * PI), y1 + (y0 - y1) * v, 0];
  const key = (v, d, l) => [v, { b: at(v), d: [-1, d, 0], l: l * L, g: [-0.25 * sweep * Math.abs(d) * l * L, (-Math.sign(d) * sweep * l - droop * l) * L, 0] }];
  const f = 0.72 + round;
  veil(m, [
    key(0, up * 1.5, len * 0.2), key(0.05, up * 1.34, len * 0.72), key(0.12, up * 1.2, len), key(0.12 + round * 0.9, up * 0.94, len * f), key(0.36, up * 0.5, mid + (len * f - mid) * 0.36),
    key(0.5, 0, mid),
    key(0.64, -up * 0.5 * low, mid + (len * low * f - mid) * 0.36), key(0.88 - round * 0.9, -up * 0.94 * low, len * low * f), key(0.88, -up * 1.2 * low, len * low), key(0.95, -up * 1.34 * low, len * low * 0.72), key(1, -up * 1.5 * low, len * low * 0.2),
  ], col, { n, rows, pleat });
}

/** 背びれ：基底が長く、前端の硬い条がいちばん高い。縁はまっすぐか、わずかに凹む。hollow 凹み、back 後ろの高さ */
export function slimDorsal(m, b, col, { t0 = 0.475, t1 = 0.84, h, back = 0.42, lean = 0.6, hollow = 0.08, n = 18, rows = 3 }) {
  const L = b.SL;
  const root = (v) => { const t = t0 + (t1 - t0) * v; return [b.x(t), b.yt(t) - 0.01, 0]; };
  const key = (v, l, d) => [v, { b: root(v), d: [-d, 1, 0], l: l * h * L, g: [-0.14 * h * l * L, -0.02 * h * L, 0] }];
  const edgeAt = (v) => 1 + (back - 1) * v - hollow * Math.sin(v * PI);
  veil(m, [key(0, 0.42, lean * 1.25), key(0.05, 0.82, lean * 1.05), key(0.1, 1, lean), ...[0.25, 0.42, 0.6, 0.8].map((v) => key(v, edgeAt(v), lean * (1 + v * 0.5))), key(1, back, lean * 1.9)],
    (q) => gain(col(q), q.i < 2 ? 0.9 : 1), { n, rows, pleat: 0.022, tip: 0.012 });
}

/** 尻びれ：基底は短い。前の角がいちばん長い */
export function slimAnal(m, b, col, { t = 0.745, w = 0.1, h, droop = 0, pair = false, open = 0.2, n = 8 }) {
  const L = b.SL;
  for (const side of pair ? [1, -1] : [1]) {
    const root = (v) => [b.x(t + w * v), b.yb(t + w * v) + 0.01, pair ? 0.014 * L : 0];
    const key = (v, l, d) => [v, { b: root(v), d: [-d, -1, pair ? open : 0], l: l * h * L, g: [-0.1 * h * L, -droop * L, 0] }];
    veil(m, [key(0, 0.5, 0.6), key(0.14, 1, 0.7), key(0.5, 0.74, 0.95), key(1, 0.46, 1.5)], col, { n, rows: 3, pleat: 0.022, side });
  }
}

/** 胸びれ・腹びれ：付け根が細く、先の丸いへら形。point で先をとがらせる。len は長さ、dir は [後ろ, 上, 外] */
export function slimPair(m, b, col, { t, a, dir, len, w = 0.034, fan = 0.34, point = 0, n = 9, rows = 3 }) {
  const L = b.SL;
  for (const side of [1, -1]) {
    const c = b.at(t, a, 1);
    const key = (v, l, k) => [v, {
      b: [c[0] - (v - 0.4) * w * 0.7 * L, c[1] - (v - 0.4) * w * L, c[2] - 0.005],
      d: [dir[0] - Math.abs(k) * 0.04, dir[1] - k * fan, dir[2] - k * fan * 0.25], l: l * len * L, g: [-0.05 * len * L, k * 0.07 * len * L, 0],
    }];
    veil(m, [key(0, 0.7, -1), key(0.1, 0.93, -0.8), key(0.28, 1, -0.4), key(0.52, 0.96 - 0.22 * point, 0.1), key(0.78, 0.82 - 0.34 * point, 0.62), key(1, 0.56 - 0.24 * point, 1.1)], (q) => gain(col(q), q.i === 0 ? 0.92 : 1), { n, rows, pleat: 0.022, side });
  }
}

/** 紡錘形の品種のひれの標準値（標準体長比） */
export const SLIM_FINS = {
  dor: { h: 0.19 }, ana: { h: 0.16 },
  pec: { t: 0.285, a: 2.2, dir: [-0.86, -0.3, 0.5], len: 0.19 },
  pel: { t: 0.48, a: 2.74, dir: [-0.8, -0.56, 0.26], len: 0.185 },
};
