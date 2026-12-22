import * as THREE from 'three';
import { loft, mix } from './creatureKit.js';
import { curve, finish, hash3 } from './creatureHerpKit.js';
import { Faces, V, onSurf } from './creatureZone.js';
import { tagFin } from './finTag.js';

/**
 * 皮膚の凹凸を立体で作る部品（第44弾：マツカサウオ・チョウチンアンコウ・フウセンウオ）。
 * うろこ・骨板・こぶ・棘を線や点の模様で描かず、面から起こして陰影で見せる。
 * 体は全長1、+X が頭。s は吻の先からの距離（x = 0.5 - s）、deg は背の正中 0°〜腹の正中 180°。
 */
const D = Math.PI / 180;
export const X = (s) => 0.5 - s;
const fold = (v, p) => Math.sign(v) * Math.abs(v) ** p;

/** 背・腹・半幅の表から体の面を作る。{ S(x, deg, side), front(y, z) 正面から見た位置の面, back(s), belly(s) } */
export function shell({ top, bot, wid, p = 1, bend = null }) {
  const [T, B, W] = [curve(top), curve(bot), curve(wid)];
  const S = (x, deg, side = 1) => {
    const s = 0.5 - x;
    const [h, m] = [(T(s) - B(s)) / 2, (T(s) + B(s)) / 2];
    const q = V(x, m + h * fold(Math.cos(deg * D), p), side * W(s) * fold(Math.max(0, Math.sin(deg * D)), p));
    return bend ? bend(q, s, deg) : q;
  };
  const inside = (s, y, z) => {
    const [h, m] = [(T(s) - B(s)) / 2, (T(s) + B(s)) / 2];
    return Math.abs((y - m) / h) ** (2 / p) + Math.abs(z / W(s)) ** (2 / p) <= 1;
  };
  /** 正面から見た位置 (y, z) の面の点と、前向きの法線 */
  const front = (y, z, lift = 0) => {
    const depth = (u, v) => {
      let [a, b] = [0, 0.32];
      for (let i = 0; i < 20; i++) { const c = (a + b) / 2; if (inside(c, u, v)) b = c; else a = c; }
      return V(X(b), u, v);
    };
    const e = 0.006;
    const n = depth(y + e, z).sub(depth(y - e, z)).cross(depth(y, z + e).sub(depth(y, z - e))).normalize();
    if (n.x < 0) n.negate();
    return { p: depth(y, z).addScaledVector(n, lift), n };
  };
  return { S, front, back: T, belly: B, half: W };
}

/** 面の向き n に立つ、2本の接線 */
export function frame(n, long = V(-1, 0, 0)) {
  const a = long.clone().addScaledVector(n, -long.dot(n)).normalize();
  return [a, n.clone().cross(a)];
}

/** 先のとがった棘（底は面に埋まるのでふさがない）。hex(i) は面ごとの色 */
export function spike(f, p, q, r, hex, n = 4) {
  const [a, b] = frame(q.clone().sub(p).normalize(), V(0.31, 0.2, 0.93));
  const ring = Array.from({ length: n }, (_, i) => p.clone().addScaledVector(a, Math.cos((i / n) * Math.PI * 2) * r).addScaledVector(b, Math.sin((i / n) * Math.PI * 2) * r));
  for (let i = 0; i < n; i++) {
    const [c, d] = [ring[i], ring[(i + 1) % n]];
    f.tri(c, d, q, hex(i), c.clone().add(d).multiplyScalar(0.5).sub(p));
  }
}

/** 骨板：ふちの低い丸い板から、中央の棘へ反り上がる。lean は棘の先のずれ */
export function boss(f, { p, n }, r, h, hex, { k = 6, lean = 0, seed = 0, neck = 0.36, rise = 0.32 } = {}) {
  const [a, b] = frame(n);
  const ring = (q, d) => Array.from({ length: k }, (_, i) => {
    const t = ((i + hash3(seed, i, 0.3) * 0.5) / k) * Math.PI * 2;
    const w = q * (0.84 + 0.32 * hash3(seed, i, 0.7));
    return p.clone().addScaledVector(a, Math.cos(t) * w).addScaledVector(b, Math.sin(t) * w).addScaledVector(n, d);
  });
  const [R0, R1] = [ring(r, -r * 0.12), ring(r * neck, h * rise)];
  const tip = p.clone().addScaledVector(n, h).addScaledVector(a, lean);
  for (let i = 0; i < k; i++) {
    const j = (i + 1) % k;
    const o = R0[i].clone().sub(p).addScaledVector(n, r);
    f.tri(R0[i], R0[j], R1[i], hex(0, i), o);
    f.tri(R1[i], R0[j], R1[j], hex(0, i), o);
    f.tri(R1[i], R1[j], tip, hex(1, i), o);
  }
}

/** 面の上を走る骨の隆起：両脇は面、まん中の稜線だけ h 高い */
export function ridge(f, S, pts, w, h, hex, side) {
  const P = pts.map(([s, d]) => onSurf(S, X(s), d, side, 0.0006));
  const E = P.map(({ p, n }, i) => {
    const t = P[Math.min(P.length - 1, i + 1)].p.clone().sub(P[Math.max(0, i - 1)].p).normalize();
    const b = t.cross(n).normalize().multiplyScalar(w / 2);
    const g = Math.min(1, 0.25 + Math.min(i, P.length - 1 - i));
    return [p.clone().add(b), p.clone().addScaledVector(n, h * g), p.clone().sub(b), n, b];
  });
  for (let i = 0; i < E.length - 1; i++) for (const k of [0, 1]) {
    const o = E[i][3].clone().addScaledVector(E[i][4], k ? -30 : 30);
    f.tri(E[i][k], E[i + 1][k], E[i][k + 1], hex(k), o);
    f.tri(E[i + 1][k], E[i + 1][k + 1], E[i][k + 1], hex(k), o);
  }
}

/**
 * 条のあるひれ（1枚の膜）。base・tips は点列、n は条の数。条の先は出て、あいだの膜は notch までへこむ。
 * hex(i, r)：i は半条ごと（偶数が条の側）、r は 0 付け根側・1 先側
 */
export function rayedFin(base, tips, n, hex, { notch = 0.93, bulge = null, fold: wave = 0 } = {}) {
  const f = new Faces();
  const along = (P, u) => { const k = u * (P.length - 1); const i = Math.min(P.length - 2, Math.floor(k)); return V(...P[i]).lerp(V(...P[i + 1]), k - i); };
  const A = Array.from({ length: n * 2 - 1 }, (_, i) => {
    const u = i / (n * 2 - 2);
    const a = along(base, u);
    const b = along(tips, u).sub(a).multiplyScalar(i % 2 ? notch : 1).add(a);
    return [a, a.clone().lerp(b, 0.55), b];
  });
  const m = A[n - 1];
  const nrm = A[A.length - 1][0].clone().sub(A[0][0]).cross(m[2].clone().sub(m[0])).normalize();
  A.forEach((r, i) => { r[1].addScaledVector(nrm, i % 2 ? -wave : wave); r[2].addScaledVector(nrm, (i % 2 ? -wave : wave) * 0.6); if (bulge) r[1].add(V(...bulge)); });
  for (let i = 0; i < A.length - 1; i++) for (let r = 0; r < 2; r++) {
    f.tri(A[i][r], A[i + 1][r], A[i][r + 1], hex(i, r), nrm);
    f.tri(A[i + 1][r], A[i + 1][r + 1], A[i][r + 1], hex(i, r), nrm);
  }
  return f.build(true);
}

/** 眼球：眼窩のふち → 虹彩（濃淡のある2段）→ 瞳。光の点はごく小さくする */
export function eyeball({ p, n }, r, { rim, ring: out = 1.42, iris, pupil = 0x07090b, open = 0.56, bulge = 1, m = 12 }) {
  const [a, b] = frame(n);
  const ring = (k, d) => Array.from({ length: m }, (_, i) => { const t = (i / m) * Math.PI * 2; return p.clone().addScaledVector(a, Math.cos(t) * r * k).addScaledVector(b, Math.sin(t) * r * k).addScaledVector(n, d * r * bulge).toArray(); });
  const body = loft([ring(out, -0.32), ring((out + 0.98) / 2 - 0.02, 0.12), ring(0.98, 0.06), ring((0.98 + open) / 2, 0.27), ring(open, 0.36), ring(open * 0.4, 0.42)],
    (j, i) => (j < 2 ? mix(rim, 0x000000, j * 0.4 + hash3(i, j, 1) * 0.15) : j < 4 ? mix(iris[0], iris[1], (j - 2) * 0.55 + hash3(i, j, 2) * 0.35) : pupil), { capStart: false });
  const f = new Faces();
  const g = p.clone().addScaledVector(n, r * 0.43 * bulge).add(V(r * 0.16, r * open * 0.42, 0));
  spike(f, g, g.clone().addScaledVector(n, r * 0.03), r * 0.075, () => 0xc9d2d6);
  return [body, f.build(true)];
}

/** 口：上下のくちびるの管と、あいだの暗い口の中。y(k)・gape(k) は横の位置 k（-1〜1）ごとの高さと開き */
export function jaws(front, { w, y, gape, r, up, lo, inner = 0x140b0b, ks = [-1, -0.88, -0.66, -0.36, 0, 0.36, 0.66, 0.88, 1], n = 5, lower = 0 }) {
  const tube = (sg, hex) => loft(ks.map((k) => {
    const e = Math.sqrt(Math.max(0, 1 - Math.abs(k) ** 3));
    const m = front(y(k) + (sg * gape(k)) / 2, k * w, sg < 0 ? lower * e : 0);
    const v = V(0, 1, 0).addScaledVector(m.n, -m.n.y).normalize();
    const R = r * (0.3 + 0.7 * e);
    return Array.from({ length: n }, (_, i) => { const t = ((i + 0.5) / n) * Math.PI * 2; return m.p.clone().addScaledVector(m.n, Math.cos(t) * R * 0.8).addScaledVector(v, Math.sin(t) * R + sg * R * 0.7).toArray(); });
  }), hex);
  const f = new Faces();
  const E = ks.map((k) => [1, -1].map((sg) => front(y(k) + (sg * gape(k)) / 2, k * w, 0.0035)));
  for (let i = 0; i < E.length - 1; i++) {
    f.tri(E[i][0].p, E[i + 1][0].p, E[i][1].p, inner, E[i][0].n);
    f.tri(E[i + 1][0].p, E[i + 1][1].p, E[i][1].p, inner, E[i][0].n);
  }
  return [tube(1, up), tube(-1, lo), f.build(true)];
}

/** 部品をまとめる：面を外向きにそろえ、ひれに部位の印を付ける。fins は [部品, 部位, 付け根の点列] */
export function assemble(parts, fins) {
  const all = [...parts, ...fins.map(([g]) => g)];
  finish(all);
  fins.forEach(([g, kind, base]) => tagFin(g, kind, base));
  all.forEach((g) => { g.userData.photo = true; });
  return all;
}
/** 正中のひれの付け根：[s, 面からの高さ] の列を点列にする。at は背（back）か腹（belly）の高さ */
export const along = (at, pts) => pts.map(([s, h]) => [X(s), at(Math.min(s, 0.82)) + h, 0]);
export { D };
