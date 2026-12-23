import { THREE, V, Faces, hash3, mix, noise, peg, TAU, smooth, sheet, whisker, ball } from './kit87.js';

/**
 * 第87弾：二枚貝の部品。殻の座標は、ちょうつがいの線を x、ちょうつがいから腹のふちへ向かう向きを y、殻の外を z（左右 side ＝ ±1）とする。
 *
 * 殻は「ふちの形を、殻頂へ向けて縮めながら、ちょうつがいのまわりに θ だけ回した」面。実物の育ち方と同じ式なので、
 * ふちの形 margin(u) とふくらみ theta だけで、殻頂の丸まりまで決まる。u は前のちょうつがいの端 0 → 腹のふち → 後ろの端 1、s は殻頂 0 → ふち 1。
 */
export function bivalve({ margin, beak = 0, theta = 1.2, gape = 0, side: sides = {}, bump = () => [0, 0], wave = () => 0, thick = 0.03, round = 0.3, edge = 0.06 }) {
  /** 殻の面の点。inset は内側へ寄せる量 */
  const point = (u, s, side, inset = 0) => {
    const [mx, my] = margin(u, side);
    const T = sides[side]?.theta ?? theta;
    const [br, bz] = bump(u, s, side);
    const c = T * (1 - s);
    const k = s * (1 + br) * (1 - inset * (s > 0.5 ? 1 : 0));
    const e = smooth(0, edge, u) * smooth(0, edge, 1 - u);
    const hgt = my + round * Math.abs(mx - beak);
    const x = beak + k * (mx - beak);
    const y = k * my * Math.cos(c);
    const z = Math.max(0, k * hgt * Math.sin(c) * e + bz * e - inset * 0.9 * (1 - s * 0.6)) * side + wave(u, side) * s ** 1.4 * e;
    const g = (gape / 2) * side;
    return V(x, y * Math.cos(g) - z * Math.sin(g) * 1, z * Math.cos(g) + y * Math.sin(g));
  };
  const cen = (side) => { let [x, y] = [0, 0]; for (let i = 0; i <= 10; i++) { const m = margin(i / 10, side); x += m[0] / 11; y += m[1] / 11; } const g = (gape / 2) * side; return V(x, y * 0.72 * Math.cos(g), y * 0.72 * Math.sin(g)); };
  /** 1枚の殻を張る：外の面（ss の輪）、厚みのあるふち、内の面。hex(u, s, side)、inHex(u, s, side) */
  const shell = (f, side, { nu, ss, hex, inHex, inner = [1, 0.75, 0.35, 0], us = null }) => {
    const U = us ?? Array.from({ length: nu + 1 }, (_, i) => i / nu);
    const c0 = cen(side);
    const rows = [...ss.map((s) => [s, 0]), ...inner.map((s) => [s, thick])]; // 外の面 → ふち → 内の面を1枚に張る
    const N = ss.length - 1;
    sheet(f, rows.map(([s, t]) => U.map((u) => point(u, s, side, t))), (j, i, q) => {
      const u = (U[i] + U[i + 1]) / 2 + q * 0.001;
      const s = (rows[j][0] + rows[j + 1][0]) / 2;
      return j < N ? hex(u, s, side) : j === N ? mix(hex(u, 0.99, side), inHex(u, 0.99, side), 0.5) : inHex(u, s, side);
    }, (m, j) => (j < N ? m.sub(c0) : V(0, 0, 0)));
  };
  /** 殻の外の面の点と外向き */
  const at = (u, s, side, lift = 0) => {
    const p = point(u, s, side);
    const n = point(Math.min(1, u + 0.01), s, side).sub(point(Math.max(0, u - 0.01), s, side)).cross(point(u, Math.min(1, s + 0.02), side).sub(point(u, Math.max(0.001, s - 0.02), side))).normalize();
    if (n.dot(p.clone().sub(cen(side))) < 0) n.negate();
    return { p: p.addScaledVector(n, lift), n };
  };
  return { point, shell, at, cen };
}

/** 部品を回して置く。local → 世界。m は列ベクトル [xの行き先, yの行き先, zの行き先] */
export function lay(parts, [x, y, z], at = [0, 0, 0], tilt = [0, 0, 0]) {
  const m = new THREE.Matrix4().makeTranslation(...at).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...tilt))).multiply(new THREE.Matrix4().makeBasis(V(...x), V(...y), V(...z)));
  parts.forEach((g) => g.applyMatrix4(m));
  return parts;
}
export const FLAT = [[0, 0, 1], [1, 0, 0], [0, 1, 0]]; // 横に寝かせ、腹のふちを +X へ（左殻 side=+1 が上）
export const UP = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; // ちょうつがいを下、開く側を上へ
export const HANG = [[1, 0, 0], [0, -1, 0], [0, 0, -1]]; // ちょうつがいを上に立てる

/** 触手：付け根 p から d へのび、先が sag だけ曲がる */
export function tentacle(f, p, d, len, r, hex, { bend = V(0, 0, 0), n = 3, seg = 3, blunt = 0 } = {}) {
  const pts = Array.from({ length: seg + 1 }, (_, k) => { const t = k / seg; return p.clone().addScaledVector(d, len * t).addScaledVector(bend, len * t * t); });
  peg(f, pts, pts.map((_, k) => (k === seg ? blunt * r : r * (1 - 0.55 * (k / seg)))), (j) => (typeof hex === 'function' ? hex(j / seg) : hex), n, p.x * 40 + p.z * 23);
}

/** 水管：先の開いた管。先のふちに短い触手の輪 */
export function siphon(f, pts, rs, { skin, tip, hole = 0x2a2220, fringe = 0, n = 8, steps = 7 }) {
  const P = pts.map((p) => V(...p));
  whisker(f, pts, rs, (j, i) => (j >= steps - 1 ? hole : mix(skin, tip, Math.max(0, j / (steps - 2) - 0.35) * 1.4 + 0.15 * hash3(i, j, 4))), n, steps);
  const e = P[P.length - 1];
  const d = e.clone().sub(P[P.length - 2]).normalize();
  const a = V(0, 0, 1).addScaledVector(d, -d.z).normalize();
  const b = d.clone().cross(a);
  for (let i = 0; i < fringe; i++) { const w = (i / fringe) * TAU; const o = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)); const r = rs[rs.length - 1]; const q = e.clone().addScaledVector(o, r * 0.95); peg(f, [q, q.clone().addScaledVector(d, r * 0.7).addScaledVector(o, r * 0.45)], [r * 0.2, 0], () => tip, 3); }
}

/** 岩：でこぼこの塊。大きさ [x, y, z]、底は平ら */
export function rock(f, at, [sx, sy, sz], hexes, seed = 0) {
  const g = new THREE.IcosahedronGeometry(1, 1).attributes.position;
  const o = V(...at);
  const move = (p) => { const k = 0.8 + 0.42 * noise(p.x * 1.7 + seed, p.y * 1.7 + 4, p.z * 1.7 + 9); return V(p.x * sx * k, Math.max(0, p.y * k + 0.35) * sy, p.z * sz * k).add(o); };
  for (let i = 0; i < g.count; i += 3) {
    const q = [0, 1, 2].map((k) => V(0, 0, 0).fromBufferAttribute(g, i + k));
    const m = q[0].clone().add(q[1]).add(q[2]);
    f.tri(...q.map(move), hexes[Math.floor(hash3(m.x, m.y, m.z + seed) * hexes.length)], m);
  }
}

export { ball, sheet };
