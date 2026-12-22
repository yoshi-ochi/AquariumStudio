import * as THREE from 'three';
import { rod, spine, body, wound, lump, at as place } from './creatureKit.js';
import { LIMB, tagLimb } from './creaturePose.js';

/**
 * 両生類・爬虫類（参照なし型）で共有する部品。写真をなぞらず、記載の数値から決めた「体の表」を面に張る。
 *   体の表（profile）：[x, cy, top, bot, w, p] の行を前後に並べる。
 *     x 前後の位置（+X が頭）、cy いちばん幅の広い高さ、top・bot そこから背・腹まで、w 左右の半幅、
 *     p 断面の角の丸み（1 で楕円、小さいほど箱形、大きいほどひし形）
 *   行のあいだは、行き過ぎない3次の補間（単調な区間では山や谷を作らない）でつなぐ。
 */
const D = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const spow = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);

/** 位置から決まる乱数（0〜1。左右で同じ値）。模様のふちをふぞろいにする */
export const hash3 = (x, y, z) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + Math.abs(z) * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

/** 点列 [[x, y], …] を通る、行き過ぎない3次の補間（Fritsch–Carlson） */
export function curve(keys) {
  const n = keys.length;
  const X = keys.map((k) => k[0]);
  const Y = keys.map((k) => k[1]);
  const h = [];
  const d = [];
  for (let i = 0; i < n - 1; i++) {
    h[i] = X[i + 1] - X[i];
    d[i] = (Y[i + 1] - Y[i]) / h[i];
  }
  const m = X.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const [a, b] = [m[i] / d[i], m[i + 1] / d[i]];
    const s = a * a + b * b;
    if (s > 9) { m[i] = (3 / Math.sqrt(s)) * a * d[i]; m[i + 1] = (3 / Math.sqrt(s)) * b * d[i]; }
  }
  return (x) => {
    const xc = Math.min(X[n - 1], Math.max(X[0], x));
    let i = 0;
    while (i < n - 2 && xc > X[i + 1]) i++;
    const t = (xc - X[i]) / h[i];
    const [t2, t3] = [t * t, t * t * t];
    return (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * Y[i + 1] + (t3 - t2) * h[i] * m[i + 1];
  };
}

/** 体の表 → P(x) = { cy, top, bot, w, p } */
export function profile(rows) {
  const col = (k, def) => curve(rows.map((r) => [r[0], r[k] ?? def]));
  const [cy, top, bot, w, p] = [col(1), col(2), col(3), col(4), col(5, 1)];
  return (x) => ({ cy: cy(x), top: Math.max(0.0004, top(x)), bot: Math.max(0.0004, bot(x)), w: Math.max(0.0004, w(x)), p: p(x) });
}

/**
 * 体の表を面に張る。xs：輪切りの位置（尾 → 頭）、half：輪の点の角度（背の中央 0° → 腹の中央 180°）。
 * 色は三角形ごとに重心から決める：colorAt({ x, y, z, deg, h }) → hex（deg は背 0°〜腹 180°、h は乱数）。
 * 四角の割り方を市松に入れ替えるので、模様のふちが格子の目に沿わない。
 * 返り値：{ geo, at(x, deg, side, lift) → { p, n }（面の上の点と外向きの法線。side は左右 ±1） }
 */
export function hull(P, xs, half, colorAt, { shape = null } = {}) {
  const degs = [...half, ...half.slice(1, -1).reverse().map((d) => -d)];
  const point = (x, deg) => {
    const s = P(x);
    const a = deg * D;
    const c = spow(Math.cos(a), s.p);
    const q = [x, s.cy + (c > 0 ? s.top : s.bot) * c, s.w * spow(Math.sin(a), s.p)];
    return shape ? shape(q, x, deg) : q;
  };
  const rings = xs.map((x) => degs.map((d) => point(x, d)));
  const pos = [];
  const col = [];
  const C = new THREE.Color();
  const tri = (a, b, c) => {
    const [x, y, z] = [0, 1, 2].map((k) => (a[k] + b[k] + c[k]) / 3);
    const s = P(x);
    const deg = Math.atan2(Math.abs(z) / s.w, (y - s.cy) / (y > s.cy ? s.top : s.bot)) / D;
    pos.push(...a, ...b, ...c);
    C.set(colorAt({ x, y, z, deg, h: hash3(x, y, z) }));
    for (let k = 0; k < 3; k++) col.push(C.r, C.g, C.b);
  };
  const n = degs.length;
  const mid = (ring) => ring.reduce((m, p) => [m[0] + p[0] / n, m[1] + p[1] / n, m[2] + p[2] / n], [0, 0, 0]);
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [rings[j][i], rings[j + 1][i], rings[j][(i + 1) % n], rings[j + 1][(i + 1) % n]];
    if ((i + j) % 2) tri(a, b, c), tri(c, b, d);
    else tri(a, b, d), tri(a, d, c);
  }
  const last = rings[rings.length - 1];
  for (let i = 0; i < n; i++) {
    tri(mid(rings[0]), rings[0][i], rings[0][(i + 1) % n]);
    tri(mid(last), last[(i + 1) % n], last[i]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const at = (x, deg, side = 1, lift = 0) => {
    const p = V(...point(x, deg * side));
    const du = V(...point(x + 0.004, deg * side)).sub(V(...point(x - 0.004, deg * side)));
    const da = V(...point(x, (deg + 2) * side)).sub(V(...point(x, (deg - 2) * side)));
    const nrm = new THREE.Vector3().crossVectors(du, da).normalize();
    const s = P(x);
    if (nrm.dot(p.clone().sub(V(x, s.cy + (s.top - s.bot) / 2, 0))) < 0) nrm.negate();
    return { p: p.addScaledVector(nrm, lift), n: nrm };
  };
  return { geo, at };
}

/**
 * 脚：付け根 → ひじ・ひざ → 手首・足首の管と、足首から扇に広がる指。
 * pts 通る点、radii 太さ、hexFn(j, i) 管の色。指：n 本、len 長さ、spread 開き（度）、dir 向き [x, z]、r 太さ、hex 色、
 * claw 爪の色（無ければ付けない）、web 水かきの色（無ければ付けない）、seg 管の輪の点数、pad 指先の吸盤の半径（0 は付けない）、
 * gait 歩くときに動かす脚の印を付けるか
 */
export function leg(solid, pts, radii, hexFn, { n, len, spread, dir, r, hex, claw = null, clawed = () => true, web = null, seg = 6, steps = 6, toeSeg = 4, pad = 0, gait = true }) {
  const parts = [body(spine(pts, radii, steps), hexFn, seg)];
  const foot = V(...pts[pts.length - 1]);
  const d0 = V(dir[0], 0, dir[1]).normalize();
  const tips = [];
  for (let i = 0; i < n; i++) {
    const f = n > 1 ? i / (n - 1) - 0.5 : 0;
    const d = d0.clone().applyAxisAngle(V(0, 1, 0), f * spread * D);
    const tip = foot.clone().addScaledVector(d, len * (1 - Math.abs(f) * 0.5)).setY(r * 0.8);
    tips.push(tip);
    parts.push(rod(solid, r, r * 0.55, foot.toArray(), tip.toArray(), hex, toeSeg));
    if (pad) parts.push(lump(solid, pad, hex, place(tip.x, Math.max(tip.y, pad * 0.55), tip.z, 0, 0, 0, 1, 0.55, 1)));
    if (claw && clawed(i)) parts.push(rod(solid, r * 0.6, r * 0.1, tip.toArray(), tip.clone().addScaledVector(d, len * 0.32).setY(0.001).toArray(), claw, 3));
  }
  if (web) { // 水かき：となり合う指のあいだの薄い膜（上の面と下の面）
    const pos = [];
    for (let i = 0; i < n - 1; i++) {
      const [a, b, c] = [foot, foot.clone().lerp(tips[i], 0.82), foot.clone().lerp(tips[i + 1], 0.82)].map((p) => p.clone().setY(r * 0.9));
      const up = b.clone().sub(a).cross(c.clone().sub(a)).y > 0 ? [a, b, c] : [a, c, b];
      for (const p of up) pos.push(p.x, p.y, p.z);
      for (const p of [up[0], up[2], up[1]]) pos.push(p.x, p.y - r * 0.5, p.z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const C = new THREE.Color(web);
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, () => [C.r, C.g, C.b]).flat(), 3));
    g.userData.wound = true;
    parts.push(g);
  }
  return gait ? gaitLeg(parts, pts[0], pts[pts.length - 1]) : parts;
}

/**
 * 歩くときに動かす脚の印を付ける（動きは lifeHerp.js、形の変え方は creatureBuilder.js）。root 付け根、foot 足首。
 * 左前と右後ろ、右前と左後ろを同じ組にする（四つ足の両生類・爬虫類の歩き方）
 */
export function gaitLeg(parts, root, foot) {
  const [r, f] = [V(...root), V(...foot)];
  const kind = root[0] > 0.1 === foot[2] > 0 ? LIMB.LEG : LIMB.LEG_R;
  finish(parts);
  for (const g of parts) tagLimb(g, kind, (p) => Math.min(1, p.distanceTo(r) / r.distanceTo(f)));
  return parts;
}

/**
 * 面に立つ四角すいをまとめた1つの部品（鱗板・うろこ・歯）。底は張らない。
 * list：{ p 位置, n 立つ向き, long 前後の向き, len 前後の半分, w 左右の半分, h 高さ, hex, lean 先を前後へずらす量（len 比） }
 */
export function spikes(list) {
  const pos = [];
  const col = [];
  const C = new THREE.Color();
  for (const { p, n, long = V(1, 0, 0), len, w, h, hex, lean = 0 } of list) {
    const N = n.clone().normalize();
    const X = long.clone().addScaledVector(N, -long.dot(N)).normalize();
    const Z = new THREE.Vector3().crossVectors(X, N);
    const base = [[len, 0], [0, w], [-len, 0], [0, -w]].map(([a, b]) => p.clone().addScaledVector(X, a).addScaledVector(Z, b));
    const apex = p.clone().addScaledVector(N, h).addScaledVector(X, lean * len);
    C.set(hex);
    for (let k = 0; k < 4; k++) {
      const [a, b] = [base[k], base[(k + 1) % 4]];
      const out = a.clone().add(b).add(apex).divideScalar(3).sub(p).addScaledVector(N, -h * 0.3);
      const tri = b.clone().sub(a).cross(apex.clone().sub(a)).dot(out) > 0 ? [a, b, apex] : [b, a, apex];
      for (const q of tri) { pos.push(q.x, q.y, q.z); col.push(C.r, C.g, C.b); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.userData.wound = true; // 面は外向きにそろえてある
  return g;
}

/** 閉じた部品の面を外向きにそろえる（spikes・水かきは作るときにそろえてあるので触らない） */
export function finish(parts) {
  wound(parts.filter((g) => !g.userData.wound));
  return parts;
}
