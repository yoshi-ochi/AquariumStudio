import { V, Faces, TAU, mix, noise, rng, bend, skin, pipe, bud, done, clamp } from './kit88.js';

/**
 * 第88弾：イソギンチャクの仲間（参照なし型）。数値の出どころは docs/model/batches/88.md
 *   umeboshiisoginchaku ウメボシイソギンチャク：赤い円柱の体、ふちの青い粒の輪、6重の触手
 *   murasakihanaginchaku ムラサキハナギンチャク：革のような管から、長い縁の触手と短い口の触手が2重に開く
 */
const circle = (R, y, n, turn = 0) => Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * TAU; return V(Math.cos(a) * R, y, Math.sin(a) * R); });

export function umeboshiisoginchaku(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const r = rng(8810);
  const n = 22;
  const dark = mix(body, 0x5a0a12, 0.45);
  const row = (R, y, j) => circle(R, y, n, (j % 2) * (Math.PI / n)).map((p) => { const k = 1 + 0.03 * (noise(p.x * 14 + 2, y * 9, p.z * 14) - 0.5); return V(p.x * k, p.y, p.z * k); });
  const P = [[0.33, 0], [0.35, 0.016], [0.312, 0.045], [0.306, 0.1], [0.312, 0.16], [0.32, 0.225], [0.316, 0.28], [0.296, 0.302], [0.25, 0.3], [0.17, 0.29], [0.09, 0.302], [0.05, 0.318], [0.02, 0.3]];
  // 足盤のふちは青い線、体はなめらかな赤、口盤は明るい赤
  skin(f, P.map(([R, y], j) => row(R, y, j)), (j, i) => (j === 0 ? 0x5a78c0 : j < 7 ? mix(mix(body, dark, 0.32 * (i % 2) + (j < 3 ? 0.25 : 0)), fin, 0.25 * r()) : j < 10 ? mix(belly, fin, 0.5 * r()) : j < 11 ? mix(fin, 0xf08a78, 0.4) : 0x7a1018), { capA: true, capB: true });
  // 周辺球：触手のすぐ外側の、鮮やかな青い粒
  for (let i = 0; i < 28; i++) { const a = ((i + 0.5) / 28) * TAU; bud(f, V(Math.cos(a) * 0.316, 0.288, Math.sin(a) * 0.316), 0.0195, mix(0x2a78f0, 0x8ac8ff, 0.4 * r()), 0.95); }
  // 触手：内の輪ほど長く立ち、外の輪は外へ倒れて先が下がる
  for (const [m, R0, L, out, up, off] of [[14, 0.165, 0.25, 0.42, 0.95, 0], [18, 0.2, 0.24, 0.72, 0.78, 0.5], [26, 0.236, 0.225, 0.98, 0.5, 0.2], [32, 0.268, 0.2, 1.15, 0.18, 0.6]]) for (let i = 0; i < m; i++) {
    const a = ((i + off + 0.35 * (r() - 0.5)) / m) * TAU;
    const l = L * (0.85 + 0.3 * r());
    const o = V(Math.cos(a), 0, Math.sin(a));
    const s = V(-o.z, 0, o.x).multiplyScalar((r() - 0.5) * 0.06);
    const p = o.clone().multiplyScalar(R0).add(V(0, 0.296, 0));
    const Q = [p, p.clone().addScaledVector(o, l * out * 0.42).add(V(0, l * (up * 0.62 + 0.12), 0)), p.clone().addScaledVector(o, l * out * 0.8).add(V(0, l * (up * 0.9 + 0.06), 0)).add(s), p.clone().addScaledVector(o, l * out * 1.08).add(V(0, l * up * 0.94, 0)).addScaledVector(s, 2)];
    pipe(t, Q, [0.0165, 0.0145, 0.0105, 0], (k, j) => mix(mix(fin, body, 0.35 * (j % 2) + 0.15 * r()), 0xf49a88, k === 2 ? 0.45 : k * 0.12), { n: 4, turn: i });
  }
  return done([f, t]);
}

export function murasakihanaginchaku(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const r = rng(8811);
  // 管：粘液と砂でできた、ふちの破れた革のような筒
  const tube = bend([V(-0.05, 0, 0), V(-0.035, 0.12, 0.004), V(-0.008, 0.26, 0), V(0, 0.36, 0)], 9);
  const mud = mix(belly, 0x5a5048, 0.35);
  const wall = (k, q) => 0.062 + 0.012 * q + 0.006 * Math.sin(k * 2.3);
  const n = 13;
  const at = (k, R, i) => { const a = (i / n) * TAU; return tube[k].clone().add(V(Math.cos(a) * R, 0, Math.sin(a) * R)); };
  const lip = Array.from({ length: n }, (_, i) => at(9, 0.079, i).add(V(0, 0.018 * (r() - 0.35), 0)));
  skin(f, [...tube.slice(0, 9).map((_, k) => Array.from({ length: n }, (_, i) => at(k, wall(k, k / 9) * (1 + 0.14 * (noise(i * 1.9, k * 1.3, 4) - 0.5)), i))), lip, Array.from({ length: n }, (_, i) => at(9, 0.058, i).add(V(0, -0.02, 0)))], (k, i) => (k === 9 ? 0x3a302c : mix(mud, k % 2 ? 0x4a4038 : belly, 0.2 + 0.35 * r())), { capA: true });
  // 体の柱と口盤
  const col = mix(body, 0xb898b8, 0.4);
  const P = [[0.05, 0.31], [0.052, 0.38], [0.07, 0.425], [0.088, 0.445], [0.07, 0.452], [0.036, 0.447], [0.012, 0.43]];
  skin(f, P.map(([R, y]) => circle(R, y, 14)), (j, i) => (j < 3 ? mix(col, 0xf0e0f0, 0.25 * (i % 2)) : mix(body, 0x2a1638, 0.25 * j - 0.5)), { capB: true });
  // 縁の触手：長く、外へ弧を描いて先が垂れる。付け根は淡く、先ほど紫
  const pale = mix(fin, 0xf4f0e4, 0.6);
  const deep = mix(fin, body, 0.45);
  for (const [m, R0, L, rise, off] of [[30, 0.076, 0.56, 0.6, 0], [30, 0.088, 0.5, 0.34, 0.5]]) for (let i = 0; i < m; i++) {
    const a = ((i + off + 0.4 * (r() - 0.5)) / m) * TAU;
    const l = L * (0.82 + 0.34 * r());
    const o = V(Math.cos(a), 0, Math.sin(a));
    const s = V(-o.z, 0, o.x).multiplyScalar((r() - 0.5) * 0.14);
    const h = rise * (0.75 + 0.55 * r());
    const p = o.clone().multiplyScalar(R0).add(V(0, 0.445, 0));
    const Q = bend([p, p.clone().addScaledVector(o, l * 0.24).add(V(0, l * h * 0.78, 0)), p.clone().addScaledVector(o, l * 0.62).add(V(0, l * h * 1.02, 0)).add(s), p.clone().addScaledVector(o, l * 0.94).add(V(0, l * (h * 0.62 - 0.12), 0)).addScaledVector(s, 2.2)], 8);
    pipe(t, Q, (q) => (q === 1 ? 0 : 0.0098 * (1 - 0.6 * q)), (k, j) => mix(mix(pale, fin, clamp(k / 3)), deep, clamp((k - 3) / 4) * 0.8 + 0.14 * (j % 2)), { n: 3, turn: i });
  }
  // 口の触手：短く、中央に束になって立つ
  for (let i = 0; i < 38; i++) {
    const a = i * 2.39996;
    const q = Math.sqrt((i + 0.5) / 38);
    const o = V(Math.cos(a), 0, Math.sin(a));
    const p = o.clone().multiplyScalar(0.018 + 0.036 * q).add(V(0, 0.446, 0));
    const l = 0.11 + 0.045 * r();
    pipe(t, [p, p.clone().addScaledVector(o, l * 0.12 * q).add(V(0, l * 0.6, 0)), p.clone().addScaledVector(o, l * (0.1 + 0.5 * q)).add(V((r() - 0.5) * 0.02, l, (r() - 0.5) * 0.02))], [0.0072, 0.0062, 0], (k) => mix(body, k ? 0x8a50a8 : 0x3a2050, 0.5), { n: 3, turn: i });
  }
  return done([f, t]);
}
