import * as THREE from 'three';
import { loft, basis } from './creatureKit.js';
import { RAD, V, dir, go, lerp3, limb, leaf, standLeg } from './creatureArthro.js';

/**
 * エビの体の組み立て（イセエビ・アカザエビ・オトヒメエビ・サクラエビ）。
 * 体の位置は s（前 + → 後ろ −。まっすぐなら x と同じ）で書き、tilt(s)（尾が下がる角度、度）のとおりに背を曲げる
 */
export function backbone(s0, s1, y0, tilt, n = 160) {
  const P = [[s0, y0]];
  const ds = (s0 - s1) / n;
  for (let i = 1; i <= n; i++) { const a = tilt(s0 - (i - 0.5) * ds) * RAD; P.push([P[i - 1][0] - Math.cos(a) * ds, P[i - 1][1] - Math.sin(a) * ds]); }
  /** s の位置で、軸から up だけ上・z だけ横の点 */
  const place = (s, up = 0, z = 0) => {
    const f = Math.min(n - 1e-6, Math.max(0, (s0 - s) / ds));
    const i = Math.floor(f);
    const [x, y] = [P[i][0] + (P[i + 1][0] - P[i][0]) * (f - i), P[i][1] + (P[i + 1][1] - P[i][1]) * (f - i)];
    const over = s > s0 ? s - s0 : s < s1 ? s - s1 : 0;
    const a = tilt(Math.min(s0, Math.max(s1, s))) * RAD;
    return [x + over * Math.cos(a) - Math.sin(a) * up, y + over * Math.sin(a) + Math.cos(a) * up, z];
  };
  /** s の位置での向き：fwd（前）・up（上）・side を足した向き */
  const vec = (s, fwd, up, z = 0) => { const a = tilt(s) * RAD; return [Math.cos(a) * fwd - Math.sin(a) * up, Math.sin(a) * fwd + Math.cos(a) * up, z]; };
  return { place, vec };
}

/** 輪の列から体を張る。st: [s, 半幅, 上, 下, 印]。hexFn(k, i, s, 印)：k は背 0 → 腹 N/2 */
export function segBody(B, st, hexFn, { N = 14, pow = 0.85 } = {}) {
  const pt = ([s, w, top, bot], i) => {
    const a = (i / N) * Math.PI * 2;
    const [c, z] = [Math.cos(a), Math.sin(a)];
    return B.place(s, c > 0 ? c * top : -(Math.abs(c) ** 0.7) * bot, Math.sign(z) * Math.abs(z) ** pow * w);
  };
  return loft(st.map((q) => Array.from({ length: N }, (_, i) => pt(q, i))), (j, i) => hexFn(Math.min(i, N - 1 - i), i, (st[j][0] + st[j + 1][0]) / 2, st[j][4] ?? '', j));
}
/** 体の面の上の点と外向き（deg：背 0 → 腹 180、z の側 s） */
export function onSeg(B, st, s, deg, side, { pow = 0.85 } = {}) {
  let j = 0;
  while (j < st.length - 2 && st[j + 1][0] > s) j++;
  const t = Math.min(1, Math.max(0, (st[j][0] - s) / (st[j][0] - st[j + 1][0] || 1)));
  const [w, top, bot] = [1, 2, 3].map((k) => st[j][k] + (st[j + 1][k] - st[j][k]) * t);
  const [c, z] = [Math.cos(deg * RAD), Math.sin(deg * RAD)];
  return { p: B.place(s, c > 0 ? c * top : -(Math.abs(c) ** 0.7) * bot, side * z ** pow * w), n: B.vec(s, 0, c / (c > 0 ? top : bot), (side * z) / w) };
}

/** 側板：腹節の脇から下へ出る、先のとがった板 */
export function pleuron(solid, B, s, up, z, side, len, wide, hex, back = 0.35) {
  return solid(new THREE.ConeGeometry(1, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.45, 0).scale(wide, len, wide * 0.3), hex, basis(B.place(s, up, side * z), B.vec(s, -back, -1, side * 0.22), B.vec(s, 1, 0)));
}

/** 尾扇：尾節と、左右2枚ずつの尾肢。o: { at, len, w, spread: [内, 外], thick, hexT, hexU } */
export function tailFan(B, o) {
  const { s, up = 0, len, w, hexT, hexU } = o;
  const parts = [];
  const flat = B.vec(s, 0, 0, 1);
  const end = (fwd, z, l) => { const b = B.place(s, up, 0); const v = B.vec(s, fwd, o.drop ?? 0, z); const m = Math.hypot(...v); return b.map((q, i) => q + (v[i] / m) * l); };
  parts.push(leaf(B.place(s, up, 0), end(-1, 0, len), [[w * 0.8, w * 0.8], [w, w], [w * 0.98, w * 0.98], [w * 0.86, w * 0.86], [w * 0.45, w * 0.45]], flat, o.thick, hexT));
  for (const z of [-1, 1]) o.fins.forEach(([deg, l, wide, inset], q) => {
    const a = B.place(s + 0.004, up - 0.006 * (q + 1), z * inset);
    const d = B.vec(s, -Math.cos(deg * RAD), (o.drop ?? 0) - 0.05 * q, z * Math.sin(deg * RAD));
    const m = Math.hypot(...d);
    const b = a.map((v, i) => v + (d[i] / m) * l);
    const wd = B.vec(s, -Math.sin(deg * RAD), 0, -z * Math.cos(deg * RAD));
    parts.push(leaf(a, b, [[wide * 0.35, wide * 0.35], [wide * 0.85, wide * 0.8], [wide, wide], [wide * 0.95, wide * 0.92], [wide * 0.5, wide * 0.45]], wd, o.thick * 0.7, (j, i, t) => hexU(j, i, t, q)));
  });
  return parts;
}

/** 歩脚：付け根 hip、節 [[yaw, pitch, 長さ], …]（最後の2つは底へ届く傾きを解く）、radii は節の境の太さ。hexFn(節, t, i) */
export function walker(hip, segs, radii, s, hexFn, { n = 5, dactyl = -12, drop = segs.length - 2, floor = 0, steps = 3 } = {}) {
  const P = standLeg(hip, segs, s, { drop, dactyl, floor });
  return { P, parts: segs.map(([yaw], q) => {
    const mid = lerp3(P[q], P[q + 1], 0.5);
    mid[1] += segs[q][2] * 0.05;
    const last = q === segs.length - 1;
    return limb([P[q], mid, P[q + 1]], [radii[q], (radii[q] + radii[q + 1]) / 2 * 1.06, last ? radii[q + 1] : radii[q + 1] * 1.04], (j, i, t) => hexFn(q, t, i), { side: [-Math.sin(yaw * RAD), 0, s * Math.cos(yaw * RAD)], n, steps, capEnd: last });
  }) };
}

/** 長い触角。pts を通る細い管。hexFn(t) */
export const whip = (pts, r0, r1, hexFn, { steps = 10, n = 4 } = {}) => limb(pts, pts.map((_, i) => r0 + (r1 - r0) * (i / (pts.length - 1)) ** 0.8), (j, i, t) => hexFn(t, j), { n, steps });

export { V, dir, go };
