import * as THREE from 'three';
import { curve, hash3 } from '../creatureHerpKit.js';
import { Faces, V, onSurf } from '../creatureZone.js';
import { frame } from '../creatureReliefKit.js';
import { mix, smooth } from '../creatureKit.js';

/**
 * 第93弾（話題の生き物A）の部品。参照なし型。数値と出典は docs/model/batches/93.md。
 * 体は「背・腹・幅の表」と、だ円や太い棒（鼻・頬・額）をなめらかに溶け合わせた1つの塊（mold）。体軸から放射状に光線を飛ばして外の面を拾い、1枚の皮を張る。
 * 全長1、+X が頭、s は吻の先からの距離（x = 0.5 - s）、角度は背の正中 0°〜腹の正中 180°。形は左右対称（z は絶対値で見る）。
 */
const D = Math.PI / 180;
export const X = (s) => 0.5 - s;
export { V, mix, smooth, curve, hash3 };

// ---- 塊の式：点 (x, y, |z|) → 面からの距離（内側が負） ----
/** だ円体。c 中心 [x, y, z]、r 半径 [x, y, z]、tilt は頭を上げる向きの傾き（ラジアン） */
export const ell = ([cx, cy, cz], [rx, ry, rz], tilt = 0) => {
  const [co, si] = [Math.cos(tilt), Math.sin(tilt)];
  return (x, y, z) => {
    const [dx, dy, c] = [x - cx, y - cy, z - cz];
    const [a, b] = [dx * co + dy * si, dy * co - dx * si];
    const k0 = Math.hypot(a / rx, b / ry, c / rz);
    return k0 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / Math.hypot(a / rx ** 2, b / ry ** 2, c / rz ** 2);
  };
};
/** 太さの変わる棒（a の半径 ra → b の半径 rb） */
export const cone = (a, b, ra, rb) => {
  const d = b.map((v, i) => v - a[i]);
  const L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  return (x, y, z) => {
    const p = [x - a[0], y - a[1], z - a[2]];
    const h = Math.min(1, Math.max(0, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / L));
    return Math.hypot(p[0] - d[0] * h, p[1] - d[1] * h, p[2] - d[2] * h) - ra - (rb - ra) * h;
  };
};
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };

/**
 * 塊の体。rows：[s, 背の高さ, 腹の高さ, 幅の半分, 角の丸み（1 だ円、小さいほど箱形）]。add：[式, 溶け合う幅]、cut：[式, 幅]（くぼみ）。
 * sh：頭の長さ（ここより前は、sh の体軸の点から前へ放射状に面を拾う）、bump(x, y, z) は面のでこぼこ
 */
export function mold({ rows, add = [], cut = [], sh = 0.12, bump = null, fine = 1.25 }) {
  const [T, B, W, P] = [1, 2, 3, 4].map((k) => curve(rows.map((r) => [r[0], r[k] ?? 1])));
  const end = rows[rows.length - 1][0];
  const start = rows[0][0];
  const base = (x, y, z) => {
    const s0 = 0.5 - x;
    const s = Math.min(end, Math.max(start, s0));
    const [t, b, w, p] = [T(s), B(s), W(s), P(s)];
    const h = (t - b) / 2;
    const e = 2 / p;
    const q = (Math.abs((y - (t + b) / 2) / h) ** e + Math.abs(z / w) ** e) ** (1 / e);
    const d = (q - 1) * Math.min(h, w);
    return s0 === s ? d : Math.max(d, Math.abs(s0 - s));
  };
  const field = (x, y, zz) => {
    const z = Math.abs(zz);
    let d = base(x, y, z);
    for (const [f, k] of add) d = smin(d, f(x, y, z), k);
    for (const [f, k] of cut) d = -smin(-d, f(x, y, z), k);
    return bump ? d - bump(x, y, z) : d;
  };
  const normal = (p, e = 0.004) => V(field(p.x + e, p.y, p.z) - field(p.x - e, p.y, p.z), field(p.x, p.y + e, p.z) - field(p.x, p.y - e, p.z), field(p.x, p.y, p.z + e) - field(p.x, p.y, p.z - e)).normalize();
  /** o から d の向きへ伸ばした線の、いちばん外側の面の点 */
  const cast = (o, d, far = 0.5) => {
    const N = 64;
    let hi = far;
    let lo = 0;
    for (let i = N - 1; i >= 0; i--) {
      const r = (far * i) / N;
      if (field(o.x + d.x * r, o.y + d.y * r, o.z + d.z * r) < 0) { lo = r; break; }
      hi = r;
    }
    for (let i = 0; i < 14; i++) {
      const r = (lo + hi) / 2;
      if (field(o.x + d.x * r, o.y + d.y * r, o.z + d.z * r) < 0) lo = r; else hi = r;
    }
    return o.clone().addScaledVector(d, lo);
  };
  const axis = (s) => V(X(Math.max(s, sh)), (T(Math.max(s, sh)) + B(Math.max(s, sh))) / 2, 0);
  const S = (x, deg, side = 1) => {
    const s = Math.min(end, Math.max(0, 0.5 - x));
    const k = Math.max(s, sh);
    const phi = s < sh ? 90 * D * (s / sh) ** (1 / fine) : 90 * D;
    const [h, w] = [(T(k) - B(k)) / 2, W(k)];
    const r = V(0, Math.cos(deg * D) * h, side * Math.sin(deg * D) * w).normalize();
    return cast(axis(s), V(Math.cos(phi), r.y * Math.sin(phi), r.z * Math.sin(phi)).normalize());
  };
  const probe = (o, d) => (lift = 0) => { const p = cast(o, d, 1.2); const n = normal(p); return { p: p.addScaledVector(n, lift), n }; };
  return {
    S, field, normal, end, top: T, bot: B, half: W,
    /** 正面・横・下・上から見た位置の、面の点と法線 */
    front: (y, z, lift = 0) => probe(V(-0.4, y, z), V(1, 0, 0))(lift),
    side: (s, y, side = 1, lift = 0) => probe(V(X(s), y, 0), V(0, 0, side))(lift),
    under: (s, z, lift = 0) => probe(V(X(s), axis(s).y, z), V(0, -1, 0))(lift),
    over: (s, z, lift = 0) => probe(V(X(s), axis(s).y, z), V(0, 1, 0))(lift),
    /** 対のひれの付け根：面の点 [s, 角度] を、体の中へ sink だけ沈めた点 [x, y, z] */
    root: (list, side, sink = 0.006) => list.map(([s, deg]) => { const p = S(X(s), deg, side); return p.addScaledVector(normal(p), -sink).toArray(); }),
    axis,
  };
}

/**
 * 皮を張る。ss：輪の s の列、degs：背 0°〜腹 180° の角度の列、hex(点, { s, deg, h }) → 色。shift(s, deg) は輪の前後のずれ（帯を山形にする）
 * 面の向きは全体の多数決で外側へそろえる（折れ込んだ所でも、となりどうしが食い違わない）
 */
export function skin(M, ss, degs, hex, shift = () => 0) {
  const f = new Faces();
  for (const side of [1, -1]) {
    const P = ss.map((s) => degs.map((d) => M.S(X(s + shift(s, d)), d, side)));
    const T = [];
    let sum = 0;
    const put = (a, b, c, s, deg) => {
      const m = a.clone().add(b).add(c).divideScalar(3);
      sum += Math.sign(b.clone().sub(a).cross(c.clone().sub(a)).dot(M.normal(m)));
      T.push([a, b, c, hex(m, { s, deg, h: hash3(m.x, m.y, m.z) })]);
    };
    for (let j = 0; j < ss.length - 1; j++) for (let i = 0; i < degs.length - 1; i++) {
      const [a, b, c, d] = [P[j][i], P[j + 1][i], P[j][i + 1], P[j + 1][i + 1]];
      const [s, deg] = [(ss[j] + ss[j + 1]) / 2, (degs[i] + degs[i + 1]) / 2];
      if ((i + j) % 2) put(a, b, c, s, deg), put(c, b, d, s, deg);
      else put(a, b, d, s, deg), put(a, d, c, s, deg);
    }
    for (const [a, b, c, h] of T) sum < 0 ? f.tri(a, c, b, h) : f.tri(a, b, c, h);
    const last = P[P.length - 1];
    const mid = last[0].clone().add(last[last.length - 1]).multiplyScalar(0.5);
    for (let i = 0; i < last.length - 1; i++) f.tri(mid, last[i], last[i + 1], hex(mid, { s: M.end, deg: degs[i], h: 0.5 }), V(-1, 0, 0));
  }
  return f.build(true);
}
/** 0〜180 を n 等分した角度 */
export const degrees = (n) => Array.from({ length: n + 1 }, (_, i) => (180 * i) / n);
/** 輪の位置：頭ほど細かく n 本（a → b） */
export const slices = (n, b, k = 1.3, a = 0) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * (i / n) ** k);

/** 低い丸いこぶ（いぼ・肌のつぶ）。list：[{ p, n }, 半径, 高さ, 色, 上の色] */
export function warts(list, k = 5) {
  const f = new Faces();
  for (const [{ p, n }, r, h, hex, top = hex] of list) {
    const [a, b] = frame(n);
    const ring = (q, l, o = 0) => Array.from({ length: k }, (_, i) => { const t = ((i + o) / k) * Math.PI * 2; return p.clone().addScaledVector(a, Math.cos(t) * q).addScaledVector(b, Math.sin(t) * q).addScaledVector(n, l); });
    const [R, Q] = [ring(r, -h * 0.35), ring(r * 0.58, h * 0.8)];
    const tip = p.clone().addScaledVector(n, h);
    for (let i = 0; i < k; i++) {
      const j = (i + 1) % k;
      const out = R[i].clone().add(R[j]).multiplyScalar(0.5).sub(p).addScaledVector(n, r * 0.6);
      f.tri(R[i], R[j], Q[i], hex, out);
      f.tri(Q[i], R[j], Q[j], hex, out);
      f.tri(tip, Q[i], Q[j], top, n);
    }
  }
  return f.build(true);
}

/** 目玉のない平たい斑（鼻の穴など）。向き n の円。long 横の伸び */
export function disc({ p, n }, r, hex, { long = 1, k = 8, dir = V(0, 0, 1) } = {}) {
  const f = new Faces();
  const [a, b] = frame(n, dir);
  const ring = Array.from({ length: k }, (_, i) => { const t = (i / k) * Math.PI * 2; return p.clone().addScaledVector(a, Math.cos(t) * r * long).addScaledVector(b, Math.sin(t) * r); });
  for (let i = 0; i < k; i++) f.tri(p, ring[i], ring[(i + 1) % k], hex, n);
  return f.build(true);
}

/**
 * 瓦のように重なるうろこ。横 n 列 × 片側 rows 段を互い違いに置き、後ろの縁を lift だけ浮かせる（1枚は前後2枚の三角）。
 * s0〜s1 の範囲、d0〜d1 の角度、hex(s, deg, h, k)：k は 0 前半・1 後ろの縁
 */
export function shingles(M, { s0, s1, n, rows, d0 = 4, d1 = 176, lift = 0.0035, over = 1.25, hex, fit = () => 1 }) {
  const f = new Faces();
  const [ds, dd] = [(s1 - s0) / n, (d1 - d0) / rows];
  for (const side of [1, -1]) for (let j = 0; j < n; j++) for (let i = 0; i < rows; i++) {
    const s = s0 + ds * (j + (i % 2 ? 0.5 : 0));
    const deg = d0 + dd * (i + 0.5);
    const k = fit(s, deg); // 1 より小さいと、すき間から下の皮が網目に見える
    const at = (u, d, l) => onSurf(M.S, X(Math.min(M.end - 0.002, u)), Math.min(178, Math.max(2, d)), side, l);
    const [a, u, b, l] = [at(s + ds * 0.5 * over * (1 - k), deg, 0.0004 + (1 - k) * lift), at(s + ds * 0.5 * over, deg - dd * 0.56 * k, lift * 0.7), at(s + ds * 0.5 * over * (1 + k), deg, lift), at(s + ds * 0.5 * over, deg + dd * 0.56 * k, lift * 0.7)];
    const h = hash3(s, deg, 1);
    f.tri(a.p, u.p, l.p, hex(s, deg, h, 0), a.n);
    f.tri(u.p, b.p, l.p, hex(s, deg, h, 1), b.n);
  }
  return f.build(true);
}

/** 閉じた葉の形の、厚みのあるひれ（肉質の柄と、うすい縁）。root → tip、width 幅の向き、secs：[割合, 前の幅, 後ろの幅, 厚み]、hex(j, i) */
export function lobe(root, tip, width, secs, hex, bow = V(0, 0, 0)) {
  const d = tip.clone().sub(root);
  const w = width.clone().addScaledVector(d, -width.dot(d) / d.lengthSq()).normalize();
  const n = d.clone().cross(w).normalize();
  const f = new Faces();
  const rings = secs.map(([k, a, b, t]) => {
    const o = root.clone().addScaledVector(d, k).addScaledVector(bow, Math.sin(k * Math.PI));
    const pt = (u, v) => o.clone().addScaledVector(w, u).addScaledVector(n, v);
    return [pt(a, 0), pt(a * 0.5, t), pt(-b * 0.5, t), pt(-b, 0), pt(-b * 0.5, -t), pt(a * 0.5, -t)];
  });
  for (let j = 0; j < rings.length - 1; j++) {
    const c = (R) => R[0].clone().add(R[3]).multiplyScalar(0.5);
    const mid = c(rings[j]).add(c(rings[j + 1])).multiplyScalar(0.5);
    for (let i = 0; i < 6; i++) {
      const [p, q, r, u] = [rings[j][i], rings[j + 1][i], rings[j][(i + 1) % 6], rings[j + 1][(i + 1) % 6]];
      const out = p.clone().add(r).multiplyScalar(0.5).sub(mid);
      const flat = n.clone().multiplyScalar(i < 3 ? 1 : -1).addScaledVector(out, 0.2);
      f.tri(p, q, r, hex(j, i), flat);
      f.tri(r, q, u, hex(j, i), flat);
    }
  }
  return f.build(true);
}
