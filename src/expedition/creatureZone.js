import * as THREE from 'three';
import { loft } from './creatureKit.js';
import { hash3 } from './creatureHerpKit.js';

/**
 * 色の境がくっきりした動物（シャチ・イルカ・アザラシ・ペンギン）の部品。参照なし型で共有する。
 * 体の面 S(u, deg, side) → Vector3：u は体軸に沿った位置、deg は背の正中 0°〜腹の正中 180°、side は左右 ±1。
 * 色の境を格子の色で描くと階段になるので、境の線（位置 u ごとの角度）に輪の点を置き、面の辺をそのまま境にする。
 */
const D = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const spow = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
const pick = (hex, ...a) => (typeof hex === 'function' ? hex(...a) : hex);

/** 断面の表（creatureHerpKit の profile）から、体の面を作る。u は x そのもの */
export const surfOf = (P, shape = null) => (x, deg, side = 1) => {
  const s = P(x);
  const a = deg * D;
  const c = spow(Math.cos(a), s.p);
  const q = V(x, s.cy + (c > 0 ? s.top : s.bot) * c, side * s.w * spow(Math.sin(a), s.p));
  return shape ? shape(q, x, deg) : q;
};

/** 面の上の点と外向きの法線。eps は u の刻み */
export function onSurf(S, u, deg, side = 1, lift = 0, eps = 0.004) {
  const p = S(u, deg, side);
  const n = S(u + eps, deg, side).sub(S(u - eps, deg, side)).cross(S(u, deg + 2, side).sub(S(u, deg - 2, side))).normalize();
  const mid = S(u, 0, 1).add(S(u, 180, 1)).multiplyScalar(0.5);
  if (n.dot(p.clone().sub(mid)) < 0) n.negate();
  return { p: p.addScaledVector(n, lift), n };
}

/** 三角形を集めて、外向きにそろえた部品にする */
export class Faces {
  pos = [];
  col = [];
  c = new THREE.Color();
  tri(a, b, c, hex, out = null) {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.lengthSq() < 1e-14) return; // 幅のない色帯
    if (out && n.dot(out) < 0) [b, c] = [c, b];
    this.c.set(hex);
    for (const p of [a, b, c]) {
      this.pos.push(p.x, p.y, p.z);
      this.col.push(this.c.r, this.c.g, this.c.b);
    }
  }
  build(wound) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (wound) g.userData.wound = true;
    return g;
  }
}

/**
 * 色帯で塗り分けた体。us：輪切りの位置（端から端へ）、zones：背から腹への色帯 { n 分割の数, to(u) 帯の下の境の角度（最後の帯は 180°）, hex 色か (u, deg, h) => 色 }
 */
export function zoned(S, us, zones) {
  const f = new Faces();
  const rows = us.map((u) => {
    let from = 0;
    const out = [[0, 0]];
    zones.forEach((z, k) => {
      const to = k === zones.length - 1 ? 180 : Math.min(180, Math.max(from, z.to(u)));
      for (let i = 1; i <= z.n; i++) out.push([from + ((to - from) * i) / z.n, k]);
      from = to;
    });
    return out;
  });
  const N = rows[0].length;
  for (const side of [1, -1]) {
    const pts = rows.map((r, j) => r.map(([deg]) => S(us[j], deg, side)));
    const face = (a, b, c, u, deg, k) => {
      const m = a.clone().add(b).add(c).divideScalar(3);
      f.tri(a, b, c, pick(zones[k].hex, u, deg, hash3(m.x, m.y, m.z)), m.clone().sub(S(u, 0, 1).add(S(u, 180, 1)).multiplyScalar(0.5)));
    };
    for (let j = 0; j < us.length - 1; j++) for (let i = 0; i < N - 1; i++) {
      const [a, b, c, d] = [pts[j][i], pts[j + 1][i], pts[j][i + 1], pts[j + 1][i + 1]];
      const k = rows[j][i + 1][1];
      const u = (us[j] + us[j + 1]) / 2;
      const deg = (rows[j][i][0] + rows[j][i + 1][0] + rows[j + 1][i][0] + rows[j + 1][i + 1][0]) / 4;
      if ((i + j) % 2) face(a, b, c, u, deg, k), face(c, b, d, u, deg, k);
      else face(a, b, d, u, deg, k), face(a, d, c, u, deg, k);
    }
    for (const j of [0, us.length - 1]) { // 両端のふた
      const mid = S(us[j], 0, 1).add(S(us[j], 180, 1)).multiplyScalar(0.5);
      const out = mid.clone().sub(S(us[j === 0 ? 1 : j - 1], 90, 1).setZ(0)).normalize();
      for (let i = 0; i < N - 1; i++) f.tri(mid, pts[j][i], pts[j][i + 1], pick(zones[rows[j][i + 1][1]].hex, us[j], (rows[j][i][0] + rows[j][i + 1][0]) / 2, 0.5), out);
    }
  }
  return f.build(true);
}

/** 面に貼るだ円の斑。ru・rd は u・角度の半径、rot は傾き（ラジアン）、hole を指定すると輪（内側の半径の割合）、wob はふちのふぞろいさ（seed で形が変わる） */
export function oval(S, { u, deg, ru, rd, rot = 0, hex, side = 1, lift = 0.0016, n = 12, hole = 0, wob = 0, seed = 0, eps }) {
  const f = new Faces();
  const at = (a, k) => {
    const r = k * (1 + wob * (Math.sin(a * 2 + seed) * 0.7 + Math.sin(a * 3 + seed * 2.3) * 0.5));
    const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
    return onSurf(S, u + ru * (x * Math.cos(rot) - y * Math.sin(rot)), deg + rd * (x * Math.sin(rot) + y * Math.cos(rot)), side, lift, eps);
  };
  const c = onSurf(S, u, deg, side, lift, eps);
  const big = !hole && (rd > 14 || ru > 0.03); // 大きな斑は途中にも点を置いて、面の丸みに沿わせる
  for (let i = 0; i < n; i++) {
    const [a0, a1] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    const [p, q] = [at(a0, 1), at(a1, 1)];
    if (hole || big) {
      const r = hole || 0.55;
      const [p1, q1] = [at(a0, r), at(a1, r)];
      f.tri(p1.p, p.p, q.p, pick(hex, 1), p.n);
      f.tri(p1.p, q.p, q1.p, pick(hex, 1), p.n);
      if (big) f.tri(c.p, p1.p, q1.p, pick(hex, 0), c.n);
    } else f.tri(c.p, p.p, q.p, pick(hex, 0), c.n);
  }
  return f.build(true);
}

/** 面に貼る帯：2本の縁 A・B（[u, deg] の列。同じ点の数）の間。k はあいだの分割。hex(i) は A に沿った番号ごとの色 */
export function strip(S, A, B, { hex, side = 1, lift = 0.0016, k = 1, eps } = {}) {
  const f = new Faces();
  const P = A.map((a, i) => Array.from({ length: k + 1 }, (_, j) => onSurf(S, a[0] + ((B[i][0] - a[0]) * j) / k, a[1] + ((B[i][1] - a[1]) * j) / k, side, lift, eps)));
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < k; j++) {
    const [a, b, c, d] = [P[i][j], P[i + 1][j], P[i][j + 1], P[i + 1][j + 1]];
    f.tri(a.p, b.p, c.p, pick(hex, i), a.n);
    f.tri(c.p, b.p, d.p, pick(hex, i), a.n);
  }
  return f.build(true);
}

/** 面の上の折れ線に沿う細い帯。pts：[u, deg]、w：幅（長さの単位。数か各点の配列） */
export function line(S, pts, w, { hex, side = 1, lift = 0.0016, eps } = {}) {
  const f = new Faces();
  const P = pts.map(([u, d]) => onSurf(S, u, d, side, lift, eps));
  const edge = P.map(({ p, n }, i) => {
    const t = P[Math.min(P.length - 1, i + 1)].p.clone().sub(P[Math.max(0, i - 1)].p).normalize();
    const b = t.cross(n).normalize().multiplyScalar((Array.isArray(w) ? w[i] : w) / 2);
    return [p.clone().add(b), p.clone().sub(b), n];
  });
  for (let i = 0; i < edge.length - 1; i++) {
    const [[a, b, n], [c, d]] = [edge[i], edge[i + 1]];
    f.tri(a, c, b, pick(hex, i), n);
    f.tri(b, c, d, pick(hex, i), n);
  }
  return f.build(true);
}

/**
 * 左右をつないだ口の線。pts は [x, 角度]（先頭が吻の先）。点のあいだを4つに分けて面に沿わせ（粗いと弦が面の下に潜って点線になる）、
 * 吻の先は面の手前で左右をつなぐ
 */
export function lips(S, pts, w, { hex, lift = 0.0016, eps = 0.003 } = {}) {
  const dense = pts.slice(1).flatMap((q, i) => [1, 2, 3, 4].map((k) => pts[i].map((v, j) => v + (q[j] - v) * (k / 4))));
  const [L, R] = [-1, 1].map((s) => [pts[0], ...dense].map(([x, d]) => onSurf(S, x, d, s, lift, eps)));
  const front = Math.max(L[0].p.x, 0.5 + lift);
  const tip = [0.2, 0.5, 0.8].map((t) => ({ p: L[0].p.clone().lerp(R[0].p, t).setX(front), n: V(1, 0, 0) }));
  const P = [...L.reverse(), ...tip, ...R];
  const edge = P.map(({ p, n }, i) => {
    const t = P[Math.min(P.length - 1, i + 1)].p.clone().sub(P[Math.max(0, i - 1)].p).normalize();
    const b = t.cross(n).normalize().multiplyScalar(w / 2);
    return [p.clone().add(b), p.clone().sub(b), n];
  });
  const f = new Faces();
  for (let i = 0; i < edge.length - 1; i++) {
    const [[a, b, n], [c, d]] = [edge[i], edge[i + 1]];
    f.tri(a, c, b, hex, n);
    f.tri(b, c, d, hex, n);
  }
  return f.build(true);
}

/**
 * 厚みのあるひれ（背びれ・胸びれ・尾びれ）。secs：付け根から先へ { a 前の縁, b 後ろの縁, t 厚み }。断面は前が丸く後ろが薄い翼形。
 * hex(j, i)：i は断面の面の番号（0〜3 が片面の前→後ろ、4〜7 が反対の面の後ろ→前）
 */
const WING = [[0, 0], [0.12, 0.66], [0.36, 1], [0.7, 0.66], [1, 0], [0.7, -0.66], [0.36, -1], [0.12, -0.66]];
export function foil(secs, hex, shape = WING) {
  const A = secs.map((s) => V(...s.a));
  const B = secs.map((s) => V(...s.b));
  const M = A.map((a, i) => a.clone().lerp(B[i], 0.4));
  const rings = secs.map((s, i) => {
    const chord = B[i].clone().sub(A[i]);
    const span = M[Math.min(M.length - 1, i + 1)].clone().sub(M[Math.max(0, i - 1)]);
    const n = chord.clone().cross(span).normalize().multiplyScalar(s.t / 2);
    return shape.map(([c, h]) => A[i].clone().addScaledVector(chord, c).addScaledVector(n, h).toArray());
  });
  return loft(rings, (j, i) => pick(hex, j, i));
}

/** 目：面に半分埋めた球と、光の点。r 半径、white を指定すると白目の輪 */
export function eye(solid, S, u, deg, r, { hex = 0x0c0e11, rim = null, side = 1, sink = 0.35, eps } = {}) {
  const { p, n } = onSurf(S, u, deg, side, -r * sink, eps);
  const ball = (q, k, h) => solid(new THREE.IcosahedronGeometry(k, 1), h, new THREE.Matrix4().setPosition(q));
  const parts = [ball(p, r, hex)];
  if (rim) parts.push(oval(S, { u, deg, ru: r * 1.7, rd: (r * 1.7) / rim.w / D, hex: rim.hex, side, lift: 0.0012, n: 9, eps }));
  const up = V(0.5, 0.75, side * 0.2).addScaledVector(n, 0.9).normalize();
  parts.push(solid(new THREE.IcosahedronGeometry(r * 0.24, 0), 0xf2f2f2, new THREE.Matrix4().setPosition(p.clone().addScaledVector(up, r * 0.93))));
  return parts;
}

/** 左右それぞれに fn(side) の部品を作る */
export const both = (fn) => [1, -1].flatMap((s) => fn(s)).flat();
export { V };
