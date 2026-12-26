import { WHITE, TAU, V, Faces, hash3, rng, mix, smooth, steps, sheet, rail, pipe, bead, dot, hoop, pack } from './kit92.js';
import { curve } from '../creatureHerpKit.js';

/** 立方クラゲ：アンドンクラゲとヒクラゲ（参照なし型）。数値と出典は docs/model/batches/92.md */

/** 角を丸めた四角の断面の傘。half(s)：側面の中央までの幅、high(s)：高さ、box(s)：角ばり 0〜1。角は yaw + 45° */
function boxBell({ half, high, box, p = 5, yaw }) {
  const [H, Y, K] = [curve(half), curve(high), curve(box)];
  const R = (a, k) => { const q = 2 + (p - 2) * k; return 1 / (Math.abs(Math.cos(a)) ** q + Math.abs(Math.sin(a)) ** q) ** (1 / q); };
  return (a, s, inset = 0) => { const r = Math.max(0, H(s) - inset) * R(a, K(s)); return V(Math.cos(a + yaw) * r, Y(s), Math.sin(a + yaw) * r); };
}
/** 一周の角度：四隅に寄せて並べる（角の丸みがなめらかに出る） */
const corners = (near) => { const q = [0, 1, 2, 3].flatMap((k) => near.map((d) => ((k + d) / 4) * TAU + TAU / 8)); return [...q, q[0] + TAU]; };

/** 4つの隅に下がる葉状体と、その先の触手 */
function pedal(f, o, r, { rows, tone, tip }) {
  const t = V(-r.z, 0, r.x);
  const at = (x, y, z = 0) => o.clone().addScaledVector(r, x).addScaledVector(t, z).add(V(0, y, 0));
  const rings = rows.map(([x0, y0, x1, y1, w]) => { const m = [(x0 + x1) / 2, (y0 + y1) / 2]; return [at(x0, y0), at(...m, w), at(x1, y1), at(...m, -w)]; });
  const N = rings.length - 1;
  for (let j = 0; j < N; j++) for (let i = 0; i < 4; i++) { const e = (i + 1) % 4; const [a, b, p, d] = [rings[j][i], rings[j][e], rings[j + 1][i], rings[j + 1][e]]; f.tri(a, b, p, tone(i, j, 0)); f.tri(b, d, p, tone(i, j, 1)); }
  f.tri(rings[0][0], rings[0][3], rings[0][1], tone(0, 9, 0));
  f.tri(rings[0][1], rings[0][3], rings[0][2], tone(1, 9, 0));
  f.tri(rings[N][0], rings[N][1], rings[N][3], tone(2, 9, 0));
  f.tri(rings[N][1], rings[N][2], rings[N][3], tone(3, 9, 0));
  return at(...tip);
}

/** アンドンクラゲ：角の丸い行灯形の小さな傘。へら形の細い葉状体から1本ずつ、むちのような触手。傘の幅1・高さ1.2 */
export function andonkurage(c) {
  const { body, belly, fin } = c.colors;
  const [glass, f] = [new Faces(), new Faces()];
  const YAW = 0.32;
  const cool = mix(body, 0xa4c8dc, 0.4);
  const pink = mix(fin, 0xe89098, 0.4);
  const S = boxBell({ yaw: YAW, p: 4.2, half: [[0, 0], [0.1, 0.16], [0.22, 0.29], [0.36, 0.36], [0.55, 0.395], [0.8, 0.42], [1, 0.412]], high: [[0, 0.5], [0.1, 0.488], [0.22, 0.43], [0.36, 0.3], [0.55, 0.06], [0.8, -0.28], [1, -0.54]], box: [[0, 0], [0.2, 0.35], [0.45, 0.9], [1, 1]] });
  const In = (a, s) => { const p = S(a, 0.08 + 0.92 * s, 0.075 * (1 - s) + 0.014); return p.setY(p.y - 0.075 * (1 - s)); };
  const us = corners([-0.16, -0.07, 0, 0.07, 0.16, 0.33, 0.5, 0.67]);
  sheet(glass, In, us, [0, 0.16, 0.36, 0.6, 0.82, 1], (a, s, i, j, e) => mix(cool, 0x9cc4dc, 0.35 * hash3(i, j, e)), { flip: true, loop: true });
  // 縁膜：縁から内へ張る棚
  const rim = us.map((a) => S(a, 1));
  for (let i = 0; i < us.length - 1; i++) { const n = (i + 1) % (us.length - 1); const k = (p) => V(p.x * 0.66, p.y + 0.035, p.z * 0.66); glass.tri(rim[i], rim[n], k(rim[i]), mix(cool, WHITE, 0.4)); glass.tri(rim[n], k(rim[n]), k(rim[i]), mix(cool, WHITE, 0.25)); }
  const line = mix(belly, WHITE, 0.4);
  hoop(f, (a) => [S(a, 0.975, -0.003), S(a, 1, -0.002)], 40, (i) => mix(line, cool, 0.45 * hash3(i, 1, 1)));
  const CR = (k) => (k / 4) * TAU + TAU / 8;
  const R = rng(9211);
  for (let k = 0; k < 4; k++) {
    // 隅の隔壁と、その左右に広がる葉のような生殖腺
    rail(f, In, (t) => [CR(k), 0.24 + 0.74 * t], { n: 8, w: 0.006, flip: false, lift: 0, hex: () => line });
    for (const e of [-1, 1]) sheet(glass, (u, v) => { const w = 0.3 * Math.sin(Math.PI * (0.1 + 0.86 * v)) ** 0.8; const p = In(CR(k) + e * (0.03 + u * w), 0.27 + 0.62 * v + 0.02 * Math.sin(u * 5) * u); return p.multiply(V(1 - 0.05 * Math.sin(u * 3), 1, 1 - 0.05 * Math.sin(u * 3))); }, [0, 0.5, 1], steps(8), (u, v, i, j, q) => mix(mix(line, pink, 0.16 + 0.2 * u), WHITE, 0.4 * hash3(i, j, q)));
    // 胃糸：胃の四隅にある、三日月形の房
    const g = In(CR(k), 0.17);
    for (let i = 0; i < 9; i++) { const a = CR(k) + YAW + (i - 4) * 0.075; const b = V(Math.cos(a) * 0.235, g.y - 0.012 + 0.004 * (i % 2), Math.sin(a) * 0.235); const L = 0.055 + 0.03 * hash3(i, k, 1); const t = V(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(0.01); f.tri(b.clone().add(t), b.clone().sub(t), V(b.x * 0.8, b.y - L, b.z * 0.8), mix(0xf0d8b8, WHITE, 0.4 * hash3(i, k, 2))); }
    // 感覚器：側面の中央、縁に近いくぼみ。黒い眼
    const m = CR(k) + TAU / 8;
    dot(f, S, m, 0.84, 0.032, mix(line, WHITE, 0.4), { m: 6, lift: 0.002 });
    dot(f, S, m, 0.84, 0.012, 0x201a20, { m: 5, lift: 0.006 });
    dot(f, S, m, 0.805, 0.0065, 0x201a20, { m: 4, lift: 0.006 });
    // 葉状体：へら形
    const o = S(CR(k), 0.965);
    const r = V(o.x, 0, o.z).normalize();
    const end = pedal(f, o, r, { rows: [[-0.02, 0.035, -0.035, -0.02, 0.018], [0.055, 0.0, 0.01, -0.095, 0.026], [0.12, -0.075, 0.055, -0.17, 0.026], [0.15, -0.17, 0.095, -0.235, 0.02], [0.145, -0.275, 0.115, -0.285, 0.011]], tone: (i, j, e) => mix(mix(line, pink, 0.12), WHITE, 0.45 * hash3(i, j + k, e)), tip: [0.13, -0.275] });
    // 触手：刺胞の輪が並ぶむち。根元は太く、先へ細い
    const L = [2.0, 1.65, 1.85, 1.5][k];
    const [ph, w0] = [R() * TAU, 0.05 + 0.02 * R()];
    const P = (t) => V(end.x + r.x * 0.1 * Math.sin(t * 2.6) - 0.2 * t ** 1.7 + w0 * Math.sin(t * 6.5 + ph) * t, end.y - L * t, end.z + r.z * 0.1 * Math.sin(t * 2.6) + w0 * Math.cos(t * 5.6 + ph) * t);
    pipe(f, P, (t) => 0.0165 * (1 - 0.55 * t), { n: 58, m: 3, wob: (t, a, j) => (j % 2 ? 1.25 : 0.8), hex: (t, i, j) => (j % 2 ? mix(pink, 0xd86a78, 0.35) : mix(pink, WHITE, 0.55)) });
  }
  // 口柄：短い（傘の高さの約1/5）。4枚の口唇
  const top = In(0, 0).y;
  sheet(glass, (u, v) => { const l = Math.cos(4 * (u - TAU / 8 - YAW)); const r = [0.17, 0.075, 0.05, 0.058][Math.round(v * 3)] * (1 + (0.16 + 0.3 * v) * l); return V(Math.cos(u) * r, top - 0.03 - 0.2 * v - 0.03 * v * v * l, Math.sin(u) * r); }, steps(16, 0, TAU), steps(3), (u, v, i, j, e) => mix(mix(belly, 0xe8d0b8, 0.35), WHITE, 0.45 * hash3(i, j, e)), { loop: true });
  // 外傘は最後（内側の器官の上に重ねる）
  sheet(glass, S, us, [0, 0.1, 0.19, 0.29, 0.4, 0.54, 0.7, 0.86, 1], (a, s, i, j, e) => mix(i % 8 < 4 ? mix(cool, WHITE, 0.5) : cool, WHITE, 0.12 + 0.35 * hash3(i, j, e)), { loop: true });
  return pack(glass, f, { opacity: 0.24, y: -0.42 });
}

/** ヒクラゲ：頂の平らな背の高い大きな箱。全面に桃色のいぼ、太いリボン状の桃色の触手4本。傘の幅1・高さ1.5 */
export function hikurage(c) {
  const { body, belly, fin } = c.colors;
  const [glass, f] = [new Faces(), new Faces()];
  const YAW = 0.36;
  const cool = mix(body, 0x98c0d8, 0.45);
  const pink = mix(fin, 0xe87888, 0.45);
  const S = boxBell({ yaw: YAW, p: 6.5, half: [[0, 0], [0.1, 0.2], [0.2, 0.33], [0.3, 0.378], [0.5, 0.4], [0.78, 0.42], [1, 0.405]], high: [[0, 0.64], [0.1, 0.638], [0.2, 0.605], [0.3, 0.48], [0.5, 0.15], [0.78, -0.34], [1, -0.72]], box: [[0, 0.3], [0.18, 0.7], [0.35, 1], [1, 1]] });
  const In = (a, s) => { const p = S(a, 0.08 + 0.92 * s, 0.085 * (1 - s) + 0.016); return p.setY(p.y - 0.11 * (1 - s)); };
  const us = corners([-0.13, -0.05, 0.05, 0.13, 0.32, 0.5, 0.68]);
  sheet(glass, In, us, [0, 0.16, 0.36, 0.6, 0.82, 1], (a, s, i, j, e) => mix(cool, 0x8cb8d4, 0.4 * hash3(i, j, e)), { flip: true, loop: true });
  const rim = us.map((a) => S(a, 1));
  for (let i = 0; i < us.length - 1; i++) { const n = (i + 1) % (us.length - 1); const k = (p) => V(p.x * 0.62, p.y + 0.05, p.z * 0.62); glass.tri(rim[i], rim[n], k(rim[i]), mix(cool, WHITE, 0.35)); glass.tri(rim[n], k(rim[n]), k(rim[i]), mix(cool, pink, 0.15)); }
  const line = mix(belly, WHITE, 0.3);
  hoop(f, (a) => [S(a, 0.975, -0.003), S(a, 1, -0.002)], 44, (i) => mix(line, pink, 0.35 * hash3(i, 1, 1)));
  // いぼ：側面の中央の左右に2列と、まばらな粒。頂にも散る
  const R = rng(9212);
  const wart = (a, s, r) => dot(f, S, a, s, r, mix(pink, WHITE, 0.1 + 0.4 * R()), { m: 4, lift: 0.001, dome: r * 0.75, turn: R() * TAU });
  for (let k = 0; k < 4; k++) {
    const m = (k / 4) * TAU;
    for (const e of [-1, 1]) for (let i = 0; i < 13; i++) wart(m + e * (0.17 + 0.03 * R()), 0.27 + 0.055 * i + 0.012 * R(), 0.0115 + 0.005 * R());
    for (let i = 0; i < 26; i++) wart(m + (R() - 0.5) * 1.5, 0.22 + 0.74 * ((i + R()) / 26), 0.007 + 0.006 * R());
  }
  for (let i = 0; i < 26; i++) wart(i * 2.399, 0.02 + 0.17 * Math.sqrt((i + 0.5) / 26), 0.009 + 0.006 * R());
  const CR = (k) => (k / 4) * TAU + TAU / 8;
  for (let k = 0; k < 4; k++) {
    rail(f, In, (t) => [CR(k), 0.24 + 0.74 * t], { n: 8, w: 0.0075, lift: 0, hex: () => line });
    // 生殖腺：隔壁の両側の、細長く縁の波打つ葉
    for (const e of [-1, 1]) sheet(glass, (u, v) => { const w = 0.34 * Math.sin(Math.PI * (0.07 + 0.88 * v)) ** 0.7 * (1 + 0.14 * Math.sin(v * 24) * u); return In(CR(k) + e * (0.03 + u * w), 0.26 + 0.64 * v).multiply(V(0.985 - 0.04 * u, 1, 0.985 - 0.04 * u)); }, [0, 0.5, 1], steps(9), (u, v, i, j, q) => mix(mix(line, 0xe8d0c0, 0.35), WHITE, 0.4 * hash3(i, j, q)));
    const m = CR(k) + TAU / 8;
    dot(f, S, m, 0.8, 0.036, mix(line, WHITE, 0.4), { m: 6, lift: 0.002 });
    dot(f, S, m, 0.8, 0.013, 0x201a20, { m: 5, lift: 0.007 });
    dot(f, S, m, 0.772, 0.0075, 0x201a20, { m: 4, lift: 0.007 });
    for (const e of [-1, 1]) { const h = S(m, 0.8, -0.006); const g = S(m + e * 0.05, 0.8).sub(S(m, 0.8)).normalize(); const [p, q, t] = [h.clone().addScaledVector(g, 0.012), h.clone().addScaledVector(g, 0.034), h.clone().addScaledVector(g, 0.05).add(V(0, 0.115, 0))]; if (e > 0) f.tri(p, q, t, mix(line, WHITE, 0.5)); else f.tri(q, p, t, mix(line, WHITE, 0.5)); } // 感覚器のくぼみから上へのびる、うさぎの耳のような角
    // 葉状体：幅広く、内外に竜骨のある大きなへら
    const o = S(CR(k), 0.95);
    const r = V(o.x, 0, o.z).normalize();
    const end = pedal(f, o, r, { rows: [[-0.01, 0.06, -0.045, -0.03, 0.026], [0.08, 0.045, -0.01, -0.13, 0.045], [0.165, -0.05, 0.025, -0.25, 0.048], [0.2, -0.19, 0.065, -0.34, 0.042], [0.19, -0.33, 0.105, -0.4, 0.034], [0.17, -0.43, 0.12, -0.435, 0.024]], tone: (i, j, e) => mix(mix(line, pink, 0.1 + 0.05 * j), WHITE, 0.4 * hash3(i, j + k, e)), tip: [0.145, -0.42] });
    for (let i = 0; i < 6; i++) { const t = i / 5; bead(f, o.clone().addScaledVector(r, 0.075 + 0.135 * Math.sin(t * 2.1)).add(V(0, 0.02 - 0.32 * t, 0)), 0.014, mix(pink, WHITE, 0.2), k + i); }
    // 触手：平たいリボン。根元の幅が広く、ゆるくねじれながら垂れる
    const L = [2.15, 1.75, 2.0, 1.6][k];
    const ph = R() * TAU;
    const P = (t) => V(end.x + r.x * 0.1 * Math.sin(t * 2.4) - 0.13 * t ** 1.8 + 0.055 * Math.sin(t * 5.2 + ph) * t, end.y - L * t, end.z + r.z * 0.12 * Math.sin(t * 2.4) + 0.06 * Math.cos(t * 4.6 + ph) * t);
    pipe(f, P, (t) => 0.05 * (0.7 + 0.3 * smooth(0, 0.08, t)) * (1 - 0.6 * t), { n: 34, m: 4, flat: 0.24, ref: (t) => V(Math.cos(k * 1.3 + 3.2 * t), 0, Math.sin(k * 1.3 + 3.2 * t)), hex: (t, i, j, e) => mix(mix(pink, WHITE, i % 2 ? 0.1 : 0.32), WHITE, 0.25 * hash3(0, j, 1)) });
  }
  // 口柄と口唇
  const top = In(0, 0).y;
  sheet(glass, (u, v) => { const l = Math.cos(4 * (u - TAU / 8 - YAW)); const r = [0.2, 0.1, 0.06, 0.058, 0.075][Math.round(v * 4)] * (1 + (0.16 + 0.32 * v) * l); return V(Math.cos(u) * r, top - 0.03 - 0.42 * v - 0.05 * v * v * l, Math.sin(u) * r); }, steps(16, 0, TAU), steps(4), (u, v, i, j, e) => mix(mix(belly, 0xecd0c0, 0.4), WHITE, 0.45 * hash3(i, j, e)), { loop: true });
  // 外傘は最後（内側の器官の上に重ねる）
  sheet(glass, S, us, [0, 0.1, 0.18, 0.25, 0.34, 0.46, 0.6, 0.74, 0.88, 1], (a, s, i, j, e) => mix(i % 7 < 3 ? mix(cool, WHITE, 0.45) : cool, WHITE, 0.1 + 0.3 * hash3(i, j, e)), { loop: true });
  return pack(glass, f, { opacity: 0.28, y: -0.45 });
}
