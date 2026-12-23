import * as THREE from 'three';
import { loft } from '../creatureKit.js';
import { finish } from '../creatureHerpKit.js';
import { Faces, foil, onSurf } from '../creatureZone.js';

/**
 * 第72弾（クジラ3種・アザラシ3種）で共有する部品。
 * 体は creatureZone.js の zoned（一枚の皮）。全長1、+X が頭、s は吻端からの距離（x = 0.5 - s）、角度は背の正中 0°〜腹の正中 180°。
 */
export const X = (s) => 0.5 - s;
export const V = (...a) => new THREE.Vector3(...a);

/** 輪切りを角度ごとに前後へずらした面。模様の前後の境を、まっすぐな輪でなく斜めや山形の線にする（面の辺がそのまま境になる） */
export const slant = (S, shift) => (x, deg, side) => S(x - shift(0.5 - x, deg), deg, side);

/** 面から低く盛り上がるこぶをまとめた1つの部品（5角形の台）。list：[s, 角度, 半径, 高さ, side] */
export function knobs(S, list, hex, top = hex) {
  const f = new Faces();
  for (const [s, deg, r, h, side] of list) {
    const { p, n } = onSurf(S, X(s), deg, side, 0);
    const a = V(1, 0, 0).addScaledVector(n, -n.x).normalize();
    const b = V().crossVectors(n, a);
    const ring = (k, lift) => [0, 1, 2, 3, 4].map((i) => p.clone().addScaledVector(a, Math.cos(i * 1.2566) * r * k).addScaledVector(b, Math.sin(i * 1.2566) * r * k).addScaledVector(n, lift));
    const [lo, hi] = [ring(1, -h * 0.4), ring(0.55, h)];
    const c = p.clone().addScaledVector(n, h * 1.15);
    for (let i = 0; i < 5; i++) {
      const j = (i + 1) % 5;
      const out = lo[i].clone().add(lo[j]).multiplyScalar(0.5).sub(p).addScaledVector(n, r * 0.5);
      f.tri(lo[i], lo[j], hi[i], hex, out);
      f.tri(hi[i], lo[j], hi[j], hex, out);
      f.tri(c, hi[i], hi[j], top, n);
    }
  }
  return f.build(true);
}

/** 翼形のひれ（右側の座標で書き、side で左右を写す）。hex(j, i, up)：i は前の縁 0 → 後ろの縁 3、up は上を向く面か */
export function wing(side, secs, hex) {
  const S = secs.map(({ a, b, t }) => ({ a: [a[0], a[1], a[2] * side], b: [b[0], b[1], b[2] * side], t }));
  const k = Math.floor(S.length / 2);
  const chord = V(...S[k].b).sub(V(...S[k].a));
  const span = V(...S[Math.min(S.length - 1, k + 1)].a).sub(V(...S[k - 1].a));
  const up = chord.cross(span).y > 0;
  return foil(S, (j, i) => hex(j, i < 4 ? i : 7 - i, i < 4 === up));
}

/** 尾びれ（左右1枚ずつ）。secs：[左右の位置, 前の縁の s, 後ろの縁の s, 厚み, 高さ] */
export const flukes = (secs, hex) => [1, -1].map((side) => wing(side, secs.map(([z, a, b, t, y = 0]) => ({ a: [X(a), y, z], b: [X(b), y, z], t })), hex));

/** 背に立つひれ・こぶ。secs：[背の線からの高さ, 前の縁の s, 後ろの縁の s, 厚み] */
export function crest(P, secs, hex) {
  const b = P(X((secs[0][1] + secs[0][2]) / 2));
  return foil(secs.map(([h, s0, s1, t]) => ({ a: [X(s0), b.cy + b.top + h, 0], b: [X(s1), b.cy + b.top + h, 0], t })), hex);
}

/**
 * 胸びれ（クジラ）：付け根 [s, 角度] から向き dir（後ろ・下・外）へ。secs：[付け根からの距離, 前の縁までの幅, 後ろの縁までの幅, 厚み, 後ろへの反り, 上への反り]
 * 面は、前後の向きと dir を含む平面に置き、twist（ラジアン）だけ前の縁を上げる
 */
export function pectoral(S, side, [s0, deg], dir, secs, hex, twist = 0) {
  const { p } = onSurf(S, X(s0), deg, 1, -0.012);
  const d = V(...dir).normalize();
  const c = V(1, 0, 0).addScaledVector(d, -d.x).normalize();
  c.applyAxisAngle(d, twist);
  const q = (l, w, back, rise) => p.clone().addScaledVector(d, l).addScaledVector(c, w).add(V(-back, rise, 0)).toArray();
  return wing(side, secs.map(([l, f, r, t, back = 0, rise = 0]) => ({ a: q(l, f, back, rise), b: q(l, -r, back, rise), t })), hex);
}

/**
 * 指のある足（アザラシの前あし・後ろあし）。付け根から指先まで一枚の閉じた形で、指は厚く、あいだの水かきは薄く先が引っ込む。
 *   arm：[中心, 幅の半分（前）, 幅の半分（後ろ）, 厚みの半分] を付け根 → 手のひらの順に。c 幅の向き（親指の側）、n 面の向き
 *   tips：指先の点（親指の側から）。web 水かきの深さ（0 先まで〜1 指の付け根まで）
 *   hex(kind, j)：kind は 'arm' | 'toe' | 'web'。claw：{ hex, len, r }
 */
export function paw({ arm, c, n, tips, web = 0.25, thick, hex, claw = null, claws = tips.map(() => 1) }) {
  const m = tips.length * 2 - 1;
  const v = (i) => 1 - (2 * i) / (m - 1); // 親指の側 1 → 小指の側 -1
  const both = (point) => [...Array.from({ length: m }, (_, i) => point(i, 1)), ...Array.from({ length: m }, (_, i) => point(m - 1 - i, -1))].map((q) => q.toArray());
  const rings = arm.map(([o, wf, wb, t], k) => both((i, up) => {
    const a = Math.asin(v(i) * 0.985);
    const flat = k === arm.length - 1;
    return o.clone().addScaledVector(c, v(i) * (v(i) > 0 ? wf : wb)).addScaledVector(n, up * t * (flat ? (i % 2 ? 0.6 : 1) * (0.45 + 0.55 * Math.cos(a)) : Math.cos(a)));
  }));
  const [o, wf, wb, t0] = arm[arm.length - 1];
  const palm = (i) => o.clone().addScaledVector(c, v(i) * (v(i) > 0 ? wf : wb));
  const end = (i) => (i % 2 ? tips[(i - 1) / 2].clone().lerp(tips[(i + 1) / 2], 0.5).lerp(palm(i), web) : tips[i / 2]);
  for (const g of [0.4, 0.75, 1]) rings.push(both((i, up) => palm(i).lerp(end(i), g).addScaledVector(n, up * (t0 + (thick - t0) * g) * (i % 2 ? 0.4 : 1) * (g === 1 ? 0.55 : 1))));
  const A = arm.length - 1;
  const parts = [loft(rings, (j, i) => (j < A ? hex('arm', j) : hex((i % m) % 2 === 0 && g2(j, A) ? 'web' : 'toe', j)))];
  if (claw) {
    const f = new Faces();
    tips.forEach((p, i) => {
      if (!claws[i]) return;
      const d = p.clone().sub(palm(i * 2)).normalize();
      const w = V().crossVectors(d, n).normalize();
      const base = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([x, y]) => p.clone().addScaledVector(d, -claw.len * 0.25).addScaledVector(w, x * claw.r).addScaledVector(n, y * claw.r + thick * 0.35));
      const tip = p.clone().addScaledVector(d, claw.len * claws[i]);
      for (let k = 0; k < 4; k++) {
        const [a, b] = [base[k], base[(k + 1) % 4]];
        f.tri(a, b, tip, claw.hex, a.clone().add(b).multiplyScalar(0.5).sub(p.clone().addScaledVector(n, thick * 0.35)));
      }
    });
    parts.push(f.build(true));
  }
  return parts;
}
const g2 = (j, A) => j >= A + 1;

/** 仕上げ：面をそろえ、色相を動かさない印を付ける */
export function done(parts, mode) {
  finish(parts).forEach((g) => { g.userData.photo = true; });
  return { parts, mode };
}
