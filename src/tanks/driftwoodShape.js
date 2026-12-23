import * as THREE from 'three';

/**
 * 流木の1本（幹・枝）の形：先へ細くなり、ねじれた木目の溝とこぶがあり、両端は折れた切り口。
 * 模様は「根元からの割合と周りの角度」で決めるので、伸ばしたり動かしたりしても崩れない。
 */
const SIDES = 9;
const BARK = new THREE.Color(0x6e4b30);
const RIDGE = new THREE.Color(0xa37d55);
const GROOVE = new THREE.Color(0x33210f);
const HEART = new THREE.Color(0xb0906a);

const bell = (d, w) => Math.exp(-(d * d) / (w * w));

export function driftwoodGeometry(pts, r, index) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const len = curve.getLength();
  const rings = Math.max(6, Math.round(len * 55));
  const { normals, binormals } = curve.computeFrenetFrames(rings, false);
  const phase = index * 2.17 + 0.6;
  const twist = 2.6 + (index % 3) * 0.9;
  const knots = [0, 1].map((k) => ({ t: 0.25 + 0.45 * k + 0.1 * Math.sin(phase * (k + 2)), a: phase * (3 + k * 2) }));
  const trunk = index === 0;

  const pos = [];
  const col = [];
  const c = new THREE.Color();
  const push = (p, color) => {
    pos.push(p.x, p.y, p.z);
    col.push(color.r, color.g, color.b);
  };
  const grid = [];
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const center = curve.getPointAt(t);
    // 根元は太く張り、先は細い
    const taper = (trunk ? 1.16 : 1.3) - (trunk ? 0.56 : 0.72) * t + 0.22 * bell(t, 0.09);
    const ring = [];
    for (let j = 0; j < SIDES; j++) {
      const a = (j / SIDES) * Math.PI * 2;
      const g = a + t * twist; // ねじれた木目
      const grain = 0.6 * Math.sin(g * 3 + phase) + 0.4 * Math.sin(g * 5 - t * 9 + phase * 2);
      let knot = 0;
      for (const k of knots) knot += bell(t - k.t, 0.06) * bell(Math.atan2(Math.sin(a - k.a), Math.cos(a - k.a)), 0.6);
      const gnarl = 0.1 * Math.sin(t * 17 + phase * 3) + 0.07 * Math.sin(t * 31 + a * 2 + phase);
      const rad = r * taper * (1 + 0.2 * grain + gnarl + 0.45 * knot);
      const p = center.clone()
        .addScaledVector(normals[i], Math.cos(a) * rad)
        .addScaledVector(binormals[i], Math.sin(a) * rad);
      c.copy(BARK).lerp(grain > 0 ? RIDGE : GROOVE, Math.min(1, Math.abs(grain)));
      c.lerp(GROOVE, Math.min(0.8, knot));
      c.multiplyScalar(0.88 + 0.24 * (0.5 + 0.5 * Math.sin(t * 23 + a + phase * 5)));
      ring.push({ p, c: c.clone() });
    }
    grid.push(ring);
  }

  const idx = [];
  for (let i = 0; i <= rings; i++) for (const v of grid[i]) push(v.p, v.c);
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < SIDES; j++) {
      const a = i * SIDES + j;
      const b = i * SIDES + ((j + 1) % SIDES);
      idx.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
    }
  }
  // 両端：ささくれた折れ口（中は明るい芯の色）
  for (const end of [0, 1]) {
    const ring = grid[end * rings];
    const center = curve.getPointAt(end);
    const out = curve.getTangentAt(end).multiplyScalar(end ? 1 : -1);
    const base = pos.length / 3;
    ring.forEach((v, j) => {
      const jag = r * (0.15 + 0.75 * Math.abs(Math.sin(j * 4.7 + phase * 3 + end))) * (j % 2 ? 1 : 0.35);
      push(v.p.clone().lerp(center, 0.18).addScaledVector(out, jag), v.c.clone().lerp(HEART, 0.6));
    });
    for (const v of ring) push(v.p, v.c);
    push(center.clone().addScaledVector(out, r * 0.1), HEART.clone().multiplyScalar(0.8));
    const mid = base + SIDES * 2;
    for (let j = 0; j < SIDES; j++) {
      const k = (j + 1) % SIDES;
      const [t0, t1, s0, s1] = [base + j, base + k, base + SIDES + j, base + SIDES + k];
      const tris = [[s0, s1, t0], [s1, t1, t0], [t0, t1, mid]];
      for (const tri of tris) idx.push(...(end ? tri : [tri[0], tri[2], tri[1]]));
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
