import { WHITE, TAU, V, Faces, hash3, mix, smooth, steps, round, rail, combRow, pipe, blob, normal, pack, thread } from './kit92.js';
import { curve } from '../creatureHerpKit.js';

/** カブトクラゲとウリクラゲ（参照なし型）。数値と出典は docs/model/batches/92.md */

/** カブトクラゲ：反口側が上。袖状突起は ±X、耳状突起は袖の付け根の4か所。全高1 */
export function kabutokurage(c) {
  const { body, belly, fin } = c.colors;
  const [glass, f, glow] = [new Faces(), new Faces(), new Faces()];
  const rx = curve([[0, 0], [0.1, 0.1], [0.22, 0.19], [0.36, 0.28], [0.5, 0.345], [0.66, 0.405], [0.82, 0.42], [0.93, 0.375], [1, 0.285]]);
  const rz = curve([[0, 0], [0.1, 0.08], [0.22, 0.145], [0.36, 0.2], [0.5, 0.232], [0.66, 0.272], [0.82, 0.3], [0.93, 0.29], [1, 0.25]]);
  const yb = curve([[0, 0.462], [0.1, 0.482], [0.22, 0.42], [0.36, 0.27], [0.5, 0.06], [1, -0.05]]);
  // 縁の高さ：±X は袖が垂れ下がり、±Z は高く切れ込む
  const lobe = (a) => Math.max(0, (Math.abs(Math.cos(a)) - 0.4) / 0.6) ** 0.3;
  const yr = (a) => -0.03 - 0.47 * lobe(a);
  const S = (a, s) => {
    const k = Math.max(0, (s - 0.5) / 0.5);
    const y = s <= 0.5 ? yb(s) : yb(0.5) + (yr(a) - yb(0.5)) * k;
    const pinch = 1 - 0.16 * k * (1 - lobe(a)); // 袖のない側は、口へ向かって細くなる
    return V(Math.cos(a) * rx(s) * pinch, y, Math.sin(a) * rz(s) * pinch);
  };
  // 袖の内側と、口のまわりの底の面
  const In = (a, s) => {
    const o = S(a, 0.5 + 0.5 * s);
    const k = 1 - s;
    const inset = 1 - 0.13 * k - 0.87 * Math.max(0, (0.34 - s) / 0.34) ** 1.4;
    return V(o.x * inset, Math.min(o.y - 0.0 * k, -0.02 - 0.05 * k + (yr(a) + 0.03) * s ** 1.15), o.z * inset);
  };
  const cool = mix(body, 0x9cc8e6, 0.4);
  // 口と咽頭（X の向きに平たい）。透けるので、外の面より先に並べる
  pipe(glass, (t) => V(0, -0.115 + 0.36 * t, 0), (t) => (t < 0.12 ? 0.088 : 0.074 * (1 - 0.72 * t)), { n: 9, m: 8, flat: 0.2, ref: V(1, 0, 0), hex: (t, i, k, e) => mix(mix(WHITE, 0xf0c8b4, 0.4), 0xc8dcec, 0.35 * hash3(i, k, e)) });
  round(glass, In, 36, [0, 0.16, 0.34, 0.54, 0.74, 0.88, 1], (a, s, i, j, e) => mix(mix(belly, 0x8ab8e0, 0.42), WHITE, 0.35 * hash3(i, j, e)), true);
  round(glass, S, 36, [0, 0.07, 0.15, 0.25, 0.37, 0.5, 0.62, 0.74, 0.84, 0.93, 1], (a, s, i, j, e) => mix(cool, WHITE, 0.15 + 0.5 * hash3(i, j, e + 3)));
  // 袖の縁：光を受けて白く見える細い縁取り
  rail(f, S, (t) => [t * TAU, 0.995], { n: 72, w: 0.0042, lift: 0.002, hex: (t, k) => mix(mix(fin, WHITE, 0.5), cool, 0.35 * hash3(Math.floor(k), 1, 1)) });

  // くし板：袖の側の4列は袖の下の縁の近くまで届き、触手の側の4列は耳状突起の付け根まで
  let id = 0;
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const ang = (q) => Math.atan2(Math.sin(q) * sz, Math.cos(q) * sx);
    combRow(f, glow, S, (t) => [ang(0.42 + 0.13 * Math.sin(t * 2.2)), 0.1 + 0.77 * t], { n: 46, w: (t) => 0.021 * Math.sin(Math.PI * (0.13 + 0.8 * t)) ** 0.6, h: 0.0125, u0: id * 0.13, turns: 2.3, seed: id++ });
    combRow(f, glow, S, (t) => [ang(1.16 + 0.05 * t), 0.1 + 0.39 * t], { n: 25, w: (t) => 0.018 * Math.sin(Math.PI * (0.14 + 0.76 * t)) ** 0.6, h: 0.012, u0: 0.5 + id * 0.11, turns: 1.4, seed: id++ });
    // 袖の中をめぐる水管（くし板の下から続き、袖の中央を上って折り返す）
    rail(f, S, (t) => [ang(0.5 * (1 - smooth(0.12, 0.62, t)) + 0.09 * Math.sin(t * 7)), 0.9 + 0.055 * Math.sin(t * 3.1) - 0.36 * smooth(0.55, 1, t)], { n: 16, w: 0.0028, lift: -0.004, hex: () => mix(fin, WHITE, 0.55) });
    // 耳状突起：触手の側のくし板の先から、斜め下へ反る細長い葉
    const o = S(ang(1.2), 0.5);
    const P = (t) => V(o.x * (1 + 0.1 * t) + sx * 0.055 * t, o.y - 0.02 - 0.27 * t + 0.03 * t * t, o.z * (0.98 + 0.12 * t) + sz * 0.085 * Math.sin(t * 2.5));
    const face = V(sx, 0, sz * 0.25);
    pipe(f, P, (t) => 0.021 * Math.sin(Math.PI * (0.16 + 0.8 * t)) ** 0.7, { n: 8, m: 4, flat: 0.18, ref: face, hex: (t, i, k, e) => mix(mix(body, WHITE, 0.4), 0x9cc8ea, 0.35 * hash3(i, k, e)) });
    for (let k = 0; k < 12; k++) { const t = 0.1 + k * 0.074; const p = P(t); const h = 0.025 * Math.sin(Math.PI * (0.16 + 0.8 * t)) ** 0.7; const g = V(face.x, 0, face.z).normalize(); const [a, b, d] = [p.clone().addScaledVector(g, h * 0.85), p.clone().addScaledVector(g, h * 0.9).add(V(0, -0.014, 0)), p.clone().addScaledVector(g, h + 0.013).add(V(0, -0.012, 0))]; f.tri(a, b, d, mix(rainbow2(k), WHITE, 0.45)); }
  }
  // 咽頭のふち → 胃 → 平衡器
  const pale = mix(belly, WHITE, 0.4);
  for (const x of [1, -1]) thread(f, (t) => V(x * (0.09 - 0.068 * t), -0.112 + 0.34 * t, 0), { n: 4, w: () => 0.0035, twist: 0.5, hex: () => pale });
  pipe(f, (t) => V(0, 0.24 + 0.215 * t, 0), () => 0.007, { n: 3, m: 4, hex: () => pale });
  for (const z of [1, -1]) { thread(f, (t) => V(0, 0.2 - 0.17 * t, z * (0.01 + 0.17 * t)), { n: 4, w: () => 0.005, twist: 1, hex: () => pale }); blob(f, V(0, 0.0, z * 0.178), 0.017, mix(fin, WHITE, 0.5), [0.8, 1.6, 0.7]); }
  blob(f, V(0, 0.468, 0), 0.013, 0xf4e6bc);
  return pack(glass, f, { opacity: 0.3, glow, mode: 3 });
}
const rainbow2 = (k) => [0xff8a90, 0xf6e070, 0x70e8a0, 0x60c8f8, 0xb080f0][k % 5];

/** ウリクラゲ：口を前（+X）へ向けて泳ぐ袋。全長1、広い面が左右（X-Y の面が広い） */
export function urikurage(c) {
  const { body, belly, fin } = c.colors;
  const [glass, f, glow] = [new Faces(), new Faces(), new Faces()];
  const TILT = 0.2;
  const [ct, st] = [Math.cos(TILT), Math.sin(TILT)];
  const lean = (p) => V(p.x * ct - p.y * st, p.x * st + p.y * ct, p.z);
  const X = curve([[0, -0.5], [0.06, -0.492], [0.16, -0.44], [0.32, -0.29], [0.55, 0.0], [0.8, 0.31], [0.94, 0.46], [1, 0.5]]);
  const ry = curve([[0, 0], [0.06, 0.09], [0.16, 0.165], [0.32, 0.228], [0.55, 0.265], [0.8, 0.258], [0.94, 0.226], [1, 0.222]]);
  const rz = curve([[0, 0], [0.06, 0.075], [0.16, 0.13], [0.32, 0.168], [0.55, 0.182], [0.8, 0.168], [0.94, 0.135], [1, 0.128]]);
  // 広い口は一直線でなく、左右の唇がゆるく波打つ
  const lip = (a, s) => smooth(0.8, 1, s) * (0.03 * Math.cos(2 * a) + 0.012 * Math.cos(5 * a + 0.7));
  const S = (a, s) => lean(V(X(s) - lip(a, s), Math.cos(a) * ry(s), Math.sin(a) * rz(s)));
  const In = (a, s) => { const q = 0.12 + 0.88 * s; const k = 1 - 0.18 * (1 - s) - 0.02; return lean(V(X(q) + 0.035 * (1 - s) - lip(a, q) - 0.004, Math.cos(a) * ry(q) * k * Math.min(1, s * 6 + 0.001), Math.sin(a) * rz(q) * k * 0.86 * Math.min(1, s * 6 + 0.001))); };
  const rose = mix(fin, 0xf090b0, 0.55);
  round(glass, In, 28, [0, 0.1, 0.25, 0.42, 0.6, 0.8, 1], (a, s, i, j, e) => mix(mix(belly, rose, 0.35), WHITE, 0.3 * hash3(i, j, e)));
  round(glass, S, 36, [0, 0.05, 0.12, 0.21, 0.32, 0.44, 0.56, 0.68, 0.8, 0.91, 1], (a, s, i, j, e) => mix(mix(body, rose, 0.18 + 0.2 * smooth(0.75, 1, s)), WHITE, 0.45 * hash3(i, j, e + 2)), true);
  // 口の縁：桃色の唇
  rail(f, S, (t) => [t * TAU, 0.988], { n: 56, w: 0.005, lift: 0.002, flip: true, hex: (t, k) => mix(rose, WHITE, 0.05 + 0.25 * hash3(Math.floor(k), 2, 2)) });
  // 8列のくし板（長さはそろい、口まで約3/4）と、その下の水管・短い枝
  const A = [0.42, 1.02, Math.PI - 1.02, Math.PI - 0.42];
  [...A, ...A.map((a) => -a)].forEach((a0, id) => {
    const path = (t) => [a0, 0.055 + 0.69 * t];
    combRow(f, glow, S, path, { n: 40, w: (t) => 0.0165 * Math.sin(Math.PI * (0.14 + 0.72 * t)) ** 0.55, h: 0.0125, u0: id * 0.17, turns: 2.4, seed: id, lift: -0.012, pale: 0.2 });
    rail(f, S, (t) => [a0, 0.74 + 0.235 * t], { n: 5, w: 0.0034, lift: 0.0015, flip: true, hex: () => mix(rose, WHITE, 0.15) });
    for (let k = 0; k < 17; k++) for (const e of [-1, 1]) {
      const s0 = 0.17 + 0.046 * k + 0.012 * hash3(k, id, e);
      const len = (0.055 + 0.06 * hash3(k, id, e + 4)) * smooth(0.02, 0.35, s0);
      const p = S(a0 + e * 0.06, s0);
      const o = normal(S, a0, s0).multiplyScalar(-0.0015);
      const [q, r] = [S(a0 + e * (0.06 + len * 2.1), s0 + 0.02 + 0.02 * hash3(k, e, id)), S(a0 + e * (0.06 + len * 0.9), s0 + 0.013)];
      f.tri(p.clone().add(o), q.add(o), r.add(o), mix(rose, WHITE, 0.2 + 0.4 * hash3(k, id, 9)));
    }
  });
  // 反口極：平衡器と、まわりの小さな乳頭
  blob(f, lean(V(-0.502, 0, 0)), 0.012, 0xf6e4c0);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; blob(f, S(a, 0.035), 0.0065, mix(rose, WHITE, 0.2)); }
  return pack(glass, f, { opacity: 0.32, glow, mode: 3 });
}
