import * as THREE from 'three';
import { eyeRings } from '../creatureCephKit.js';
import { V, D, Faces, lerpV } from '../creatureCephArm.js';

/** 第77弾の頭足類で共有する部品（腕の芯・傘膜・袋形の胴・タコの目・網目・面の上の点） */

const center = (q) => q[0].clone().add(q[1]).add(q[2]).divideScalar(3);

/** 底をはう腕の芯。turn(t) は進む向きの角度（度の deg からのずれ、ラジアン）、y(t) は高さ。返り値 at(t) → 点 */
export function groundArm({ base, deg, L, turn, y, N = 120 }) {
  const pts = [V(...base)];
  for (let i = 1; i <= N; i++) {
    const a = deg * D + turn(i / N);
    pts.push(pts[i - 1].clone().add(V((Math.cos(a) * L) / N, 0, (Math.sin(a) * L) / N)));
  }
  pts.forEach((p, i) => { p.y = y(i / N); });
  return onPath(pts);
}

/** 点列（等間隔）の上の点 */
export const onPath = (pts) => (t) => {
  const u = Math.min(0.99999, Math.max(0, t)) * (pts.length - 1);
  const i = Math.floor(u);
  return lerpV(pts[i], pts[i + 1], u - i);
};

/** 通る点を滑らかにつないだ芯 */
export const smoothPath = (pts, n = 80) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), false, 'centripetal');
  return onPath(c.getSpacedPoints(n));
};

/** 口側の向き：下向きから、先へ行くほど巻きの外（out = ±1）へ寝かせる */
export const oralOf = (P, T, out, from = 0.34, k = 0.9) => P.map((p, j) => {
  const d = P[Math.min(P.length - 1, j + 1)].clone().sub(P[Math.max(0, j - 1)]).setY(0).normalize();
  const w = Math.max(0, (T[j] - from) / (1 - from));
  return V(0, -1, 0).multiplyScalar(1 - w * k).addScaledVector(V(d.z, 0, -d.x), out * w * 1.25);
});

/** となり合う腕 A・B の芯のあいだの膜。depth：付け根から張る深さ（t）、notch：ふちのくぼみ、skin(p, j) → 色、mid：外向きを決める中心 */
export function web(f, A, B, { depth, notch = 0.4, nu = 4, nv = 3, sag = 0.012, floor = -9, skin, mid, up = 0.35 }) {
  const pt = (i, j) => {
    const u = i / nu;
    const t = (0.02 + (depth * j) / nv) * (1 - notch * Math.sin(Math.PI * u) ** 0.8 * (j / nv));
    const p = lerpV(A(t), B(t), u);
    p.y = Math.max(floor, p.y + sag * (1 - (2 * j) / nv) * Math.sin(Math.PI * u));
    return p;
  };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const [a, b, d, e] = [pt(i, j), pt(i + 1, j), pt(i, j + 1), pt(i + 1, j + 1)];
    for (const q of (i + j) % 2 ? [[a, b, d], [b, e, d]] : [[a, b, e], [a, e, d]]) { const g = center(q); f.tri(...q, skin(g, j), g.clone().sub(mid).setY(up)); }
  }
}

/** 立った頭：[高さ, 中心 x, 前後の半径, 左右の半径] の表から輪を作る */
export const column = (rows, n) => rows.map(([y, x, rx, rz]) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return V(x + Math.cos(a) * rx, y, Math.sin(a) * rz); }));

/** 袋形の胴。rows：[x, 高さの中心, 半幅, 半高]。at(u, deg, lift) は面の点（deg 0 が背）、rings(us, n) は輪の列 */
export function sack(rows, { flat = 0.88, shape = null } = {}) {
  const at = (u, deg, lift = 0) => {
    const v = Math.min(rows.length - 1.0001, Math.max(0, u) * (rows.length - 1));
    const i = Math.floor(v);
    // となりの2点も見て滑らかに補間する（Catmull–Rom）
    const w = v - i;
    const [p0, p1, p2, p3] = [rows[Math.max(0, i - 1)], rows[i], rows[i + 1], rows[Math.min(rows.length - 1, i + 2)]];
    const [x, y, z, h] = p1.map((b, k) => 0.5 * (2 * b + (p2[k] - p0[k]) * w + (2 * p0[k] - 5 * b + 4 * p2[k] - p3[k]) * w * w + (3 * b - p0[k] - 3 * p2[k] + p3[k]) * w * w * w));
    const a = deg * D;
    const c = Math.cos(a);
    const k = shape ? shape(u, deg) : 1;
    return V(x, y + c * (Math.max(0.001, h) * k + lift) * (c < 0 ? flat : 1), Math.sin(a) * (Math.max(0.001, z) * k + lift));
  };
  return { at, rings: (us, n) => us.map((u) => Array.from({ length: n }, (_, i) => at(u, (i / n) * 360))) };
}

/** 面 at(u, deg, lift) の外向きの法線 */
export function normalOf(at, u, deg) {
  const n = at(u + 0.01, deg).sub(at(u - 0.01, deg)).cross(at(u, deg + 3).sub(at(u, deg - 3))).normalize();
  const out = at(u, deg, 0.01).sub(at(u, deg));
  return n.dot(out) < 0 ? n.negate() : n;
}

/** タコの目：皮膚のまぶた → 虹彩 → 横長のひとみ。返り値は部品 */
export function octoEye(E, n, r, { lid, rim, iris, pupil = 0x0b0c10, sink = 0.7, bar = [0.56, 0.2] }) {
  const g = eyeRings(E, n, [[r * 1.6, -r * sink, lid], [r * 1.16, r * 0.42, rim], [r * 0.8, r * 0.72, iris], [r * 0.6, r * 0.8, iris]], { k: 10 });
  const f = new Faces();
  const e1 = V(0, 1, 0).addScaledVector(n, -n.y).normalize();
  const e2 = n.clone().cross(e1);
  const o = E.clone().addScaledVector(n, r * 0.97);
  const q = (a, b) => o.clone().addScaledVector(e2, a * r * bar[0]).addScaledVector(e1, b * r * bar[1]);
  const ring = [[-1, 0], [-0.7, -1], [0.7, -1], [1, 0], [0.7, 1], [-0.7, 1]].map((p) => q(...p));
  for (let i = 1; i < 5; i++) f.tri(ring[0], ring[i], ring[i + 1], pupil, n);
  return [g, f.build(true)];
}

/** 三角形の面の上に、点（斑・吸盤）を散らす位置を取る：部品 g の面積に応じて n 個。rand(i) → 0〜1 */
export function scatter(g, n, rand, keep = () => true) {
  const p = g.attributes.position;
  const [a, b, c] = [0, 0, 0].map(() => new THREE.Vector3());
  const get = (i) => { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); };
  const sum = [];
  let S = 0;
  for (let i = 0; i < p.count; i += 3) { get(i); S += b.clone().sub(a).cross(c.clone().sub(a)).length() / 2; sum.push(S); }
  const out = [];
  for (let k = 0; out.length < n && k < n * 6; k++) {
    const t = sum.findIndex((v) => v >= ((k * 0.6180339) % 1) * S);
    get(t * 3);
    let [u, v] = [rand(k * 2 + 1), rand(k * 2 + 2)];
    if (u + v > 1) [u, v] = [1 - u, 1 - v];
    const q = a.clone().multiplyScalar(1 - u - v).addScaledVector(b, u).addScaledVector(c, v);
    if (keep(q, out)) out.push({ p: q, n: b.clone().sub(a).cross(c.clone().sub(a)).normalize() });
  }
  return out;
}

/** 網目：種の点の集まりから、いちばん近い2点の差が小さい所（境）を線にする field（cutPaint に渡す。正が線） */
export const net = (seeds, w) => (q) => {
  let [d1, d2] = [Infinity, Infinity];
  for (const s of seeds) { const d = q.distanceTo(s); if (d < d1) [d1, d2] = [d, d1]; else if (d < d2) d2 = d; }
  return w - (d2 - d1);
};

/** 全部の部品に、色相を動かさない印を付ける */
export const photo = (parts) => parts.map((g) => { g.userData.photo = true; return g; });
export { center, V, D, Faces };
