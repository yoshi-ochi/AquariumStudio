import * as THREE from 'three';
import { mulberry32 } from '../tanks/random.js';

/**
 * 保護区のフィールドの水の中の部品：漂う粒（光の筋は fieldRays.js、底と陸は fieldLand.js、水面は fieldSurface.js、空は fieldSky.js）。
 * どれも描画命令は1回ずつ。透ける物は depthWrite: false、板は裏からも見えるので DoubleSide。
 * uni は共通の uniform（uTime・uFog・uNear・uFar）。遠くは uFog の色にかすませる
 */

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
    vertexShader: `uniform float uTime; uniform float uBox; uniform float uPx; uniform vec2 uFlow; varying float vA;
      void main() {
        vec3 drift = vec3(uTime * 0.05, -uTime * 0.03, uTime * 0.035) + 0.15 * sin(position.yzx * 3.0 + uTime * 0.4) + vec3(uFlow.x, 0.0, uFlow.y) * uTime * 0.5;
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
