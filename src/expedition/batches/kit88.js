import * as THREE from 'three';
import { mix } from '../creatureKit.js';
import { V, Faces, TAU } from '../creatureJellyKit.js';
import { noise } from './kit79.js';

/** 第88弾（底生生物）で共有する部品：輪をつなぐ皮・曲がる管・ポリプ・枝の広がり（空間を取り合って伸びる枝）・大きさの仕上げ */

/** 決まった種から始まる乱数（毎回同じ形になる） */
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
/** 通る点をなめらかにつなぎ、n 区間に分けた点列 */
export const bend = (pts, n) => new THREE.CatmullRomCurve3(pts, false, 'centripetal').getPoints(n);
/** 向き d に直角な2方向。e1 × d = e2（輪を下から上へ並べると、面が外を向く） */
export function sides(d, hint = V(0.31, 0.2, 0.93)) {
  const e1 = hint.clone().addScaledVector(d, -hint.dot(d)).normalize();
  return [e1, e1.clone().cross(d).normalize()];
}

/** 輪（同じ点数）を順につないだ皮。輪が進む向きを上に見て、角度が +X → +Z に回るとき外向きになる。折り返して内側へ下りれば、内側の面も正しい向きになる */
export function skin(f, rings, hex, { capA = false, capB = false } = {}) {
  const n = rings[0].length;
  const center = (r) => r.reduce((m, p) => m.add(p), V(0, 0, 0)).divideScalar(n);
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    const [a, b, c, d] = [rings[j][i], rings[j][k], rings[j + 1][i], rings[j + 1][k]];
    if ((i + j) % 2) { f.tri(a, c, b, hex(j, i, 0)); f.tri(b, c, d, hex(j, i, 1)); } else { f.tri(a, c, d, hex(j, i, 0)); f.tri(a, d, b, hex(j, i, 1)); }
  }
  const last = rings.length - 1;
  if (capA) { const m = center(rings[0]); for (let i = 0; i < n; i++) f.tri(m, rings[0][i], rings[0][(i + 1) % n], hex(0, i, 0)); }
  if (capB) { const m = center(rings[last]); for (let i = 0; i < n; i++) f.tri(m, rings[last][(i + 1) % n], rings[last][i], hex(last, i, 0)); }
}

/** 点列に沿う n 角の管。rs は太さの列か (t) => 太さ。向きをねじらず運ぶ。最後の太さが 0 なら先をとがらせる */
export function pipe(f, pts, rs, hex, { n = 4, turn = 0, capA = false, capB = true, flat = 1, up = null } = {}) {
  const N = pts.length - 1;
  const r = typeof rs === 'function' ? pts.map((_, k) => rs(k / N)) : rs;
  let e1 = up;
  const rings = pts.map((p, k) => {
    const d = pts[Math.min(N, k + 1)].clone().sub(pts[Math.max(0, k - 1)]).normalize();
    const [a, b] = sides(d, e1 ?? undefined);
    e1 = a;
    return Array.from({ length: n }, (_, i) => { const w = turn + (i / n) * TAU; return p.clone().addScaledVector(a, Math.cos(w) * r[k]).addScaledVector(b, Math.sin(w) * r[k] * flat); });
  });
  const tip = r[N] === 0;
  skin(f, tip ? rings.slice(0, N) : rings, hex, { capA, capB: capB && !tip });
  if (tip) for (let i = 0; i < n; i++) f.tri(rings[N - 1][i], pts[N], rings[N - 1][(i + 1) % n], hex(N - 1, i, 0));
}

/** 開いたポリプ：p から d の向きに咲く、n 本の触手（1本が三角形1枚）。R 広がり、h 先の高さ、r0・h0 付け根の輪、w 触手の太さ（輪の間隔に対する割合） */
export function bloom(f, p, d, { R, h, r0 = R * 0.3, h0 = 0, n = 8, w = 0.8, turn = 0, hex }) {
  const [a, b] = sides(d);
  const at = (t, r, y) => p.clone().addScaledVector(a, Math.cos(t) * r).addScaledVector(b, Math.sin(t) * r).addScaledVector(d, y);
  for (let i = 0; i < n; i++) {
    const t = turn + (i / n) * TAU;
    const e = ((w / n) * TAU) / 2;
    f.tri(at(t - e, r0, h0), at(t, R, h), at(t + e, r0, h0), typeof hex === 'function' ? hex(i) : hex, d);
  }
}

/** 小さい粒（8面） */
export function bud(f, p, r, hex, k = 1) {
  const q = [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]].map(([x, , z]) => p.clone().add(V(x * r, 0, z * r)));
  for (const s of [1, -1]) { const t = p.clone().add(V(0, s * r * k, 0)); for (let i = 0; i < 4; i++) { const m = q[i].clone().add(q[(i + 1) % 4]).add(t).divideScalar(3).sub(p); f.tri(q[i], q[(i + 1) % 4], t, hex, m); } }
}

/**
 * 平面の中で空間を取り合って伸びる枝（ヤギ・サンゴの扇）。goals：枝が目指す点 [x, y] の列、start：根元からの点の列
 * step 1歩の長さ、reach 目指す点が見える距離、kill 届いたとみなす距離。返り値は [{ x, y, up 親の番号, load 先の枝の数, kids }]
 */
export function colonize({ goals, start, step, reach, kill, turns = 90, smooth = 2, rnd, wild = 0.2 }) {
  const N = start.map(([x, y], i) => ({ x, y, up: i - 1 }));
  let left = goals.map(([x, y]) => ({ x, y }));
  for (let k = 0; k < turns && left.length; k++) {
    const pull = new Map();
    for (const g of left) {
      let [best, bd] = [-1, reach];
      for (let i = 0; i < N.length; i++) { const q = Math.hypot(g.x - N[i].x, g.y - N[i].y); if (q < bd) [best, bd] = [i, q]; }
      if (best < 0) continue;
      const s = pull.get(best) ?? [0, 0, Infinity, 0];
      const near = bd < s[2];
      pull.set(best, [s[0] + (g.x - N[best].x) / bd, s[1] + (g.y - N[best].y) / bd, near ? bd : s[2], near ? Math.atan2(g.y - N[best].y, g.x - N[best].x) : s[3]]);
    }
    if (!pull.size) break;
    let grew = false;
    for (const [i, [sx, sy, , toward]] of pull) for (const a0 of [Math.atan2(sy, sx), toward]) { // 引く向きがつり合って進めないときは、いちばん近い点へ向かう
      const a = a0 + (rnd() - 0.5) * wild;
      const q = { x: N[i].x + Math.cos(a) * step, y: N[i].y + Math.sin(a) * step, up: i };
      if (N.some((m) => Math.hypot(m.x - q.x, m.y - q.y) < step * 0.7)) continue;
      N.push(q);
      grew = true;
      break;
    }
    if (!grew) break;
    left = left.filter((g) => !N.some((m) => Math.hypot(g.x - m.x, g.y - m.y) < kill));
  }
  N.forEach((m) => { m.kids = []; m.load = 0; });
  N.forEach((m, i) => { if (m.up >= 0) N[m.up].kids.push(i); });
  for (let i = N.length - 1; i >= 0; i--) { if (!N[i].kids.length) N[i].load = 1; if (N[i].up >= 0) N[N[i].up].load += N[i].load; }
  for (let s = 0; s < smooth; s++) { // 折れ線をなだらかにする
    const P = N.map((m) => { if (m.up < 0 || !m.kids.length) return [m.x, m.y]; const k = N[m.kids.reduce((a, b) => (N[a].load >= N[b].load ? a : b))]; const u = N[m.up]; return [m.x * 0.5 + (u.x + k.x) * 0.25, m.y * 0.5 + (u.y + k.y) * 0.25]; });
    P.forEach(([x, y], i) => { N[i].x = x; N[i].y = y; });
  }
  return N;
}
/** 枝を、太い子をたどる1本の線に分ける。返り値は点の番号の列（わき枝は親の点から始まるので、つなぎ目が離れない） */
export function chains(N) {
  const out = [];
  const walk = (from, i) => {
    const line = from >= 0 ? [from, i] : [i];
    for (let k = i; N[k].kids.length;) { const [main, ...rest] = [...N[k].kids].sort((a, b) => N[b].load - N[a].load); rest.forEach((q) => out.push([k, q])); line.push(main); k = main; }
    return line;
  };
  const lines = [walk(-1, 0)];
  while (out.length) lines.push(walk(...out.shift()));
  return lines;
}

/** 仕上げ：いちばん長い辺を1、底を y=0 にそろえ、写真と同じ塗り（色相を動かさない）の印を付ける。clear は [Faces, 透け具合] */
export function done(faces, clear = null) {
  const parts = faces.map((f) => f.build(true));
  if (clear) { const g = clear[0].build(true); Object.assign(g.userData, { clear: true, opacity: clear[1] }); parts.push(g); }
  const box = new THREE.Box3();
  for (const g of parts) { g.computeBoundingBox(); box.union(g.boundingBox); }
  const s = box.getSize(V(0, 0, 0));
  const k = 1 / Math.max(s.x, s.y, s.z);
  for (const g of parts) { g.translate(0, -box.min.y, 0).scale(k, k, k); g.userData.photo = true; g.boundingBox = null; }
  return parts;
}
export { V, Faces, TAU, mix, noise };
