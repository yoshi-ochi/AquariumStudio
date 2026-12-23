import * as THREE from 'three';
import { profile, hull } from '../creatureHerpKit.js';
import { spine, body, wound } from '../creatureKit.js';
import { cutPaint } from '../creaturePaint.js';
import { V, Faces, hash3, mix, noise, peg, TAU, lerp } from './kit79.js';

/**
 * 第80弾（貝など）で共有する部品：右巻きの殻（shell）と、その面に貼る模様（decal・ink）、はう足（sole）、触角や水管の管（stalk）。
 *
 * 殻は、軸を通る半平面の上の断面 [軸からの距離 r, 頂からの距離 h] を、頂を中心に 1/W 倍ずつ縮めながら回したもの（対数らせん）。
 * φ は口からさかのぼる角度（0 が口、2π が1巻き前）、v は断面の点の番号（小数は点のあいだ）。
 */
const clampN = (v, a, b) => Math.min(b, Math.max(a, v));

/** 殻の向き。A：頂の向き、F：口の開く向き。R（軸から外唇の向き）= A × F にすると右巻きになる */
export function frame(A, F) {
  const a = V(...A).normalize();
  const f = V(...F).addScaledVector(a, -V(...F).dot(a)).normalize();
  return { A: a, F: f, R: a.clone().cross(f) };
}

/** 巻きの分け方：[[巻き数, その巻きの分割], …] を口から頂へ並べた φ の列 */
export const whorls = (list) => {
  const out = [0];
  for (const [turns, n] of list) { const s = out[out.length - 1]; for (let k = 1; k <= n; k++) out.push(s + (k / n) * turns * TAU); }
  return out;
};

/** 2つの点列のあいだを通して、模様の境で三角形を切り分ける（境がぎざぎざにならない） */
function cut(tri, field) {
  const f = tri.map((q) => field(q.a, q.v));
  if (f.every((x) => x > 0) || f.every((x) => x <= 0)) return [[tri, f[0] > 0]];
  const odd = f.findIndex((x, i) => (x > 0) !== (f[(i + 1) % 3] > 0) && (x > 0) !== (f[(i + 2) % 3] > 0));
  const [a, b, c] = [0, 1, 2].map((k) => tri[(odd + k) % 3]);
  const [fa, fb, fc] = [0, 1, 2].map((k) => f[(odd + k) % 3]);
  const mid = (p, q, t) => ({ p: p.p.clone().lerp(q.p, t), a: lerp(p.a, q.a, t), v: lerp(p.v, q.v, t) });
  const [m, n] = [mid(a, b, fa / (fa - fb)), mid(a, c, fa / (fa - fc))];
  return [[[a, m, n], fa > 0], [[m, b, c], fa <= 0], [[m, c, n], fa <= 0]];
}

/**
 * 殻。outer：縫合線から口の下端までの外の壁、inner：下端から縫合線へ戻る内唇（どちらも [r, h]）。1つの閉じた断面にして、頂から口、口の中の奥まで1枚に張る。
 *   phis 輪の位置（whorls）、mod(φ, i, [r, h]) 肋・縦肋・こぶ、lip [[縮み k, 前へ出す量, φ], …] 口のふちから奥への輪
 *   hex(φ, v, 'out' | 'lip', 段) 色、layers [{ f(φ, v), hex }] 殻の外の面を塗り分ける境、skip(φ, i) 張らない面
 */
export function shell({ W, outer, inner, phis, mod = (a, i, q) => q, lip, pose, O, hex, layers = [], skip = null }) {
  const { A, F, R } = pose;
  const prof = [...outer, ...inner];
  const n = prof.length;
  const point = (a, i) => {
    const s = W ** (-a / TAU);
    const [r, h] = mod(a, i, prof[i]);
    return V(...O).addScaledVector(A, -h * s).addScaledVector(R, Math.cos(a) * r * s).addScaledVector(F, -Math.sin(a) * r * s);
  };
  const ring = (a) => prof.map((_, i) => point(a, i));
  const center = (q) => q.reduce((m, p) => m.add(p), V(0, 0, 0)).divideScalar(n);
  const rings = [...phis].reverse().map((a) => ({ a, zone: 'out', q: ring(a) }));
  const edge = rings.length - 1;
  lip.forEach(([k, push, a, o = 0]) => {
    const q = ring(a);
    const c = center(q);
    const s = W ** (-a / TAU);
    const fwd = F.clone().multiplyScalar(Math.cos(a)).addScaledVector(R, Math.sin(a));
    rings.push({ a, zone: 'lip', q: q.map((p, i) => c.clone().lerp(p, k).addScaledVector(fwd, push).addScaledVector(R, i < outer.length ? o * s * Math.sin((Math.PI * (i + 0.5)) / outer.length) : 0)) });
  });
  const pos = [];
  const col = [];
  const C = new THREE.Color();
  const put = (t, h) => { C.set(h); for (const q of t) { pos.push(q.p.x, q.p.y, q.p.z); col.push(C.r, C.g, C.b); } };
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
    const [S, T] = [rings[j], rings[j + 1]];
    if (j < edge && skip?.(T.a, i)) continue; // あとの巻きにすっかり隠れる所は張らない
    const k = (i + 1) % n;
    const [a, b, c, d] = [{ p: S.q[i], a: S.a, v: i }, { p: S.q[k], a: S.a, v: i + 1 }, { p: T.q[i], a: T.a, v: i }, { p: T.q[k], a: T.a, v: i + 1 }];
    const zone = j < edge ? 'out' : 'lip';
    const base = hex((S.a + T.a) / 2, i + 0.5, zone, j - edge);
    for (const t of a.p.distanceTo(d.p) < b.p.distanceTo(c.p) ? [[a, c, d], [a, d, b]] : [[a, c, b], [b, c, d]]) {
      let list = [[t, base]];
      if (zone === 'out' && i < outer.length - 1) for (const L of layers) list = list.flatMap(([q, h]) => cut(q, L.f).map(([u, on]) => [u, on ? (typeof L.hex === 'function' ? L.hex(h) : L.hex) : h]));
      for (const [q, h] of list) put(q, h);
    }
  }
  for (const [r, dir] of [[rings[0], 1], [rings[rings.length - 1], -1]]) { // 頂と口の奥をふさぐ
    const m = { p: center(r.q) };
    for (let i = 0; i < n; i++) { const [p, q] = [{ p: r.q[i] }, { p: r.q[(i + 1) % n] }]; put(dir > 0 ? [m, p, q] : [m, q, p], hex(r.a, i + 0.5, dir > 0 ? 'out' : 'lip', dir > 0 ? -9 : 99)); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  /** 外の面の点と外向きの法線 */
  const on = (a, v) => { const i = clampN(Math.floor(v), 0, n - 2); return point(a, i).lerp(point(a, i + 1), v - i); };
  const flat = (a, v) => { // 張った面と同じく、輪と輪のあいだはまっすぐ
    const j = clampN(phis.findIndex((x) => x > a), 1, phis.length - 1);
    return on(phis[j - 1], v).lerp(on(phis[j], v), (a - phis[j - 1]) / (phis[j] - phis[j - 1]));
  };
  const at = (a, v, lift = 0) => {
    const p = flat(a, v);
    const nrm = flat(a + 0.02, v).sub(flat(a - 0.02, v)).cross(flat(a, Math.min(n - 1, v + 0.25)).sub(flat(a, Math.max(0, v - 0.25)))).normalize();
    const s = W ** (-a / TAU);
    const axis = V(...O).addScaledVector(A, -0.55 * (outer[0][1] + outer[outer.length - 1][1]) * s);
    if (nrm.dot(p.clone().sub(axis)) < 0) nrm.negate();
    return { p: p.addScaledVector(nrm, lift), n: nrm };
  };
  /** 口のふちの内側に、奥へ向かう短い筋（内唇のひだ・外唇の歯）を貼る。v の幅 w、lip の輪 from〜to */
  const fold = (f, v, w, from, to, h, lift = 0.003) => {
    const e = (j, x) => { const q = rings[edge + 1 + j].q; const i = Math.floor(x); return q[i % n].clone().lerp(q[(i + 1) % n], x - i); };
    const row = (j) => { const c = center(rings[edge + 1 + j].q).sub(e(j, v)).normalize(); return [e(j, v - w).addScaledVector(c, lift), e(j, v + w).addScaledVector(c, lift), c]; };
    for (let j = from; j < to; j++) { const [[a, b, c], [d, k]] = [row(j), row(j + 1)]; f.tri(a, b, d, h, c); f.tri(b, k, d, h, c); }
  };
  return { g, at, fold, mouth: center(ring(0)) };
}

/** 殻に貼る斑：rows [[φ, v, φ方向の半幅], …]。両端の幅を 0 にするととがる */
export function decal(f, at, rows, hex, lift = 0.0044) {
  const P = rows.map(([a, v, w]) => [at(a - w, v, lift), at(a + w, v, lift), w]);
  for (let k = 0; k < P.length - 1; k++) {
    const [[a, b, w0], [c, d, w1]] = [P[k], P[k + 1]];
    const h = typeof hex === 'function' ? hex(k) : hex;
    if (w0 > 0) f.tri(a.p, b.p, w1 > 0 ? c.p : d.p, h, a.n);
    if (w1 > 0) f.tri(b.p, d.p, c.p, h, c.n);
  }
}

/** 殻に貼る細い線：pts [[φ, v], …]、w は太さ */
export function ink(f, at, pts, w, hex, lift = 0.0018) {
  const P = pts.map(([a, v]) => at(a, v, lift));
  const E = P.map(({ p, n }, i) => {
    const e = P[Math.min(P.length - 1, i + 1)].p.clone().sub(P[Math.max(0, i - 1)].p).cross(n).normalize().multiplyScalar(w / 2);
    return [p.clone().add(e), p.clone().sub(e), n];
  });
  for (let i = 0; i < E.length - 1; i++) { const [[a, b, n], [c, d]] = [E[i], E[i + 1]]; f.tri(a, c, b, hex, n); f.tri(b, c, d, hex, n); }
}

/**
 * はう足：rows [x, 高さ, 半幅, 断面の丸み]（尾 → 頭）。底は y=0 に平らにつく。mid(x) は左右のずれ。colorAt は hull と同じ
 */
export function sole(rows, xs, colorAt, { edge = 0.02, mid = () => 0, half = [0, 22, 44, 64, 80, 92, 112, 180], ruffle = 0 } = {}) {
  const P = profile(rows.map(([x, top, w, p = 1.15]) => { const e = Math.min(edge, top * 0.4); return [x, e, top - e, e, w, p]; }));
  const shape = ([x, y, z], u, deg) => {
    const d = Math.abs(deg);
    const k = d > 60 && d < 100 ? 1 + ruffle * Math.sin(x * 60 + Math.sign(deg) * 0.6) : 1;
    return [x, d > 100 ? 0 : y, z * k + mid(x)];
  };
  return hull(P, xs, half, colorAt, { shape });
}

/** 触角・水管・吻：点列 pts を太さ radii でつないだ管。hexFn(段, 面, t) */
export const stalk = (pts, radii, hexFn, n = 6, steps = 9) => body(spine(pts, radii, steps), hexFn, n);

/** 眼：黒い粒 */
export const bead = (f, p, r, hex = 0x101214) => {
  const g = new THREE.IcosahedronGeometry(r, 0).attributes.position;
  for (let i = 0; i < g.count; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => V(0, 0, 0).fromBufferAttribute(g, i + k)); f.tri(...[a, b, c].map((q) => q.clone().add(p)), hex, a.clone().add(b).add(c)); }
};

/** 体のまだら：なめらかな乱数の境で面を切って塗る（面ごとに塗ると市松に見える） */
export const blotch = (g, hex, { k = 24, min = 0.62, seed = 0, keep = () => true, depth = 0 } = {}) => cutPaint(g, (q) => (keep(q) ? noise(q.x * k + 5 + seed, q.y * k * 1.2 + 3, q.z * k + 9) - min : -1), hex, depth);

/** 面の上に小さい斑を散らす。at(x, 角度, 左右) は hull の at。list [[x, 角度, 左右, 半径], …] */
export function dots(f, at, list, hex, n = 5) {
  for (const [x, deg, side, r] of list) {
    const { p, n: N } = at(x, deg, side, 0.0022);
    const e = V(1, 0, 0).addScaledVector(N, -N.x).normalize();
    const u = N.clone().cross(e);
    const ring = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + x * 40; const k = r * (0.8 + 0.45 * hash3(i, x * 9, deg)); return p.clone().addScaledVector(e, Math.cos(a) * k * 1.25).addScaledVector(u, Math.sin(a) * k); });
    for (let i = 1; i < n - 1; i++) f.tri(ring[0], ring[i], ring[i + 1], typeof hex === 'function' ? hex(x) : hex, N);
  }
}

/** 写真のように色を忠実に出す（影の側で色相がずれて、橙や赤に転ばないようにする）。最後に全部の部品へ掛ける */
export const finish = (parts, faces) => { const out = [...wound(parts), ...faces.map((f) => f.build(true))]; out.forEach((g) => { g.userData.photo = true; }); return out; };

export { V, Faces, hash3, mix, noise, peg, TAU, lerp };
