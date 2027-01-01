import * as THREE from 'three';

/** 保護区のフィールドに置く草木と物の形（fieldProps.js・fieldPropsWild.js）で使う部品：色を塗る・先細りの管・細い葉・でこぼこの球 */
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** 形に色を塗る（頂点ごとに少しむらを付ける）。結合できるように属性をそろえる */
export function paint(geo, hex, r, jit = 0.12) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count;
  const base = new THREE.Color(hex);
  const col = new Float32Array(n * 3);
  let k = 1;
  for (let i = 0; i < n; i++) {
    if (i % 3 === 0) k = 1 + (r() - 0.5) * jit * 2;
    col.set([base.r * k, base.g * k, base.b * k], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

/** 点列に沿う先細りの管 */
export function limb(pts, r0, r1, sides = 5) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const seg = Math.max(3, pts.length * 3);
  const g = new THREE.TubeGeometry(curve, seg, 1, sides, false);
  const p = g.attributes.position;
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    curve.getPointAt(i / seg, c);
    const rad = r0 + (r1 - r0) * (i / seg);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      v.fromBufferAttribute(p, k).sub(c).multiplyScalar(rad).add(c);
      p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}

/** 細い葉：根元 a から、向き d（水平）へ長さ len、立ち上がり up、先が droop だけ垂れる */
export function blade(a, d, len, up, droop, w) {
  const pos = [];
  const side = V(-d.z, 0, d.x);
  const at = (t) => V(a.x + d.x * len * t, a.y + up * t - droop * t * t, a.z + d.z * len * t);
  const N = 4;
  for (let i = 0; i < N; i++) {
    const [p, q] = [at(i / N), at((i + 1) / N)];
    const [wp, wq] = [w * (1 - i / N), w * (1 - (i + 1) / N)];
    const l0 = p.clone().addScaledVector(side, wp);
    const r0 = p.clone().addScaledVector(side, -wp);
    const l1 = q.clone().addScaledVector(side, wq);
    const r1 = q.clone().addScaledVector(side, -wq);
    pos.push(l0, r0, l1, r0, r1, l1);
  }
  const g = new THREE.BufferGeometry().setFromPoints(pos);
  g.computeVertexNormals();
  return g;
}

export const dirOf = (a) => V(Math.cos(a), 0, Math.sin(a));

/** でこぼこの球（葉の茂み・岩） */
export function lump(rx, ry, rz, r, rough = 0.25, detail = 1) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position;
  const seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!seen.has(key)) seen.set(key, 1 + (r() - 0.5) * rough * 2);
    const k = seen.get(key);
    p.setXYZ(i, p.getX(i) * rx * k, p.getY(i) * ry * k, p.getZ(i) * rz * k);
  }
  g.computeVertexNormals();
  return g;
}
