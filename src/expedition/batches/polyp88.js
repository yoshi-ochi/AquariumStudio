import { V, Faces, TAU, mix, noise, rng, bend, sides, skin, pipe, bloom, bud, done, clamp, lerp } from './kit88.js';

/**
 * 第88弾：イソギンチャクの仲間とイボヤギ（参照なし型）。数値の出どころは docs/model/batches/88.md
 *   iboyagi             イボヤギ：低い塊から立つ橙の筒と、満開の黄色い触手
 *   hatagoisoginchaku   ハタゴイソギンチャク：深く波打つ大きな口盤を、短い触手がすき間なく覆う
 *   umeboshiisoginchaku ウメボシイソギンチャク：赤い円柱の体、ふちの青い粒の輪、6重の触手
 *   murasakihanaginchaku ムラサキハナギンチャク：革のような管から、長い縁の触手と短い口の触手が2重に開く
 */
const circle = (R, y, n, turn = 0) => Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * TAU; return V(Math.cos(a) * R, y, Math.sin(a) * R); });

export function iboyagi(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const r = rng(8808);
  const H = (x, z) => { const q = (x / 0.38) ** 2 + (z / 0.32) ** 2; return 0.15 * Math.sqrt(Math.max(0, 1 - q)) * (0.9 + 0.25 * noise(x * 6 + 3, 1, z * 6)); };
  // 群体の土台：低い塊
  const rows = [1, 0.985, 0.9, 0.74, 0.52, 0.26];
  skin(f, [circle(1, 0, 18), ...rows.slice(1).map((k, j) => circle(k, 1, 18, (j % 2) * 0.17))].map((ring, j) => ring.map((p) => V(p.x * 0.38, j ? Math.max(0.02, H(p.x * 0.38, p.z * 0.32)) : 0, p.z * 0.32))), () => mix(body, 0xa8401a, 0.5 * r()), { capA: true, capB: true });
  // 筒：中心から黄金角で並べ、外側ほど倒す。大きさはふぞろい
  const N = 20;
  for (let k = 0; k < N; k++) {
    const q = Math.sqrt((k + 0.35) / N);
    const a = k * 2.39996 + 0.25 * (r() - 0.5);
    const [x, z] = [Math.cos(a) * q * 0.33, Math.sin(a) * q * 0.275];
    const d = V(x * 2.5, 1.02 - q * 0.42, z * 2.7).normalize();
    const p = V(x, Math.max(0.015, H(x, z) - 0.03), z);
    const s = 0.84 + 0.3 * r();
    const [w, L] = [0.052 * s, 0.115 + 0.05 * r()];
    const [e1, e2] = sides(d);
    const at = (i, n, R, y) => { const b = (i / n) * TAU; return p.clone().addScaledVector(d, y).addScaledVector(e1, Math.cos(b) * R).addScaledVector(e2, Math.sin(b) * R); };
    const ring = (R, y, n = 8) => Array.from({ length: n }, (_, i) => at(i, n, R, y));
    const deep = mix(body, 0xb83a12, 0.5);
    // 外の壁 → ふち → くぼんだ口盤
    skin(f, [ring(w * 1.02, 0), ring(w * 0.94, L * 0.6), ring(w * 1.1, L), ring(w * 0.72, L + 0.006), ring(w * 0.3, L - 0.008)], (j, i) => (j < 2 ? mix(body, i % 2 ? deep : belly, 0.35) : j === 2 ? mix(body, belly, 0.55) : mix(body, 0xd84a14, 0.4)));
    const m = ring(w * 0.3, L - 0.008);
    for (let i = 0; i < 8; i++) f.tri(m[i], p.clone().addScaledVector(d, L + 0.012), m[(i + 1) % 8], mix(0xe04a12, belly, 0.3 * (i % 2)));
    // 触手：外の輪は長く外へ反り、内の輪は短く立つ
    const open = k % 7 === 5 ? 0.5 : 1; // いくつかは半開き
    for (const [n, R0, R1, h1, R2, h2, off] of [[11, 1.0, 1.75, 0.6, 2.45, 0.5, 0], [9, 0.78, 1.15, 0.95, 1.65, 1.5, 0.5]]) for (let i = 0; i < n; i++) {
      const b = i + off + 0.25 * (r() - 0.5);
      const l = 0.88 + 0.28 * r();
      const P = [at(b, n, w * R0, L), at(b, n, w * lerp(R0, R1, open), L + w * h1 * l), at(b, n, w * lerp(R0, R2, open) * l, L + w * (h2 + (1 - open) * 0.9) * l)];
      if (!off) pipe(t, P, [0.0105, 0.0088, 0], (j) => mix(fin, j ? 0xffe070 : belly, j ? 0.55 : 0.25), { n: 3, turn: i });
      else pipe(t, [P[0], P[2]], [0.0105, 0], (j) => mix(fin, j ? 0xffe070 : belly, j ? 0.55 : 0.25), { n: 3, turn: i });
    }
  }
  return done([f, t]);
}

export function hatagoisoginchaku(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const r = rng(8809);
  // 口盤の面：ふちへ行くほど深く波打つ（波の間隔も深さもそろえない）
  const S = (q, a) => {
    const k = clamp((q - 0.28) / 0.72);
    const wave = Math.sin(a * 5 + 0.7 + 0.5 * Math.sin(a * 2)) * 0.62 + 0.6 * Math.sin(a * 8 + 2.1) + 0.2 * Math.sin(a * 3 + 1);
    const R = q * (0.5 + 0.025 * Math.sin(a * 3 + 1)) * (1 - 0.05 * k * k * Math.cos(a * 5 + 0.7));
    const y = 0.225 + 0.02 * k - 0.075 * k ** 3 + wave * 0.112 * k ** 1.4 - 0.03 * Math.exp(-q * q * 40);
    return V(Math.cos(a) * R, y, Math.sin(a) * R * 0.93);
  };
  const normal = (q, a) => S(q, a + 0.03).sub(S(q, a - 0.03)).cross(S(Math.min(1, q + 0.02), a).sub(S(Math.max(0.001, q - 0.02), a))).normalize();
  const n = 44;
  const ring = (q, off = 0) => Array.from({ length: n }, (_, i) => S(q, ((i + off) / n) * TAU));
  const lower = (q, dy, k) => ring(q).map((p) => V(p.x * k, Math.max(0.012, p.y - dy), p.z * k));
  // 足盤 → 体の柱 → 裏 → ふち → 口盤 → 口
  const stalk = (R, y) => circle(R, y, n).map((p) => V(p.x, p.y, p.z * 0.95));
  const under = mix(belly, 0xf0e6d0, 0.7);
  skin(f, [stalk(0.2, 0), stalk(0.165, 0.03), stalk(0.175, 0.09), lower(0.62, 0.05, 1), lower(0.88, 0.024, 1), lower(1, 0.008, 1), ring(0.985), ring(0.8), ring(0.6), ring(0.4), ring(0.2), ring(0.07)], (j, i) => (j < 5 ? mix(under, body, 0.12 * (i % 2) + 0.1 * r() + (j < 2 ? 0.2 : 0)) : mix(mix(fin, body, 0.5), belly, 0.1 + 0.25 * r() + (j > 9 ? 0.3 : 0))), { capA: true });
  const m = ring(0.07);
  for (let i = 0; i < n; i++) f.tri(m[i], S(0, 0).add(V(0, -0.012, 0)), m[(i + 1) % n], mix(belly, 0xe8a088, 0.5));
  // 柱の上の、いぼの縦の列（赤紫）
  for (let i = 0; i < 20; i++) for (const [R, y] of [[0.24, 0.115], [0.3, 0.128]]) { const a = ((i + 0.5) / 20) * TAU; const s = S(0.62, a); const k = (R - 0.175) / (Math.hypot(s.x, s.z) - 0.175); const p = V(Math.cos(a) * R, lerp(0.09, Math.max(0.012, s.y - 0.05), k) - 0.002, Math.sin(a) * R * 0.94); bud(f, p, 0.0068, 0x9a4a8a); }
  // 触手：黄金角ですき間なく。先は丸みのある淡い色
  const N = 1010;
  for (let k = 0; k < N; k++) {
    const q = 0.11 + 0.885 * Math.sqrt((k + 0.5) / N);
    const a = k * 2.39996;
    const p = S(q, a);
    const o = normal(q, a);
    if (o.y < 0) o.negate();
    const lean = o.clone().add(V((r() - 0.5) * 0.7, 0.15, (r() - 0.5) * 0.7)).add(V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.45 * q ** 4)).normalize();
    const L = 0.034 + 0.017 * r();
    const [e1, e2] = sides(o);
    const w = 0.0112;
    const tri = [0, 1, 2].map((i) => { const b = k + (i / 3) * TAU; return p.clone().addScaledVector(e1, Math.cos(b) * w).addScaledVector(e2, Math.sin(b) * w); });
    const e = p.clone().addScaledVector(lean, L);
    const patch = noise(p.x * 5 + 3, 1, p.z * 5 + 7); // 触手の色のゆるい濃淡
    const hex = mix(mix(fin, body, 0.55 * patch), belly, 0.25 * r());
    [0, 1, 2].forEach((i) => t.tri(tri[i], e, tri[(i + 1) % 3], i === 0 ? mix(hex, 0xf4f0d0, 0.42) : i === 1 ? hex : mix(hex, 0x4a4a2a, 0.22)));
  }
  return done([f, t]);
}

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
