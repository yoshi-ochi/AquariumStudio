import { V, Faces, TAU, mix, noise, rng, bend, sides, pipe, bloom, bud, done, clamp } from './kit88.js';

/**
 * 第88弾：むちの形の2種（参照なし型）。数値の出どころは docs/model/batches/88.md
 *   muchiyagi      ムチヤギ：枝分かれしないまっすぐなむちの束。莢（さや）が斜めの列に並び、片側と反対側に細いすき間の線
 *   muchikaramatsu ムチカラマツ：1本の、らせん気味にうねるむち。引っこみきらないポリプが全周に並んで、毛羽立って見える
 */
export function muchiyagi(c) {
  const { body, belly } = c.colors;
  const f = new Faces();
  const r = rng(8801);
  // [根元の x, z, 高さ, 傾き x, z, 曲がり]
  const list = [[0, 0, 1, 0.05, 0.02, 0.035], [-0.045, 0.02, 0.84, -0.11, 0.05, -0.04], [0.045, -0.015, 0.7, 0.15, -0.05, 0.03], [0.012, 0.045, 0.5, 0.03, 0.13, -0.025]];
  for (const [i, [x, z, h, lx, lz, w]] of list.entries()) {
    const pt = (t) => V(x + lx * h * t ** 1.6 + w * Math.sin(t * 5 + i), h * t, z + lz * h * t ** 1.6 + w * 0.7 * Math.cos(t * 4 + i * 2) - w * 0.7 * Math.cos(i * 2));
    const K = Math.round(20 * h) + 3;
    const P = Array.from({ length: K + 1 }, (_, k) => pt(k / K));
    const R = (t) => (0.0105 - 0.0035 * t) * (t > 0.97 ? 0.6 : 1) * (1 + 0.5 * clamp(1 - t * 14));
    pipe(f, P, R, (k, a) => mix(mix(body, 0x7a2a1c, 0.35 * (a % 2)), 0xe8906a, 0.25 * (k / K) + 0.15 * r()), { n: 6 });
    // 莢とポリプ：らせんの列。根元は裸、表裏の中央の線はあける
    const n = Math.round(108 * h);
    for (let k = 0; k < n; k++) {
      const t = 0.07 + (0.925 * (k + 0.5)) / n;
      const a = k * 2.39996;
      if (Math.abs(Math.cos(a)) > 0.965) continue;
      const d = pt(Math.min(1, t + 0.01)).sub(pt(t - 0.01)).normalize();
      const [e1, e2] = sides(d, V(1, 0, 0));
      const o = e1.multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)).addScaledVector(d, 0.55).normalize();
      const p = pt(t).addScaledVector(o, R(t) * 0.8);
      const L = 0.0095 + 0.003 * r();
      pipe(f, [p, p.clone().addScaledVector(o, L)], [0.0052, 0.0036], () => mix(body, 0xe8906a, 0.35), { n: 3, capB: false, turn: k });
      bloom(f, p.clone().addScaledVector(o, L), o, { R: 0.0135 + 0.003 * r(), h: 0.0045, r0: 0.003, n: 7, w: 0.95, turn: k, hex: (j) => mix(belly, 0xffffff, j % 2 ? 0.1 : 0.6) });
    }
  }
  // 根元の付着部：平たく広がる
  const ring = (R, y) => Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * TAU; const k = R * (0.85 + 0.35 * noise(i * 1.7, 2, 5)); return V(Math.cos(a) * k, y, Math.sin(a) * k); });
  const base = [ring(0.088, 0), ring(0.07, 0.012), ring(0.03, 0.026)];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 11; i++) { const k = (i + 1) % 11; const h = mix(body, 0x5a2a20, 0.4 + 0.25 * r()); f.tri(base[j][i], base[j + 1][i], base[j][k], h); f.tri(base[j][k], base[j + 1][i], base[j + 1][k], h); }
  for (let i = 0; i < 11; i++) f.tri(base[2][i], V(0, 0.03, 0), base[2][(i + 1) % 11], mix(body, 0x5a2a20, 0.4));
  return done([f]);
}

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
