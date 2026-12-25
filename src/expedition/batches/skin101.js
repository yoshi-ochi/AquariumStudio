import * as THREE from 'three';
import { loft } from '../creatureKit.js';
import { V, curve, hash3 } from './herp74.js';

/**
 * 第101弾（カエル20種）の皮ふ：三角形の列に模様を描く部品。
 * 面の色を面ごとに決めると、模様のふちが格子の目になる。ここでは模様を「正なら中」の関数（field）で表し、
 * 値が 0 になる線で三角形を切り分けるので、どんな形の斑・帯・網目もふちがくっきり出て、貼り付けた面のように浮かない。
 * 頂点は { p 位置, u 前後（体は背骨の s、あしは付け根からの番号）, v まわり（体は背 0°〜腹 180°、あしは 0 上〜0.5 下〜1） }、三角形は { v: [3点], hex, h 乱数 }
 */
const lerpV = (a, b, k) => ({ p: a.p.clone().lerp(b.p, k), u: a.u + (b.u - a.u) * k, v: a.v + (b.v - a.v) * k, q: a.q });

/** field(頂点) > 0 の側を hex(もとの色, 乱数, 重心の頂点) で塗る。境の線で三角形を分ける */
export function layer(tris, field, hex) {
  const out = [];
  for (const t of tris) {
    const f = t.v.map(field);
    const inside = f.map((x) => x > 0);
    const n = inside.filter(Boolean).length;
    const thin = ([a, b, c]) => a === b || b === c || a === c;
    const paint = (v) => !thin(v) && out.push({ v, h: t.h, hex: typeof hex === 'function' ? hex(t.hex, t.h, v[0]) : hex });
    if (n === 0) { out.push(t); continue; }
    if (n === 3) { paint(t.v); continue; }
    const i = inside.findIndex((x) => x === (n === 1)); // ひとつだけ違う側の頂点
    const [a, b, c] = [t.v[i], t.v[(i + 1) % 3], t.v[(i + 2) % 3]];
    const [fa, fb, fc] = [f[i], f[(i + 1) % 3], f[(i + 2) % 3]];
    // 境が辺の端に近いときは、端の点に寄せて細かい三角形を増やさない（辺ごとに決まるので、となりの面とすき間ができない）
    const cut = (p, q, x, y) => { const k = x / (x - y); return k < 0.16 ? p : k > 0.84 ? q : lerpV(p, q, k); };
    const [ab, ac] = [cut(a, b, fa, fb), cut(a, c, fa, fc)];
    const [one, two] = [[[a, ab, ac]], ab === a ? [[a, b, ac], [b, c, ac]] : [[ab, b, c], [ab, c, ac]]];
    const keep = (v) => !thin(v) && out.push({ v, h: t.h, hex: t.hex });
    one.forEach(n === 1 ? paint : keep);
    two.forEach(n === 1 ? keep : paint);
  }
  return out;
}

/** 模様の層 [[field, hex], …] を順に描き、部品にする */
export function skinned(tris, layers = []) {
  const T = layers.reduce((l, [f, hex]) => layer(l, f, hex), tris);
  const pos = [];
  const col = [];
  const C = new THREE.Color();
  for (const { v, hex } of T) {
    C.set(hex);
    for (const { p } of v) { pos.push(p.x, p.y, p.z); col.push(C.r, C.g, C.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.userData.wound = true;
  return g;
}

/**
 * 同じ回り方で並べた三角形 [[a, b, c, 内側の点], …] を、外向きにそろえて色を付ける。
 * 面ごとに向きを決めると、口のくぼみや折れ返る所で隣と表裏が食い違うので、まとまりごとの多数決にする
 */
function wind(list, base) {
  let vote = 0;
  const T = list.map(([a, b, c, mid]) => {
    const m = a.p.clone().add(b.p).add(c.p).divideScalar(3);
    const n = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    vote += Math.sign(n.dot(m.clone().sub(mid)));
    return { v: [a, b, c], m, area: n.lengthSq() };
  }).filter((t) => t.area > 1e-14);
  return T.map(({ v: [a, b, c], m }) => {
    const h = hash3(m.x, m.y, m.z);
    return { v: vote < 0 ? [a, c, b] : [a, b, c], h, hex: base((a.u + b.u + c.u) / 3, (a.v + b.v + c.v) / 3, h) };
  });
}

/** 体の面 S(s, 角度, 側) を三角形の列にする。base(s, deg, h) は地の色 */
export function bodyTris(S, us, degs, base) {
  const out = [];
  const mids = us.map((u) => S(u, 0, 1).add(S(u, 180, 1)).multiplyScalar(0.5));
  for (const q of [1, -1]) {
    const P = us.map((u) => degs.map((v) => ({ p: S(u, v, q), u, v, q })));
    const skin = [];
    for (let j = 0; j < us.length - 1; j++) {
      const mid = mids[j].clone().add(mids[j + 1]).multiplyScalar(0.5);
      for (let i = 0; i < degs.length - 1; i++) {
        const [a, b, c, d] = [P[j][i], P[j + 1][i], P[j][i + 1], P[j + 1][i + 1]];
        if ((i + j) % 2) skin.push([a, b, c, mid], [c, b, d, mid]);
        else skin.push([a, b, d, mid], [a, d, c, mid]);
      }
    }
    out.push(...wind(skin, base));
    for (const [j, k] of [[0, 1], [us.length - 1, us.length - 2]]) { // 両端のふた
      const c = { p: mids[j], u: us[j], v: 90, q };
      out.push(...wind(degs.slice(1).map((_, i) => [c, P[j][i], P[j][i + 1], mids[k]]), base));
    }
  }
  return out;
}

/** 折れ返るあしの皮（1本の管）。断面の向きは手前から順に受け渡す（herp74.js の limbTube と同じ考え）。base(t, a, h) は地の色 */
export function limbTris(pts, radii, base, { steps = 14, seg = 8, q = 1 } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), false, 'centripetal');
  const n = pts.length - 1;
  const R = [0, 1].map((k) => curve(radii.map((r, i) => [i, Array.isArray(r) ? r[k] : r])));
  const P = Array.from({ length: steps }, (_, i) => c.getPoint(i / (steps - 1)));
  const T = P.map((_, i) => P[Math.min(steps - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize());
  let up = V(0, 1, 0).addScaledVector(T[0], -T[0].y).normalize();
  const rings = P.map((p, i) => {
    if (i) up = up.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(T[i - 1], T[i])).addScaledVector(T[i], -up.dot(T[i])).normalize();
    const b = T[i].clone().cross(up).multiplyScalar(q);
    const u = (i / (steps - 1)) * n;
    return Array.from({ length: seg + 1 }, (_, k) => {
      const a = (k / seg) * Math.PI * 2;
      return { p: p.clone().addScaledVector(up, Math.cos(a) * R[0](u)).addScaledVector(b, Math.sin(a) * R[1](u)), u, v: k / seg, q };
    });
  });
  const skin = [];
  for (let j = 0; j < steps - 1; j++) {
    const mid = P[j].clone().add(P[j + 1]).multiplyScalar(0.5);
    for (let k = 0; k < seg; k++) {
      const [a, b, d, e] = [rings[j][k], rings[j + 1][k], rings[j][k + 1], rings[j + 1][k + 1]];
      skin.push([a, b, e, mid], [a, e, d, mid]);
    }
  }
  const e = rings[steps - 1];
  const tip = { ...e[0], p: P[steps - 1].clone() };
  return [...wind(skin, base), ...wind(e.slice(1).map((_, k) => [tip, e[k], e[k + 1], P[steps - 2]]), base)];
}

/** 点列の細い管（指・角・突起）。R は点ごとの半径（[上下, 左右] か数値）、hex(j) は節ごとの色 */
export function rodOn(P, R, hex, seg = 5, up = V(0, 1, 0)) {
  const T = P.map((_, i) => P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize());
  const rings = P.map((p, i) => {
    const n = up.clone().addScaledVector(T[i], -up.dot(T[i])).normalize();
    const b = T[i].clone().cross(n);
    const [ra, rb] = Array.isArray(R[i]) ? R[i] : [R[i], R[i]];
    return Array.from({ length: seg }, (_, k) => {
      const a = ((k + 0.5) / seg) * Math.PI * 2;
      return p.clone().addScaledVector(n, Math.cos(a) * ra).addScaledVector(b, Math.sin(a) * rb).toArray();
    });
  });
  return loft(rings, typeof hex === 'function' ? hex : () => hex);
}

// ---- 模様の材料（位置から決まる乱数。何度作っても同じ） ----
const lat = (x, y, z, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 53.3) * 43758.5453; return v - Math.floor(v); };
/** なめらかな乱数の場（−1〜1）。f は細かさ（1 あたりの山の数） */
export function cloud(p, f, seed = 0) {
  const [x, y, z] = [p.x * f + 31.4, p.y * f + 17.2, p.z * f + 23.7];
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const s = (t) => t * t * (3 - 2 * t);
  const [a, b, c] = [s(x - i), s(y - j), s(z - k)];
  let v = 0;
  for (let n = 0; n < 8; n++) v += lat(i + (n & 1), j + ((n >> 1) & 1), k + (n >> 2), seed) * (n & 1 ? a : 1 - a) * (n & 2 ? b : 1 - b) * (n & 4 ? c : 1 - c);
  return v * 2 - 1;
}
/** 散らばった種の点までの距離（格子の幅を1とする）。r − cells(…) が丸い斑や、網目に囲まれた島になる */
export function cells(p, f, seed = 0, jitter = 0.8) {
  const [x, y, z] = [p.x * f + 31.4, p.y * f + 17.2, p.z * f + 23.7];
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  let best = 9;
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) {
    const [l, m, n] = [i + a, j + b, k + c];
    const o = (s) => 0.5 + (lat(l, m, n, seed + s) - 0.5) * jitter;
    best = Math.min(best, Math.hypot(l + o(1) - x, m + o(2) - y, n + o(3) - z));
  }
  return best;
}
/** 面の上の斑：中心 [u, v] と半径 [ru, rv] のだ円。seed でふちがゆらぐ */
export const blot = (u, v, ru, rv, { wob = 0.2, seed = 0, side = 0 } = {}) => (x) => {
  if (side && x.q !== side && x.v > 0) return -1;
  const [a, b] = [(x.u - u) / ru, (x.v - v) / rv];
  const t = Math.atan2(b, a);
  return 1 + wob * (Math.sin(t * 2 + seed) * 0.7 + Math.sin(t * 3 + seed * 2.3) * 0.5) - Math.hypot(a, b);
};
/** いくつかの field を1つに合わせる */
export const any = (list) => (x) => Math.max(...list.map((f) => f(x)));
