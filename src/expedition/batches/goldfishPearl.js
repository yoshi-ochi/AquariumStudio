import { add, clamp, gain, hash, mixc, sm } from './goldfishKit.js';
import { trunk } from './goldfishBody.js';

/**
 * 金魚の品種（第95弾）の共有部品 4：パールうろこの胴（ピンポンパール・浜錦・穂竜）。
 *   うろこの区画を、すき間なく半歩ずらして並べる（となりと角を共有する）。まん中が石灰質で白く盛り上がり、縁へ向かって地の色になる。
 *   色は頂点ごとに付けて、1枚の中でなめらかに変える（1面1色で縁取ると、サッカーボールのように見える）。
 *   盛り上がりの頂は少し後ろ上に寄せ、大きさ・高さ・白さを1枚ずつわずかに変える（そろいすぎると蜂の巣に見える）。
 */
export function pearlSkin(m, b, paint, { h = 0.42, N = 22, rows = 13 } = {}) {
  const at = trunk(b);
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  // 区画の角：[前後（列の間隔に対する比）, まわり（1枚の幅に対する比）]
  const HEX = [[-2 / 3, 0], [-1 / 3, 0.5], [1 / 3, 0.5], [2 / 3, 0], [1 / 3, -0.5], [-1 / 3, -0.5]];
  for (let i = 0; i <= rows; i++) for (let j = 0; j < N; j++) {
    const w = (j + (i % 2 ? 0.5 : 0)) / N;
    const s = at(i / rows, w);
    const rim = HEX.map(([du, dw]) => { const u = clamp((i + du) / rows); return { u, p: at(u, w + dw / N).p }; });
    const size = Math.min(dist(rim[1].p, rim[5].p), dist(rim[0].p, rim[3].p)) / 2;
    const rise = sm(0, 1.2, i) * sm(0, 1.2, rows - i);
    const r = hash(i, j, 3);
    const top = at(clamp((i + 0.1 * rise) / rows), w).p;
    const peak = add(top, b.nrm(s.t, s.a, s.side), h * size * rise * (0.85 + 0.3 * r));
    const c = gain(paint(s), 0.98 + 0.04 * hash(i, j));
    const edge = gain(c, 0.9);
    const pearl = mixc(c, 0xfff6ea, (0.22 + 0.36 * rise) * (0.88 + 0.24 * r));
    for (let k = 0; k < 6; k++) {
      const [p, q] = [rim[(k + 1) % 6], rim[k]];
      if (p.u === q.u && p.u === i / rows) continue; // 前後の端で、つぶれる面
      m.tri(p.p, q.p, peak, [edge, edge, pearl]);
    }
  }
}
