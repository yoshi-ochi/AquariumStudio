import { body, smooth, spine } from './creatureKit.js';
import { Faces, V } from './creatureZone.js';

/** カエルアンコウの仲間に共通の部品：条のあるひれ・皮をかぶった棘と腕・口から尾までの皮。種ごとの形は creatureSoftFrogfish*.js */
export const X = (s) => 0.5 - s;

/** 条のあるひれ：levels で段に分ける。段は頂点を分け合うので、揺れても離れない。arch は途中のふくらみ */
export function rayFin(base, tips, n, hex, { notch = 0.9, fold = 0.004, arch = 0, levels = [0, 0.36, 0.7] } = {}) {
  const g = new Faces();
  const at = (P, u) => { const k = u * (P.length - 1); const i = Math.min(P.length - 2, Math.floor(k)); return V(...P[i]).lerp(V(...P[i + 1]), k - i); };
  const M = n * 2 - 1;
  const A = Array.from({ length: M }, (_, i) => { const [a, b] = [at(base, i / (M - 1)), at(tips, i / (M - 1))]; return [...levels, i % 2 ? notch : 1].map((k) => a.clone().lerp(b, k).add(V(0, arch * Math.sin(Math.min(1, k) * Math.PI), 0))); });
  const nrm = A[M - 1][0].clone().sub(A[0][0]).cross(A[n - 1][levels.length].clone().sub(A[n - 1][0])).normalize();
  A.forEach((q, i) => q.forEach((p, k) => k && p.addScaledVector(nrm, i % 2 ? -fold : fold)));
  if (Math.abs(nrm.y) > 0.5 && nrm.y < 0) nrm.negate(); // 寝ているひれ（手・足）は、左右とも上の面に光を当てる
  for (let i = 0; i < M - 1; i++) for (let k = 0; k < levels.length; k++) {
    g.tri(A[i][k], A[i + 1][k], A[i][k + 1], hex(i, k), nrm);
    g.tri(A[i + 1][k], A[i + 1][k + 1], A[i][k + 1], hex(i, k), nrm);
  }
  return g.build(true);
}

/** 皮膚をかぶった太い棘・腕：path の点ごとに [体に沿う半径, 横の半径] */
export const limb = (path, radii, steps, hex, n = 7) => body(spine(path, radii, steps), hex, n);

/** 多角形（[s, y] の列）までの符号つきの距離。中が負 */
export function inPoly(poly) {
  return (p) => {
    const [px, py] = [0.5 - p.x, p.y];
    let [best, inside] = [1e9, false];
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [[ax, ay], [bx, by]] = [poly[i], poly[j]];
      const u = Math.min(1, Math.max(0, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
      best = Math.min(best, Math.hypot(px - ax - (bx - ax) * u, py - ay - (by - ay) * u));
      if (ay > py !== by > py && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) inside = !inside;
    }
    return inside ? -best : best;
  };
}

/** 三角形を模様の境目で切り分けて置く。角がすべて同じ側でも辺の中点が違えば、4つに割って調べ直す（同じ平面の上なので、すき間はできない） */
function paint(f, tri, m, n, side, skin, { g, hex }) {
  const put = (q, red) => { const c = q[0].clone().add(q[1]).add(q[2]).divideScalar(3); f.tri(...q.map((p) => V(p.x, p.y, p.z * side)), red ? hex(c) : skin(m), n); };
  const mid = (a, b) => a.clone().add(b).multiplyScalar(0.5);
  /** a から b へ向かって、境目に当たる点 */
  const cross = (a, b) => { let [lo, hi] = [0, 1]; const s = g(a) < 0; for (let i = 0; i < 9; i++) { const u = (lo + hi) / 2; if (g(a.clone().lerp(b, u)) < 0 === s) lo = u; else hi = u; } return a.clone().lerp(b, lo); };
  const split = (q, depth) => {
    const neg = q.map((p) => g(p) < 0);
    const k = [0, 1, 2].find((i) => neg[i] !== neg[(i + 1) % 3] && neg[i] !== neg[(i + 2) % 3]); // ほかの2点と違う側の点
    if (k === undefined) {
      const [ab, bc, ca] = [mid(q[0], q[1]), mid(q[1], q[2]), mid(q[2], q[0])];
      if (depth === 0 || [ab, bc, ca].every((p) => g(p) < 0 === neg[0])) return put(q, neg[0]);
      return [[q[0], ab, ca], [ab, q[1], bc], [ca, bc, q[2]], [ab, bc, ca]].forEach((t) => split(t, depth - 1));
    }
    const [a, b, c] = [q[k], q[(k + 1) % 3], q[(k + 2) % 3]];
    const [p, r, o] = [cross(a, b), cross(a, c), cross(a, mid(b, c))]; // o は境目の曲がりに合わせる中ほどの点
    put([a, p, o], neg[k]);
    put([a, o, r], neg[k]);
    put([p, b, o], !neg[k]);
    put([b, c, o], !neg[k]);
    put([o, c, r], !neg[k]);
  };
  split(tri, 1);
}

/**
 * 皮：口の輪 → 顔を包む輪（頭の中の点から扇に広げる）→ 胴の輪切り、の順につなぐ。どの輪も点の数は同じ。
 * mouth は { y 中央の高さ, drop 両端の下がり, w 半幅 }、lips は線から外へ広がる輪 [離れ, 上くちびるの高さ, 下くちびるの高さ]。
 * zone = { g(p), hex(m) }：g が負の所を hex の色にする。三角形を境目で切り分けるので、皮のうえに段もすき間もできない
 */
export function hide(f, F, { mouth: MOUTH, lips: LIPS, center, fan, trunk, axis = 0.004, half: HALF = 10, skin, gape, lip, zone = null }) {
  const face = (y, z, lift) => F.front(y, z, 0.3, lift);
  const rows = LIPS.map(([t, up, lo]) => Array.from({ length: HALF + 1 }, (_, i) => {
    const a = (i / HALF) * Math.PI;
    const [k, c] = [Math.sin(a), Math.cos(a)];
    const y = MOUTH.y - MOUTH.drop * k ** 2.2 + t * c;
    const edge = 1 - 0.6 * k ** 6; // 角へ向かってくちびるが薄くなる
    return face(y, (MOUTH.w + t * 0.8) * k, (c >= 0 ? up : lo) * edge).p;
  }));
  const C = V(X(center[0]), center[1], 0); // 口の輪の内側に見える高さ（外れると、あごの下で輪が裏返る）
  // 輪ごとの開きの角度は、くちびるの外の輪が見える角度から 82° まで等分（あご袋の側は口に近い所から細かく刻む）
  const rim = rows[rows.length - 1].map((p) => Math.acos(p.clone().sub(C).normalize().x));
  for (const u of fan) rows.push(rim.map((q0, i) => {
    const p = rows[LIPS.length - 1][i].clone().sub(C);
    const a = (i / HALF) * Math.PI;
    const a0 = Math.atan2(p.z, p.y);
    const [q, b] = [q0 + (1.43 - q0) * u, a0 + (a - a0) * smooth(0, 1, u)];
    return F.hit(C, V(Math.cos(q), Math.sin(q) * Math.cos(b), Math.sin(q) * Math.sin(b)));
  }));
  for (const s of trunk) {
    rows.push(Array.from({ length: HALF + 1 }, (_, i) => { const a = (i / HALF) * Math.PI; return F.hit(V(X(s), axis, 0), V(0, Math.cos(a), Math.sin(a)), 0.4); }));
  }
  const mir = (p, side) => V(p.x, p.y, p.z * side);
  for (const side of [1, -1]) for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < HALF; i++) {
    const [a, b, c, d] = [rows[j][i], rows[j + 1][i], rows[j][i + 1], rows[j + 1][i + 1]];
    for (const q of (i + j) % 2 ? [[a, b, c], [c, b, d]] : [[a, b, d], [a, d, c]]) {
      const m = q[0].clone().add(q[1]).add(q[2]).divideScalar(3);
      const n = mir(j < 3 ? V(1, i < HALF / 2 === (j === 1) ? -0.4 : 0.4, 0) : F.normal(m), side);
      const own = j === 0 ? gape(i, HALF) : j < 3 ? lip(j, i, side) : null;
      if (own === null && zone) paint(f, q, m, n, side, skin, zone);
      else f.tri(...q.map((p) => mir(p, side)), own ?? skin(m), n);
    }
  }
}
