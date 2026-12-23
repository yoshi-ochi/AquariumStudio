import { loft } from '../creatureKit.js';
import { RAD, V, dir, go, leaf, limb } from '../creatureArthro.js';
import * as THREE from 'three';

/** 第75弾のザリガニ・ロブスター・テッポウエビ・カクレエビで共有する部品（輪郭から張るはさみ、腹節、側板、腕） */

/**
 * 腹節の輪。edges: 節の境、wAt(s) → [半幅, 上, 下]。印は front（前の節の下に入る淡い縁）・mid・edge（次の節へかぶさる縁）
 */
export const segments = (edges, wAt) => edges.slice(0, -1).flatMap((a, q) => {
  const d = a - edges[q + 1];
  const [w, t, b] = wAt((a + edges[q + 1]) / 2);
  return [[a, w * 0.94, t * 0.92, b, 'front'], [a - d * 0.32, w, t, b, 'mid'], [a - d * 0.8, w * 1.01, t * 1.02, b, 'edge'], [a - d * 0.985, w * 1.015, t * 1.03, b, 'edge']];
});

/**
 * はさみ。開く面の中の輪郭（up の向きの下端 lo と上端 hi）と厚み th の表から、掌〜動かない指と、動く指を張る。
 * base: 手首、hand: 指先の向き、up: 動く指の側。長さは len を 1 とした割合で書く。
 * o: { len, palm: [[l, lo, hi, th], …], hinge: [l, e], dact: [[l, lo, hi, th], …], gape（度。+ で開く）, hexFn(指か, t, i, n), n }
 * 返り値 at(l, e, f) は、はさみの面の中の点（f は厚みの向き）。dactAt は動く指の中の点
 */
export function claw(base, hand, up, o) {
  const h = V(hand).normalize();
  const u = V(up).addScaledVector(h, -V(up).dot(h)).normalize();
  const f = new THREE.Vector3().crossVectors(h, u).normalize();
  const { len, n = 8 } = o;
  const at = (l, e, k = 0) => V(base).addScaledVector(h, l * len).addScaledVector(u, e * len).addScaledVector(f, k * len).toArray();
  const [c, s] = [Math.cos(o.gape * RAD), Math.sin(o.gape * RAD)];
  const dactAt = (l, e, k = 0) => at(o.hinge[0] + l * c - e * s, o.hinge[1] + l * s + e * c, k);
  const make = (rows, P, finger) => loft(rows.map(([l, lo, hi, th]) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const [x, y] = [Math.cos(a), Math.sin(a)];
    return P(l, (lo + hi) / 2 + (Math.sign(x) * Math.abs(x) ** 0.85 * (hi - lo)) / 2, Math.sign(y) * Math.abs(y) ** 0.85 * th);
  })), (j, i) => o.hexFn(finger, (rows[j][0] + rows[j + 1][0]) / 2, i, j));
  return { parts: [make(o.palm, at, false), make(o.dact, dactAt, true)], at, dactAt, h: h.toArray(), u: u.toArray(), f: f.toArray() };
}

/** 腕：付け根から [yaw, pitch, 長さ] を順にたどった点 */
export const reach = (hip, segs, s) => segs.reduce((P, [yaw, pit, l]) => [...P, go(P.at(-1), dir(yaw, pit, s), l)], [hip]);

/** 腕の節：両端が細く、先の寄りが太い */
export const joint = (a, b, r0, r1, hexFn, n = 6) => limb([a, go(a, b.map((v, i) => v - a[i]), 0.55), b], [r0, (r0 + r1) * 0.56, r1], hexFn, { n, steps: 4 });

/** 腹節の側板：丸みのある、下と後ろへ向く板 */
export const flap = (B, s, up, z, side, len, wide, hexFn, back = 0.3) => {
  const v = B.vec(s, -back, -1, side * 0.16);
  return leaf(B.place(s, up, side * z), go(B.place(s, up, side * z), v, len), [[wide * 0.95, wide * 0.95], [wide, wide * 0.9], [wide * 0.55, wide * 0.3]], B.vec(s, 1, 0), 0.006, hexFn);
};

/**
 * 面の上に線を引く：|f(点)| < w の帯で三角形を切り分けて hex で塗る（細い線でも途切れない）。f は線をまたいで符号が変わる値。
 * mask(点) が真の所だけに引く。depth は、帯のかかる面を先に細かくする回数。finish（wound）の前に使う
 */
export function stripe(g, f, w, hex, mask, depth = 1) {
  const p = g.attributes.position;
  const c = g.attributes.color;
  const [pos, col] = [[], []];
  const C = new THREE.Color(hex);
  const line = [C.r, C.g, C.b];
  const mean = (l) => l.reduce((a, v) => a.add(v), new THREE.Vector3()).divideScalar(l.length);
  const put = (poly, base) => { for (let k = 1; k < poly.length - 1; k++) for (const v of [poly[0], poly[k], poly[k + 1]]) { pos.push(v.x, v.y, v.z); col.push(...base); } };
  /** 多角形を f = lim で2つに分ける：[小さい側, 大きい側] */
  const split = (poly, lim) => {
    const [a, b] = [[], []];
    poly.forEach((v, i) => {
      const n = poly[(i + 1) % poly.length];
      const [fv, fn] = [f(v) - lim, f(n) - lim];
      (fv < 0 ? a : b).push(v);
      if (fv < 0 !== fn < 0) { const m = v.clone().lerp(n, fv / (fv - fn)); a.push(m); b.push(m); }
    });
    return [a, b];
  };
  const tri = (t, base, level) => {
    const v = t.map(f);
    if (Math.max(...v) < -w || Math.min(...v) > w || !(t.some(mask) || mask(mean(t)))) return put(t, base);
    if (level > 0) {
      const [x, y, z] = [[0, 1], [1, 2], [2, 0]].map(([i, j]) => mean([t[i], t[j]]));
      for (const q of [[t[0], x, z], [x, t[1], y], [z, y, t[2]], [x, y, z]]) tri(q, base, level - 1);
      return;
    }
    const [low, rest] = split(t, -w);
    const [mid, high] = split(rest.length > 2 ? rest : [], w);
    for (const [poly, on] of [[low, false], [mid, true], [high, false]]) if (poly.length > 2) put(poly, on && mask(mean(poly)) ? line : base);
  };
  for (let i = 0; i < p.count; i += 3) tri([0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, i + k)), [c.getX(i), c.getY(i), c.getZ(i)], depth);
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.dispose();
  return out;
}
