import { smooth } from '../creatureKit.js';
import { dot } from '../creatureCephKit.js';
import { V, Faces, hash3, mix, peg, TAU } from './kit79.js';
import { tube } from './tube94.js';

/**
 * フェレイラエラ・ポプリ：平たい卵形のヒザラガイ。8枚の低い殻板、鱗で覆われた幅の広い肉帯、小さい尾板とその上の小さなゴカイの管。
 * 参照なし型。値と出典は docs/model/batches/94.md
 */
const HW = 0.278; // 体の半幅（長さ÷幅 1.8）
const se = (q, p) => Math.sign(q) * Math.abs(q) ** p;
/** 肉帯：t 一周の角度（0 が前）、k 殻板のふち 0 → 底のふち 1 */
const girdle = (t, k) => {
  const [x, z] = [0.5 * se(Math.cos(t), 0.86), HW * se(Math.sin(t), 0.9)];
  const q = 0.52 + 0.48 * k; // 左右は半分近くが肉帯
  const y = 0.082 * (1 - k ** 2.6) ** 0.75;
  return V(x * (0.79 + 0.21 * k), y, z * q);
};

export function populi(c) {
  const { body, belly, fin } = c.colors;
  const f = new Faces();
  const cream = mix(belly, 0xf6eede, 0.6);
  const skin = mix(body, 0xc8b89c, 0.4);
  const N = 60;
  const KS = [0, 0.22, 0.46, 0.68, 0.86, 1];
  for (let i = 0; i < N; i++) {
    const [t0, t1] = [(i / N) * TAU, ((i + 1) / N) * TAU];
    for (let j = 0; j < KS.length - 1; j++) {
      const [a, b, d, e] = [girdle(t0, KS[j]), girdle(t1, KS[j]), girdle(t0, KS[j + 1]), girdle(t1, KS[j + 1])];
      const o = a.clone().setY(0).normalize().multiplyScalar(0.2 + 0.25 * j).add(V(0, 1 - 0.18 * j, 0));
      const h = (q) => mix(skin, fin, 0.15 + 0.35 * hash3(i, j, q));
      f.tri(a, b, d, h(1), o); f.tri(b, e, d, h(2), o);
    }
    f.tri(girdle(t0, 1), girdle(t1, 1), V(0, 0, 0), mix(skin, 0xe8c8a8, 0.5), V(0, -1, 0)); // 足の裏
    f.tri(girdle(t0, 0), girdle(t1, 0), V(0, 0.07, 0), skin, V(0, 1, 0)); // 殻板の下
  }
  // 肉帯の小鱗：先のとがった長楕円。外へ向けて屋根瓦のように重ねる
  for (let r = 0; r < 6; r++) for (let i = 0; i < 74; i++) {
    const t = ((i + (r % 2) * 0.5 + 0.3 * (hash3(i, r, 1) - 0.5)) / 74) * TAU;
    const k = 0.07 + 0.155 * r + 0.03 * hash3(i, r, 2);
    const p = girdle(t, k);
    const q = girdle(t, Math.min(1, k + 0.17));
    const o = p.clone().setY(0).normalize().multiplyScalar(0.25 + 0.9 * k).add(V(0, 1.1 - 0.8 * k, 0)).normalize();
    const side = girdle(t + 0.05, k).sub(girdle(t - 0.05, k)).normalize().multiplyScalar(0.0105);
    const tip = q.addScaledVector(o, 0.008);
    const m = p.clone().lerp(tip, 0.4).addScaledVector(o, 0.005);
    const hex = mix(mix(skin, cream, 0.35 + 0.5 * hash3(i, r, 3)), fin, 0.25 * hash3(i, r, 4));
    f.tri(p, m.clone().add(side), tip, hex, o); f.tri(p, m.clone().sub(side), tip, mix(hex, fin, 0.18), o);
  }
  // 殻板：頭板は半円、中間板6枚は角の丸い長方形、尾板は小さい。背は平たく、後ろのふちが次の板に重なる
  const plates = new Faces();
  const cuts = [0.392, 0.262, 0.16, 0.06, -0.04, -0.138, -0.232, -0.318, -0.388];
  const wide = [0.128, 0.15, 0.158, 0.161, 0.159, 0.151, 0.135, 0.096];
  const M = 8;
  const L = 5;
  const quads = [];
  for (let v = 0; v < 8; v++) {
    const [x1, x0] = [cuts[v], cuts[v + 1] - (v < 7 ? 0.016 : 0)];
    const P = Array.from({ length: L + 1 }, (_, j) => Array.from({ length: M + 1 }, (_, i) => {
      const u = (i / M) * 2 - 1;
      const g = j / L;
      const a = Math.abs(u);
      const next = wide[Math.min(7, v + 1)];
      let hw = wide[v] + (next - wide[v]) * 0.35 * g * (v < 6 ? 1 : 0);
      let x = x1 + (x0 - x1) * g;
      if (v === 0) hw *= Math.sqrt(Math.max(0, 1 - ((1 - g) * 0.985) ** 2)); // 半円
      else if (v === 7) hw *= Math.sqrt(Math.max(0, 1 - (g * 0.985) ** 2.4)); // 尾板：後ろが丸い
      else { x += (g < 0.5 ? -1 : 1) * 0.02 * smooth(0.82, 1, a) * Math.abs(g - 0.5) * 2; x += 0.008 * (1 - a * a) * (1 - g); } // 角を丸め、前のふちは少し張る
      const low = v === 7 ? 0.012 : 0;
      const end = v === 0 ? smooth(-0.5, 0.9, g) : v === 7 ? smooth(-0.6, 0.8, 1 - g) : 1;
      return V(x, 0.085 - low + 0.03 * (1 - a ** 2.4) * end + 0.013 * g * (v < 7 ? 1 : 0) + (v === 7 ? 0.008 * Math.exp(-((g - 0.5) ** 2 + u * u * 0.6) * 9) : 0), u * hw);
    }));
    quads.push(P);
    const tone = (u, g, q) => mix(mix(cream, 0xd8ccb0, 0.35 * hash3(v, Math.round(u * 8), q) + (g > 0.8 ? 0 : 0.12)), 0x8a7c66, g < 0.2 && v ? 0.4 : 0);
    for (let j = 0; j < L; j++) for (let i = 0; i < M; i++) {
      const [a, b, d, e] = [P[j][i], P[j][i + 1], P[j + 1][i], P[j + 1][i + 1]];
      const [u, g] = [((i + 0.5) / M) * 2 - 1, (j + 0.5) / L];
      plates.tri(a, b, d, tone(u, g, 1), V(0, 1, 0)); plates.tri(b, e, d, tone(u, g, 2), V(0, 1, 0));
    }
    const ring = [...P[0], ...P.slice(1).map((r) => r[M]), ...P[L].slice(0, M).reverse(), ...P.slice(1, L).reverse().map((r) => r[0])]; // ふちの厚み
    const mid = V((x0 + x1) / 2, 0.08, 0);
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; const [s, r] = [p.clone().setY(p.y - 0.02), q.clone().setY(q.y - 0.02)]; const o = p.clone().add(q).multiplyScalar(0.5).sub(mid).setY(0); plates.tri(p, q, s, mix(cream, 0x9a8a70, 0.45), o); plates.tri(q, r, s, mix(cream, 0x9a8a70, 0.45), o); });
  }
  // 黒い鉱物の点：殻板の対角線（前の中央 → 後ろの角）にそって並ぶ
  const marks = new Faces();
  for (let v = 0; v < 8; v++) for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
    if (hash3(v, k, s + 3) < 0.1) continue;
    const g = Math.min(0.95, 0.2 + 0.16 * k + 0.05 * hash3(v, k, s));
    const u = s * (v === 0 ? 0.25 + 0.55 * (1 - g) : 0.16 + 0.68 * g);
    const [y, x] = [g * L, ((u + 1) / 2) * M];
    const [j, i] = [Math.min(L - 1, Math.floor(y)), Math.min(M - 1, Math.floor(x))];
    const [a, b, d, e] = [quads[v][j][i], quads[v][j][i + 1], quads[v][j + 1][i], quads[v][j + 1][i + 1]];
    const [q, r] = [x - i, y - j];
    const low = q + r > 1; // 点のある三角形（abd か bed）の面の上に置く
    const p = low ? e.clone().addScaledVector(d.clone().sub(e), 1 - q).addScaledVector(b.clone().sub(e), 1 - r) : a.clone().addScaledVector(b.clone().sub(a), q).addScaledVector(d.clone().sub(a), r);
    const o = (low ? e.clone().sub(b).cross(d.clone().sub(b)) : b.clone().sub(a).cross(d.clone().sub(a))).normalize();
    if (o.y < 0) o.negate();
    dot(marks, p.addScaledVector(o, 0.0022), o, (0.0075 + 0.0075 * hash3(v, k, 7)) * (v === 7 ? 0.75 : 1), 0x1c1a1c, { k: 5, turn: k + v });
  }
  // 尾板の上のゴカイの管：白く細い、曲がった石灰の管と、えらの房
  const T = [[[-0.345, 0.1, 0.03], [-0.372, 0.115, 0.036], [-0.4, 0.118, 0.014], [-0.42, 0.13, -0.014], [-0.44, 0.158, -0.018]], [[-0.338, 0.102, -0.036], [-0.362, 0.114, -0.044], [-0.39, 0.114, -0.052], [-0.412, 0.12, -0.076], [-0.418, 0.146, -0.094]], [[-0.36, 0.106, 0.008], [-0.376, 0.12, -0.01], [-0.37, 0.142, -0.018]], [[-0.36, 0.1, 0.05], [-0.39, 0.108, 0.06], [-0.41, 0.128, 0.07]]];
  T.forEach((pts, q) => {
    const end = tube(f, pts, (t) => 0.0072 + 0.0035 * t, (t, i, j) => mix(0xf4efe4, 0xb8a890, j % 2 ? 0.35 : 0), { n: 5, steps: 5 + pts.length });
    const o = V(...pts.at(-1));
    for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + q; peg(f, [o.clone(), o.clone().addScaledVector(end.d, 0.02).add(V(Math.cos(a) * 0.014, 0, Math.sin(a) * 0.014))], [0.0028, 0], () => 0xd8705a, 3); }
  });
  const parts = [f.build(true), plates.build(true), marks.build(true)];
  for (const g of parts) { g.userData.photo = true; }
  return parts;
}
