import { mix } from './creatureKit.js';
import { RAD, V, hash, lerp3, limb, standLeg } from './creatureArthro.js';
import { LIMB, tagLimb } from './creaturePose.js';

/**
 * 横歩きのカニ（シオマネキ・キンチャクガニ。第54弾）で共有する歩脚。長さはモデルの単位（端から端まで約 1）。
 * legs: [付け根 x, 付け根 z, 向き（0 が前）, 長節の仰角, 長さの倍率]、seg: 座節・長節・腕節・前節・指節の長さ、
 * thick: 節ごとの [[横, 縦] 付け根, …, 先]、rings: 節ごとの輪の数、hexFn(節, t, low, i, key)
 */
export function sideLegs({ legs, seg, thick, rings, y, wrist = -8, dactyl = -12, sweep = 6, n = 5, reach = 0.34, hexFn }) {
  const parts = [];
  const tags = [];
  const feet = [];
  legs.forEach(([rx, rz, yaw, up, k], q) => {
    for (const s of [-1, 1]) {
      const hip = [rx, y, s * rz];
      const key = q * 7 + (s > 0 ? 1 : 40);
      const len = seg.map((v) => v * k);
      const P = standLeg(hip, [[yaw, 4, len[0]], [yaw, up, len[1]], [yaw + 3, wrist, len[2]], [yaw + sweep, 0, len[3]], [yaw + sweep, 0, len[4]]], s, { drop: 3, dactyl });
      feet.push([...P[5], s, q]);
      for (let m = 0; m < 5; m++) {
        const mid = lerp3(P[m], P[m + 1], 0.5);
        mid[1] += len[m] * (m === 1 ? 0.05 : 0.02);
        const g = limb([P[m], mid, P[m + 1]], thick[m], (j, i, t) => hexFn(m, t, Math.sin(((i + 0.5) / n) * Math.PI * 2) * s > 0.35, i, key + m, j),
          { side: [-Math.sin(yaw * RAD), 0, s * Math.cos(yaw * RAD)], n, steps: rings[m], capStart: m === 2 || m === 3, capEnd: m === 4 });
        parts.push(g);
        tags.push(() => tagLimb(g, (q + (s > 0 ? 0 : 1)) % 2 ? LIMB.LEG : LIMB.LEG_R, (p) => Math.min(1, Math.max(0, Math.hypot(p.x - hip[0], p.z - hip[2]) - 0.02) / reach)));
      }
    }
  });
  return { parts, tags, feet };
}

/** 甲の下の面（腹）と、折りたたんだ腹。under は [色, 色の淡い側] */
export const foldedTail = (x0, x1, y, depth, w, hex) => limb([[x0, y, 0], [x0 + 0.012, y - depth * 0.85, 0], [(x0 + x1) / 2, y - depth * 1.05, 0], [x1, y - depth, 0]], [[w, 0.008], [w * 1.1, 0.009], [w * 0.8, 0.009], [w * 0.35, 0.007]], (j) => (j % 2 ? hex : mix(hex, 0x6a5a50, 0.18)), { n: 6, steps: 6 });

/** 多角形を直線（p から向き d の内側）で切る（キンチャクガニの網目） */
export function clipPoly(poly, [px, pz], [dx, dz]) {
  const side = ([x, z]) => (x - px) * dx + (z - pz) * dz;
  const out = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length];
    const [u, v] = [side(a), side(b)];
    if (u <= 0) out.push(a);
    if (u < 0 !== v < 0 && Math.abs(u - v) > 1e-9) { const t = u / (u - v); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  });
  return out;
}
export { V, hash };
