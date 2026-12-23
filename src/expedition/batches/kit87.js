import * as THREE from 'three';
import { spine, smooth } from '../creatureKit.js';
import { V, Faces, hash3, mix, noise, peg, TAU, lerp, frame, whorls, sole, stalk, finish } from './kit80.js';

/**
 * 第87弾（貝）の巻貝の部品：巻いた殻（coil）、体（crawl）、柄のある目（stalkEye）、面に沿う斑（spot）、大きさをそろえる（settle）。
 *
 * coil は kit80 の shell と同じ対数らせんで、次の3つを足した。
 *   mod(φ, i, [r, h]) が3つ目に da（角度のずれ）を返せる：口の切れこみ（オキナエビス）
 *   lip の輪が、断面 to へ向かって縮む：張り出した外唇の内側が、細い殻口まで平らにつながる（ピンクガイ・クモガイ・スイジガイ）
 *   mouthAt（口の中心を置く所）と scale（殻の大きさ）で置き場所を決める
 */
const clampN = (v, a, b) => Math.min(b, Math.max(a, v));

/** 模様の境で三角形を切り分ける */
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
 * 巻いた殻。outer：縫合線 → 殻の下端の外の壁、inner：下端 → 縫合線の内唇（[軸からの距離 r, 頂からの距離 h]）
 *   lip [{ k, push, a, to }]：口のふちから奥への輪。断面を to（無ければ断面の中心）へ k だけ寄せ、口の向きへ push 出す
 */
export function coil({ W, outer, inner, phis, mod = (a, i, q) => q, lip, A: a0, F: f0, mouthAt = [0, 0, 0], scale = 1, hex, layers = [], skip = null }) {
  const { A, F, R } = frame(a0, f0);
  const prof = [...outer, ...inner];
  const n = prof.length;
  const O = V(0, 0, 0);
  const place = (a, [r, h, da = 0]) => {
    const s = W ** (-a / TAU) * scale;
    return O.clone().addScaledVector(A, -h * s).addScaledVector(R, Math.cos(a + da) * r * s).addScaledVector(F, -Math.sin(a + da) * r * s);
  };
  const point = (a, i) => place(a, mod(a, i, prof[i]));
  const ring = (a) => prof.map((_, i) => point(a, i));
  const center = (q) => q.reduce((m, p) => m.add(p), V(0, 0, 0)).divideScalar(q.length);
  O.copy(V(...mouthAt).sub(center(lip[lip.length - 1].to ? lip[lip.length - 1].to.map((q) => place(0, q)) : ring(0))));
  const rings = [...phis].reverse().map((a) => ({ a, zone: 'out', q: ring(a) }));
  const edge = rings.length - 1;
  lip.forEach(({ k, push = 0, a = 0, to = null }) => {
    const base = prof.map((q, i) => mod(a, i, q));
    const c = base.reduce((m, q) => [m[0] + q[0] / n, m[1] + q[1] / n], [0, 0]);
    const fwd = F.clone().multiplyScalar(Math.cos(a)).addScaledVector(R, Math.sin(a));
    rings.push({ a, zone: 'lip', q: base.map(([r, h, da = 0], i) => { const t = to?.[i] ?? c; return place(a, [lerp(r, t[0], k), lerp(h, t[1], k), da]).addScaledVector(fwd, push * scale); }) });
  });
  const pos = [];
  const col = [];
  const C = new THREE.Color();
  const put = (t, h) => {
    if (t[1].p.clone().sub(t[0].p).cross(t[2].p.clone().sub(t[0].p)).lengthSq() < 1e-15) return;
    C.set(h);
    for (const q of t) { pos.push(q.p.x, q.p.y, q.p.z); col.push(C.r, C.g, C.b); }
  };
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
    const [S, T] = [rings[j], rings[j + 1]];
    if (j < edge && skip?.(T.a, i)) continue;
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
  const on = (a, v) => { const i = clampN(Math.floor(v), 0, n - 2); return point(a, i).lerp(point(a, i + 1), v - i); };
  const flat = (a, v) => {
    const j = clampN(phis.findIndex((x) => x > a), 1, phis.length - 1);
    return on(phis[j - 1], v).lerp(on(phis[j], v), (a - phis[j - 1]) / (phis[j] - phis[j - 1]));
  };
  /** 外の面の点と外向きの法線 */
  const at = (a, v, lift = 0) => {
    const p = flat(a, v);
    const nrm = flat(a + 0.02, v).sub(flat(a - 0.02, v)).cross(flat(a, Math.min(n - 1, v + 0.25)).sub(flat(a, Math.max(0, v - 0.25)))).normalize();
    const s = W ** (-a / TAU) * scale;
    if (nrm.dot(p.clone().sub(O.clone().addScaledVector(A, -0.55 * (outer[0][1] + outer[outer.length - 1][1]) * s))) < 0) nrm.negate();
    return { p: p.addScaledVector(nrm, lift), n: nrm };
  };
  const dir = (a) => R.clone().multiplyScalar(Math.cos(a)).addScaledVector(F, -Math.sin(a)); // 軸から外へ
  const fwd = (a) => R.clone().multiplyScalar(Math.sin(a)).addScaledVector(F, Math.cos(a)); // 巻きの進む向き
  return { g, at, dir, fwd, A, F, R, O, scale, place, mouth: V(...mouthAt), size: (a) => W ** (-a / TAU) };
}

/** 丸い巻きの断面（中心 rc, hc・半径 rho）を、角度の列 ts（0° が上、90° が外、180° が下）で */
export const round = (rc, hc, rho, ts, sq = 1) => ts.map((t) => [rc + rho * Math.sin((t * Math.PI) / 180), hc - rho * sq * Math.cos((t * Math.PI) / 180)]);

/** 管・触角：芯の点列を通る細い管（peg をなめらかに）。r0 → r1 */
export function whisker(f, pts, rs, hex, n = 4, steps = pts.length) {
  const sp = steps === pts.length ? pts.map((p) => V(...(p.toArray?.() ?? p))) : spine(pts.map((p) => p.toArray?.() ?? p), pts.map(() => 1), steps).map((s) => s.p);
  const R = sp.map((_, i) => { const t = (i / (sp.length - 1)) * (rs.length - 1); const k = Math.min(rs.length - 2, Math.floor(t)); return lerp(rs[k], rs[k + 1], t - k); });
  peg(f, sp, R, hex, n);
}

/**
 * 点の格子 rows[j][i] を1枚に張る。面の向きは格子の並びでそろえ（となりと食い違わない）、表は out(重心, j) の多数決で決める。
 * hex(j, i, 0|1) は面の色。割る向きは短い対角線
 */
export function sheet(f, rows, hex, out) {
  const list = [];
  let vote = 0;
  const put = (a, b, c, h, j) => {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.lengthSq() < 1e-14) return;
    vote += Math.sign(n.dot(out(a.clone().add(b).add(c).divideScalar(3), j))) * Math.sqrt(n.length());
    list.push([a, b, c, h]);
  };
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < rows[j].length - 1; i++) {
    const [a, b, c, d] = [rows[j][i], rows[j][i + 1], rows[j + 1][i], rows[j + 1][i + 1]];
    if (a.distanceTo(d) < b.distanceTo(c)) { put(a, b, d, hex(j, i, 1), j); put(a, d, c, hex(j, i, 0), j); } else { put(a, b, c, hex(j, i, 0), j); put(b, d, c, hex(j, i, 1), j); }
  }
  for (const [a, b, c, h] of list) vote >= 0 ? f.tri(a, b, c, h) : f.tri(a, c, b, h);
}

/** 丸い粒（正八面体か20面体） */
export function ball(f, p, r, hex, level = 1) {
  const g = (level ? new THREE.IcosahedronGeometry(r, 0) : new THREE.OctahedronGeometry(r, 0)).attributes.position;
  for (let i = 0; i < g.count; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => V(0, 0, 0).fromBufferAttribute(g, i + k)); const o = a.clone().add(b).add(c); f.tri(...[a, b, c].map((q) => q.add(p)), typeof hex === 'function' ? hex(o.normalize()) : hex, o); }
}

/** 柄のある目（ソデボラの仲間）：柄 pts、目玉の半径 r、ring 虹彩の輪の色の列（外 → 内）、触角 */
export function stalkEye(f, pts, w, r, rings, skin, { feeler = 0.06, band = null } = {}) {
  const P = pts.map((p) => V(...p));
  const d = P[P.length - 1].clone().sub(P[P.length - 2]).normalize();
  whisker(f, pts, [w, w * 0.85, w * 0.9], (j) => (band && j % 2 ? band : skin), 6, 7);
  const c = P[P.length - 1].clone().addScaledVector(d, r * 0.55);
  const [a, b] = [V(0, 1, 0).addScaledVector(d, -d.y).normalize(), null];
  const e = b ?? d.clone().cross(a);
  const N = 8;
  const ring = (k, up) => Array.from({ length: N }, (_, i) => c.clone().addScaledVector(d, up).addScaledVector(a, Math.cos((i / N) * TAU) * k).addScaledVector(e, Math.sin((i / N) * TAU) * k));
  const rows = [ring(w * 0.8, -r * 0.9), ring(r, -r * 0.2), ring(r * 0.95, r * 0.25), ring(r * 0.7, r * 0.6), ring(r * 0.42, r * 0.78)];
  const tone = [skin, rings[0], rings[1], rings[2]];
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < N; i++) { const [p, q, s, t] = [rows[j][i], rows[j][(i + 1) % N], rows[j + 1][i], rows[j + 1][(i + 1) % N]]; const o = p.clone().add(t).multiplyScalar(0.5).sub(c); f.tri(p, q, s, tone[j], o); f.tri(q, t, s, tone[j], o); }
  const tip = c.clone().addScaledVector(d, r * 0.84);
  for (let i = 0; i < N; i++) f.tri(tip, rows[4][i], rows[4][(i + 1) % N], 0x0c0c10, d);
  if (feeler) { const q = P[P.length - 1].clone().addScaledVector(a, w * 0.6); peg(f, [q, q.clone().addScaledVector(d, feeler * 0.6).addScaledVector(a, feeler * 0.5), q.clone().addScaledVector(d, feeler).addScaledVector(a, feeler * 0.7)], [w * 0.4, w * 0.3, 0], () => skin, 4); }
}

/** 面に沿う丸い斑。at(x, deg, side, lift) は hull の at。r は長さの単位、girth は面の1度の長さ */
export function spot(f, at, x, deg, side, r, girth, hex, { n = 7, lift = 0.0035, seed = 0, squash = 1 } = {}) {
  const c = at(x, deg, side, lift * 1.4);
  const ring = Array.from({ length: n }, (_, i) => { const w = (i / n) * TAU + seed; const k = r * (0.84 + 0.32 * hash3(i + 1, seed * 7 + 1, x * 9)); return at(x + Math.cos(w) * k * squash, clampN(deg + (Math.sin(w) * k) / girth, -179, 179), side, lift).p; });
  for (let i = 0; i < n; i++) f.tri(c.p, ring[i], ring[(i + 1) % n], hex, c.n);
}

/** 腹足の体：足（尾 x0 → 前 x1、幅 w、背の高さ h）と、殻の口までの首。under は足の裏の色 */
export function crawl({ x0, x1, w, h, skin, pale, under, k = 11, peak = 0.55, ruffle = 0.05, tail = 0.05, xs = 14, z = 0 }) {
  const L = x1 - x0;
  const X = (t) => x0 + L * t;
  const rows = [[X(0), 0.006, w * 0.22], [X(0.05), 0.028, w * 0.55], [X(0.2), tail + 0.01, w * 0.86], [X(peak - 0.15), h * 0.72, w], [X(peak), h, w], [X(peak + 0.17), h * 0.8, w * 0.97], [X(0.86), h * 0.36, w * 0.9], [X(0.95), 0.036, w * 0.7], [X(1), 0.007, w * 0.34]];
  const list = [0, 0.05, ...Array.from({ length: xs - 4 }, (_, i) => 0.05 + (0.9 * (i + 1)) / (xs - 3)), 0.95, 1].map(X);
  return sole(rows, list, ({ x, y, z: q, deg }) => (deg > 105 ? under : mix(skin, pale, noise(x * k, y * k, q * k))), { ruffle, mid: () => z, half: [0, 26, 50, 72, 90, 112, 180] });
}

/** 殻の口をふさぐ首：足の上から口の中心を通って奥へ */
export function neck(S, from, r, skin, pale, inward = 0.12, sq = 0.85) {
  const m = S.mouth;
  const p = m.clone().addScaledVector(S.F, -inward);
  return stalk([from, V(...from).lerp(m, 0.55).toArray(), m.toArray(), p.toArray()], [[r, r], [r * 1.02, r * 1.02], [r * 0.95, r * sq], [r * 0.5, r * 0.45]], (j, i) => mix(skin, pale, 0.6 * hash3(i, j, 6)), 10, 7);
}

/** ふた（石灰質の円い板）。p 中心、n 向き、r 半径、hex(輪, 面) */
export function lid(f, p, nrm, r, hex, { thick = 0.03, n = 12, long = 1, dome = 0.5, grain = 0 } = {}) {
  const d = V(...nrm).normalize();
  const a = V(1, 0, 0).addScaledVector(d, -d.x).normalize();
  const b = d.clone().cross(a);
  const o = V(...p);
  const ring = (k, up, j) => Array.from({ length: n }, (_, i) => { const w = ((i + (j % 2) * 0.5) / n) * TAU; return o.clone().addScaledVector(a, Math.cos(w) * r * k * long).addScaledVector(b, Math.sin(w) * r * k).addScaledVector(d, up + (grain ? grain * hash3(i, j, 3) : 0)); });
  const rows = [ring(0.94, 0, 0), ring(1, thick * 0.6, 0), ring(0.82, thick * (1 + dome * 0.5), 1), ring(0.45, thick * (1 + dome), 0)];
  for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) {
    const [p0, q0, s0, t0] = [rows[j][i], rows[j][(i + 1) % n], rows[j + 1][i], rows[j + 1][(i + 1) % n]];
    const out = p0.clone().add(t0).multiplyScalar(0.5).sub(o).addScaledVector(d, thick * j);
    f.tri(p0, q0, s0, hex(j, i), out);
    f.tri(q0, t0, s0, hex(j, i + 0.5), out);
  }
  const top = o.clone().addScaledVector(d, thick * (1.05 + dome));
  for (let i = 0; i < n; i++) { f.tri(top, rows[3][i], rows[3][(i + 1) % n], hex(3, i), d); f.tri(o, rows[0][i], rows[0][(i + 1) % n], hex(4, i), d.clone().negate()); }
}

/**
 * 全部の部品を k 倍し、底を y=0、x の中心を cx に置く。ground を渡すと、その部品の底を y=0 とし、下へ出たとげ・触手は床で止める。span を渡すと、その部品（殻）の長い辺が len になる倍率にする
 */
export function settle(parts, { span = null, len = 1, k = null, cx = 0, axis = null, ground = null } = {}) {
  const box = new THREE.Box3();
  if (k == null) {
    (span ?? parts).forEach((g) => box.union(new THREE.Box3().setFromBufferAttribute(g.attributes.position)));
    const s = box.getSize(new THREE.Vector3());
    k = len / (axis ? s[axis] : Math.max(s.x, s.y, s.z));
  }
  const all = new THREE.Box3();
  parts.forEach((g) => all.union(new THREE.Box3().setFromBufferAttribute(g.attributes.position)));
  const c = all.getCenter(new THREE.Vector3());
  const base = new THREE.Box3();
  (ground ?? parts).forEach((g) => base.union(new THREE.Box3().setFromBufferAttribute(g.attributes.position)));
  const m = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(cx / k - c.x, -base.min.y, 0));
  parts.forEach((g) => { g.applyMatrix4(m); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, 0.001 * hash3(i, 1, 1)); });
  return parts;
}

export { THREE, V, Faces, smooth, hash3, mix, noise, peg, TAU, lerp, frame, whorls, sole, stalk, finish, clampN };
