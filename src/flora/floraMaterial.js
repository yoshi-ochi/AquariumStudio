import * as THREE from 'three';
import { sheenShader } from './floraSheen.js';

/**
 * 生き物オブジェの材質（種類をまたいで共有）。頂点カラーのランバート。
 * どの材質も、表面に細かな粒の濃淡（ポリプの穴・藻の組織のむら）をシェーダーで足す（三角形は増えない）。
 * 揺れるもの（ソフトコーラル・イソギンチャク・海藻）は、頂点の aSway（m）ぶんだけ波に合わせて左右へ揺らす。
 *   ・揺れの向きは群れ全体でそろえ（うねりで同じ側へなびく）、位置ごとに少しずつ遅らせて波が渡っていくように見せる
 *   ・InstancedMesh の個体ごとの向き・大きさを打ち消して、世界で同じ向きに動かす
 * 水槽に入れると tankClip.js が材質を複製してクリップ・水紋を足す。そのとき userData.extend（粒・揺れ）も一緒に組み込まれる。
 */
export const SWAY_TIME = { value: 0 };
/** 毎フレーム呼ぶ（秒） */
export const setSwayTime = (t) => (SWAY_TIME.value = t);

// 粒の濃淡：約4mm と約2cm の2段。画面で1画素より細かくなる距離では消す（ちらつかせない）
const GRAIN_DECL = `#include <common>
varying vec3 vGrainP;
float grainHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float grainNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(grainHash(i), grainHash(i + vec3(1, 0, 0)), f.x), mix(grainHash(i + vec3(0, 1, 0)), grainHash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(grainHash(i + vec3(0, 0, 1)), grainHash(i + vec3(1, 0, 1)), f.x), mix(grainHash(i + vec3(0, 1, 1)), grainHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`;
const GRAIN_BODY = `#include <alphamap_fragment>
{
  vec3 gp = vGrainP * 230.0;
  float fine = 1.0 - clamp(length(fwidth(gp)) * 0.8, 0.0, 1.0);
  float coarse = 1.0 - clamp(length(fwidth(vGrainP * 55.0)) * 0.8, 0.0, 1.0);
  diffuseColor.rgb *= 1.0 + (grainNoise(gp) - 0.5) * 0.34 * fine + (grainNoise(vGrainP * 55.0) - 0.5) * 0.22 * coarse;
}`;

function grainShader(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vGrainP;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrainP = position;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', GRAIN_DECL).replace('#include <alphamap_fragment>', GRAIN_BODY);
}

const DECL = '#include <common>\nattribute float aSway;\nuniform float uSwayT;\nuniform vec3 uFlowW;';
/** 水槽の外（流れなし）で使うときの uFlowW。水槽の中では tankClip.js の水槽ごとの値に置き換わる */
const NO_FLOW = { value: new THREE.Vector3() };
const BODY = `#include <begin_vertex>
{
  #ifdef USE_INSTANCING
    vec3 ip = instanceMatrix[3].xyz;
  #else
    vec3 ip = vec3(0.0);
  #endif
  // うねり（約4秒周期）と細かな揺れ（約1.3秒）。高い所ほど遅れて付いてくる
  // 流れのある水槽（uFlowW = ワールドの向き × 強さ 0.1〜1）：下流へ倒れ、細かく速く震える
  vec3 fl = (vec4(uFlowW, 0.0) * modelMatrix).xyz / dot(modelMatrix[0].xyz, modelMatrix[0].xyz);
  float fs = length(uFlowW);
  float ph = uSwayT * 1.6 * (1.0 + fs * 1.5) - ip.x * 2.3 - ip.z * 1.7 - position.y * 3.0;
  vec3 sw = vec3(sin(ph) + 0.35 * sin(ph * 3.1 + 1.3), 0.0, 0.6 * cos(ph * 0.8 + 0.7) + 0.25 * sin(ph * 2.7)) * aSway * (1.0 - 0.4 * fs);
  sw += fl * aSway * (2.2 + 0.5 * sin(ph * 2.3));
  #ifdef USE_INSTANCING
    transformed += (vec4(sw, 0.0) * instanceMatrix).xyz / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz);
  #else
    transformed += sw;
  #endif
}`;

function swayShader(shader) {
  shader.uniforms.uSwayT = SWAY_TIME;
  shader.uniforms.uFlowW ??= NO_FLOW;
  shader.vertexShader = shader.vertexShader.replace('#include <common>', DECL).replace('#include <begin_vertex>', BODY);
  grainShader(shader);
}

/** 構造色の海藻：揺れ・粒の上に、見る角度で変わる輝きを足す */
function swaySheenShader(shader) {
  swayShader(shader);
  sheenShader(shader);
}

const cache = new Map();

/** sway：揺れる（aSway を持つ形）、flat：面ごとに陰影（硬いサンゴ・石）、sheen：構造色（aIri を持つ形） */
export function floraMaterial({ sway = false, flat = false, sheen = false } = {}) {
  const key = `${sheen ? 'i' : sway ? 's' : 'r'}${flat ? 'f' : 'm'}`;
  let m = cache.get(key);
  if (m) return m;
  m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: flat, side: THREE.DoubleSide });
  m.userData.shared = true;
  m.userData.tankShared = true; // 水槽ごとに1つ複製して、その水槽の全個体で使い回す（tankClip.js）
  const extend = sheen ? swaySheenShader : sway ? swayShader : grainShader;
  const program = sheen ? '-sheen' : sway ? '-sway' : '-grain';
  m.userData.extend = extend;
  m.userData.programKey = program;
  m.onBeforeCompile = extend;
  m.customProgramCacheKey = () => `flora${program}`;
  cache.set(key, m);
  return m;
}
