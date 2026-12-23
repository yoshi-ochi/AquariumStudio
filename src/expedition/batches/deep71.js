import { body, loft, mix, spine } from '../creatureKit.js';
import { frame } from '../creatureReliefKit.js';
import { onSurf } from '../creatureZone.js';
import { V } from './gape70.js';

/** 第71弾（深海魚B）で共有する部品：高さで面の上の点を選ぶ・筒形の目・糸や棒・発光器 */
const D = Math.PI / 180;

/** 背・腹・幅の表（creatureReliefKit の shell）の面を、吻からの距離 s と高さ y で引けるようにする。p は shell に渡した値 */
export function byHeight(B, p = 1) {
  const deg = (s, y) => {
    const [h, m] = [(B.back(s) - B.belly(s)) / 2, (B.back(s) + B.belly(s)) / 2];
    const c = Math.max(-1, Math.min(1, (y - m) / h));
    return Math.acos(Math.sign(c) * Math.abs(c) ** (1 / p)) / D;
  };
  const uv = (s, y) => [0.5 - s, deg(s, y)];
  return { deg, uv, on: (s, y, side = 1, lift = 0, eps = 0.004) => onSurf(B.S, ...uv(s, y), side, lift, eps) };
}

/** 糸・棒（先細りの条、あごの骨、くちばし）。pts 通る点、radii 各点の太さ、hex(k) k は 0 付け根 → 1 先 */
export const thread = (pts, radii, steps, hex, n = 4) => body(spine(pts, radii, steps), (j, i, t) => hex(t, i), n);

/**
 * 筒形の目：root から dir の向きへ伸びる筒。先に暗い縁と、丸くふくらんだレンズ。
 * side(k, i) 筒の横の色（k は 0 付け根 → 1 先）、lens [外, 中, 中心] の色、foot 付け根の細さ
 */
export function tubeEye(root, dir, r, len, { side, collar = 0x14161a, lens, foot = 0.86, n = 12, long = V(-1, 0, 0) }) {
  const d = dir.clone().normalize();
  const [a, b] = frame(d, long);
  const ring = (k, q) => Array.from({ length: n }, (_, i) => {
    const t = ((i + 0.5) / n) * Math.PI * 2;
    return root.clone().addScaledVector(d, k).addScaledVector(a, Math.cos(t) * q).addScaledVector(b, Math.sin(t) * q).toArray();
  });
  const L = [[0, foot], [len * 0.4, (1.94 + foot) / 3], [len * 0.82, 1], [len, 1.04], [len + r * 0.06, 0.9], [len + r * 0.3, 0.76], [len + r * 0.55, 0.5], [len + r * 0.68, 0.2]];
  return loft(L.map(([k, q]) => ring(k, r * q)), (j, i) => (j < 3 ? side(j / 2, i) : j === 3 ? collar : lens[Math.min(2, j - 4)]));
}

/** 面に貼る発光器：縦長のひし形（u 前後の半径、v 上下の半径）。glow の層に入れる */
export function lamp(f, { p, n }, u, v, hex) {
  const up = V(0, 1, 0).addScaledVector(n, -n.y).normalize();
  const w = up.clone().cross(n);
  const c = [w.clone().multiplyScalar(u), up.clone().multiplyScalar(v), w.clone().multiplyScalar(-u), up.clone().multiplyScalar(-v)].map((q) => q.add(p));
  f.tri(c[0], c[1], c[2], hex, n);
  f.tri(c[0], c[2], c[3], hex, n);
}

/** 銀色の皮：グアニンの板の列のように、列ごとと面ごとに明るさを変える */
export const silver = (dark, light, k, h) => mix(dark, light, Math.min(1, Math.max(0, k + (h - 0.5) * 0.36)));
