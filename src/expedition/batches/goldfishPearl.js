import { PI, add, gain, hash, mixc, sm } from './goldfishKit.js';
import { edgeOf } from './goldfishBody.js';

/**
 * 金魚の品種（第95弾）の共有部品 4：パールうろこの胴（ピンポンパール・浜錦・穂竜）。
 *   なめらかな下地の上に、だ円の粒を1枚ずつ離して並べる。粒のまん中は石灰質で白く、すき間に地の色が見える（英国の統一基準の図の並び）。
 *   胴の後ろが急に立ち上がるので、輪は t ではなく、面に沿った長さで等分する。
 */
export function pearlSkin(m, b, paint, { h = 0.34, N = 22, rows = 13, sides = 6, base = [16, 10] } = {}) {
  const edge = edgeOf(b);
  const L = b.SL;
  const surf = (t, a, side) => {
    const p = b.at(Math.min(t, 1), a, side);
    if (t > 1) { p[0] -= (t - 1) * L; p[2] *= 1 - 26 * (t - 1); }
    return p;
  };
  const cache = new Map();
  /** 角度 a の線を、えらぶたの下から尾の付け根まで長さで等分する。len 全長、at(u) → t */
  const line = (a) => {
    const id = a.toFixed(4);
    if (cache.has(id)) return cache.get(id);
    const [from, to, K] = [edge(a) - 0.022, 0.985 + 0.04 * Math.sin(a) ** 2, 48];
    const sum = [0];
    let last = surf(from, a, 1);
    for (let k = 1; k <= K; k++) { const p = surf(from + ((to - from) * k) / K, a, 1); sum.push(sum[k - 1] + Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2])); last = p; }
    const at = (u) => {
      const s = Math.min(1, Math.max(0, u)) * sum[K];
      let k = 1;
      while (k < K && sum[k] < s) k++;
      return from + ((to - from) * (k - 1 + (s - sum[k - 1]) / (sum[k] - sum[k - 1] || 1))) / K;
    };
    const out = { len: sum[K], at };
    cache.set(id, out);
    return out;
  };
  /** u 前後（0〜1）、w まわり（0〜1）→ { t, a, side, p } */
  const spot = (u, w) => {
    let a = (((w % 1) + 1) % 1) * 2 * PI;
    const side = a > PI ? -1 : 1;
    if (side < 0) a = 2 * PI - a;
    const t = line(a).at(u);
    return { t, a, side, p: surf(t, a, side) };
  };
  // 下地：粒のすき間に見える地の色
  const [Nb, Rb] = base;
  const g = (i, j) => spot(i / Rb, (j + (i % 2 ? 0.5 : 0)) / Nb);
  const skin = (s) => gain(paint(s), 0.9);
  for (let i = 1; i <= Rb; i++) for (let j = 0; j < Nb; j++) {
    const o = i % 2;
    const [p, q] = [g(i, j), g(i, j + 1)];
    const c = skin(spot((i - 0.3) / Rb, (j + 0.5 + (o ? 0.5 : 0)) / Nb));
    m.tri(p.p, q.p, g(i - 1, j + o).p, c);
    if (i < Rb) m.tri(q.p, p.p, g(i + 1, j + o).p, c);
  }
  // 粒：縁は面に沿わせて少し沈め、まん中を持ち上げる
  for (let i = 0; i < rows; i++) for (let j = 0; j < N; j++) {
    const [u, w] = [(i + 0.72) / (rows + 0.35), (j + (i % 2 ? 0.5 : 0)) / N];
    const s = spot(u, w);
    if (s.t > 0.985) continue;
    const next = spot(u, w + 0.5 / N).p;
    const across = Math.hypot(next[0] - s.p[0], next[1] - s.p[1], next[2] - s.p[2]);
    const along = (line(s.a).len / (rows + 0.35)) * 0.5;
    if (across < 0.011) continue;
    const n = b.nrm(s.t, s.a, s.side);
    const kt = Math.min(1.12, (across * 1.35) / along); // 胴まわりがすぼまる所では、粒も短くする
    const rim = Array.from({ length: sides }, (_, k) => {
      const f = (k / sides) * 2 * PI;
      return add(spot(u + (Math.cos(f) * 0.5 * kt) / (rows + 0.35), w + (Math.sin(f) * 0.46) / N).p, n, -0.007);
    });
    const peak = add(s.p, n, h * Math.min(across, along));
    const c = paint(s);
    const pearl = mixc(c, 0xfffbf4, 0.64);
    for (let k = 0; k < sides; k++) {
      const f = ((k + 0.5) / sides) * 2 * PI;
      const up = 0.5 + 0.5 * Math.cos(f); // 後ろ側の面ほど白い
      m.tri(rim[k], rim[(k + 1) % sides], peak, gain(mixc(c, pearl, 0.4 + 0.6 * sm(0.15, 0.85, up)), 0.98 + 0.05 * hash(i, j, k)));
    }
  }
}
