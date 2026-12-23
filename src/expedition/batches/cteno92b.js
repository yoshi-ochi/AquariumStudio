import { WHITE, TAU, V, Faces, hash3, rng, mix, smooth, steps, sheet, round, rail, combRow, pipe, blob, pack, thread } from './kit92.js';
import { curve } from '../creatureHerpKit.js';

/** フウセンクラゲとチョウクラゲ（参照なし型）。数値と出典は docs/model/batches/92.md */

/** フウセンクラゲ：口を上に向け、2本の触手を引いて漂う卵形。体高1 */
export function fuusenkurage(c) {
  const { body, belly, fin } = c.colors;
  const [glass, f, glow] = [new Faces(), new Faces(), new Faces()];
  const r = curve([[0, 0], [0.04, 0.05], [0.12, 0.13], [0.26, 0.25], [0.44, 0.352], [0.6, 0.385], [0.76, 0.345], [0.9, 0.215], [1, 0]]);
  const y = curve([[0, 0.5], [0.04, 0.497], [0.12, 0.45], [0.26, 0.31], [0.44, 0.09], [0.6, -0.11], [0.76, -0.31], [0.9, -0.44], [1, -0.47]]);
  const S = (a, s) => V(Math.cos(a) * r(s), y(s), Math.sin(a) * r(s));
  const In = (a, s) => S(a, s).multiplyScalar(0.8);
  const cool = mix(body, 0x9ccbe8, 0.4);
  round(glass, In, 18, [0, 0.14, 0.34, 0.56, 0.78, 0.92, 1], (a, s, i, j, e) => mix(cool, WHITE, 0.2 + 0.3 * hash3(i, j, e)));
  round(glass, S, 32, [0, 0.05, 0.13, 0.24, 0.36, 0.49, 0.62, 0.75, 0.87, 0.95, 1], (a, s, i, j, e) => mix(cool, WHITE, 0.2 + 0.5 * hash3(i, j, e + 5)));
  // くし板8列：反口極（下）から少し離れて始まり、口まで約2/3
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * TAU + TAU / 16;
    combRow(f, glow, S, (t) => [a0, 0.915 - 0.62 * t], { n: 30, w: (t) => 0.03 * Math.sin(Math.PI * (0.16 + 0.72 * t)) ** 0.6, h: 0.017, u0: i * 0.15, turns: 1.8, seed: i });
    rail(f, S, (t) => [a0, 0.3 - 0.2 * t], { n: 4, w: (t) => 0.004 * (1 - 0.5 * t), lift: -0.006, hex: () => mix(belly, WHITE, 0.5) });
  }
  // 口・咽頭（平たい）・胃・平衡器
  const pale = mix(belly, WHITE, 0.35);
  const warm = mix(fin, 0xf0a898, 0.45);
  pipe(f, (t) => V(0, 0.495 - 0.5 * t, 0), (t) => (0.03 + 0.055 * Math.sin(Math.PI * Math.min(1, t * 1.1))) * (t < 0.06 ? 1.3 : 1), { n: 9, m: 8, flat: 0.34, ref: V(0, 0, 1), hex: (t, i, k, e) => mix(mix(pale, warm, 0.3), WHITE, 0.4 * hash3(i, k, e)) });
  pipe(f, (t) => V(0, 0 - 0.44 * t, 0), (t) => 0.026 * (1 - 0.72 * t), { n: 4, m: 5, hex: (t, i, k) => mix(pale, WHITE, 0.4 * hash3(i, k, 1)) });
  blob(f, V(0, -0.462, 0), 0.016, 0xf4e6bc);

  // 触手の鞘と触手の根（咽頭の両脇の、弓なりの太い房）→ 反口側の横の口から外へ出る
  const R = rng(9203);
  for (const e of [1, -1]) {
    pipe(f, (t) => V(e * (0.115 + 0.055 * Math.sin(Math.PI * t)), 0.17 - 0.37 * t, 0), (t) => 0.042 * Math.sin(Math.PI * (0.1 + 0.8 * t)) ** 0.7, { n: 8, m: 6, hex: (t, i, k, q) => mix(warm, WHITE, 0.12 + 0.4 * hash3(i, k, q)) });
    const gate = V(e * 0.3, -0.31, 0);
    thread(f, (t) => V(e * (0.13 + 0.17 * t), -0.2 - 0.11 * t, 0), { n: 3, w: () => 0.011, twist: 1, hex: () => mix(warm, WHITE, 0.3) });
    const len = e > 0 ? 1.95 : 1.62;
    const P = (t) => V(
      gate.x + e * 0.2 * Math.sin(Math.min(1, t * 2.4) * 1.5) * (1 - 0.45 * t) - 0.46 * t ** 1.5 + 0.05 * Math.sin(t * 7 + e) * t,
      gate.y - len * (t - 0.1 * Math.sin(t * 3.1)) ,
      e * 0.03 + 0.11 * Math.sin(t * 4.6 + e * 1.4) * t,
    );
    thread(f, P, { n: 30, w: (t) => 0.0115 * (1 - 0.5 * t), ph: e, twist: 9, hex: (t, k) => mix(mix(warm, WHITE, 0.45), WHITE, 0.4 * hash3(k, e, 3)) });
    // 側枝：片側へなびく細い糸。ところどころに、黄色みのある手のひら形の枝
    const N = 46;
    for (let k = 0; k < N; k++) {
      const t0 = 0.07 + (0.91 * (k + 0.6 * R())) / N;
      const o = P(t0);
      const L = (0.3 + 0.26 * R()) * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t0 * 1.25)));
      const [dx, dz, ph] = [-0.62 + 0.3 * R(), (R() - 0.35) * 0.7, R() * 6];
      const Q = (t) => V(o.x + dx * L * (0.4 * t + 0.6 * t * t) + 0.012 * Math.sin(t * 6 + ph) * t, o.y - L * (0.95 * t - 0.12 * t * t), o.z + dz * L * t * t);
      if (k % 9 === 4) {
        pipe(f, (t) => Q(t * 0.55), (t) => 0.004 + 0.02 * smooth(0.25, 0.75, t) * (1 - 0.6 * smooth(0.85, 1, t)), { n: 4, m: 4, flat: 0.25, hex: (t, i) => mix(0xf2dca0, WHITE, 0.3 * hash3(i, k, 1)) });
        for (const g of [-1, 0, 1]) { const b = Q(0.5); thread(f, (t) => V(b.x + g * 0.03 * t, b.y - 0.055 * t, b.z + 0.01 * g * t), { n: 2, w: (t) => 0.005 * (1 - 0.7 * t), twist: 1, hex: () => 0xf4e4b4 }); }
      } else thread(f, Q, { n: 4, w: (t) => 0.0052 * (1 - 0.5 * t), ph, twist: 2, hex: () => mix(mix(warm, WHITE, 0.6), WHITE, 0.4 * R()) });
    }
  }
  return pack(glass, f, { opacity: 0.3, glow, mode: 3 });
}

/** チョウクラゲ：小さく平たい胴から、左右（±Z）へ大きな筋肉の翼を広げる。mode 1（エイと同じ羽ばたき） */
export function choukurage(c) {
  const { body, belly, fin: brown } = c.colors;
  const [glass, f, glow] = [new Faces(), new Faces(), new Faces()];
  const milk = mix(belly, 0xb8d6e6, 0.35);
  // ---- 胴：反口側が上。Z に平たい袋 ----
  const r = curve([[0, 0], [0.08, 0.07], [0.22, 0.135], [0.45, 0.185], [0.7, 0.19], [0.88, 0.15], [1, 0.085]]);
  const y = curve([[0, 0.262], [0.08, 0.27], [0.22, 0.225], [0.45, 0.1], [0.7, -0.05], [0.88, -0.15], [1, -0.215]]);
  const S = (a, s) => V(Math.cos(a) * r(s) * 1.12, y(s), Math.sin(a) * r(s) * 0.74);
  pipe(glass, (t) => V(0.012 * Math.sin(t * 4), 0.1 - 0.385 * t, 0), (t) => [0.03, 0.058, 0.066, 0.06, 0.05, 0.043, 0.052][Math.round(t * 6)], { n: 6, m: 8, flat: 0.55, ref: V(1, 0, 0), hex: (t, i, k, e) => mix(mix(WHITE, 0xecc8b0, 0.5), WHITE, 0.45 * hash3(i, k, e)) });
  round(glass, S, 24, [0, 0.09, 0.2, 0.34, 0.5, 0.66, 0.82, 1], (a, s, i, j, e) => mix(milk, WHITE, 0.15 + 0.5 * hash3(i, j, e)));

  // ---- 翼：u は付け根 0 → 先 1、v は前 −1 〜 後ろ +1。先の丸い、厚みのある葉 ----
  const half = curve([[0, 0.15], [0.15, 0.21], [0.4, 0.33], [0.6, 0.395], [0.76, 0.385], [0.88, 0.325], [0.95, 0.235], [0.985, 0.13], [1, 0.012]]); // 前後の半幅
  const wing = (e, u, v, side) => {
    const z = 0.105 + 0.6 * u;
    const lift = 0.02 + 0.17 * Math.sin(u * 2.0) - 0.17 * u * u; // 付け根から持ち上がり、先は垂れる
    const cup = -0.075 * v * v * u; // 縁は下へ丸まる
    const ruff = 0.014 * Math.sin(v * 9 + u * 7 + e) * Math.abs(v) ** 3 * u;
    const th = 0.026 * (1 - 0.55 * u) * (1 - Math.abs(v) ** 4) * (1 - 0.94 * u ** 8);
    return V(half(u) * v + 0.025 * u * u, -0.06 + lift + cup + ruff + side * th, e * z);
  };
  const us = [0, 0.09, 0.2, 0.32, 0.45, 0.58, 0.7, 0.81, 0.9, 0.955, 0.985, 1];
  const vs = [-1, -0.84, -0.6, -0.36, -0.12, 0.12, 0.36, 0.6, 0.84, 1];
  for (const e of [1, -1]) for (const side of [-1, 1]) sheet(glass, (u, v) => wing(e, u, v, side), us, vs, (u, v, i, j, q) => mix(mix(milk, WHITE, 0.2 + 0.45 * hash3(i, j, q + side)), 0x9cc4dc, 0.25 * Math.abs(v)), { flip: e * side > 0 });
  // 筋肉の筋：翼の付け根から先へ開く線と、横切る弧（表と裏）
  const vein = (pts, w, hex) => { for (let k = 0; k < pts.length - 1; k++) { const d = pts[k + 1].clone().sub(pts[k]); const s = V(-d.z, 0, d.x).normalize().multiplyScalar(w); const [a, b, p, q] = [pts[k].clone().add(s), pts[k].clone().sub(s), pts[k + 1].clone().add(s), pts[k + 1].clone().sub(s)]; f.tri(a, p, b, hex); f.tri(b, p, q, hex); } };
  const line = mix(milk, WHITE, 0.6);
  for (const e of [1, -1]) {
    for (let i = 0; i < 9; i++) { const v = -0.8 + i * 0.2; vein(steps(7, 0.03, 0.9 - 0.12 * Math.abs(v) ** 2).map((u) => wing(e, u, v * (0.75 + 0.25 * u), 1.12)), 0.0021, line); }
    for (const u0 of [0.24, 0.42, 0.6, 0.77]) vein(steps(9, -0.88, 0.88).map((v) => wing(e, u0 + 0.05 * (1 - v * v), v, 1.12)), 0.0016, mix(line, milk, 0.35));
    for (const v of [-1, 1]) vein([0, 0.12, 0.26, 0.4, 0.54, 0.66, 0.76, 0.84, 0.9, 0.955, 0.985, 1].map((u) => wing(e, u, v * 0.99, 1)), 0.0042, line); // 縁
    // 褐色の斑：片方の翼に2つずつ（全部で4つ）。表と裏から見える
    for (const v of [-0.46, 0.46]) for (const side of [1.25, -1.25]) {
      const o = wing(e, 0.56, v, side);
      const N = 11;
      const rim = Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU; const w = 1 + 0.24 * Math.sin(a * 2 + v * 4) + 0.2 * (hash3(i, v * 10, e) - 0.5); return wing(e, 0.56 + 0.085 * w * Math.cos(a), v + 0.15 * w * Math.sin(a), side); });
      const mid = Array.from({ length: N }, (_, i) => o.clone().lerp(rim[i], 0.55));
      for (let i = 0; i < N; i++) {
        const n = (i + 1) % N;
        const T = (a, b, d, h) => (e * side > 0 ? f.tri(a, b, d, h) : f.tri(a, d, b, h));
        T(o, mid[i], mid[n], mix(brown, 0x3a2a1c, 0.35));
        T(mid[i], rim[i], mid[n], mix(brown, 0x7a6048, 0.3 * hash3(i, 1, e)));
        T(rim[i], rim[n], mid[n], mix(brown, 0x8a7058, 0.45 * hash3(i, 2, e)));
      }
    }
  }

  // ---- くし板：胴の8列。翼の側の4列は翼の付け根へ、触手の側の4列は耳状突起へ ----
  let id = 0;
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const ang = (q) => Math.atan2(Math.sin(q) * sz, Math.cos(q) * sx);
    combRow(f, glow, S, (t) => [ang(1.12 + 0.1 * t), 0.12 + 0.36 * t], { n: 17, w: (t) => 0.018 * Math.sin(Math.PI * (0.15 + 0.7 * t)) ** 0.6, h: 0.0135, u0: id * 0.14, turns: 1.2, seed: id++ });
    combRow(f, glow, S, (t) => [ang(0.42 - 0.06 * t), 0.12 + 0.62 * t], { n: 27, w: (t) => 0.019 * Math.sin(Math.PI * (0.15 + 0.7 * t)) ** 0.6, h: 0.0135, u0: 0.4 + id * 0.12, turns: 1.7, seed: id++ });
    // 耳状突起：細くて長いひも状。胴の下の四隅から、前後へなびく
    const o = S(ang(0.5), 0.78);
    pipe(f, (t) => V(o.x + sx * 0.2 * t ** 0.9 + 0.012 * Math.sin(t * 6), o.y - 0.17 * t + 0.1 * t * t, o.z + sz * (0.05 * Math.sin(t * 3))), (t) => 0.0125 * (1 - 0.6 * t), { n: 7, m: 4, flat: 0.35, hex: (t, i, k) => mix(milk, WHITE, 0.45 + 0.4 * hash3(i, k, id)) });
  }
  // ---- 口（伸び縮みする円すい）・咽頭・胃・平衡器 ----
  pipe(f, (t) => V(0, 0.1 + 0.15 * t, 0), (t) => 0.02 * (1 - 0.6 * t), { n: 3, m: 5, hex: () => mix(belly, WHITE, 0.4) });
  blob(f, V(0, 0.268, 0), 0.011, 0xf4e6bc);
  return pack(glass, f, { opacity: 0.34, glow, mode: 1 });
}
