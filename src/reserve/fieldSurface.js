import * as THREE from 'three';
import { WAVE_GLSL } from './fieldWaves.js';
import { SHORE_GLSL, SHORE_R } from './fieldShore.js';
import { SKY_GLSL } from './fieldSky.js';

/** 水面に描く泡の点（ナブラ・海鳥が飛び込んだ跡）の最大数 */
export const MAX_SPOTS = 12;
import { isMobile, QUALITY } from '../core/quality.js';

/**
 * 保護区のフィールドの水面。Gerstner 波で頂点を動かし、法線と白波は画素ごとに同じ波から計算し直す（格子より細かい波もくっきり出る）。
 *   上から：空の映り込み（フレネル）・太陽のきらめき・波の頂の白波・水の色（浅い・深い）。浅い海は少し透けて底が見える
 *   下から：水から空気へ出る光の屈折（屈折率 1.333）を画素ごとに計算する。真上の円錐（半角 約48.6°＝臨界角）の中だけ空が見え（スネルの窓）、
 *     地平の空が窓のふちへ押し縮められて白く明るい。窓の中は本物の空（雲・太陽）が波で揺れてゆがみ、太陽はきらめきに砕ける。
 *     ふちに近いほど水面で跳ね返る光が増えて暗くなる（フレネル）。窓の外は全反射で、水の中（深い青と、浅い海では底の砂）が映る
 * 泡は3種類：波の頂の白波（風が強いほど多い。uFoamWind）・岸の砕け波（shore：bakeShore の水深）・泡の点（uSpot：ナブラと飛び込みの跡）。泡は下から見ても明るく透ける
 * 格子は動かさない（泳げる範囲は 50m 四方なので）。中ほどが細かく外ほど粗い。遠くは波を弱めて平らにする
 * 透ける板なので depthWrite: false・DoubleSide。上から見る間はほかの透ける物（光の筋・粒）のあとに描く（renderOrder を切り替える）
 */
export function buildWaterSurface(f, uni, set, shore) {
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
      uSteep: { value: Math.max(0.01, set.steep) },
      uClear: { value: a.clear ?? 0.8 },
      uBank: { value: f.coast ? 1 : 0 },
      uWindAmp: { value: 1 }, uFoamWind: { value: 0 },
      uDepth: { value: shore.tex }, uShoreR: { value: SHORE_R }, uSurf: { value: shore.any ? (f.sea.surf ?? 0) : 0 },
      uRiffle: { value: f.flow?.riffle ?? 0 },
      uSpot: { value: Array.from({ length: MAX_SPOTS }, () => new THREE.Vector4()) },
      uCloud: { value: 0.5 },
      uBed: { value: new THREE.Color(f.sand?.[0] ?? f.deep).multiplyScalar(0.55 * (f.light ?? 1)) },
      uBedW: { value: f.bed ? Math.exp(-f.depth / 10) : 0 },
    },
    vertexShader: `${WAVE_GLSL}
      uniform float uTime; uniform float uTop; uniform float uBank; uniform sampler2D uDepth; uniform float uShoreR;
      varying vec3 vW; varying vec2 vP0; varying float vAmp;
      void main() {
        vec4 w0 = modelMatrix * vec4(position, 1.0);
        float amp = 1.0 - smoothstep(70.0, 150.0, length(w0.xz));
        // L字の陸：浅い所では波を弱める（低い陸の上に水面が出ない）
        if (uBank > 0.0) amp *= 0.1 + 0.9 * smoothstep(0.0, 0.4, texture2D(uDepth, clamp(w0.xz / (2.0 * uShoreR) + 0.5, 0.0, 1.0)).r);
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
      uniform float uSteep; uniform float uClear; uniform float uFoamWind; uniform vec4 uSpot[${MAX_SPOTS}];
      uniform float uCloud; uniform vec3 uBed; uniform float uBedW; uniform vec2 uFlow; uniform float uRiffle;
      ${SKY_GLSL}
      varying vec3 vW; varying vec2 vP0; varying float vAmp;
      ${SHORE_GLSL}
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      // 細かいさざ波（風で立つ小さな波。格子より細かいので法線だけ）。3つの細かさ（約 0.4・0.2・0.1m）の雑音の傾きを重ねる。
      // 波の高さは細かいほど小さい（∝ 波長）ので、傾きはどの細かさもほぼ同じ大きさ。風の向きへ、細かいほど速く流れる
      vec2 ripple(vec2 p, float t) {
        vec2 g = vec2(0.0);
        float amp = 1.0;
        float fr = 2.6;
        for (int i = 0; i < 3; i++) {
          vec2 q = p * fr + vec2(0.55, 0.32) * t * (1.2 + float(i) * 0.9);
          float h0 = vnoise(q);
          g += vec2(vnoise(q + vec2(0.08, 0.0)) - h0, vnoise(q + vec2(0.0, 0.08)) - h0) / 0.08 * amp;
          amp *= 0.7;
          fr *= 2.1;
        }
        return g;
      }
      void main() {
        vec3 d; vec3 N; float crest;
        gerstner(vP0, uTime, vAmp, d, N, crest);
        float dist = distance(vW, cameraPosition);
        // さざ波：遠くは画素より細かくなってちらつくので弱める。風が強いほど強い
        vec2 fp = vP0 - uFlow * uTime; // 川は、さざ波と泡が流れに乗って下る
        vec2 rip = ripple(fp, uTime) * (1.0 - smoothstep(6.0, 45.0, dist)) * (0.6 + 0.4 * uWindAmp);
        vec3 Nw = N; // さざ波を足す前（下から見た全反射の映り込みはこちら）
        N = normalize(N - vec3(rip.x, 0.0, rip.y) * 0.035);
        // 泡：白波（風が強いほど低い尖りから出る）・岸の砕け波・泡の点。どれも 2 つの細かさのまだらで縁を崩す
        float grain = vnoise(fp * 0.9 + uTime * 0.3) * 0.6 + vnoise(fp * 3.1 - uTime * 0.2) * 0.4;
        float th = mix(0.95, 0.4, uFoamWind);
        // 白波は細かくちぎれた筋にする（大きなまだらだけだと、近くで白い塊に見える）
        float fine = vnoise(vP0 * 6.3 + vec2(uTime * 0.9, -uTime * 0.4)) * 0.6 + vnoise(vP0 * 13.0 - uTime * 0.7) * 0.4;
        float foam = smoothstep(th, th + 0.35, crest / uSteep) * smoothstep(0.62 - 0.22 * uFoamWind, 0.85 - 0.2 * uFoamWind, grain * 0.45 + fine * 0.55) * (0.35 + 0.65 * uFoamWind);
        foam = max(foam, shoreFoam(vP0, uTime, grain));
        if (uRiffle > 0.0) {
          // 早瀬：決まった所に、流れに沿って伸びた白い筋が下る
          vec2 fd = normalize(uFlow);
          float streak = vnoise(vec2(dot(fp, vec2(-fd.y, fd.x)) * 2.6, dot(fp, fd) * 0.55));
          float where = smoothstep(0.5, 0.75, vnoise(vP0 * 0.16 + 7.0));
          foam = max(foam, uRiffle * where * smoothstep(0.55, 0.85, streak) * smoothstep(0.3, 0.7, fine));
        }
        for (int i = 0; i < ${MAX_SPOTS}; i++) {
          vec4 s = uSpot[i];
          if (s.w <= 0.0) continue;
          float k = smoothstep(s.z, s.z * 0.25, distance(vP0, s.xy));
          foam = max(foam, k * s.w * smoothstep(0.25, 0.7, grain + 0.15 * s.w));
        }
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
          col = mix(col, vec3(0.93, 0.96, 0.97), foam * 0.9);
          alpha = clamp(mix(uClear, 1.0, fres) + foam, 0.0, 1.0);
        } else {
          vec3 I = normalize(vW - cameraPosition);
          // 下から見た面の法線は下向き。さざ波は下からだと強く効く（窓のふちが細かく揺れる）
          vec3 Nd = -normalize(N - vec3(rip.x, 0.0, rip.y) * 0.03);
          // 全反射：水の中が映る（下を向くほど深い色。浅い海では底の砂がうっすら）
          vec3 R = reflect(I, -Nw);
          vec3 mirror = mix(uFog, uDeepBelow, smoothstep(0.0, -0.7, R.y)) * (0.74 + 0.12 * grain);
          mirror = mix(mirror, mix(uBed, uFog, 0.45), uBedW * 0.5 * smoothstep(-0.15, -0.6, R.y));
          // 屈折：空気へ出る向き。臨界角を超えると 0（全反射）
          vec3 T = refract(I, Nd, 1.333);
          if (dot(T, T) > 0.0) {
            T = normalize(T);
            // フレネル（水→空気）：出ていく光の角度で、ふちほど反射が増える
            float ct = max(T.y, 0.0);
            float F = 0.02 + 0.98 * pow(1.0 - ct, 5.0);
            vec3 sky = airSky(T, uSkyTop, uHorizon, uDeep, uSun, uCloud, uTime);
            col = mix(sky * 1.05, mirror, F);
          } else {
            col = mirror;
          }
          col = mix(col, vec3(0.9, 0.95, 0.97), foam * 0.6); // 泡は下から見ると白く光る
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
