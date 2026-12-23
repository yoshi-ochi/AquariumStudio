import { V, Faces, TAU, mix, noise, rng, bend, sides, skin, pipe, done, clamp, lerp } from './kit88.js';

/**
 * 第88弾：カイメン・ホヤ・ケヤリ（参照なし型）。数値の出どころは docs/model/batches/88.md
 *   mizugamekaimen ミズガメカイメン：縦のひだが走る、厚い壁の大きなつぼ。口のふちと内側は淡い
 *   maboya         マボヤ：赤橙の卵形の体、先のとがったいぼ、頂の2つの水管（入水孔は＋、出水孔は−）、根のような突起
 *   keyarimushi    ケヤリムシ：革質の管の先に、2重の輪になって開く羽のえら。白と茶の帯が同心の輪にそろう
 */
const polar = (a, r, y) => V(Math.cos(a) * r, y, Math.sin(a) * r);

export function mizugamekaimen(c) {
  const { body, belly, fin } = c.colors;
  const f = new Faces();
  const r = rng(8816);
  const n = 52;
  const K = 14; // ひだの数
  const jit = Array.from({ length: K }, () => [0.35 * (r() - 0.5), 0.75 + 0.5 * r(), r() * 6]);
  /** ひだの高さ（0 谷 → 1 峰）。1本ずつ太さ・曲がり・切れ目が違う */
  const rib = (a, y) => {
    const w = a + 0.09 * Math.sin(y * 5 + a * 2) + 0.05 * Math.sin(y * 11 + a);
    let best = 0;
    for (let k = 0; k < K; k++) { const b = ((k + jit[k][0]) / K) * TAU; const d = Math.abs(((w - b + Math.PI * 3) % TAU) - Math.PI) / (TAU / K); best = Math.max(best, jit[k][1] * Math.max(0, 1 - d * 1.8) * (0.78 + 0.26 * Math.sin(y * 8 + jit[k][2]))); }
    return best;
  };
  const prof = [[0, 0.235], [0.03, 0.25], [0.09, 0.262], [0.17, 0.3], [0.26, 0.338], [0.36, 0.368], [0.46, 0.387], [0.56, 0.392], [0.66, 0.38], [0.75, 0.358], [0.84, 0.33], [0.91, 0.306], [0.96, 0.288]];
  const lean = (p) => { p.x += 0.045 * p.y ** 1.6 + 0.012 * Math.sin(p.y * 7); p.z += 0.02 * Math.sin(p.y * 4); return p; };
  const wall = (y, m, amp) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; const h = rib(a, y); return lean(polar(a, m * (1 + 0.05 * Math.sin(a * 2 + 1)) - 0.022 + amp * h, y + (y > 0.9 ? 0.03 * Math.sin(a * 3 + 1) + 0.018 * h : 0))); });
  const outer = prof.map(([y, m]) => wall(y, m, 0.1 * clamp(0.35 + y * 6)));
  const rim = [[0.985, 0.262, 0.012], [0.975, 0.235, 0.004]].map(([y, m, k]) => wall(y, m, k));
  const inner = [[0.88, 0.222], [0.72, 0.225], [0.52, 0.21], [0.36, 0.15]].map(([y, m]) => wall(y, m, 0.006));
  const deep = mix(fin, 0x3a1a18, 0.45);
  const pale = mix(belly, 0xf0dccc, 0.6);
  skin(f, [...outer, ...rim, ...inner], (j, i) => {
    if (j >= outer.length + 1) return mix(mix(pale, body, 0.35), 0x4a2822, clamp((j - outer.length - 1) * 0.24));
    if (j >= outer.length - 1) return mix(pale, body, 0.15 * r());
    const h = rib(((i + 0.5) / n) * TAU, (prof[j][0] + prof[j + 1][0]) / 2);
    const spot = noise(i * 0.3, j * 0.35, 3);
    return mix(mix(deep, body, clamp(h * 2.2)), belly, clamp(h - 0.45) * 0.85 + 0.14 * spot * h + 0.02 * r());
  }, { capA: true, capB: true });
  // ひだの峰に並ぶ、小さい円すい形の突起
  for (let k = 0; k < K; k++) for (let j = 0; j < 9; j++) {
    const y = 0.1 + 0.8 * ((j + 0.7 * r()) / 9);
    const b = ((k + jit[k][0]) / K) * TAU;
    const a = b - 0.09 * Math.sin(y * 5 + b * 2) - 0.05 * Math.sin(y * 11 + b);
    if (rib(a, y) < 0.55) continue;
    const q = prof.findIndex(([h]) => h > y);
    const m = lerp(prof[q - 1][1], prof[q][1], (y - prof[q - 1][0]) / (prof[q][0] - prof[q - 1][0]));
    const R = m * (1 + 0.05 * Math.sin(a * 2 + 1)) - 0.022 + 0.1 * rib(a, y);
    const p = lean(polar(a, R - 0.03, y));
    const e = lean(polar(a + 0.05 * (r() - 0.5), R + 0.014 + 0.016 * r(), y + 0.02 * r()));
    pipe(f, [p, e], [0.026, 0], () => mix(body, belly, 0.45 + 0.35 * r()), { n: 4, turn: r() });
  }
  return done([f]);
}

export function maboya(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const r = rng(8817);
  const prof = [[0.0, 0.12], [0.03, 0.17], [0.09, 0.205], [0.18, 0.245], [0.29, 0.278], [0.41, 0.294], [0.53, 0.288], [0.64, 0.262], [0.73, 0.218], [0.79, 0.165], [0.825, 0.1]];
  const cx = (y) => 0.02 * Math.sin(y * 4);
  const R = (y) => { const k = Math.max(1, prof.findIndex(([h]) => h >= y)); const [a, b] = [prof[k - 1], prof[k]]; return lerp(a[1], b[1], clamp((y - a[0]) / (b[0] - a[0]))); };
  const n = 20;
  const deep = mix(fin, 0x7a1c10, 0.45);
  skin(f, prof.map(([y, m], j) => Array.from({ length: n }, (_, i) => { const a = ((i + (j % 2) * 0.5) / n) * TAU; const k = m * (1 + 0.09 * (noise(Math.cos(a) * 2.4 + 4, y * 6, Math.sin(a) * 2.4 + 2) - 0.5)); return polar(a, k, y).add(V(cx(y), 0, 0)); })), (j) => mix(j < 2 ? mix(deep, 0x5a3a2a, 0.5) : mix(body, deep, 0.45 * r()), belly, 0.1 * r()), { capA: true, capB: true });
  // いぼ：先のとがった、大きさのふぞろいな円すい。上ほど大きい
  const N = 92;
  for (let k = 0; k < N; k++) {
    const y = 0.075 + 0.715 * ((k + 0.5) / N);
    const a = k * 2.39996 + 0.3 * (r() - 0.5);
    if (y > 0.7 && Math.min(Math.abs(Math.cos(a) - 1), Math.abs(Math.cos(a) + 1)) < 0.22) continue; // 水管の付け根はあける
    const m = R(y);
    const slope = (R(Math.min(0.82, y + 0.03)) - R(Math.max(0.01, y - 0.03))) / 0.06;
    const o = polar(a, 1, -slope * 0.75).normalize();
    const p = polar(a, m * 0.96, y).add(V(cx(y), 0, 0));
    const s = (0.62 + 0.62 * r()) * (0.75 + 0.35 * y);
    const L = 0.062 * s;
    const up = V(0, 0.25, 0);
    pipe(t, [p, p.clone().addScaledVector(o, L * 0.55), p.clone().addScaledVector(o, L).addScaledVector(up, L * 0.5)], [0.045 * s, 0.026 * s, 0], (j, i) => (j ? mix(belly, 0xffc070, 0.3 * r()) : mix(body, i % 2 ? belly : deep, 0.32)), { n: 5, turn: r() * 6 });
  }
  /** 水管：筒が立ち、ふちが lobes 枚に分かれる。中の暗い孔も同じ形（4 で＋、2 で−） */
  const siphon = (p, d, w, h, lobes, slit) => {
    const [e1, e2] = sides(d, V(0, 0, 1));
    const m = 16;
    const ring = (k, y, cut, wave = 0) => Array.from({ length: m }, (_, i) => {
      const a = (i / m) * TAU;
      const l = Math.abs(Math.cos((a * lobes) / 2)); // 1 が切れこみの先
      const q = lerp(1, slit ? 0.2 + 0.8 * l ** 1.6 : 0.3 + 0.7 * l ** 2.2, cut);
      return p.clone().addScaledVector(d, y - wave * l).addScaledVector(e1, Math.cos(a) * w * k * q).addScaledVector(e2, Math.sin(a) * w * k * q);
    });
    skin(f, [ring(1.35, -0.05, 0), ring(1.04, h * 0.35, 0), ring(0.92, h * 0.75, 0), ring(1.02, h, 0.12, 0.018), ring(0.8, h + 0.008, 0.75, 0.012), ring(0.62, h - 0.02, 1, 0.01)], (j, i) => (j < 1 ? mix(body, deep, 0.3 * r()) : j < 2 ? mix(body, belly, 0.25 + 0.25 * (i % 2)) : j < 3 ? mix(belly, 0xffc878, 0.35) : j < 4 ? mix(belly, 0xffe0a0, 0.6) : 0x5a1810), {});
    const q = ring(0.62, h - 0.02, 1, 0.01);
    const mid = p.clone().addScaledVector(d, h - 0.03);
    for (let i = 0; i < m; i++) f.tri(q[i], mid, q[(i + 1) % m], 0x3a0c0a);
  };
  siphon(V(0.098, 0.775, 0.01), V(0.36, 1, 0.05).normalize(), 0.094, 0.165, 4, false); // 入水孔（＋）
  siphon(V(-0.118, 0.745, -0.01), V(-0.52, 1, -0.05).normalize(), 0.08, 0.14, 2, true); // 出水孔（−）
  // 根のような突起
  for (let i = 0; i < 15; i++) {
    const a = ((i + 0.6 * r()) / 15) * TAU;
    const l = 0.08 + 0.07 * r();
    const s = polar(a + 1.57, 0.03 * (r() - 0.5), 0);
    pipe(f, [polar(a, 0.13, 0.055), polar(a, 0.13 + l * 0.6, 0.026).add(s), polar(a, 0.13 + l * 1.15, 0.002).add(s)], [0.03, 0.018, 0], () => mix(deep, 0x8a6048, 0.35 + 0.35 * r()), { n: 4, turn: i });
  }
  return done([f, t]);
}

export function keyarimushi(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const r = rng(8818);
  // 管：砂と泥のついた革質の筒。根元は砂の中で曲がり、上はまっすぐ立つ
  const P = bend([V(-0.12, 0, 0.02), V(-0.1, 0.1, 0.016), V(-0.045, 0.24, 0), V(-0.008, 0.4, -0.006), V(0, 0.55, 0)], 12);
  const n = 10;
  const mud = mix(body, 0x5e5448, 0.35);
  const frames = P.map((p, k) => { const d = P[Math.min(12, k + 1)].clone().sub(P[Math.max(0, k - 1)]).normalize(); return { p, d, e: sides(d, V(1, 0, 0)) }; });
  const ring = (k, R) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; const m = R * (1 + 0.16 * (noise(i * 1.7, k * 1.9, 6) - 0.5)); return frames[k].p.clone().addScaledVector(frames[k].e[0], Math.cos(a) * m).addScaledVector(frames[k].e[1], Math.sin(a) * m); });
  skin(f, [...P.map((_, k) => ring(k, 0.039 + 0.007 * (k / 12) + 0.004 * (k % 2))), Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return polar(a, 0.036, 0.535); })], (k, i) => (k > 11 ? 0x3a2c26 : mix(mix(mud, belly, 0.35 * noise(i * 0.8, k * 0.7, 2) + 0.08 * r()), 0x4a4038, 0.22 * (k % 2))), { capA: true });
  // えり：管の口からのぞく体
  const flesh = mix(belly, 0xd89a78, 0.45);
  skin(f, [[0.032, 0.53], [0.034, 0.572], [0.046, 0.59], [0.036, 0.604], [0.012, 0.598]].map(([R, y]) => Array.from({ length: 12 }, (_, i) => polar((i / 12) * TAU, R, y))), (j, i) => mix(flesh, i % 2 ? fin : 0xffffff, 0.22), { capB: true });
  // えら：左右2つの半円が、それぞれ内へ巻きこんで2重の輪になる。帯の位置は全部の鰓糸でそろう
  const brown = mix(fin, 0x5a2a1e, 0.45);
  const cream = mix(belly, 0xffffff, 0.35);
  const stripe = (q) => { const s = (q * 3.5) % 1; return s < 0.55 ? mix(brown, fin, 0.4 * q) : cream; };
  const put = (a, R0, L, rise, bow) => {
    const o = polar(a, 1, 0);
    const s = polar(a + Math.PI / 2, 1, 0);
    const sway = (r() - 0.5) * 0.05;
    const at = (q) => o.clone().multiplyScalar(R0 + L * (0.3 * q + 0.62 * q * q * bow)).add(V(0, 0.6 + L * rise * (q - 0.3 * bow * q ** 3), 0)).addScaledVector(s, sway * q * q);
    const M = 6;
    const Q = Array.from({ length: M + 1 }, (_, k) => at(k / M));
    pipe(f, Q, (q) => (q === 1 ? 0 : 0.0068 * (1 - 0.45 * q)), (k, i) => mix(stripe((k + 0.5) / M), brown, i ? 0.1 : 0.35), { n: 3 });
    const J = 13;
    for (let k = 0; k < J; k++) { // 羽枝
      const q = 0.12 + (0.85 * (k + 0.5)) / J;
      const p = at(q);
      const d = at(q + 0.02).sub(at(q - 0.02)).normalize();
      const u = s.clone().cross(d).normalize();
      if (u.y < 0) u.negate();
      const l = 0.05 * Math.sin(Math.PI * (0.16 + 0.76 * q)) ** 0.7;
      for (const g of [-1, 1]) t.tri(p.clone().addScaledVector(d, -0.0135), p.clone().addScaledVector(s, g * l * 0.72).addScaledVector(d, l * 0.55).addScaledVector(u, l * 0.42), p.clone().addScaledVector(d, 0.0135), mix(stripe(q), g > 0 ? 0xffffff : fin, 0.12), u);
    }
  };
  const N = 34;
  for (let i = 0; i < N; i++) put(((i + 0.3 * (r() - 0.5)) / N) * TAU, 0.036, 0.36 * (0.94 + 0.12 * r()), 0.86, 1.02);
  for (let i = 0; i < 24; i++) put(((i + 0.5 + 0.3 * (r() - 0.5)) / 24) * TAU, 0.026, 0.33 * (0.92 + 0.14 * r()), 1.12, 0.5);
  return done([f, t]);
}
