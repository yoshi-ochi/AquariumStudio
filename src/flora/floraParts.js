import * as THREE from 'three';
import { V, mix, tube } from './floraKit.js';
import { noise3 } from '../tanks/rockNoise.js';

/**
 * 複数の種で使う生き物の部品：ポリプ（触手の輪・羽状の触手）、枝（先の閉じた曲がった筒）、葉（中肋・鋸歯・波打ち）、
 * でこぼこのドーム、不ぞろいに分かれる枝。三角形を節約するため、触手や小枝は三角形1〜数枚で作る。
 */
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const UP = V(0, 1, 0);
const _a = V();
const _b = V();

/** dir に直角で、軸まわりに角 ang の単位ベクトル */
export function perp(dir, ang) {
  _a.copy(Math.abs(dir.y) > 0.9 ? V(1, 0, 0) : UP).cross(dir).normalize();
  _b.crossVectors(dir, _a).normalize();
  return V().addScaledVector(_a, Math.cos(ang)).addScaledVector(_b, Math.sin(ang));
}

/**
 * ポリプの触手の輪：n 本の細い三角形。c：中心、dir：口の向き、R：触手の長さ、lift：先の立ち上がり（R の何倍）
 */
export function star(u, c, dir, R, n, color, { tip = color, lift = 0.35, w = 0.16, sway = 0, spin = 0 } = {}) {
  const d = dir.clone().normalize();
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU + spin;
    const out = perp(d, a);
    const side = perp(d, a + Math.PI / 2).multiplyScalar(R * w);
    const end = c.clone().addScaledVector(out, R).addScaledVector(d, R * lift);
    u.tri(c.clone().add(side), end, c.clone().sub(side), [color, tip, color], sway);
  }
}

/** 羽状の触手を持つポリプ（八放サンゴ）：8本の軸の左右に小さな突起（羽枝）が2対 */
export function featherStar(u, c, dir, R, color, { tip = color, lift = 0.5, sway = 0, spin = 0, n = 8 } = {}) {
  const d = dir.clone().normalize();
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU + spin;
    const out = perp(d, a).addScaledVector(d, lift).normalize();
    const side = perp(d, a + Math.PI / 2);
    const end = c.clone().addScaledVector(out, R);
    u.tri(c.clone().addScaledVector(side, R * 0.09), end, c.clone().addScaledVector(side, -R * 0.09), [color, tip, color], sway);
    for (const t of [0.42, 0.7]) {
      const p = c.clone().addScaledVector(out, R * t);
      for (const s of [-1, 1]) {
        u.tri(p, p.clone().addScaledVector(out, R * 0.16), p.clone().addScaledVector(side, s * R * 0.24).addScaledVector(out, R * 0.2), [color, tip, tip], sway);
      }
    }
  }
}

/** 小さないぼ（四面体：3面）。面 n の上に高さ h */
export function bump(u, p, n, w, h, color, sway = 0) {
  const apex = p.clone().addScaledVector(n, h);
  const q = [0, 1, 2].map((k) => p.clone().addScaledVector(perp(n, (k / 3) * TAU), w));
  for (let k = 0; k < 3; k++) u.tri(q[k], q[(k + 1) % 3], apex, color, sway);
}

/** from から dir へ伸びる、少し曲がった点列。bend：途中のふくらみ（長さの何倍）の向き */
export function curvePts(from, dir, len, bend, n = 3) {
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    return from.clone().addScaledVector(dir, len * t).addScaledVector(bend, len * Math.sin(Math.PI * t * 0.5) * (1 - t));
  });
}

/** 先が閉じた、先細りの枝。color は [r,g,b] か (高さ方向 t 0〜1) → [r,g,b] */
export function limb(u, pts, r0, r1, seg, color, { cap = 1.2, sway = 0 } = {}) {
  const fn = typeof color === 'function' ? color : null;
  const g = tube(pts, (t) => r0 + (r1 - r0) * t, seg, cap);
  const a = pts[0];
  const len = a.distanceTo(pts[pts.length - 1]) || 1;
  u.add(g, fn ? (i, p, v) => fn(clamp(v.distanceTo(a) / len)) : color, null, sway);
  g.dispose();
}

/**
 * 葉（XY 平面、根元が原点、+Y へ）。中央の列（中肋）と左右の縁の3列。shape(t 0〜1) → 幅の割合。
 * serrate：鋸歯の深さ、ruffle：縁の波打ち（m）、waves：波の数、bend：先が +Z へしなる、twist：先へ向かってねじれる角、
 * fold：中肋で折れる深さ（幅の何倍）。塗り分けは mid（中肋）と edge（縁）の色
 */
export function leaf(u, m, len, width, { segs = 5, shape = (t) => Math.sin(Math.PI * (0.08 + t * 0.86)), mid, edge, serrate = 0, ruffle = 0, waves = 3, bend = 0, twist = 0, fold = 0, sway = 0, phase = 0 } = {}) {
  const rows = [];
  const col = [];
  for (let k = 0; k <= segs; k++) {
    const t = k / segs;
    const w = (width / 2) * shape(t) * (1 + (k % 2 ? serrate : -serrate));
    const z = bend * t * t * len;
    const a = twist * t;
    rows.push([-1, 0, 1].map((s) => {
      const wave = s ? Math.sin(t * waves * TAU + phase + (s > 0 ? 1.9 : 0)) * ruffle * Math.min(1, t * 4) : 0;
      const x = s * w;
      const dz = Math.abs(s) * fold * w * 2 + wave;
      return V(x * Math.cos(a) - dz * Math.sin(a), len * t, z + x * Math.sin(a) + dz * Math.cos(a)).applyMatrix4(m);
    }));
    col.push(typeof mid === 'function' ? [edge(t), mid(t), edge(t)] : [edge, mid, edge]);
  }
  for (let k = 0; k < segs; k++) {
    for (const s of [0, 1]) {
      const [a, b, c, d] = [rows[k][s], rows[k][s + 1], rows[k + 1][s], rows[k + 1][s + 1]];
      const [ca, cb, cc, cd] = [col[k][s], col[k][s + 1], col[k + 1][s], col[k + 1][s + 1]];
      u.tri(a, b, c, [ca, cb, cc], sway);
      u.tri(b, d, c, [cb, cd, cc], sway);
    }
  }
}

/**
 * でこぼこのドーム（地面より下の面は作らない）。radius(向きの単位ベクトル) → 半径の倍率、color(向き, 倍率) → [r,g,b]。
 * detail は二十面体の分割（面の数はおよそ 10×(detail+1)²）
 */
export function dome(u, R, yk, detail, radius, color, { low = -0.12 } = {}) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position;
  const n = V();
  const put = () => {
    const k = radius(n);
    const v = V(n.x * R * k, Math.max(-0.02, n.y) * R * yk * k, n.z * R * k);
    return [v, color(n, k)];
  };
  for (let i = 0; i < p.count; i += 3) {
    let y = -1;
    for (let j = 0; j < 3; j++) y = Math.max(y, p.getY(i + j));
    if (y < low) continue;
    const q = [0, 1, 2].map((j) => (n.fromBufferAttribute(p, i + j).normalize(), put()));
    u.tri(q[0][0], q[1][0], q[2][0], [q[0][1], q[1][1], q[2][1]]);
  }
  g.dispose();
}

/**
 * 不ぞろいに分かれ続ける枝。visit(点列, 太さ根元, 太さ先, 段, 末端か) で形を作る。
 * open：分かれる角、up：上へ寄せる強さ、shrink：次の段の長さの比
 */
export function fork(r, from, dir, len, rad, depth, visit, { open = 0.6, up = 0.25, shrink = 0.78, thin = 0.76, three = 0.2, d = 0 } = {}) {
  const bend = perp(dir, r() * TAU).multiplyScalar(0.12);
  const pts = curvePts(from, dir, len, bend);
  const last = d >= depth;
  visit(pts, rad, rad * thin, d, last);
  if (last) return;
  const end = pts[pts.length - 1];
  const n = r() < three ? 3 : 2;
  const spin = r() * TAU;
  for (let k = 0; k < n; k++) {
    const nd = dir.clone().addScaledVector(perp(dir, spin + (k / n) * TAU), open * (0.75 + r() * 0.5)).add(V(0, up, 0)).normalize();
    fork(r, end, nd, len * shrink * (0.85 + r() * 0.3), rad * thin, depth, visit, { open, up, shrink, thin, three, d: d + 1 });
  }
}

/** 位置から決まる色のまだら（-1〜1 に k を掛けて混ぜる） */
export const mottle = (c0, c1, p, f, seed = 3) => mix(c0, c1, clamp(0.5 + noise3(p.x * f, p.y * f, p.z * f, seed)));
