import { clamp, lerp, sm } from './body.js';

export const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
export const mix = (c, d, k) => [lerp(c[0], d[0], k), lerp(c[1], d[1], k), lerp(c[2], d[2], k)];
export const gain = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
/** 0〜1 の決まった乱数 */
export const hash = (n, s = 0) => {
  const x = Math.sin(n * 91.73 + s * 37.11) * 43758.5453;
  return x - Math.floor(x);
};
/** なめらかなまだら（-1〜1 くらい）。t は体長方向、v は高さ方向（体高比）、s は品種ごとの番号 */
function wave(t, v, s) {
  const a = s * 2.399;
  return (Math.sin(9.1 * t + 3.3 * v + a) + Math.sin(15.7 * t - 5.9 * v + 1.7 * a) * 0.8 + Math.sin(6.3 * v + 21 * t + 2.3 * a) * 0.55 + Math.sin(4.1 * t + 9.7 * v - a) * 0.5) / 2;
}
const ramp = (steps, u) => {
  let i = 0;
  while (i < steps.length - 2 && u > steps[i + 1][0]) i++;
  const [p, q] = [steps[i], steps[i + 1]];
  return mix(rgb(p[1]), rgb(q[1]), clamp((u - p[0]) / (q[0] - p[0]), 0, 1));
};

/** 体の色。返り値 paint(t, y, z, side) は、うろこの縁・ラメを足す前の地色（sRGB 0〜255） */
export function makePaint(L, body) {
  const D = body.S.depth * body.SL;
  const HL = body.HL;
  return (t, y, z, side) => {
    const s = body.sec(clamp(t, 0, 1.04));
    const u = clamp((s.yt - y) / (s.yt - s.yb), 0, 1);
    const v = -y / D;
    let c = ramp(L.base, u);
    for (const q of L.kois ?? []) {
      if (t < (q.t0 ?? 0)) continue;
      const span = sm((q.u0 ?? -0.1) - 0.06, (q.u0 ?? -0.1) + 0.06, u) * (1 - sm((q.u1 ?? 1.1) - 0.06, (q.u1 ?? 1.1) + 0.06, u));
      c = mix(c, rgb(q.hex), sm(q.thr - q.soft, q.thr + q.soft, wave(t, v, q.seed)) * span);
    }
    for (const [bt, bu, r, hex, sd, seed] of L.blobs ?? []) {
      if (sd !== side) continue;
      const [dx, dy] = [(t - bt) * body.SL, (u - bu) * (s.yt - s.yb)];
      const a = Math.atan2(dy, dx);
      const rim = r * (1 + 0.2 * Math.sin(a * 2 + seed) + 0.14 * Math.sin(a * 5 + seed * 2.3));
      c = mix(c, rgb(hex), 1 - sm(rim * 0.86, rim * 1.08, Math.hypot(dx, dy)));
    }
    if (L.head) c = mix(c, rgb(L.head[0]), L.head[1] * (1 - sm(L.head[2] - 0.06, L.head[2] + 0.05, t + 0.1 * u)) * (1 - 0.75 * sm(0.55, 0.95, u)));
    if (L.cheek) c = mix(c, rgb(L.cheek[0]), L.cheek[1] * Math.exp(-(((t - HL * 0.76) / 0.05) ** 2) - ((u - 0.52) / 0.2) ** 2));
    if (L.tailTint) c = mix(c, rgb(L.tailTint), 0.55 * sm(0.93, 1.0, t));
    if (L.lit) {
      // 体外光：背の正中をまたぐ帯。真上から見た幅（体の幅に対する比）で決める
      const { hex, w, t0, t1, k } = L.lit;
      const half = (w / 0.68) * (1 - 0.72 * sm(0.45, t1 + 0.04, t)) * sm(t0 - 0.03, t0 + 0.12, t) ** 0.6;
      const q = Math.abs(z) / Math.max(1e-5, s.w);
      if (y > s.ym) c = mix(c, rgb(hex), Math.min(0.95, k + 0.22) * (1 - sm(half * 0.86, half * 1.14 + 0.02, q)) * (1 - sm(t1 - 0.01, t1 + 0.05, t)) * sm(t0 - 0.02, t0 + 0.02, t));
    }
    return c;
  };
}

/** うろこ1枚ぶんのラメの色（無ければ null）。ラメは、うろこ1枚ごとに虹色素胞が光る表現 */
export function lameOf(L, t, u, seed) {
  for (const q of L.lames ?? []) {
    const { pal, dens, u1 = 0.62, k = 0.85, t0 = 0.1 } = q;
    if (t < t0 || hash(seed, 5) >= dens * 1.12 * (1 - sm(u1 - 0.1, u1 + 0.12, u))) continue;
    return { hex: rgb(pal[Math.floor(hash(seed, 9) * pal.length)]), k: k * (0.62 + 0.38 * hash(seed, 13)) };
  }
  return null;
}
