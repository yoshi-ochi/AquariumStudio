import { V, Faces, mix, rng, bend, sides, pipe, bloom, bud, done, clamp } from './kit88.js';

/** 第88弾：ムチカラマツ（参照なし型）。数値の出どころは docs/model/batches/88.md */
export function muchikaramatsu(c) {
  const { body, fin } = c.colors;
  const f = new Faces();
  const r = rng(8802);
  const green = mix(fin, 0xb4cc3c, 0.62);
  // うねり：巻きの大きさも間隔もそろえない（規則正しいらせんにはならない）
  const P = bend([V(0, 0, 0), V(0.01, 0.1, 0.005), V(0.05, 0.22, 0.03), V(0.06, 0.33, 0.085), V(-0.01, 0.43, 0.11), V(-0.085, 0.53, 0.05), V(-0.09, 0.64, -0.05), V(-0.02, 0.74, -0.1), V(0.09, 0.81, -0.075), V(0.17, 0.89, 0.0), V(0.165, 0.965, 0.09), V(0.08, 1.0, 0.125), V(-0.005, 0.975, 0.085), V(0.005, 0.92, 0.035), V(0.06, 0.9, 0.045)], 76);
  const N = P.length - 1;
  const R = (t) => 0.0088 * (1 - 0.55 * t) * (t > 0.985 ? 0.5 : 1) + 0.006 * clamp(1 - t * 22);
  pipe(f, P, R, (k, a) => mix(mix(body, 0x5a4420, 0.3 * (a % 2)), green, 0.25 + 0.25 * r()), { n: 5 });
  const at = (t) => { const q = clamp(t) * N; const k = Math.min(N - 1, Math.floor(q)); return P[k].clone().lerp(P[k + 1], q - k); };
  const n = 330;
  for (let k = 0; k < n; k++) {
    const t = 0.035 + (0.962 * (k + 0.5)) / n;
    const a = k * 2.39996 + 0.4 * r();
    const d = at(t + 0.008).sub(at(t - 0.008)).normalize();
    const [e1, e2] = sides(d);
    const o = e1.multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a));
    const p = at(t).addScaledVector(o, R(t) * 0.75);
    const s = (0.9 + 0.3 * r()) * (1 - 0.25 * t);
    // 6本の触手：むちに沿う2本が長く、ほかは外へ立つ
    bloom(f, p, o, { R: 0.0185 * s, h: 0.0125 * s, r0: 0.0062 * s, h0: 0.003, n: 6, w: 0.92, turn: r(), hex: (j) => mix(green, j % 2 ? 0xf0f0a0 : 0x8a9a30, j % 2 ? 0.45 : 0.25) });
    if (k % 3 === 0) bud(f, p.clone().addScaledVector(o, 0.005), 0.0042, 0xf0e8a8);
  }
  // 付着部
  pipe(f, [V(0, -0.004, 0), V(0, 0.006, 0), V(0, 0.022, 0)], [0.042, 0.032, 0.013], () => mix(body, 0x4a3a20, 0.35 + 0.2 * r()), { n: 9 });
  return done([f]);
}
