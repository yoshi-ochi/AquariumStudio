import * as THREE from 'three';

/**
 * 枝の骨組み（点と太さの列）を、太さの変わる筒の網にする。
 * chains: [{ pts: [{ p: Vector3, r }], capStart: bool }]。端は平らにふさぐ（折れた流木の切り口）
 */
export function buildTubes(chains, { maxRadial = 9, minRadial = 4, rRef = 0.05 } = {}) {
  const pos = [], idx = [];
  const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), tmp = new THREE.Vector3();
  for (const ch of chains) {
    const pts = ch.pts;
    if (pts.length < 2) continue;
    const rMax = Math.max(...pts.map((q) => q.r));
    const seg = Math.round(THREE.MathUtils.clamp((rMax / rRef) * maxRadial, minRadial, maxRadial));
    const base = pos.length / 3;
    // 平行移動フレーム（ねじれない輪）
    T.subVectors(pts[1].p, pts[0].p).normalize();
    N.set(0, 1, 0);
    if (Math.abs(T.dot(N)) > 0.9) N.set(1, 0, 0);
    N.sub(tmp.copy(T).multiplyScalar(T.dot(N))).normalize();
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)].p, b = pts[Math.min(pts.length - 1, i + 1)].p;
      const T2 = tmp.subVectors(b, a).normalize().clone();
      N.sub(T2.clone().multiplyScalar(T2.dot(N))).normalize();
      T.copy(T2);
      B.crossVectors(T, N);
      for (let s = 0; s < seg; s++) {
        const th = (s / seg) * Math.PI * 2;
        const c = Math.cos(th) * pts[i].r, sn = Math.sin(th) * pts[i].r;
        pos.push(pts[i].p.x + N.x * c + B.x * sn, pts[i].p.y + N.y * c + B.y * sn, pts[i].p.z + N.z * c + B.z * sn);
      }
    }
    for (let i = 0; i < pts.length - 1; i++) {
      for (let s = 0; s < seg; s++) {
        const a = base + i * seg + s, b = base + i * seg + ((s + 1) % seg);
        const c = a + seg, d = b + seg;
        idx.push(a, b, c, b, d, c);
      }
    }
    // 先端：平らな切り口
    const cap = (ring, center, flip) => {
      const ci = pos.length / 3;
      pos.push(center.x, center.y, center.z);
      for (let s = 0; s < seg; s++) {
        const a = base + ring * seg + s, b = base + ring * seg + ((s + 1) % seg);
        flip ? idx.push(ci, b, a) : idx.push(ci, a, b);
      }
    };
    cap(pts.length - 1, pts[pts.length - 1].p, false);
    if (ch.capStart) cap(0, pts[0].p, true);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}
