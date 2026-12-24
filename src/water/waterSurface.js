import * as THREE from 'three';
import { WAVE_PARAMS } from './waveBaker.js';

/**
 * 水面マテリアル（全水槽で共有）。
 * - ベイク済みの波を DataArrayTexture（フレーム = レイヤー）で持ち、時間で2フレームを補間して再生
 * - UV はワールド座標 XZ から計算するので、どの水槽・形状でもタイルが継ぎ目なく繋がり、
 *   水面ジオメトリ（矩形・円・トンネル上面…）の形でそのまま切り取られる
 * - 大きさの違う2オクターブを重ねてタイルの繰り返し感を消す
 * - フレネル反射・空のグラデーション・太陽のハイライトだけの軽量シェーダー
 * - 水の中から見上げたときは、真上だけ外が見える明るい円（臨界角 48.6°）になり、その外は全反射で水の色が映る
 */

const TILE = 0.6; // 波テクスチャ1枚が覆う一辺（m）
const LOOP_SECONDS = 6; // 1ループの長さ

function placeholderTexture() {
  // ベイク完了までは平らな水面（傾き0 = 128）
  const tex = new THREE.DataArrayTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, 1);
  tex.needsUpdate = true;
  return tex;
}

const uniforms = {
  uWaves: { value: placeholderTexture() },
  uFrames: { value: 1 },
  uFrame: { value: 0 },
  uTile: { value: TILE },
  uStrength: { value: 0.6 },
  uShallow: { value: new THREE.Color(0x3fb6d8) },
  uDeep: { value: new THREE.Color(0x0e5a8a) },
  uSkyTop: { value: new THREE.Color(0xdff3ff) },
  uSkyHorizon: { value: new THREE.Color(0x8fb8cc) },
  uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.35).normalize() },
  uOpacity: { value: 0.55 },
  // 流れのある水槽だけ（tanks/tankFlow.js）：模様のずれ（ワールド m）と、波の傾きの強さの倍率
  uOffset: { value: new THREE.Vector2() },
  uChop: { value: 1 },
};
/** 流れのずれを折り返す長さ（m）。2つの大きさの模様（TILE と TILE / 2.37）の両方の周期の整数倍で、折り返しても継ぎ目が出ない */
export const FLOW_WRAP = TILE * 100;

const vertexShader = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const fragmentShader = /* glsl */ `
  precision highp sampler2DArray;
  uniform sampler2DArray uWaves;
  uniform float uFrames, uFrame, uTile, uStrength, uOpacity, uChop;
  uniform vec3 uShallow, uDeep, uSkyTop, uSkyHorizon, uSunDir;
  uniform vec2 uOffset;
  varying vec3 vWorld;

  // フレーム間を線形補間して滑らかに再生
  vec4 waveAt(vec2 uv, float frame) {
    float f0 = mod(floor(frame), uFrames);
    float f1 = mod(f0 + 1.0, uFrames);
    return mix(texture(uWaves, vec3(uv, f0)), texture(uWaves, vec3(uv, f1)), fract(frame));
  }

  void main() {
    vec2 uv = (vWorld.xz - uOffset) / uTile;
    vec4 a = waveAt(uv, uFrame);
    vec4 b = waveAt(uv * 2.37 + vec2(0.31, 0.73), uFrame * 1.0 + uFrames * 0.5);
    vec2 slope = (a.xy - 0.5) * 2.0 + (b.xy - 0.5);
    float k = uStrength * uChop;
    vec3 n = normalize(vec3(-slope.x * k, 1.0, -slope.y * k));

    vec3 V = normalize(cameraPosition - vWorld);
    if (V.y < 0.0) {
      // 下から見た面：波の傾きで円のふちが揺れる。遠いほど斜めになり、全反射の側へ入る。
      // 広い水面では細かい波の繰り返しが縞に見えるので、離れるほど大きなうねり（同じ模様を引き伸ばしたもの）に替える
      vec4 w1 = waveAt(uv * 0.21 + vec2(0.13, 0.47), uFrame);
      vec4 w2 = waveAt(vec2(uv.y, -uv.x) * 0.083 + vec2(0.61, 0.29), uFrame + uFrames * 0.37);
      float far = smoothstep(1.5, 9.0, distance(cameraPosition, vWorld));
      vec2 sl = mix(slope, (w1.xy - 0.5) * 1.6 + (w2.xy - 0.5) * 1.6, far) * k * 0.55;
      float up = dot(-V, normalize(vec3(-sl.x, 1.0, -sl.y))); // 真上を見て 1、水平で 0
      float win = smoothstep(0.6, 0.74, up); // cos(48.6°) = 0.661
      float crest = clamp((mix(a.z * 0.6 + b.z * 0.4, w1.z * 0.55 + w2.z * 0.45, far) - 0.5) * 2.6 + 0.5, 0.0, 1.0);
      vec3 mirror = mix(uDeep * 0.55, uShallow * 0.8, crest * crest * (0.25 + 0.75 * up)); // 水の色が映り、波の山が明るい筋になる
      vec3 under = mix(mirror, mix(uShallow, uSkyTop, 0.35 + 0.65 * smoothstep(0.7, 1.0, up)), win * (0.55 + 0.45 * crest));
      gl_FragColor = vec4(under, mix(0.86, 0.72, win));
      #include <colorspace_fragment>
      return;
    }
    float ndv = max(dot(n, V), 0.0);
    float fresnel = 0.03 + 0.97 * pow(1.0 - ndv, 5.0);

    vec3 R = reflect(-V, n);
    vec3 sky = mix(uSkyHorizon, uSkyTop, clamp(R.y, 0.0, 1.0));
    float rd = max(dot(R, uSunDir), 0.0);
    float sun = pow(rd, 180.0) * 2.5 + pow(rd, 24.0) * 0.18; // 鋭いきらめき + 広いハイライト

    // 波の山ほど明るく（コントラストを強調）、傾きで陰影を付ける
    float h = clamp((a.z * 0.7 + b.z * 0.3 - 0.5) * 2.6 + 0.5, 0.0, 1.0);
    vec3 body = mix(uDeep, uShallow, h);
    body *= 0.72 + 0.4 * max(dot(n, uSunDir), 0.0);
    vec3 col = mix(body, sky, fresnel) + vec3(sun);
    float alpha = clamp(mix(uOpacity, 1.0, fresnel) + sun, 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;

export const waterSurfaceMaterial = new THREE.ShaderMaterial({
  uniforms,
  vertexShader,
  fragmentShader,
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
});
waterSurfaceMaterial.userData.shared = true;

/** 流れのある水槽の水面の材質（水槽ごと）。波の模様・時間などは共有の uniform をそのまま使い、ずれだけ自分で持つ */
export function flowSurfaceMaterial() {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uOffset: { value: new THREE.Vector2() }, uChop: { value: 1 } },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  m.userData.flow = true;
  return m;
}

/** ベイク結果をテクスチャに設定する */
export function setWaveData(data, { size, frames } = WAVE_PARAMS) {
  const tex = new THREE.DataArrayTexture(data, size, size, frames);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  uniforms.uWaves.value.dispose();
  uniforms.uWaves.value = tex;
  uniforms.uFrames.value = frames;
}

/** 毎フレーム呼ぶ（計算は uniform の更新だけ） */
export function updateWater(elapsedSeconds) {
  const frames = uniforms.uFrames.value;
  uniforms.uFrame.value = ((elapsedSeconds / LOOP_SECONDS) * frames) % frames;
}

/** 水面メッシュ。geometry は水平（XZ 平面）に置いた任意の形 */
export function waterSurfaceMesh(geometry, renderOrder = 1.5) {
  const m = new THREE.Mesh(geometry, waterSurfaceMaterial);
  m.renderOrder = renderOrder; // 水の体積(1)の後、ガラス(2)の前
  m.name = 'waterSurface';
  return m;
}
