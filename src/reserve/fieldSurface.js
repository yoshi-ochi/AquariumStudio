import * as THREE from 'three';
import { WAVE_GLSL } from './fieldWaves.js';
import { isMobile, QUALITY } from '../core/quality.js';

/**
 * 保護区のフィールドの水面。Gerstner 波で頂点を動かし、法線と白波は画素ごとに同じ波から計算し直す（格子より細かい波もくっきり出る）。
 *   上から：空の映り込み（フレネル）・太陽のきらめき・波の頂の白波・水の色（浅い・深い）。浅い海は少し透けて底が見える
 *   下から：真上の丸い窓（スネルの窓）に空が明るく透け、外は海の色。窓のふちは波で揺れる
 * 格子は動かさない（泳げる範囲は 50m 四方なので）。中ほどが細かく外ほど粗い。遠くは波を弱めて平らにする
 * 透ける板なので depthWrite: false・DoubleSide。上から見る間はほかの透ける物（光の筋・粒）のあとに描く（renderOrder を切り替える）
 */
export function buildWaterSurface(f, uni, set) {
  const seg = isMobile || QUALITY.low ? 110 : 170;
  const half = 160;
  const geo = new THREE.PlaneGeometry(2, 2, seg, seg).rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const warp = (u) => Math.sign(u) * Math.abs(u) ** 1.7 * half;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, warp(p.getX(i)), 0, warp(p.getZ(i)));
  geo.computeBoundingSphere();
  const a = f.air;
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...uni,
      uWA: { value: set.uA.map((v) => new THREE.Vector4(...v)) },
      uWB: { value: set.uB.map((v) => new THREE.Vector4(...v)) },
      uTop: { value: f.depth },
      uSky: { value: new THREE.Color(f.sky) }, uDeepBelow: { value: new THREE.Color(f.deep) },
      uSkyTop: { value: new THREE.Color(a.top) }, uHorizon: { value: new THREE.Color(a.horizon) },
      uShallow: { value: new THREE.Color(a.shallow) }, uDeep: { value: new THREE.Color(a.deep) },
      uSun: { value: new THREE.Vector3(...a.sun).normalize() },
      uSteep: { value: Math.max(0.05, f.sea.steep) },
      uClear: { value: a.clear ?? 0.8 },
    },
    vertexShader: `${WAVE_GLSL}
      uniform float uTime; uniform float uTop;
      varying vec3 vW; varying vec2 vP0; varying float vAmp;
      void main() {
        vec4 w0 = modelMatrix * vec4(position, 1.0);
        float amp = 1.0 - smoothstep(70.0, 150.0, length(w0.xz));
        vec3 d; vec3 n; float c;
        gerstner(w0.xz, uTime, amp, d, n, c);
        vW = vec3(w0.x + d.x, uTop + d.y, w0.z + d.z);
        vP0 = w0.xz;
        vAmp = amp;
        gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
      }`,
    fragmentShader: `${WAVE_GLSL}
      uniform float uTime; uniform vec3 uFog; uniform float uNear; uniform float uFar;
      uniform vec3 uSky; uniform vec3 uDeepBelow; uniform vec3 uSkyTop; uniform vec3 uHorizon; uniform vec3 uShallow; uniform vec3 uDeep; uniform vec3 uSun;
      uniform float uSteep; uniform float uClear;
      varying vec3 vW; varying vec2 vP0; varying float vAmp;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        vec3 d; vec3 N; float crest;
        gerstner(vP0, uTime, vAmp, d, N, crest);
        // さざ波（格子より細かい揺れ。法線だけ）
        vec2 q = vP0 * 1.7;
        vec2 rip = vec2(sin(q.x * 1.3 + uTime * 1.9 + sin(q.y * 0.7)), cos(q.y * 1.1 - uTime * 1.6 + sin(q.x * 0.9))) + vec2(sin(q.y * 3.1 - uTime * 2.7), cos(q.x * 2.9 + uTime * 2.3)) * 0.5;
        float dist = distance(vW, cameraPosition);
        N = normalize(N + vec3(rip.x, 0.0, rip.y) * 0.05 * (1.0 - smoothstep(8.0, 60.0, dist)));
        vec3 col;
        float alpha = 1.0;
        if (gl_FrontFacing) {
          vec3 V = normalize(cameraPosition - vW);
          float fres = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
          vec3 R = reflect(-V, N);
          vec3 sky = mix(uHorizon, uSkyTop, smoothstep(0.0, 0.55, R.y));
          float sd = max(dot(R, uSun), 0.0);
          float spec = pow(sd, 600.0) * 4.0 + pow(sd, 60.0) * 0.12;
          // 水の色：真下を見るほど浅い色（底からの光）、寝かせて見るほど深い色。波の頂は光が透けて明るい
          vec3 body = mix(uShallow, uDeep, smoothstep(0.15, 0.95, 1.0 - V.y));
          body = mix(body, uShallow * 1.15, clamp(d.y * 0.8, 0.0, 0.35));
          col = mix(body, sky, fres) + spec * vec3(1.0, 0.96, 0.88);
          // 白波：波が尖って面が縮む所に、まだらに出す
          float foam = smoothstep(0.55, 0.95, crest / uSteep) * smoothstep(0.35, 0.75, vnoise(vP0 * 0.9 + uTime * 0.3) * 0.6 + vnoise(vP0 * 3.1 - uTime * 0.2) * 0.4);
          col = mix(col, vec3(0.93, 0.96, 0.97), foam * 0.85);
          alpha = clamp(mix(uClear, 1.0, fres) + foam, 0.0, 1.0);
        } else {
          vec3 dv = normalize(vW - cameraPosition);
          float wob = (N.x + N.z) * 0.6;
          float window = smoothstep(0.6, 0.74, dv.y + wob * 0.12);
          // 窓の中：空が透ける。波の斜面で明るさがまだらに揺れる。窓の外：水の中が映り込む（全反射）ので暗い
          float tilt = length(N.xz);
          vec3 inside = mix(uSky * 0.72, uSky * 1.05, smoothstep(0.02, 0.22, tilt)) * (0.9 + 0.1 * sin(dot(vP0, vec2(0.9, 0.7)) + uTime));
          vec3 outside = mix(uDeepBelow, uFog, 0.55) * (0.8 + 0.6 * tilt);
          col = mix(outside, inside, window);
        }
        col = mix(col, uFog, smoothstep(uNear, uFar, dist));
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }`,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 7;
  return mesh;
}
