import { WHITE, TAU, V, Faces, hash3, rng, mix, smooth, steps, thread, sheet, round, pipe, bead, pack } from './kit92.js';
import { curve } from '../creatureHerpKit.js';

/** カツオノカンムリとボウズニラ（参照なし型）。数値と出典は docs/model/batches/92.md */

/** カツオノカンムリ：水面に浮く楕円の盤。斜めに立つ透ける三角の帆、縁の青い外套、下面の短い触手。盤の長さ1（X） */
export function katsuonokanmuri(c) {
  const { body, belly, fin } = c.colors;
  const [glass, f] = [new Faces(), new Faces()];
  const navy = mix(body, 0x10288a, 0.45);
  const chitin = mix(fin, 0xc8dcea, 0.4);
  // 盤：上から見ると、角の丸い平行四辺形に近い楕円。中央が高い
  const skew = (p) => V(p.x + 0.16 * p.z, p.y, p.z);
  const edge = (a) => 1 / (Math.abs(Math.cos(a)) ** 2.5 + Math.abs(Math.sin(a)) ** 2.5) ** 0.4;
  const D = (a, s) => { const k = s * edge(a); return skew(V(Math.cos(a) * 0.43 * k, 0.062 * (1 - s ** 2.2) + 0.004 * (Math.round(s * 11) % 2), Math.sin(a) * 0.285 * k)); };
  // 浮き（同心の気室）：輪ごとに明暗を変え、放射の筋を入れる。青い体が透ける
  round(f, (a, s) => (s === 0 ? V(0, 0.062, 0) : D(a, s)), 40, steps(11), (a, s, i, j, e) => mix(mix(mix(chitin, belly, 0.25 + 0.3 * s), body, (j % 2 ? 0.5 : 0.16) + 0.2 * smooth(0.5, 1, s)), WHITE, 0.25 * hash3(i, j, e)));
  // 外套：盤の縁の、柔らかい青い縁取り。ゆるく波打ち、水面へ垂れる
  const M = (a, v) => { const o = D(a, 1); const r = 1 + 0.17 * v; return V(o.x * r, -0.002 - 0.035 * v ** 1.6 + 0.007 * Math.sin(9 * a) * v, o.z * (1 + 0.22 * v)); };
  sheet(f, M, steps(48, 0, TAU), steps(3), (a, v, i, j, e) => mix(mix(body, navy, 0.2 + 0.6 * v), 0x5a90f0, 0.35 * hash3(i, j, e)), { loop: true });
  // 下面
  round(f, (a, s) => (s === 0 ? V(0, -0.075, 0) : V(M(a, 1).x * s, -0.075 + 0.036 * s ** 1.5, M(a, 1).z * s)), 32, [0, 0.4, 0.72, 0.985], (a, s, i, j, e) => mix(navy, body, 0.45 * hash3(i, j, e)), true);

  // 帆：盤の対角線に沿って立つ三角の薄い板。縁は柔らかい膜、面に山なりの筋
  const YAW = 0.5; // 盤の長い向きに対する帆の角度
  const [cx, cz] = [Math.cos(YAW), Math.sin(YAW)];
  const HALF = 0.42;
  const top = curve([[-1, 0.0], [-0.8, 0.12], [-0.45, 0.31], [-0.08, 0.462], [0.1, 0.45], [0.42, 0.29], [0.78, 0.105], [1, 0.0]]);
  const curl = (u, v) => 0.05 * Math.sin(u * 2.6) + 0.022 * v * Math.sin(u * 5 + 1); // わずかに S 字に反る
  const foot = (u) => { const [x, z] = [u * HALF * cx, u * HALF * cz]; const q = V(x - 0.16 * z, 0, z); return 0.06 * (1 - Math.min(1, Math.hypot(q.x / 0.43, q.z / 0.285)) ** 2.2); };
  const sail = (u, v, side = 0) => { const n = curl(u, v) + side; return V(u * HALF * cx - n * cz, foot(u) + top(u) * v, u * HALF * cz + n * cx); };
  const us = steps(22, -1, 1);
  const vs = [1, 0.82, 0.62, 0.42, 0.22, 0];
  for (const side of [0.006, -0.006]) sheet(glass, (u, v) => sail(u, v, side * (1 - 0.8 * v)), us, vs, (u, v, i, j, e) => mix(mix(fin, 0xa8ccee, 0.35 + 0.25 * (1 - v)), WHITE, 0.15 + 0.4 * hash3(i, j, e)), { flip: side > 0 });
  const strip = (pt, us2, w, hex) => { for (const side of [0.009, -0.009]) { const q = us2.map((u) => [pt(u, side), pt(u, side).add(V(0, -w, 0))]); for (let k = 0; k < q.length - 1; k++) { const [[a, b], [p, d]] = [q[k], q[k + 1]]; if (side > 0) { f.tri(a, b, p, hex(k)); f.tri(b, d, p, hex(k)); } else { f.tri(a, p, b, hex(k)); f.tri(b, p, d, hex(k)); } } } };
  strip((u, s) => sail(u, 1, s), steps(24, -0.985, 0.985), 0.012, (k) => mix(mix(belly, WHITE, 0.35), body, 0.45 * hash3(k, 1, 1))); // 縁の膜
  for (const v of [0.3, 0.55, 0.78]) strip((u, s) => sail(u, v, s), steps(16, -0.9, 0.9), 0.004, () => mix(fin, 0x9cc0e6, 0.35)); // 成長の筋
  strip((u, s) => sail(u, 0.03, s * 1.6), steps(18, -0.97, 0.97), 0.02, (k) => mix(body, belly, 0.3 + 0.4 * hash3(k, 2, 2))); // 帆の付け根

  // 下面：中央の大きな栄養体、まわりの生殖体の房、縁の指状の触手
  sheet(f, (u, v) => { const r = [0.085, 0.07, 0.055, 0.06][Math.round(v * 3)]; return V(Math.cos(u) * r * 1.5, -0.068 - 0.13 * v, Math.sin(u) * r); }, steps(10, 0, TAU), steps(3), (u, v, i, j, e) => mix(mix(belly, WHITE, 0.4), body, 0.35 * hash3(i, j, e)), { loop: true });
  const R = rng(9213);
  for (let i = 0; i < 46; i++) {
    const a = i * 2.399;
    const s = 0.36 + 0.42 * Math.sqrt((i + 0.5) / 46);
    const o = V(M(a, 1).x * s, -0.062 + 0.02 * s, M(a, 1).z * s);
    const L = 0.07 + 0.06 * R();
    const [bx, bz] = [(R() - 0.5) * 0.05, (R() - 0.5) * 0.05];
    const P = (t) => V(o.x + bx * t, o.y - L * t, o.z + bz * t);
    thread(f, P, { n: 2, w: (t) => 0.011 * (1 - 0.3 * t), ph: a, twist: 2, hex: () => mix(belly, WHITE, 0.2 + 0.4 * R()) });
    bead(f, P(0.8), 0.015, i % 3 ? mix(0xe8d890, belly, 0.35) : mix(belly, WHITE, 0.5), a); // 褐虫藻を持つ、黄みのある芽
  }
  const N = 64;
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.4 * (R() - 0.5)) / N) * TAU;
    const o = M(a, i % 2 ? 0.55 : 0.2);
    o.y -= 0.022;
    const L = 0.13 + 0.12 * R();
    const n = V(o.x * 0.6, 0, o.z).normalize();
    const [ph, out] = [R() * TAU, 0.25 + 0.45 * R()];
    const P = (t) => V(o.x + n.x * out * L * Math.sin(t * 1.9) + 0.012 * Math.sin(t * 5 + ph) * t, o.y - L * (t - 0.12 * t * t), o.z + n.z * out * L * Math.sin(t * 1.9) + 0.012 * Math.cos(t * 5 + ph) * t);
    pipe(f, P, (t) => 0.0088 * (1 - 0.35 * t), { ts: [0, 0.3, 0.62, 0.95], m: 3, hex: (t, j, k) => mix(mix(navy, body, 0.3 + 0.5 * t), belly, 0.3 * hash3(i, j, k)) });
  }
  return pack(glass, f, { opacity: 0.5, mode: 3 });
}

/** ボウズニラ：小さな浮き袋から長い幹が垂れ、栄養体・触手・生殖体の房が間を空けて並ぶ。全体の丈を約1.5に縮めて置く */
export function bouzunira(c) {
  const { body, belly, fin } = c.colors;
  const [glass, f] = [new Faces(), new Faces()];
  const rose = mix(fin, 0xd84a68, 0.3);
  const pearl = mix(belly, WHITE, 0.45);
  // 浮き袋：洋梨形。頂に赤紫の色素の斑と孔、外の膜が透け、中の気胞が見える
  const r = curve([[0, 0], [0.08, 0.028], [0.25, 0.052], [0.5, 0.062], [0.75, 0.05], [0.92, 0.026], [1, 0.016]]);
  const Y = (s) => 0.72 - 0.235 * s;
  const S = (a, s) => V(Math.cos(a) * r(s), Y(s), Math.sin(a) * r(s));
  round(f, (a, s) => { const p = S(a, 0.1 + 0.72 * s); const k = Math.min(1, 0.02 + Math.sin(Math.PI * s) ** 0.5) * 0.78; return V(p.x * k, p.y, p.z * k); }, 12, steps(6), (a, s, i, j, e) => mix(mix(pearl, rose, 0.12 + 0.4 * smooth(0.45, 0, s)), WHITE, 0.4 * hash3(i, j, e)));
  round(glass, S, 20, [0, 0.08, 0.18, 0.32, 0.48, 0.64, 0.8, 0.92, 1], (a, s, i, j, e) => mix(mix(body, rose, 0.55 * smooth(0.3, 0.05, s) + 0.12), WHITE, 0.35 * hash3(i, j, e)));
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; const [p, q, o] = [S(a, 0.1), S(a + 0.5, 0.1), V(0, Y(0) + 0.004, 0)]; f.tri(o, q.multiplyScalar(1.002), p.multiplyScalar(1.002), mix(rose, 0x8a1838, 0.55)); }

  // 幹：浮き袋の下から、ゆるいらせんで垂れる。下ほど流れに引かれて大きくうねる
  const LEN = 1.55;
  const stem = (t) => V(
    0.075 * Math.sin(t * 5.6) * smooth(0, 0.25, t) - 0.3 * t ** 1.7 + 0.016 * Math.sin(t * 58) * (1 - 0.4 * t),
    0.49 - LEN * t,
    0.07 * Math.sin(t * 4.4 + 0.8) * smooth(0, 0.25, t) + 0.016 * Math.cos(t * 58) * (1 - 0.4 * t),
  );
  pipe(f, stem, (t) => 0.0115 * (1 - 0.4 * t), { n: 74, m: 4, hex: (t, i, j, e) => mix(mix(body, 0xf0cc88, 0.55), WHITE, 0.4 * hash3(i, j, e)) });

  // 栄養体と触手：上は若くて小さく混み合い、下ほど大きく間が空く
  const R = rng(9214);
  const N = 15;
  for (let k = 0; k < N; k++) {
    const u = (k + 0.5) / N;
    const t0 = 0.035 + 0.94 * u ** 1.25;
    const o = stem(t0);
    const size = 0.35 + 0.65 * smooth(0, 0.5, u);
    const a = k * 2.399 + 0.6;
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const g = 0.13 * size;
    const G = (t) => V(o.x + dx * g * (0.62 * t - 0.16 * t * t), o.y - g * (0.45 * t + 0.6 * t * t), o.z + dz * g * (0.62 * t - 0.16 * t * t));
    pipe(f, G, (t) => 0.024 * size * [0.4, 0.75, 1, 1, 0.72, 0.5, 0.72][Math.round(t * 6)], { n: 6, m: 6, hex: (t, i, j, e) => mix(t > 0.82 ? mix(rose, WHITE, 0.25) : mix(mix(body, 0xf0b888, 0.35), WHITE, 0.15), WHITE, 0.4 * hash3(i, j, e)) });
    // 触手：栄養体の付け根から1本。のびた糸に、先のふくらまない糸のような側枝が並ぶ
    const L = (0.5 + 0.7 * R()) * size;
    const [ph, out] = [R() * TAU, 0.12 + 0.2 * R()];
    const T = (t) => V(o.x + dx * out * Math.sin(t * 2.1) * size - 0.12 * L * t * t + 0.03 * Math.sin(t * 7 + ph) * t, o.y - 0.01 - L * (t - 0.1 * Math.sin(t * 3.1)), o.z + dz * out * Math.sin(t * 2.1) * size + 0.03 * Math.cos(t * 6 + ph) * t);
    thread(f, T, { n: 14, w: (t) => 0.0068 * (1 - 0.45 * t), ph: a, twist: 6, hex: (t, j) => mix(rose, WHITE, 0.05 + 0.3 * hash3(j, k, 1)) });
    const B = Math.round(6 + 9 * size);
    for (let i = 0; i < B; i++) {
      const t = 0.1 + (0.86 * (i + 0.5 * R())) / B;
      const q = T(t);
      const l = (0.05 + 0.045 * R()) * (0.6 + 0.4 * size);
      const s = i % 2 ? 1 : -0.4;
      thread(f, (v) => V(q.x + (dx * 0.5 * s - 0.35) * l * v, q.y - l * (0.7 * v + 0.2 * v * v), q.z + dz * 0.5 * s * l * v), { n: 2, w: (v) => 0.004 * (1 - 0.5 * v), ph: i, twist: 1, hex: () => mix(rose, WHITE, 0.2) });
    }
    // 生殖体の房：栄養体のあいだに、ぶどうのような小さな塊（大きい個体の下半分）
    if (k > 4 && k < N - 1) {
      const m = stem(t0 + 0.028);
      for (let i = 0; i < 9; i++) { const b = i * 2.399; const h = 0.012 + 0.0052 * i; bead(f, V(m.x - dx * 0.022 + Math.cos(b) * 0.02, m.y - h, m.z - dz * 0.022 + Math.sin(b) * 0.02), 0.0125, mix(i % 3 ? 0xf0b8a0 : rose, WHITE, 0.3 * R()), b); }
    }
  }
  return pack(glass, f, { opacity: 0.42 });
}
