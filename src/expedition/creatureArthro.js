import * as THREE from 'three';
import { loft, basis, wound } from './creatureKit.js';
import { tagLimb, LIMB } from './creaturePose.js';

/**
 * 甲殻類で共有する部品（creatureSoftCrab.js・creatureSoftLobster.js・creatureSoftIsopod.js）。
 * 節のある脚、とげ、甲の面、尾扇。向きは角度で書く：yaw（0 が頭の側、+ が外）と pitch（+ が上）。s は左右（±1）
 */
export const RAD = Math.PI / 180;
export const hash = (a, b = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
export const V = (p) => new THREE.Vector3(...p);
export const dir = (yaw, pitch, s = 1) => [Math.cos(pitch * RAD) * Math.cos(yaw * RAD), Math.sin(pitch * RAD), s * Math.cos(pitch * RAD) * Math.sin(yaw * RAD)];
export const go = (p, d, l) => p.map((v, i) => v + d[i] * l);
export const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** 表 [[x, 値…], …] を x で引く（x は増える順。間は直線） */
export const table = (rows) => (x) => {
  if (x <= rows[0][0]) return rows[0].slice(1);
  for (let i = 1; i < rows.length; i++) if (x <= rows[i][0]) {
    const t = (x - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0]);
    return rows[i].slice(1).map((v, k) => rows[i - 1][k + 1] + (v - rows[i - 1][k + 1]) * t);
  }
  return rows.at(-1).slice(1);
};

/**
 * 曲がった管。pts: 通る点、radii: 各点の [side 方向の半径, それに直角な半径]（数値なら円）、side: 断面の横の向き、roll: 断面のひねり（度）。
 * hexFn(j, i, t)。i は side の向きから数える
 */
export function limb(pts, radii, hexFn, { side = [0, 0, 1], roll = 0, n = 5, steps = pts.length, capStart = false, capEnd = true, box = 0 } = {}) {
  const curve = pts.length > 2 ? new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal') : new THREE.LineCurve3(V(pts[0]), V(pts[1]));
  const R = radii.map((r) => (Array.isArray(r) ? r : [r, r]));
  const S = V(side);
  const rings = Array.from({ length: steps }, (_, k) => {
    const t = k / (steps - 1);
    const f = t * (R.length - 1);
    const i = Math.min(R.length - 2, Math.floor(f));
    const [ra, rb] = R[i].map((v, m) => v + (R[i + 1][m] - v) * (f - i));
    const d = curve.getTangent(t).normalize();
    const a = S.clone().addScaledVector(d, -S.dot(d)).normalize();
    const b = new THREE.Vector3().crossVectors(d, a).normalize();
    if (roll) { const q = new THREE.Quaternion().setFromAxisAngle(d, roll * RAD); a.applyQuaternion(q); b.applyQuaternion(q); }
    const p = curve.getPoint(t);
    return Array.from({ length: n }, (_, m) => {
      const an = ((m + (box ? 0.5 : 0)) / n) * Math.PI * 2;
      return p.clone().addScaledVector(a, Math.cos(an) * ra).addScaledVector(b, Math.sin(an) * rb).toArray();
    });
  });
  return loft(rings, (j, i) => hexFn(j, i, (j + 0.5) / (steps - 1)), { capStart, capEnd });
}

/** とげ：円すい（底なし）。p の根元から n の向きへ */
export const spike = (solid, p, n, r, h, hex, seg = 3) => solid(new THREE.ConeGeometry(r, h, seg, 1, true).translate(0, h * 0.42, 0), hex, basis(p, n, Math.abs(n[0]) > 0.9 * Math.hypot(...n) ? [0, 0, 1] : [1, 0, 0]));

/**
 * 歩脚の節の点を求める。hip から、節ごとの [向き yaw, 仰角 pitch, 長さ] を順につなぐ。
 * drop 番目より後ろの節は、足先が底（y = floor）に届く傾きを二分法で解く（指節は dactyl 度ぶん足す）
 */
export function standLeg(hip, segs, s, { drop, dactyl = -14, floor = 0 }) {
  const chain = (m) => {
    const P = [hip];
    segs.forEach(([yaw, pitch, len], i) => P.push(go(P[i], dir(yaw, i < drop ? pitch : m + (i > drop ? dactyl : 0), s), len)));
    return P;
  };
  let [lo, hi] = [-89, 25];
  for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (chain(m).at(-1)[1] > floor) hi = m; else lo = m; }
  return chain((lo + hi) / 2);
}

/**
 * 甲：真上から見た右半分の輪郭（前の中央 → 後ろの中央）の点 half [[x, z], …] と、上の高さ topY(x, z, r)・下の高さ lowY(r) から、
 * 1枚の閉じた面を作る。r は中心 [cx, 0] から輪郭までの割合。hexFn(x, z, r, low)
 */
export function shellPlate(half, cx, topY, lowY, hexFn, { top = [0.18, 0.4, 0.6, 0.78, 0.92, 1], low = [0.9, 0.5] } = {}) {
  const outline = [...half, ...half.slice(1, -1).reverse().map(([x, z]) => [x, -z])];
  const n = outline.length;
  const ring = (r, under) => outline.map(([x, z]) => {
    const [px, pz] = [cx + (x - cx) * r, z * r];
    return [px, under ? lowY(r, px, pz) : topY(px, pz, r), pz];
  });
  const R = [...top.map((r) => [r, false]), ...low.map((r) => [r, true])];
  const g = loft(R.map(([r, u]) => ring(r, u)), (j, i) => {
    const under = j >= top.length - 1;
    const r = (R[j][0] + R[j + 1][0]) / 2;
    const [a, b] = [outline[i], outline[(i + 1) % n]];
    return hexFn(cx + ((a[0] + b[0]) / 2 - cx) * r, ((a[1] + b[1]) / 2) * r, r, under, i, j);
  });
  /** 甲の上の点と法線（いぼ・とげを置く） */
  const on = (x, z) => {
    let r = 1;
    const th = Math.atan2(Math.abs(z), x - cx);
    for (let i = 0; i < half.length - 1; i++) {
      const [a, b] = [half[i], half[i + 1]];
      const [ta, tb] = [Math.atan2(a[1], a[0] - cx), Math.atan2(b[1], b[0] - cx)];
      if (th >= ta - 1e-6 && th <= tb + 1e-6) {
        const [dx, dz, ex, ez] = [Math.cos(th), Math.sin(th), b[0] - a[0], b[1] - a[1]];
        const det = dx * ez - dz * ex;
        if (Math.abs(det) > 1e-9) r = Math.hypot(x - cx, z) / (((a[0] - cx) * ez - a[1] * ex) / det);
        break;
      }
    }
    return [x, topY(x, z, Math.min(1, r)), z];
  };
  const normal = (x, z, e = 0.006) => {
    const [p, q, o] = [on(x, z), on(x + e, z), on(x, z + e)].map(V);
    return o.sub(p).cross(q.sub(p)).normalize().toArray();
  };
  return { g, on, normal, outline };
}

/** 平たい葉（尾節・尾肢・触角鱗片）。芯 a → b に沿って左右の幅 [左, 右] の列を張り、中央を thick だけ盛る。hexFn(j, side, t) */
export function leaf(a, b, widths, wdir, thick, hexFn, { droop = 0, serrate = 0 } = {}) {
  const [A, B] = [V(a), V(b)];
  const d = B.clone().sub(A).normalize();
  const w = V(wdir).addScaledVector(d, -V(wdir).dot(d)).normalize();
  const n = new THREE.Vector3().crossVectors(d, w).normalize();
  const m = widths.length;
  const rings = widths.map(([l, r], k) => {
    const t = k / (m - 1);
    const p = A.clone().lerp(B, t).add(new THREE.Vector3(0, -droop * t * t, 0));
    const h = thick * (1 - 0.75 * t);
    const z = serrate && k % 2 ? 1 + serrate : 1;
    return [p.clone().addScaledVector(w, r * z), p.clone().addScaledVector(n, h), p.clone().addScaledVector(w, -l * z), p.clone().addScaledVector(n, -h)].map((v) => v.toArray());
  });
  return loft(rings, (j, i) => hexFn(j, i, (j + 0.5) / (m - 1)));
}

/** 眼：柄と黒い球、光の点 */
export function stalkEye(solid, root, tip, r, hex, stalkHex, { flat = 1 } = {}) {
  const d = V(tip).sub(V(root)).normalize().toArray();
  const ball = new THREE.IcosahedronGeometry(r, 1).scale(1, flat, 1);
  return [limb([root, tip], [r * 0.62, r * 0.78], () => stalkHex, { n: 5, side: Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1] }),
    solid(ball, hex, basis(tip, d, Math.abs(d[0]) > 0.9 ? [0, 0, 1] : [1, 0, 0])),
    solid(new THREE.TetrahedronGeometry(r * 0.3), 0xf6f6f2, new THREE.Matrix4().setPosition(tip[0] + r * 0.55, tip[1] + r * 0.62, tip[2] + Math.sign(tip[2] || 1) * r * 0.5))];
}

/** 面の向きをそろえ、脚の印（面の向きをそろえた後で付ける）を付けて仕上げる */
export function finish(parts, tags = []) {
  wound(parts);
  tags.forEach((f) => f());
  for (const g of parts) g.userData.photo = true; // 橙や赤が黄や紫に転ばないよう、陰影は明暗だけにする
  return parts;
}
/** 脚の印：k が偶数の脚と奇数の脚が交互に踏み出す */
export const legTag = (g, k, hip, reach) => () => tagLimb(g, k % 2 ? LIMB.LEG : LIMB.LEG_R, (p) => Math.min(1, Math.hypot(p.x - hip[0], p.z - hip[2]) / reach));

/**
 * はさみ：掌（前節）と、動かない指（下）・動く指（上）。base から hand の向きへ。up は開く側の向き。
 * o: { palm, finger, r: [[横, 縦] 付け根, 中, 先], gape, curve, hexFn(j, i, t), tip: 指の色 (t) => hex, n }
 */
export function chela(base, hand, up, o) {
  const h = V(hand).normalize();
  const u = V(up).addScaledVector(h, -V(up).dot(h)).normalize();
  const side = new THREE.Vector3().crossVectors(h, u).normalize();
  const P = (l, e) => V(base).addScaledVector(h, l).addScaledVector(u, e).toArray();
  const { palm, finger, r, gape = 0.35, curve = 0.5, n = 7 } = o;
  const [w, t] = r.at(-1);
  const S = side.toArray();
  const parts = [limb([P(0, 0), P(palm * 0.5, 0), P(palm, 0)], r, o.hexFn, { side: S, n, steps: o.steps ?? 4 })];
  const one = (k, open) => {
    const root = k * t * 0.5;
    const bow = k * t * (0.45 + curve);
    parts.push(limb([P(palm * 0.94, root), P(palm + finger * 0.5, bow + k * open * finger * 0.42), P(palm + finger, k * (t * 0.06 + open * finger * 0.6))],
      [[w * 0.62, t * 0.52], [w * 0.46, t * 0.36], [w * 0.1, t * 0.08]], (j, i, q) => o.tip(q, k), { side: S, n: 5, steps: 4 }));
  };
  one(-1, 0.04);
  one(1, gape);
  return parts;
}
