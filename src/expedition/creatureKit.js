import * as THREE from 'three';

/** 組み立ての部品で共有する小さな道具（creatureSoft と、そこから分けた体形のファイルが使う） */
export const at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

/** a から b へ伸びる細い円柱 */
export function rod(solid, r0, r1, a, b, hex, seg = 6) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const m = new THREE.Matrix4().compose(A.clone().lerp(B, 0.5), q, new THREE.Vector3(1, 1, 1));
  return solid(new THREE.CylinderGeometry(r1, r0, len, seg, 1), hex, m);
}

export function eyes(solid, x, y, z, r, hex = 0x0c1014) {
  return [-1, 1].map((s) => solid(new THREE.SphereGeometry(r, 7, 5), hex, at(x, y, s * z)));
}

/**
 * 曲がった管（触手・首・脚）。path(v) → [x, y, z]、radius(v)、color(v, a) → hex。
 * 断面は path の進む向きに直角な円。nu 本の縦の線、nv 個の輪
 */
export function tube(grid, path, radius, color, nu = 5, nv = 8) {
  const P = (v) => new THREE.Vector3(...path(Math.min(1, Math.max(0, v))));
  const up = new THREE.Vector3(0, 1, 0);
  return grid(nu, nv, (u, v) => {
    const p = P(v);
    const d = P(v + 0.02).sub(P(v - 0.02)).normalize();
    const side = Math.abs(d.dot(up)) > 0.95 ? new THREE.Vector3(1, 0, 0) : up;
    const n1 = new THREE.Vector3().crossVectors(d, side).normalize();
    const n2 = new THREE.Vector3().crossVectors(d, n1).normalize();
    const a = u * Math.PI * 2;
    const r = radius(v);
    p.addScaledVector(n1, Math.cos(a) * r).addScaledVector(n2, Math.sin(a) * r);
    return [p.x, p.y, p.z, color(v, a)];
  });
}

const A = new THREE.Color();
const B = new THREE.Color();
/** 2色を混ぜる（t=0 で a、1 で b） */
export const mix = (a, b, t) => A.set(a).lerp(B.set(b), Math.min(1, Math.max(0, t))).getHex();
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 小さな塊（20面）。房・こぶ・いぼに使う */
export const lump = (solid, r, hex, m) => solid(new THREE.IcosahedronGeometry(r, 0), hex, m);
