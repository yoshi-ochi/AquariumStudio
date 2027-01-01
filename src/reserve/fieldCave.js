import * as THREE from 'three';
import { buildProp } from './fieldProps.js';

/**
 * 海底洞窟の天井：でこぼこの岩の面、垂れ下がる鍾乳石、床の石筍、天井と床をつなぐ石柱、天井の穴から差す光の柱。
 * e = { kind: 'cave', roof（天井の高さ。底から m）, n（鍾乳石の数）, up（石筍の数）, pillars（石柱の数）, hole: [x, z, 半径]（光の差す穴） }
 */
const bump = (x, z) => 0.9 * Math.sin(x * 0.31 + Math.sin(z * 0.23) * 1.7) + 0.7 * Math.sin(z * 0.37 + x * 0.11) + 0.35 * Math.sin((x - z) * 0.83);

export function buildCave(f, e, rand, heightAt, uni) {
  const roofAt = (x, z) => e.roof + 1.4 + bump(x, z) * 0.7;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true, side: THREE.DoubleSide });
  const [hx, hz, hr] = e.hole;

  // 天井の面。穴の所は上へくぼませて抜く
  const roof = new THREE.PlaneGeometry(62, 62, 54, 54).rotateX(Math.PI / 2);
  const p = roof.attributes.position;
  const col = new Float32Array(p.count * 3);
  const [a, b] = [new THREE.Color(0x8d7f67), new THREE.Color(0xb9a988)];
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    const k = Math.max(0, 1 - Math.hypot(x - hx, z - hz) / (hr * 1.6));
    p.setY(i, roofAt(x, z) + k * 9);
    c.lerpColors(a, b, 0.5 + 0.5 * Math.sin(x * 0.7 + z * 0.4)).multiplyScalar(0.85 + rand() * 0.3);
    col.set([c.r, c.g, c.b], i * 3);
  }
  roof.setAttribute('color', new THREE.BufferAttribute(col, 3));
  roof.computeVertexNormals();
  const objects = [new THREE.Mesh(roof, mat)];

  // 鍾乳石・石筍・石柱（同じ形を、上向き・下向き・向かい合わせに置く）
  const geos = Array.from({ length: 3 }, () => buildProp('spire', rand));
  const lists = geos.map(() => []);
  const solids = [];
  const q = new THREE.Quaternion();
  const eu = new THREE.Euler();
  const put = (x, y, z, s, tall, flip) => lists[Math.floor(rand() * 3)].push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromEuler(eu.set(flip ? Math.PI : 0, rand() * 6.28, 0)), new THREE.Vector3(s, s * tall, s)));
  const spot = (clear) => {
    for (let k = 0; ; k++) {
      const [x, z] = [(rand() - 0.5) * 47, (rand() - 0.5) * 47];
      // 入口（手前の中ほど）と光の穴のまわりは空ける
      if (k > 20 || (Math.hypot(x, z - 17.5) > clear && Math.hypot(x - hx, z - hz) > hr + 1.2)) return [x, z];
    }
  };
  for (let i = 0; i < e.n; i++) {
    const [x, z] = spot(2.5);
    const [s, tall] = [0.5 + rand() ** 2 * 1.1, 0.7 + rand() * 0.6];
    const y = roofAt(x, z) + 0.25;
    put(x, y, z, s, tall, true);
    solids.push({ x, z, r: 0.42 * s, top: y, bottom: y - 3 * s * tall });
  }
  for (let i = 0; i < e.up; i++) {
    const [x, z] = spot(4);
    const [s, tall] = [0.5 + rand() ** 2 * 1, 0.6 + rand() * 0.6];
    const y = heightAt(x, z);
    put(x, y - 0.1, z, s, tall, false);
    solids.push({ x, z, r: 0.5 * s, top: y + 2.9 * s * tall });
  }
  for (let i = 0; i < e.pillars; i++) {
    const [x, z] = spot(7);
    const [y0, y1] = [heightAt(x, z) - 0.2, roofAt(x, z) + 0.3];
    const s = 1.5 + rand() * 0.9;
    const tall = ((y1 - y0) * 0.6) / (3.05 * s);
    put(x, y0, z, s, tall, false);
    put(x, y1, z, s, tall, true);
    solids.push({ x, z, r: 0.5 * s, top: y1 });
  }
  geos.forEach((g, k) => {
    const m = new THREE.InstancedMesh(g, mat, lists[k].length);
    lists[k].forEach((m4, i) => m.setMatrixAt(i, m4));
    m.frustumCulled = false;
    objects.push(m);
  });

  // 穴から差す光：ゆらぐ光の柱と、床の明るい円。まわりの岩も照らす
  const H = e.roof + 6;
  const shaftMat = new THREE.ShaderMaterial({
    uniforms: { ...uni, uH: { value: H } },
    vertexShader: 'varying vec3 vL; varying vec3 vN2; varying vec3 vW; void main() { vL = position; vN2 = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; uniform float uH; varying vec3 vL; varying vec3 vN2; varying vec3 vW;
      void main() {
        float a = atan(vL.z, vL.x);
        float y = vL.y / uH + 0.5;
        float band = 0.6 + 0.25 * sin(a * 5.0 + uTime * 0.35) + 0.15 * sin(a * 11.0 - uTime * 0.5);
        vec3 V = normalize(cameraPosition - vW);
        float soft = pow(abs(dot(normalize(vec3(V.x, 0.0, V.z)), normalize(vec3(vN2.x, 0.0, vN2.z)))), 1.6);
        float d = distance(vW, cameraPosition);
        gl_FragColor = vec4(vec3(0.5, 0.82, 0.92), band * soft * (0.07 + 0.2 * y) * smoothstep(0.3, 2.5, d) * (1.0 - smoothstep(20.0, 52.0, d)));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
  const shaftGeo = new THREE.CylinderGeometry(hr * 0.9, hr * 1.25, H, 36, 1, true);
  const shaft = new THREE.Mesh(shaftGeo, shaftMat);
  shaft.position.set(hx, H / 2, hz);
  const poolMat = new THREE.ShaderMaterial({
    uniforms: { ...uni },
    vertexShader: 'varying vec2 vP; void main() { vP = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; varying vec2 vP;
      void main() {
        float r = length(vP);
        float w = 0.75 + 0.25 * sin(vP.x * 9.0 + uTime * 0.8 + sin(vP.y * 7.0 - uTime * 0.6) * 1.5);
        gl_FragColor = vec4(vec3(0.62, 0.86, 0.88), smoothstep(1.0, 0.35, r) * w * 0.42);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const poolGeo = new THREE.PlaneGeometry(hr * 3.2, hr * 3.2, 14, 14).rotateX(-Math.PI / 2);
  const pp = poolGeo.attributes.position;
  for (let i = 0; i < pp.count; i++) pp.setY(i, heightAt(pp.getX(i) + hx, pp.getZ(i) + hz) + 0.06);
  const pool = new THREE.Mesh(poolGeo, poolMat);
  pool.position.set(hx, 0, hz);
  shaft.renderOrder = pool.renderOrder = 5;
  const glow = new THREE.PointLight(0x9fdcec, 60, 22, 1.6);
  glow.position.set(hx, e.roof * 0.75, hz);
  objects.push(shaft, pool, glow);

  return {
    objects,
    solids,
    dispose: () => {
      for (const o of objects) o.isInstancedMesh && o.dispose();
      for (const g of [roof, shaftGeo, poolGeo, ...geos]) g.dispose();
      for (const m of [mat, shaftMat, poolMat]) m.dispose();
    },
  };
}
