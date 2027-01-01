import * as THREE from 'three';

/**
 * 水平線の山や島（水の上から見える遠景）。1つの峰は、尖りにむらを付けた低い円すい。空気のかすみで薄くなる。
 * f.skyline：{ color, snow（峰の雪の色。無ければ null）, peaks: [[向き rad（0 が +z、π が -z）, 幅の割合, 高さ m]] }
 */
const DIST = 185;

export function buildSkyline(f, rand) {
  const { color, snow, peaks } = f.skyline;
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const base = new THREE.Color(color);
  const white = snow !== null && snow !== undefined ? new THREE.Color(snow) : null;
  const meshes = peaks.flatMap(([dir, width, height]) =>
    // 主峰の両わきに低い峰を添えて、稜線にする
    [[0, 1, 1], [-0.55, 0.75, 0.62], [0.6, 0.85, 0.5]].map(([off, wk, hk]) => {
      const R = width * 70 * wk;
      const H = height * hk;
      // three r169 の ConeGeometry は縦に分けると面が半分抜けるので、上の半径をごく小さくした円柱で作る
      const geo = new THREE.CylinderGeometry(R * 1e-4, R, H, 18, 5, true).translate(0, H / 2, 0);
      const p = geo.attributes.position;
      const col = new Float32Array(p.count * 3);
      const jag = new Map();
      for (let i = 0; i < p.count; i++) {
        const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 10)).join(); // 同じ所の点（継ぎ目・頂）は同じだけ動かす
        if (!jag.has(key)) jag.set(key, [1 + (rand() - 0.5) * 0.5, (rand() - 0.5) * H * 0.16]);
        const [k, dy] = jag.get(key);
        const y = p.getY(i);
        p.setXYZ(i, p.getX(i) * k, y > 0 ? y + dy : y - 1, p.getZ(i) * k);
        const c = white && y / H + dy / H > 0.38 ? white : base;
        const shade = p.getX(i) > 0 ? 1.08 : 0.92;
        col.set([c.r * shade, c.g * shade, c.b * shade], i * 3);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const mesh = new THREE.Mesh(geo, mat);
      const a = dir + off * width * 0.45;
      mesh.position.set(Math.sin(a) * DIST, f.depth - 0.3, Math.cos(a) * DIST);
      mesh.scale.z = 0.5;
      mesh.rotation.y = a;
      return mesh;
    }),
  );
  return {
    objects: meshes,
    dispose: () => {
      for (const m of meshes) m.geometry.dispose();
      mat.dispose();
    },
  };
}
