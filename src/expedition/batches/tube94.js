import { pipe } from '../creatureCephKit.js';
import { V } from './kit79.js';

/** 第94弾で共有する部品：Faces に足す曲がった管と、面に沿う薄い帯 */

/** 点列 pts を通る管。radius(t)（数値か [n1, n2]）、hex(t, i, j)。先は中心の1点で閉じる。返り値は芯と先の向き d */
export function tube(f, pts, radius, hex, { n = 5, steps = 8, start = false, end = true, ref } = {}) {
  const sp = pipe(pts, [1, 1], steps, ref);
  const R = sp.map((s) => { const r = radius(s.t); const [a, b] = Array.isArray(r) ? r : [r, r]; return Array.from({ length: n }, (_, i) => { const w = (i / n) * Math.PI * 2; return s.p.clone().addScaledVector(s.n1, Math.cos(w) * a).addScaledVector(s.n2, Math.sin(w) * b); }); });
  for (let j = 0; j < steps - 1; j++) for (let i = 0; i < n; i++) {
    const m = (i + 1) % n;
    const h = hex((sp[j].t + sp[j + 1].t) / 2, i, j);
    f.tri(R[j][i], R[j][m], R[j + 1][i], h); // 並び順だけで外向きになる（n1 → n2 は芯の向きのまわりの右ねじ）
    f.tri(R[j][m], R[j + 1][m], R[j + 1][i], h);
  }
  const d = sp[steps - 1].p.clone().sub(sp[steps - 2].p).normalize();
  for (const [on, j, o] of [[start, 0, sp[0].p.clone().sub(sp[1].p)], [end, steps - 1, d]]) if (on) for (let i = 0; i < n; i++) f.tri(sp[j].p, R[j][i], R[j][(i + 1) % n], hex(j ? 1 : 0, i, j), o);
  return { sp, d };
}

/** となり合う腕 A・B（t → 点）のあいだの膜。depth：付け根から張る深さ、notch：ふちのくぼみ、hex(p, j)。面の表は、芯の向きから見て A → B の外側にそろう */
export function webOf(f, A, B, { depth, notch = 0.36, nu = 4, nv = 4, hex }) {
  const at = (i, j) => { const u = i / nu; const t = (0.02 + (depth * j) / nv) * (1 - notch * Math.sin(Math.PI * u) ** 0.8 * (j / nv)); return A(t).clone().lerp(B(t), u); };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const [a, b, d, e] = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)];
    f.tri(a, b, d, hex(a, j)); f.tri(b, e, d, hex(e, j));
  }
}

/** 点列 P を結ぶ薄い帯（幅の向き W[k]、半幅 w(t)）。表裏の両方から見える前提の1枚の面 */
export function ribbon(f, P, W, w, hex, out = null) {
  const L = P.length - 1;
  const e = P.map((p, k) => [p.clone().addScaledVector(W[k], w(k / L)), p.clone().addScaledVector(W[k], -w(k / L))]);
  for (let k = 0; k < L; k++) {
    const h = hex((k + 0.5) / L);
    const o = out?.(P[k]) ?? null;
    f.tri(e[k][0], e[k][1], e[k + 1][0], h, o); f.tri(e[k][1], e[k + 1][1], e[k + 1][0], h, o);
  }
}
export { V };
