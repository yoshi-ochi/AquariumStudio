import * as THREE from 'three';

/**
 * 保護区のフィールドのいちばん奥（背景の球）。水の上と下で中身を切り替える（uAbove）。
 *   水の下：見下ろした先は深い色、水平はかすみの色（今までどおり）
 *   水の上：地平は白っぽく、真上ほど青い空。太陽のまわりの光と、ゆっくり流れる薄い雲（風が強いほど多い）。地平より下は遠くの海の色
 */
export function buildSkyDome(f) {
  const a = f.air;
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uFog: { value: new THREE.Color(f.fog) }, uDeepBelow: { value: new THREE.Color(f.deep) },
      uTop: { value: new THREE.Color(a.top) }, uHorizon: { value: new THREE.Color(a.horizon) }, uSea: { value: new THREE.Color(a.deep) },
      uSun: { value: new THREE.Vector3(...a.sun).normalize() }, uAbove: { value: 0 }, uTime: { value: 0 }, uCloud: { value: 0.5 },
    },
    vertexShader: `varying vec3 vD; void main() { vD = normalize(position); vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `uniform vec3 uFog; uniform vec3 uDeepBelow; uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uSea; uniform vec3 uSun; uniform float uAbove; uniform float uTime; uniform float uCloud; varying vec3 vD;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        vec3 d = normalize(vD);
        vec3 col;
        if (uAbove < 0.5) {
          col = mix(uFog, uDeepBelow, smoothstep(0.02, -0.75, d.y));
        } else if (d.y < 0.0) {
          col = mix(uHorizon, uSea * 1.1, smoothstep(0.0, -0.25, d.y));
        } else {
          col = mix(uHorizon, uTop, pow(smoothstep(0.0, 0.85, d.y), 0.6));
          float s = max(dot(d, uSun), 0.0);
          col += vec3(1.0, 0.95, 0.82) * (pow(s, 900.0) * 6.0 + pow(s, 12.0) * 0.18);
          // 薄い雲：空を平面に写した座標で、2つのまだらを重ねる
          vec2 c = d.xz / max(d.y, 0.08) * 1.4 + vec2(uTime * 0.01, uTime * 0.004);
          float cl = vnoise(c) * 0.6 + vnoise(c * 2.7) * 0.3 + vnoise(c * 6.1) * 0.1;
          // 雲の量は風につれて変わる（uCloud。fieldWeather.js）
          float lo = mix(0.68, 0.42, uCloud);
          col = mix(col, vec3(1.0), smoothstep(lo, lo + 0.3, cl) * 0.55 * smoothstep(0.02, 0.25, d.y));
        }
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mat);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return mesh;
}
