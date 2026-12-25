import * as THREE from 'three';
import { V, Faces, hash3, mix, noise, across, peg, star, TAU, lerp } from './kit79.js';
import { frame, whorls, shell, finish } from './kit80.js';

/**
 * 第82弾（底生生物30種）で共有する、枚数の少ない部品。1種 2,000 枚が目安。
 * grid 点の格子を張る／pipe 曲がった管／feather 羽枝のある腕（ウミシダ・ケヤリムシ）／slab 前後に並べた断面の体／nest 巻いた殻を置く／settle 大きさをそろえる
 */
export const D = Math.PI / 180;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/**
 * 点の格子 rows[j][i] を1枚に張る。ring なら i は一周。hex(j, i, 重心)。capA・capB は両端を閉じる色。
 * 向きは体積の符号で外向きにそろえる。開いた面は up（向けたい方向）を渡す
 */
export function grid(f, rows, hex, { ring = true, capA = null, capB = null, up = null } = {}) {
  const n = rows[0].length;
  const list = [];
  const put = (a, b, c, h) => list.push([a, b, c, h]);
  const cen = (...p) => p.reduce((m, q) => m.add(q), V(0, 0, 0)).divideScalar(p.length);
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < (ring ? n : n - 1); i++) {
    const k = (i + 1) % n;
    const [p, q, r, s] = [rows[j][i], rows[j][k], rows[j + 1][i], rows[j + 1][k]];
    for (const t of p.distanceToSquared(s) < q.distanceToSquared(r) ? [[p, q, s], [p, s, r]] : [[p, q, r], [q, s, r]]) { const h = hex(j, i, cen(...t)); if (h !== null) put(...t, h); }
  }
  if (capA !== null) { const m = cen(...rows[0]); for (let i = 0; i < n; i++) put(m, rows[0][(i + 1) % n], rows[0][i], capA); }
  if (capB !== null) { const R = rows[rows.length - 1]; const m = cen(...R); for (let i = 0; i < n; i++) put(m, R[i], R[(i + 1) % n], capB); }
  const o = cen(...rows.flat());
  let sum = 0;
  for (const [a, b, c] of list) {
    if (up) sum += b.clone().sub(a).cross(c.clone().sub(a)).dot(up);
    else sum += a.clone().sub(o).dot(b.clone().sub(o).cross(c.clone().sub(o)));
  }
  for (const [a, b, c, h] of list) sum < 0 ? f.tri(a, c, b, h) : f.tri(a, b, c, h);
}

/** 点列 [[x, y, z], …] を通るなめらかな線を n 個に分ける */
export function bend(pts, n) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => (Array.isArray(p) ? V(...p) : p)), false, 'centripetal');
  return Array.from({ length: n + 1 }, (_, k) => c.getPoint(k / n));
}
const tangent = (P, k) => P[Math.min(P.length - 1, k + 1)].clone().sub(P[Math.max(0, k - 1)]).normalize();

/** 曲がった管。rs は半径（数か [幅の向き, 直角]）。最後が 0 ならとがる。根元は開いたまま（体に埋める）。hex(段, 面) */
export function pipe(f, pts, rs, hex, n = 5, { wide = null, turn = 0, cap = true } = {}) {
  let a = across(tangent(pts, 0), wide ?? undefined)[0];
  const rows = pts.map((p, k) => {
    const d = tangent(pts, k);
    a = a.clone().addScaledVector(d, -a.dot(d)).normalize();
    const b = d.clone().cross(a);
    const [ra, rb] = Array.isArray(rs[k]) ? rs[k] : [rs[k], rs[k]];
    return Array.from({ length: n }, (_, i) => { const w = turn + (i / n) * TAU; return p.clone().addScaledVector(a, Math.cos(w) * ra).addScaledVector(b, Math.sin(w) * rb); });
  });
  const last = rs[rs.length - 1];
  grid(f, rows, hex, { capB: cap && (Array.isArray(last) ? last[0] : last) > 0 ? hex(pts.length - 1, 0) : null });
}

/**
 * 羽枝のある腕：芯 P（点の列）は三角の細い管、羽枝は片側 m 枚の細い三角形。
 *   nrm(k) 羽の表の向き、r(t) 芯の太さ、w(t) 羽枝の長さ、fwd 先への傾き、lift 表の側への持ち上げ
 *   n 芯の角の数（1 なら平たい帯）、core(t) 芯の色、pin(t, 番号) 羽枝の色、tip(t, 番号) を渡すと先の 45% を塗り分ける（1枚が3枚になる）
 */
export function feather(f, P, { nrm, r, w, m, core, pin, tip = null, fwd = 0.45, lift = 0.15, fat = 0.75, from = 0.04, n = 3 }) {
  const N = P.length - 1;
  const at = (t) => { const x = clamp(t, 0, 1) * N; const k = Math.min(N - 1, Math.floor(x)); return P[k].clone().lerp(P[k + 1], x - k); };
  if (n > 1) pipe(f, P, P.map((_, k) => r(k / N)), (k) => core(Math.min(1, k / N)), n, { cap: false });
  else { // 腕の多い種：芯は平たい帯（1区間が2枚）
    const e = P.map((p, k) => { const d = tangent(P, k); const u = nrm(k / N, p).clone(); u.addScaledVector(d, -u.dot(d)).normalize(); return [d.cross(u).multiplyScalar(r(k / N)), u]; });
    for (let k = 0; k < N; k++) { const [a, b, c, d] = [P[k].clone().add(e[k][0]), P[k].clone().sub(e[k][0]), P[k + 1].clone().add(e[k + 1][0]), P[k + 1].clone().sub(e[k + 1][0])]; f.tri(a, b, c, core(k / N), e[k][1]); f.tri(b, d, c, core(k / N), e[k][1]); }
  }
  const total = P.reduce((s, p, k) => (k ? s + p.distanceTo(P[k - 1]) : 0), 0);
  const step = (1 - from) / m;
  for (let q = 0; q < m; q++) for (const s of [-1, 1]) {
    const t = from + step * (q + 0.5 + s * 0.22);
    const p = at(t);
    const d = at(t + 0.03).sub(at(t - 0.03)).normalize();
    const u = nrm(t, p).clone();
    u.addScaledVector(d, -u.dot(d)).normalize();
    const side = d.clone().cross(u).multiplyScalar(s);
    const len = w(t) * (0.92 + 0.16 * hash3(q, s, total * 9));
    const h = (step * total * fat) / 2;
    const [a, b] = [p.clone().addScaledVector(d, -h), p.clone().addScaledVector(d, h)];
    const e = p.clone().addScaledVector(side, len).addScaledVector(d, fwd * len).addScaledVector(u, lift * len);
    if (!tip) { f.tri(a, b, e, pin(t, q), u); continue; }
    const [a1, b1] = [a.clone().lerp(e, 0.55), b.clone().lerp(e, 0.55)];
    f.tri(a, b, b1, pin(t, q), u); f.tri(a, b1, a1, pin(t, q), u); f.tri(a1, b1, e, tip(t, q), u);
  }
}

/**
 * 前後に並べた断面の体。rows [x, 幅の広い高さ, 背まで, 腹まで, 半幅, z のずれ]。degs は背 0° からの角度（左右対称）。
 * hex({ j, i, deg, side, g, x })。返り値 at(x, 角度, 左右, 浮かせ) は面の上の点と外向き
 */
export function slab(f, rows, degs, hex, { flat = false, capA, capB } = {}) {
  const all = [...degs, ...degs.slice(1, -1).reverse().map((d) => -d)];
  const point = (r, d) => { const c = Math.cos(d * D); return V(r[0], flat && Math.abs(d) > 100 ? r[1] - r[3] : r[1] + c * (c > 0 ? r[2] : r[3]), Math.sin(d * D) * r[4] + (r[5] ?? 0)); };
  const col = (j, i, g) => {
    const a = all[i];
    const b = all[(i + 1) % all.length];
    const deg = Math.abs(a + (Math.abs(b - a) > 180 ? b + 360 * Math.sign(a - b) : b)) / 2;
    return hex({ j, i, deg: deg > 180 ? 360 - deg : deg, side: g.z >= (rows[j][5] ?? 0) ? 1 : -1, g, x: g.x });
  };
  grid(f, rows.map((r) => all.map((d) => point(r, d))), col, { capA: capA === undefined ? hex({ j: 0, i: 0, deg: 90, side: 1, g: point(rows[0], 90), x: rows[0][0] }) : capA, capB: capB === undefined ? hex({ j: rows.length - 1, i: 0, deg: 90, side: 1, g: point(rows[rows.length - 1], 90), x: rows[rows.length - 1][0] }) : capB });
  const cut = (x) => { let j = 0; const up = rows[rows.length - 1][0] > rows[0][0]; while (j < rows.length - 2 && (up ? x > rows[j + 1][0] : x < rows[j + 1][0])) j++; const t = clamp((x - rows[j][0]) / (rows[j + 1][0] - rows[j][0]), 0, 1); return rows[j].map((v, k) => lerp(v, rows[j + 1][k], t)); };
  /** 張った平らな面の上の点（角のあいだは直線） */
  const on = (x, deg) => { const r = cut(x); const a = Math.abs(deg); let i = 0; while (i < degs.length - 2 && a > degs[i + 1]) i++; const s = deg < 0 ? -1 : 1; return point(r, degs[i] * s).lerp(point(r, degs[i + 1] * s), (a - degs[i]) / (degs[i + 1] - degs[i])); };
  return (x, deg, side = 1, lift = 0) => {
    const p = on(x, deg * side);
    const n = on(x + 0.012, deg * side).sub(on(x - 0.012, deg * side)).cross(on(x, Math.min(180, deg + 3) * side).sub(on(x, Math.max(0, deg - 3) * side))).normalize();
    const r = cut(x);
    if (n.dot(p.clone().sub(V(x, r[1], r[5] ?? 0))) < 0) n.negate();
    return { p: p.addScaledVector(n, lift), n };
  };
}

/** 面に貼る丸い斑。at() が返す { p, n } に、半径 r・縦横の比 k の n 角形を置く。rim があると外に輪を足す */
export function blob(f, { p, n }, r, hex, m = 6, { k = 1, long = null, turn = 0, rough = 0, seed = 0 } = {}) {
  const [a, b] = across(n, long ?? undefined);
  const ring = Array.from({ length: m }, (_, i) => { const w = turn + (i / m) * TAU; const q = r * (1 + rough * (hash3(i, seed, 3) - 0.5)); return p.clone().addScaledVector(a, Math.cos(w) * q * k).addScaledVector(b, Math.sin(w) * q); });
  for (let i = 1; i < m - 1; i++) f.tri(ring[0], ring[i], ring[i + 1], hex, n);
}

/** 目：黒い小さい粒（8面） */
export function bead(f, p, r, hex = 0x101214) {
  const o = [[r, 0, 0], [-r, 0, 0], [0, r, 0], [0, -r, 0], [0, 0, r], [0, 0, -r]].map((q) => V(...q).add(p));
  for (const x of [0, 1]) for (const y of [2, 3]) for (const z of [4, 5]) f.tri(o[x], o[y], o[z], hex, o[x].clone().add(o[y]).add(o[z]).divideScalar(3).sub(p));
}

/** 巻いた殻（kit80 の shell）を、いちばん低い所が low、前後の中央が x・左右の中央が z に来るように置く */
export function nest(o, { x = 0, low = 0.05, z = 0 }) {
  const g = shell({ ...o, O: [0, 0, 0] }).g;
  g.computeBoundingBox();
  const { min, max } = g.boundingBox;
  return shell({ ...o, O: [x - (min.x + max.x) / 2, low - min.y, z - (min.z + max.z) / 2] });
}

/** 全部の部品をまとめて、by（'x'・'y'・'xz'）の長さが len になるように縮め、底を y=0、中央を原点に置く */
export function settle(parts, by = 'x', len = 1, { center = true } = {}) {
  const box = new THREE.Box3();
  for (const g of parts) { g.computeBoundingBox(); box.union(g.boundingBox); }
  const s = box.getSize(V(0, 0, 0));
  const k = len / (by === 'xz' ? Math.max(s.x, s.z) : s[by]);
  const m = box.getCenter(V(0, 0, 0));
  for (const g of parts) { g.translate(center ? -m.x : 0, -box.min.y, center ? -m.z : 0); g.scale(k, k, k); g.boundingBox = null; g.boundingSphere = null; }
  return parts;
}

/** Faces の列を部品にして仕上げる。geos は別に作った部品 */
export const done = (faces, geos = []) => finish(geos, faces);

export { V, Faces, hash3, mix, noise, across, peg, star, TAU, lerp, frame, whorls };
