import { V, Faces, mix, rng, pipe, bloom, done, lerp } from './kit88.js';

/** 第88弾：トゲウミエラ（参照なし型）。数値の出どころは docs/model/batches/88.md */
export function togeumiera(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const r = rng(8806);
  const axis = (y) => V(0.045 * Math.sin(y * 2.4), y, -0.05 * y * y);
  const stem = (y) => (y < 0.06 ? lerp(0.022, 0.044, y / 0.06) : y < 0.24 ? lerp(0.044, 0.05, (y - 0.06) / 0.18) : lerp(0.046, 0.013, (y - 0.24) / 0.76));
  const Y = [0, 0.03, 0.07, 0.13, 0.19, 0.25, 0.33, 0.43, 0.54, 0.65, 0.76, 0.86, 0.95, 0.985];
  pipe(f, Y.map(axis), Y.map(stem), (k, a) => (k < 5 ? mix(mix(belly, 0xf0b070, 0.4), fin, 0.12 * (a % 2) + 0.1 * r()) : mix(body, fin, 0.2 * (a % 2) + 0.15 * r())), { n: 9, capA: true });
  // 葉：軸の横の斜めの線に付く扇形の板。ふちは波打ち、支えの骨片が針になって突き出す
  const M = 30;
  for (let k = 0; k < M; k++) {
    const s = (k + 0.5) / M;
    const y = 0.225 + 0.745 * s;
    const W = 0.235 * Math.sin(Math.PI * (0.1 + 0.8 * s ** 0.86)) ** 0.75 * (0.95 + 0.1 * r());
    for (const g of [-1, 1]) {
      const o = axis(y + (g > 0 ? 0.008 : 0));
      const rise = 0.5 + 0.35 * s + 0.5 * Math.max(0, s - 0.7) / 0.3; // 上の葉ほど立つ
      const E = 6;
      const at = (u, q) => { // u：葉のふちに沿う位置（背 0 → 腹 1）、q：付け根 0 → ふち 1
        const a = lerp(-0.95, 1.1, u);
        const [x, z] = [Math.cos(a) * W * q, Math.sin(a) * W * 0.86 * q];
        const wave = 0.013 * Math.sin(u * 15 + k * 1.7 + g) * q * q;
        return o.clone().add(V(g * (stem(y) * 0.45 + x), rise * (x * 0.95) + z * 0.22 + wave - 0.02 * q, z + lerp(-0.018, 0.026, u)));
      };
      const n = V(-g * rise, 1, -0.2).normalize();
      const tone = mix(mix(body, 0xc08a50, 0.45), belly, 0.3 * r());
      for (let i = 0; i < E; i++) {
        const [u0, u1] = [i / E, (i + 1) / E];
        const [a, b, d, e] = [at(u0, 0), at(u1, 0), at(u0, 0.68), at(u1, 0.68)];
        const [m, v] = [at(u0, 1), at(u1, 1)];
        const h = mix(tone, i % 2 ? fin : belly, 0.22);
        f.tri(a, b, d, mix(h, fin, 0.25), n); f.tri(b, e, d, h, n);
        const edge = mix(h, 0x5e3c28, 0.5 + 0.2 * r()); // ポリプの並ぶ、ふちの帯。暗い色素が入る
        f.tri(d, e, m, edge, n); f.tri(e, v, m, mix(edge, belly, 0.2), n);
      }
      for (let i = 0; i <= E; i++) { // 針
        const u = i / E;
        const [p, tip] = [at(u, 0.8), at(u, 1.17 + 0.09 * r())];
        const e = V(0.2, 1, 0).cross(tip.clone().sub(p)).normalize().multiplyScalar(0.0034);
        t.tri(p.clone().add(e), tip, p.clone().sub(e), 0xfff6e4, n);
      }
      for (let i = 0; i < 4; i++) { const u = (i + 0.3 + 0.4 * r()) / 4; bloom(t, at(u, 0.93).add(V(0, 0.003, 0)), n, { R: 0.0125, h: 0.007, r0: 0.0035, n: 4, w: 1, turn: r() * 3, hex: (j) => (j % 2 ? 0xffffff : mix(belly, fin, 0.15)) }); }
    }
  }
  return done([f, t]);
}
