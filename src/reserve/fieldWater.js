import * as THREE from 'three';
import { mulberry32 } from '../tanks/random.js';
import { FIELD } from './fieldData.js';

/**
 * 保護区のフィールドの水の中の部品：光の筋・漂う粒（底と陸は fieldLand.js、水面は fieldSurface.js、空は fieldSky.js）。
 * どれも描画命令は1回ずつ。透ける物は depthWrite: false、板は裏からも見えるので DoubleSide。
 * uni は共通の uniform（uTime・uFog・uNear・uFar）。遠くは uFog の色にかすませる
 */

/** 光の筋：水面から差し込む細い板を十字に組んだ物をまとめて1つに（加算で重ねる） */
export function buildRays(f, uni, seed) {
  const r = mulberry32(seed * 53 + 9);
  const N = 26;
  const pos = [];
  const uv = [];
  const ph = [];
  const idx = [];
  const len = Math.min(f.depth, 26);
  for (let i = 0; i < N; i++) {
    const x = (r() * 2 - 1) * FIELD.half * 1.3;
    const z = (r() * 2 - 1) * FIELD.half * 1.3;
    const w = 0.5 + r() * 1.3;
    const lean = [(r() - 0.5) * 3, (r() - 0.5) * 3];
    const phase = r() * 6.28;
    for (const a of [0, Math.PI / 2]) {
      const dx = Math.cos(a) * w;
      const dz = Math.sin(a) * w;
      const b = pos.length / 3;
      pos.push(x - dx, f.depth, z - dz, x + dx, f.depth, z + dz, x + dx + lean[0], f.depth - len, z + dz + lean[1], x - dx + lean[0], f.depth - len, z - dz + lean[1]);
      uv.push(0, 1, 1, 1, 1, 0, 0, 0);
      ph.push(phase, phase, phase, phase);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aPh', new THREE.Float32BufferAttribute(ph, 1));
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...uni, uSky: { value: new THREE.Color(f.sky) }, uK: { value: f.rays } },
    vertexShader: `attribute float aPh; uniform float uTime; varying vec2 vUv; varying float vF; varying vec3 vW;
      void main() {
        vUv = uv;
        vF = 0.55 + 0.45 * sin(uTime * 0.5 + aPh);
        vec3 p = position;
        p.xz += (1.0 - uv.y) * vec2(sin(uTime * 0.23 + aPh), cos(uTime * 0.19 + aPh * 1.7)) * 0.6;
        vec4 w = modelMatrix * vec4(p, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `uniform vec3 uSky; uniform float uK; uniform float uNear; uniform float uFar; varying vec2 vUv; varying float vF; varying vec3 vW;
      void main() {
        float side = 1.0 - abs(vUv.x * 2.0 - 1.0);
        float a = side * side * smoothstep(0.0, 0.5, vUv.y) * smoothstep(1.0, 0.75, vUv.y) * vF * uK * 0.3 * (1.0 - smoothstep(uNear, uFar, distance(vW, cameraPosition)));
        gl_FragColor = vec4(uSky * a, 1.0);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return mesh;
}

/** 漂う粒（マリンスノー）：泳ぐ人のまわり BOX m の箱の中をくり返す。進んだ感じが分かる */
export function buildSnow(f, uni, seed) {
  const BOX = 18;
  const r = mulberry32(seed * 29 + 1);
  const n = f.snow;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) pos[i] = r() * BOX;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...uni, uBox: { value: BOX }, uTop: { value: f.depth }, uPx: { value: 1 } },
    vertexShader: `uniform float uTime; uniform float uBox; uniform float uPx; varying float vA;
      void main() {
        vec3 drift = vec3(uTime * 0.05, -uTime * 0.03, uTime * 0.035) + 0.15 * sin(position.yzx * 3.0 + uTime * 0.4);
        vec3 p = mod(position + drift - cameraPosition + uBox * 0.5, uBox) - uBox * 0.5 + cameraPosition;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float d = -mv.z;
        vA = smoothstep(uBox * 0.5, uBox * 0.3, d) * smoothstep(0.2, 1.0, d);
        gl_PointSize = uPx * (1.2 + fract(position.x * 7.3) * 1.6) * 6.0 / max(d, 0.3);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying float vA;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vec3(1.0), smoothstep(0.5, 0.15, r) * vA * 0.45);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 6;
  pts.userData.setPixel = (px) => (mat.uniforms.uPx.value = px);
  return pts;
}
