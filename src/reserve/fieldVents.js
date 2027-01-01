import * as THREE from 'three';
import { buildProp } from './fieldProps.js';

/**
 * 深海の熱水の煙突（チムニー）と、先から立ちのぼる黒い煙。生き物は置かない。
 * e = { kind: 'vents', groups（かたまりの数）, n（煙突の数）, r: [内, 外]（中心からの距離 m）, scale: [小, 大] }
 * 煙は全部の煙突をまとめて1回の描画命令の点（1本 PUFF 個）。下から上へくり返し昇り、広がりながら薄れる
 */
const PUFF = 46;
const RISE = 9; // 煙が昇る高さ（m）

export function buildVents(f, e, rand, heightAt, uni) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  const geos = Array.from({ length: 3 }, () => buildProp('chimney', rand));
  const hubs = Array.from({ length: e.groups }, (_, i) => {
    const a = ((i + rand() * 0.6) / e.groups) * Math.PI * 2;
    const d = e.r[0] + rand() * (e.r[1] - e.r[0]);
    return [Math.cos(a) * d, Math.sin(a) * d];
  });
  const solids = [];
  const tips = [];
  const lists = geos.map(() => []);
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < e.n; i++) {
    const [hx, hz] = hubs[i % hubs.length];
    const main = i < hubs.length; // かたまりの1本目がいちばん高い
    const a = rand() * Math.PI * 2;
    const d = main ? 0 : 1.2 + rand() * 1.8;
    const [x, z] = [hx + Math.cos(a) * d, hz + Math.sin(a) * d];
    const s = main ? e.scale[1] * (0.8 + rand() * 0.2) : e.scale[0] + rand() * (e.scale[1] - e.scale[0]) * 0.5;
    const y = heightAt(x, z) - 0.1;
    lists[i % geos.length].push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, rand() * 6.28), new THREE.Vector3(s, s, s)));
    solids.push({ x, z, r: 0.5 * s, top: y + 3.2 * s });
    tips.push([x, y + 3.15 * s, z, s]);
  }
  const meshes = geos.map((g, k) => {
    const m = new THREE.InstancedMesh(g, mat, lists[k].length);
    lists[k].forEach((m4, i) => m.setMatrixAt(i, m4));
    m.frustumCulled = false;
    return m;
  });

  const N = tips.length * PUFF;
  const pos = new Float32Array(N * 3);
  const info = new Float32Array(N * 3);
  tips.forEach(([x, y, z, s], i) => {
    for (let k = 0; k < PUFF; k++) {
      pos.set([x, y, z], (i * PUFF + k) * 3);
      info.set([(k + rand()) / PUFF, rand() * 6.28, s], (i * PUFF + k) * 3);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aInfo', new THREE.BufferAttribute(info, 3));
  const smoke = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: { ...uni, uPx: { value: 1 } },
    vertexShader: `attribute vec3 aInfo; uniform float uTime; uniform float uPx; uniform float uNear; uniform float uFar; varying float vA; varying float vT;
      void main() {
        float t = fract(aInfo.x + uTime * 0.045);
        vec3 p = position;
        p.y += t * ${RISE.toFixed(1)} * (0.6 + 0.4 * aInfo.z);
        float wide = (0.06 + t * 1.3) * aInfo.z * 0.7;
        p.x += sin(aInfo.y + uTime * 0.3 + t * 5.0) * wide + t * t * 1.6;
        p.z += cos(aInfo.y * 1.7 + uTime * 0.24 + t * 4.0) * wide;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float d = -mv.z;
        vT = t;
        vA = smoothstep(0.0, 0.04, t) * pow(1.0 - t, 1.3) * (1.0 - smoothstep(uNear, uFar * 0.8, d)) * smoothstep(0.3, 1.5, d);
        gl_PointSize = min(uPx * 620.0 * (0.14 + t * 0.9) * aInfo.z / max(d, 0.5), 260.0 * uPx);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying float vA; varying float vT;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(mix(vec3(0.05, 0.055, 0.06), vec3(0.16, 0.19, 0.22), vT), smoothstep(0.5, 0.05, r) * vA * 0.5);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
  }));
  smoke.frustumCulled = false;
  smoke.renderOrder = 5;
  smoke.userData.setPixel = (px) => (smoke.material.uniforms.uPx.value = px);
  return {
    objects: [...meshes, smoke],
    solids,
    dispose: () => {
      for (const m of meshes) m.geometry.dispose(), m.dispose();
      mat.dispose();
      geo.dispose();
      smoke.material.dispose();
    },
  };
}
