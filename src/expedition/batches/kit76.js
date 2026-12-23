import * as THREE from 'three';
import { loft } from '../creatureKit.js';
import { V, table } from '../creatureArthro.js';

/** 第76弾のヤシガニ・オカヤドカリ・ゴエモンコシオリエビ・ヘイケガニで共有する部品（起伏のある甲、毛の房） */

export const bump = (x, z, cx, cz, rx, rz) => Math.exp(-(((x - cx) / rx) ** 2) - ((z - cz) / rz) ** 2);
/** 点 (x, z) から線分 a–b までの距離 */
export const segDist = (x, z, [ax, az], [bx, bz]) => {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};
/** 折れ線までの距離（|z| で渡せば左右対称） */
export const lineDist = (x, z, pts) => pts.slice(1).reduce((d, b, i) => Math.min(d, segDist(x, z, pts[i], b)), Infinity);

/**
 * 起伏のある体：輪切りの表 rows [x, 芯の高さ, 上, 下, 半幅] から1枚の面を張る。relief(x, z) は背の側だけに足す高さ。
 * hexFn(x, z, up, i, j)：up は背 1 → 腹 -1。at(x, deg, side) は面の上の点（deg：背 0 → 腹 180）と外向き
 */
export function reliefBody(rows, { N = 20, pw = 0.85, ph = 0.8, relief = () => 0, hexFn }) {
  const T = table([...rows].sort((a, b) => a[0] - b[0]));
  const point = (x, a) => {
    const [cy, top, bot, w] = T(x);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const z = Math.sign(s) * Math.abs(s) ** pw * w;
    const y = cy + (c > 0 ? c ** ph * top : -(Math.abs(c) ** ph) * bot);
    return [x, y + relief(x, z) * Math.max(0, c) ** 0.5, z];
  };
  const rings = rows.map(([x]) => Array.from({ length: N }, (_, i) => point(x, (i / N) * Math.PI * 2)));
  const g = loft(rings, (j, i) => {
    const q = [rings[j][i], rings[j][(i + 1) % N], rings[j + 1][i], rings[j + 1][(i + 1) % N]];
    const [x, , z] = [0, 1, 2].map((k) => q.reduce((s, p) => s + p[k], 0) / 4);
    return hexFn(x, z, Math.cos(((i + 0.5) / N) * Math.PI * 2), i, j);
  });
  const at = (x, deg, side = 1) => {
    const a = (deg * Math.PI) / 180;
    const f = (u, b) => { const p = point(u, b); return V([p[0], p[1], p[2] * side]); };
    const p = f(x, a);
    const n = f(x + 0.006, a).sub(f(x - 0.006, a)).cross(f(x, a + 0.04).sub(f(x, a - 0.04))).normalize();
    const [cy] = T(x);
    if (n.dot(new THREE.Vector3(0, p.y - cy, p.z)) < 0) n.negate();
    return { p: p.toArray(), n: n.toArray() };
  };
  return { g, at };
}

/** 毛の房：根元 p から向き d へ、少し開いた細い三角錐を k 本。1本6面以下 */
export function tuft(p, d, len, { k = 3, r = 0.008, fan = 0.35, across = [1, 0, 0], hexFn, sag = 0.25 }) {
  const D = V(d).normalize();
  const A = V(across).addScaledVector(D, -V(across).dot(D)).normalize();
  const B = new THREE.Vector3().crossVectors(D, A);
  return Array.from({ length: k }, (_, q) => {
    const u = k > 1 ? (q / (k - 1)) * 2 - 1 : 0;
    const dir = D.clone().addScaledVector(A, u * fan).normalize();
    const root = V(p).addScaledVector(A, u * r * k * 0.7);
    const l = len * (1 - 0.22 * Math.abs(u) + 0.12 * (q % 2));
    const mid = root.clone().addScaledVector(dir, l * 0.5);
    const end = root.clone().addScaledVector(dir, l).add(new THREE.Vector3(0, -sag * l * 0.5, 0));
    const ring = (c, m) => [0, 1, 2].map((i) => { const a = (i / 3) * Math.PI * 2 + q; return c.clone().addScaledVector(A, Math.cos(a) * m).addScaledVector(B, Math.sin(a) * m).toArray(); });
    return loft([ring(root, r), ring(mid, r * 0.8), ring(end, r * 0.08)], (j) => hexFn(j, q), { capStart: false, capEnd: false });
  });
}
