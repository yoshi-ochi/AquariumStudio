import * as THREE from 'three';

/**
 * 保護区のフィールドのいちばん奥（背景の球）。水の上と下で中身を切り替える（uAbove）。
 *   水の下：見下ろした先は深い色、水平はかすみの色（今までどおり）
 *   水の上：地平は白っぽく、真上ほど青い空。太陽のまわりの光と、ゆっくり流れる薄い雲（風が強いほど多い）。地平より下は遠くの海の色
 */
/**
 * 水の上の空の色（向き d）。背景の球と、水中から水面の窓（スネルの窓）越しに見上げた空（fieldSurface.js）で同じものを使う。
 * top・hor：真上・地平の色、sea：地平より下（遠くの海）、sun：太陽の向き、cloud：雲の量 0〜1、t：時刻（雲が流れる）
 */
export const SKY_GLSL = `
float skyHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float skyNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(skyHash(i), skyHash(i + vec2(1.0, 0.0)), f.x), mix(skyHash(i + vec2(0.0, 1.0)), skyHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec3 airSky(vec3 d, vec3 top, vec3 hor, vec3 sea, vec3 sun, float cloud, float t) {
  if (d.y < 0.0) return mix(hor, sea * 1.1, smoothstep(0.0, -0.25, d.y));
  vec3 col = mix(hor, top, pow(smoothstep(0.0, 0.85, d.y), 0.6));
  float s = max(dot(d, sun), 0.0);
  col += vec3(1.0, 0.95, 0.82) * (pow(s, 900.0) * 6.0 + pow(s, 12.0) * 0.18);
  // 薄い雲：空を平面に写した座標で、3つのまだらを重ねる。量は風につれて変わる（cloud。fieldWeather.js）
  vec2 c = d.xz / max(d.y, 0.08) * 1.4 + vec2(t * 0.01, t * 0.004);
  float cl = skyNoise(c) * 0.6 + skyNoise(c * 2.7) * 0.3 + skyNoise(c * 6.1) * 0.1;
  float lo = mix(0.68, 0.42, cloud);
  return mix(col, vec3(1.0), smoothstep(lo, lo + 0.3, cl) * 0.55 * smoothstep(0.02, 0.25, d.y));
}
`;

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
      ${SKY_GLSL}
      void main() {
        vec3 d = normalize(vD);
        vec3 col;
        if (uAbove < 0.5) {
          col = mix(uFog, uDeepBelow, smoothstep(0.02, -0.75, d.y));
        } else {
          col = airSky(d, uTop, uHorizon, uSea, uSun, uCloud, uTime);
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
