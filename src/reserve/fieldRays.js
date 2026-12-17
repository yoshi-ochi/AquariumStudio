import * as THREE from 'three';
import { mulberry32 } from '../tanks/random.js';

/**
 * 光の筋（水中の天使のはしご）。描画命令は1回。
 * 本物の筋は、波のうねりがレンズになって光を集めた所が、水の濁りに照らされて見えるもの。なので：
 * - どの筋も同じ向き：太陽の光が水面で屈折した向き（屈折率 1.333。空気中より真下に近づく）にそろえて平行に差す
 * - 水面から下へ行くほど、水に吸われて弱まる（区画の見通し f.far で長さが変わる）
 * - 波のレンズが動くので、筋は1本ずつ明るくなったり消えたりを数秒でくり返し、横へもゆっくり流れる
 * - 光源（太陽）の方を見上げると明るい（水の中の粒は光を前へ散らす）。雲が多い日と、風で水面が荒れた日は弱い
 * 筋は泳ぐ人のまわり BOX m の中に置き、泳ぐ人についてくる（置き直す所は遠くて薄いので目立たない）。
 * 板は太陽の光の向きを軸に、いつも見ている人の方へ向ける（細い光の柱に見える）
 */
const BOX = 34;

export function buildRays(f, uni, seed) {
  const r = mulberry32(seed * 53 + 9);
  const N = 110;
  // 屈折した光の向き（下向き）
  const sun = new THREE.Vector3(...f.air.sun).normalize();
  const inc = sun.clone().negate();
  const eta = 1 / 1.333;
  const ci = -inc.y;
  const k = 1 - eta * eta * (1 - ci * ci);
  const D = inc.clone().multiplyScalar(eta).add(new THREE.Vector3(0, 1, 0).multiplyScalar(eta * ci - Math.sqrt(k))).normalize();
  const len = Math.min(f.depth / -D.y, f.far * 0.9);

  const base = [];
  const side = [];
  const info = [];
  const idx = [];
  for (let i = 0; i < N; i++) {
    const x = r() * BOX;
    const z = r() * BOX;
    const w = (0.2 + Math.pow(r(), 2) * 1.3) * Math.min(1, Math.max(0.45, f.depth / 20)); // 浅い海は筋が細い
    const ph = r() * 100;
    const l = len * (0.55 + r() * 0.45);
    const b = side.length / 2;
    for (const [s, a] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
      base.push(x, z);
      side.push(s, a);
      info.push(w, ph, l);
    }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const geo = new THREE.BufferGeometry();
  // position は使わない（向きと場所は頂点の計算で決める）が、three.js は position が要る
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 4 * 3), 3));
  geo.setAttribute('aBase', new THREE.Float32BufferAttribute(base, 2));
  geo.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 2));
  geo.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 3));
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...uni,
      uSky: { value: new THREE.Color(f.sky) },
      uK: { value: f.rays },
      uDir: { value: D },
      uTop: { value: f.depth },
      uBox: { value: BOX },
      uAtten: { value: f.far * 0.45 },
      uCloud: { value: 0.5 },
      uRough: { value: 1 },
    },
    vertexShader: `attribute vec2 aBase; attribute vec2 aSide; attribute vec3 aInfo;
      uniform float uTime; uniform vec3 uDir; uniform float uTop; uniform float uBox; uniform float uRough;
      varying vec2 vS; varying float vAlong; varying float vLight; varying vec3 vW; varying float vEdge;
      float h1(float n) { return fract(sin(n) * 43758.5453); }
      void main() {
        // 泳ぐ人を通る光の筋の、水面での入り口を中心に、BOX の中でくり返す
        float t = (uTop - cameraPosition.y) / -uDir.y;
        vec2 c = cameraPosition.xz - uDir.xz * t;
        vec2 drift = vec2(uTime * 0.12, uTime * 0.05) + vec2(sin(uTime * 0.07 + aInfo.y), cos(uTime * 0.05 + aInfo.y)) * 1.5;
        vec2 e = mod(aBase + drift - c + uBox * 0.5, uBox) - uBox * 0.5;
        vEdge = smoothstep(uBox * 0.5, uBox * 0.3, length(e));
        vec3 top = vec3(c.x + e.x, uTop, c.y + e.y);
        float L = aInfo.z;
        vec3 p = top + uDir * L * aSide.y;
        // 軸のまわりで、見ている人の方へ向ける
        vec3 toCam = cameraPosition - p;
        vec3 rgt = normalize(cross(uDir, toCam));
        // 筋は下へ行くほど少し広がる（波のレンズの焦点を過ぎると光が開く）
        float w = aInfo.x * (0.7 + 0.6 * aSide.y);
        p += rgt * aSide.x * w;
        vW = p;
        vS = aSide;
        vAlong = aSide.y * L;
        // 明るさのゆらぎ：数秒で現れては消える。荒れた水面ほど速く、細かく変わる
        float sp = 0.35 + 0.25 * uRough;
        float a = sin(uTime * sp + aInfo.y) * 0.5 + 0.5;
        float b = sin(uTime * sp * 2.3 + aInfo.y * 1.7) * 0.5 + 0.5;
        vLight = smoothstep(0.25, 0.9, a * 0.65 + b * 0.35) * (0.55 + 0.45 * h1(aInfo.y));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform vec3 uSky; uniform float uK; uniform float uNear; uniform float uFar; uniform vec3 uDir; uniform float uAtten; uniform float uCloud; uniform float uRough;
      varying vec2 vS; varying float vAlong; varying float vLight; varying vec3 vW; varying float vEdge;
      void main() {
        // 横の断面：中ほどが明るく、ふちはやわらかく消える
        float x = vS.x;
        float across = exp(-x * x * 3.5) - exp(-3.5);
        // 縦：水面のすぐ下から現れ、深く行くほど吸われて弱まる。先は消える
        float along = smoothstep(0.0, 1.2, vAlong) * exp(-vAlong / uAtten) * smoothstep(1.0, 0.7, vS.y);
        vec3 V = normalize(vW - cameraPosition);
        // 光源の方を見上げると明るい（前へ散る）
        float phase = 0.35 + 1.1 * pow(max(dot(V, -uDir), 0.0), 4.0);
        float dist = distance(vW, cameraPosition);
        float fade = (1.0 - smoothstep(uNear, uFar, dist)) * smoothstep(2.0, 7.0, dist);
        float k = uK * 1.4 * (1.2 - 0.75 * uCloud) * (1.15 - 0.25 * uRough);
        float a = across * along * phase * fade * vLight * vEdge * k;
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
