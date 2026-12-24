import { SHAPES, TOP, TOP_MIRROR, TOP_ROUND, BOTTOM, BOTTOM_ROUND, WIDTH } from './spec.js';

export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** 0〜1 になめらかに立ち上がる */
export const sm = (a, b, x) => {
  const k = clamp((x - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};
const spow = (x, e) => Math.sign(x) * Math.abs(x) ** e;

/** 点を通るなめらかな曲線（単調な区間は行き過ぎない） */
export function curve(pts) {
  const n = pts.length;
  const d = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (p[0] - pts[i][0]));
  const m = pts.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return (x) => {
    let i = 0;
    while (i < n - 2 && x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0];
    const t = clamp((x - pts[i][0]) / h, 0, 1);
    return (1 + 2 * t) * (1 - t) ** 2 * pts[i][1] + t * (1 - t) ** 2 * h * m[i] + t * t * (3 - 2 * t) * pts[i + 1][1] + t * t * (t - 1) * h * m[i + 1];
  };
}

const NT = 210;
const NA = 48;
const T1 = 1.05;

/**
 * 体の面。t は吻端 0 → 尾びれの付け根 1、a は体側の中央からの弧の長さ（背が負、腹が正。全長 1 の単位）。
 * at(t, a, side, h) は面から h だけ外の点と法線を返す
 */
export function makeBody(shape, fins) {
  const S = SHAPES[shape];
  const SL = Math.min(S.SL, fins.SL ?? 1);
  const k = S.depth / 0.25;
  const HL = S.HL;
  const n = S.count;
  // 頭が大きい体型では、輪郭の頭の部分を引き伸ばす
  const warp = (t) => (t < HL ? (t * 0.265) / HL : 0.265 + ((t - HL) * 0.735) / (1 - HL));
  const [top, bot, wid] = [S.round ? TOP_ROUND : S.mirror ? TOP_MIRROR : TOP, S.round ? BOTTOM_ROUND : BOTTOM, WIDTH].map(curve);
  const grow = (t, e) => k ** (lerp(0.62, 1, sm(0, HL * 1.4, t)) * lerp(1, 0.5, sm(0.72, 0.98, t)) * e);
  const sec = (t) => {
    const p = warp(t);
    const g = S.round ? SL : grow(t, 1) * SL;
    const q = S.round ? t : p;
    const [yt, yb] = [top(q) * g, bot(q) * (S.mirror ? lerp(1, 0.9, sm(0.2, 0.5, p)) : 1) * g];
    return { yt, yb, ym: yb + (yt - yb) * (S.mirror ? lerp(0.58, 0.5, sm(0.2, 0.5, p)) : lerp(0.6, 0.5, sm(0.6, 0.95, p))), w: wid(p) * grow(t, 0.6) * SL, et: lerp(0.62, 0.86, sm(0.08, 0.5, p)), eb: lerp(0.82, 1.02, sm(0.2, 0.7, p)) };
  };
  const point = (t, th) => {
    const s = sec(t);
    const [c, z] = [Math.cos(th), Math.sin(th)];
    const up = c >= 0;
    return [0.5 - t * SL, s.ym + spow(c, up ? s.et : s.eb) * (up ? s.yt - s.ym : s.ym - s.yb), s.w * spow(z, up ? s.et : s.eb)];
  };
  // 弧の長さ ⇔ 角度の表
  const table = Array.from({ length: NT + 1 }, (_, i) => {
    const arc = [0];
    let p = point((i / NT) * T1, 0);
    for (let j = 1; j <= NA; j++) {
      const q = point((i / NT) * T1, (j / NA) * Math.PI);
      arc.push(arc[j - 1] + Math.hypot(q[1] - p[1], q[2] - p[2]));
      p = q;
    }
    return arc;
  });
  const pick = (t) => {
    const f = clamp(t / T1, 0, 1) * NT;
    const i = Math.min(NT - 1, Math.floor(f));
    return [table[i], table[i + 1], f - i];
  };
  const mix = (t, j) => {
    const [p, q, f] = pick(t);
    return lerp(p[j], q[j], f);
  };
  const U = (t) => mix(t, NA / 2);
  const W = (t) => mix(t, NA) - U(t);
  const angle = (t, a) => {
    const [p, q, f] = pick(t);
    const goal = clamp(U(t) + a, 0, mix(t, NA));
    let [lo, hi] = [0, NA];
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (lerp(p[mid], q[mid], f) <= goal) lo = mid;
      else hi = mid;
    }
    const [x, y] = [lerp(p[lo], q[lo], f), lerp(p[hi], q[hi], f)];
    return ((lo + (y > x ? clamp((goal - x) / (y - x), 0, 1) : 0)) / NA) * Math.PI;
  };
  const byAngle = (t, th, side = 1, h = 0) => {
    const p = point(t, th);
    const [a, b] = [point(t - 0.006, th), point(t + 0.006, th)];
    const [c, d] = [point(t, th - 0.05), point(t, th + 0.05)];
    const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - c[0], d[1] - c[1], d[2] - c[2]]];
    let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const out = N[1] * (p[1] - sec(t).ym) + N[2] * p[2] < 0 ? -1 : 1;
    const l = (Math.hypot(...N) || 1) * out;
    N = [N[0] / l, N[1] / l, N[2] / l];
    return { p: [p[0] + N[0] * h, p[1] + N[1] * h, side * Math.max(0, p[2] + N[2] * h)], n: [N[0], N[1], N[2] * side], t, side };
  };
  // うろこの列の間隔：背びれ・尻びれの付け根で列が減り、尾柄では tail の数になる
  const [d0, d1] = S.mirror ? [0.6, 0.87] : [0.76, 0.85];
  const gapU = (t) => lerp(U(Math.min(t, d0)) / n.up, U(Math.max(t, d1)) / n.tail[0], clamp((t - d0) / (d1 - d0), 0, 1));
  const gapL = (t) => lerp(W(Math.min(t, 0.58)) / n.low, W(Math.max(t, 0.87)) / n.tail[1], clamp((t - 0.58) / 0.29, 0, 1));
  const row = (t, r) => (r < 0 ? r * gapU(t) : r * gapL(t));
  return { S, SL, HL, k, sec, U, W, row, byAngle, X: (t) => 0.5 - t * SL, at: (t, a, side = 1, h = 0) => byAngle(t, angle(t, a), side, h) };
}
