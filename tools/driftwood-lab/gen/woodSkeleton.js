import * as THREE from 'three';
import { noise3 } from '../noise.js';

/**
 * 流木の骨組みを「亀の歩き」で作る道具。種類ごとの形は woodSpecies.js がこれを組み合わせて作る。
 * 出力は枝の列 chains: [{ pts: [{ p, r }], capStart, tip }]（woodMesh.js が肉付けする）。単位はメートル。
 */

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const tmp = new THREE.Vector3();

/**
 * 1本の枝を伸ばす。
 *   p, dir：始点と向き / len：長さ / r0：根元の太さ / rEnd：先の太さ（根元比）
 *   wig：向きのゆらぎの強さ / wf：ゆらぎの細かさ（1m あたり）/ bend：1m あたりに足す曲げ（ベクトル。bendAt(t) で場所ごとの強さ）
 *   turn・turnAxis：turnAxis のまわりに 1m あたり turn ラジアン回す（一定の弧。bendAt(t) で場所ごとの強さ）
 *   up：上向き（負なら下向き）の癖 / coil：らせんの強さ（スパイダーウッドのねじれ）/ kink：急に折れ曲がる回数の目安
 *   tip：先の形（'broken' 折れ口 / 'taper' 削れて細る / 'sharp' とがる）/ capStart：根元を切り口でふさぐ
 *   floor：床（y=0）に沈まないよう持ち上げる / sink：後半で床に届いたら終える / land：先を床まで下ろす
 *   ell・wide：断面を板状にする（ell：つぶれの強さ 0〜0.8、wide：板の広い向き）。省くと種類の設定から選ぶ
 *   swell：false で付け根のふくらみを付けない（1本の幹を2本の枝でつなぐとき）
 */
export function limb(out, o) {
  const { len, r0, rEnd = 0.4, wig = 0.6, wf = 4, bend = null, bendAt = null, turn = 0, turnAxis = null, up = 0, coil = 0, kink = 0, tip = 'broken', capStart = false, floor = true, sink = false, land = false, ell, wide, swell } = o;
  const seed = (o.seed ?? 1) + (out.seedBase ?? 0); // out.seedBase：同じ種類の別の個体
  const n = THREE.MathUtils.clamp(Math.ceil(len / Math.max(r0 * 0.9, 0.012)), 6, 48), step = len / n;
  const p = o.p.clone(), d = o.dir.clone().normalize();
  const side = V().crossVectors(d, Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).normalize();
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, r = r0 * THREE.MathUtils.lerp(1, rEnd, Math.pow(t, 0.85));
    const hit = floor && p.y < r * 0.55;
    if (floor) p.y = Math.max(p.y, r * 0.55);
    pts.push({ p: p.clone(), r, d: d.clone(), t });
    if (i === n || (sink && hit && t > 0.5)) break; // sink：床に届いたらそこで砂に潜らせて終える（床で折れ曲がらない）
    const s = i * step * wf;
    tmp.set(noise3(s, 0.3, 0, seed), noise3(s, 5.1, 0, seed + 1), noise3(s, 9.7, 0, seed + 2)).multiplyScalar(wig * step * wf * 0.5);
    d.add(tmp);
    const h = Math.abs(Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1;
    if (kink && i > 1 && h < kink / n) d.applyAxisAngle(V(Math.sin(h * 99), Math.cos(h * 71), Math.sin(h * 53)).cross(d).normalize(), 0.45 + h * 4); // 節で折れ曲がる
    if (bend) d.addScaledVector(bend, step * (bendAt ? bendAt(t) : 1)); // bendAt(t)：まっすぐな所と曲がる所を分ける
    if (turn) d.applyAxisAngle(turnAxis, turn * step * (bendAt ? bendAt(t) : 1));
    if (up) d.y += up * step;
    if (coil) {
      side.applyAxisAngle(d, coil * step * 6);
      d.addScaledVector(side, coil * step * 3);
    }
    d.normalize();
    p.addScaledVector(d, step);
  }
  if (land) { // land：先を床まで下ろす（宙に浮いた先をなくす）
    const e = pts[pts.length - 1], drop = e.p.y - e.r * 0.55;
    for (const q of pts) q.p.y = Math.max(q.p.y - drop * THREE.MathUtils.smoothstep(q.t, 0.25, 1), q.r * 0.55);
  }
  out.push({ pts: pts.map(({ p, r }) => ({ p, r })), capStart, tip, ell, wide, swell });
  return pts;
}

/**
 * 2点 a→b を結ぶ枝（亀の歩きではなく、行き先が決まった弧）。穴のあいた橋や、幹から出て幹へ戻る筋に使う。
 *   lift：真ん中をずらす量（ベクトル）/ r0・rEnd：太さ / wig：ゆらぎ / tip に 'join' を渡すと先を相手に埋めて終える
 */
export function span(out, a, b, o) {
  const { lift = V(), r0, rEnd = 0.7, wig = 0.5, tip = 'join', capStart = false, ell, wide, swell } = o;
  const seed = (o.seed ?? 1) + (out.seedBase ?? 0);
  const c = a.clone().add(b).multiplyScalar(0.5).addScaledVector(lift, 2); // 2次ベジェの制御点（真ん中が lift だけずれる）
  const n = THREE.MathUtils.clamp(Math.ceil(a.distanceTo(b) / Math.max(r0 * 0.9, 0.012)), 6, 48), pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t, r = r0 * THREE.MathUtils.lerp(1, rEnd, t);
    const p = V().addScaledVector(a, u * u).addScaledVector(c, 2 * u * t).addScaledVector(b, t * t);
    const d = V().addScaledVector(a, -2 * u).addScaledVector(c, 2 * u - 2 * t).addScaledVector(b, 2 * t).normalize();
    const w = wig * r * Math.sin(Math.PI * t), s = t * 7;
    p.x += w * noise3(s, 0.3, 0, seed);
    p.y += w * noise3(s, 5.1, 0, seed + 1);
    p.z += w * noise3(s, 9.7, 0, seed + 2);
    p.y = Math.max(p.y, r * 0.55);
    pts.push({ p, r, d, t });
  }
  out.push({ pts: pts.map(({ p, r }) => ({ p, r })), capStart, tip, ell, wide, swell });
  return pts;
}

/** 枝の途中（t）の点（位置・向き・太さ）。場所を決めて枝を出すとき用 */
export const pointAt = (pts, t) => pts[Math.min(pts.length - 1, Math.round(t * (pts.length - 1)))];

/** 枝の途中（t が from〜to）から子の始点と向きを選ぶ。angle は親の向きからの開き（ラジアン） */
export function forkFrom(pts, rnd, { from = 0.3, to = 0.9, angle = 0.7, upBias = 0 } = {}) {
  const t = from + rnd() * (to - from);
  const k = Math.min(pts.length - 2, Math.round(t * (pts.length - 1)));
  const q = pts[k];
  const axis = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).cross(q.d).normalize();
  const dir = q.d.clone().applyAxisAngle(axis, angle * (0.7 + rnd() * 0.6));
  dir.y += upBias;
  return { p: q.p.clone(), dir: dir.normalize(), r: q.r, t };
}

/** 水平の向き（角度 a）に高さの成分 y を足した単位ベクトル */
export const heading = (a, y = 0) => V(Math.cos(a), y, Math.sin(a)).normalize();
