import * as THREE from 'three';
import { tileFbm, tileCells } from './rockNoise.js';

/**
 * 岩の材質：頂点カラー（大きな色の変化・割れ目の陰）に、共有テクスチャ1枚から作る細かな凹凸と色むらを重ねる。
 * - テクスチャは起動後に1回だけ作る 256×256（R：細かなざらつき、G：小さな穴、B：色むら、A：粒）。すべての岩で共有
 * - 岩の形に UV は無いので、岩のローカル座標で3方向から投影して混ぜる（継ぎ目が出ない）
 * - 凹凸は法線をずらすだけ（ポリゴンは増やさない）。遠くはミップマップでなめらかになり、ちらつかない
 * 水槽に入れると tankClip.js が材質に切り口・水紋を組み込む。そのとき userData.extend（この凹凸）も一緒に入る。
 * 切り口のふたは、凹凸の後で切り口の向きに置き換わる（平らなまま）。
 */
const SIZE = 256;
let shared = null;

function detailTexture() {
  if (shared) return shared;
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    const v = y / SIZE;
    for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE;
      const i = (y * SIZE + x) * 4;
      // R：細かなざらつき（砂粒〜小さなこぶ）
      const grain = tileFbm(u, v, 8, 11, 5);
      // G：小さな穴（細胞ノイズ。点の近くほど 0）。穴の大きさはばらつかせ、集まる所と無い所を作る
      const size = tileFbm(u, v, 4, 29, 3);
      const r = 0.06 + 0.34 * size * size;
      const mask = Math.min(1, Math.max(0, (tileFbm(u, v, 5, 31, 2) - 0.36) / 0.12));
      const pit = 1 - mask * (1 - Math.min(1, Math.max(0, (Math.min(tileCells(u, v, 9, 23), tileCells(u, v, 17, 27) * 1.6) - r * 0.35) / r)));
      // B：色むら（大きめのしみ）
      const mottle = tileFbm(u, v, 3, 37, 4);
      // A：粒（明るい・暗い小さな点）
      const speck = tileFbm(u, v, 48, 53, 2);
      data[i] = Math.round(grain * 255);
      data[i + 1] = Math.round(pit * pit * (3 - 2 * pit) * 255);
      data[i + 2] = Math.round(mottle * 255);
      data[i + 3] = Math.round(speck * 255);
    }
  }
  const tex = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  shared = tex;
  return tex;
}

const VERT_DECL = '#include <common>\nvarying vec3 vRockP;\nvarying vec3 vRockN;';
const VERT_BODY = '#include <begin_vertex>\nvRockP = transformed;\nvRockN = objectNormal;';
// まとめた岩（rockBatch.js）：水槽の座標に並べた形に、岩ごとの元の座標と向きを属性で持たせる（模様が1個ずつのときと同じになる）
const VERT_DECL_BATCH = '#include <common>\nattribute vec3 rockP;\nattribute vec3 rockN;\nvarying vec3 vRockP;\nvarying vec3 vRockN;';
const VERT_BODY_BATCH = '#include <begin_vertex>\nvRockP = rockP;\nvRockN = rockN;';
const FRAG_DECL = `#include <common>
varying vec3 vRockP;
varying vec3 vRockN;
uniform sampler2D uRockTex;
uniform float uRockScale;
uniform float uRockBump;
uniform float uRockPit;
uniform float uRockMottle;
uniform float uRockSpeck;
uniform vec4 uRockVein;
vec4 rockTri(vec3 p, vec3 w) {
  return texture2D(uRockTex, p.yz) * w.x + texture2D(uRockTex, p.zx) * w.y + texture2D(uRockTex, p.xy) * w.z;
}
// 高さの画面上の変化（dHdxy、m）で法線をずらす（Mikkelsen の方法。面の大きさで正規化しないので、遠近で強さが変わらない）
vec3 rockPerturb(vec3 surfPos, vec3 surfNorm, vec2 dHdxy, float fd) {
  vec3 sx = dFdx(surfPos);
  vec3 sy = dFdy(surfPos);
  vec3 r1 = cross(sy, surfNorm);
  vec3 r2 = cross(surfNorm, sx);
  float det = dot(sx, r1) * fd;
  vec3 grad = sign(det) * (dHdxy.x * r1 + dHdxy.y * r2);
  return normalize(abs(det) * surfNorm - grad);
}`;
// 色：細かいざらつき・穴の陰・色むら・粒。凹凸の高さもここで求める（法線は後で使う）
const FRAG_COLOR = `vec3 rockW = pow(abs(normalize(vRockN)), vec3(4.0));
rockW /= rockW.x + rockW.y + rockW.z;
vec3 rockQ = vRockP * uRockScale;
vec4 rockA = rockTri(rockQ, rockW);
vec4 rockB = rockTri(rockQ * 0.27 + 0.41, rockW);
float rockHt = uRockBump * ((rockA.r - 0.5) + 0.9 * uRockPit * (rockA.g - 1.0) + 0.6 * (rockB.r - 0.5));
float rockSp = smoothstep(0.66, 0.8, rockA.a);
// 白い筋（方解石）：大きなむらの等高線を細い線として描く。途切れさせて自然な筋に
float rockVein = uRockVein.a * (1.0 - smoothstep(0.004, 0.013, abs(rockB.r - 0.5))) * smoothstep(0.42, 0.55, rockB.b);
diffuseColor.rgb *= (1.0 + (rockB.b - 0.5) * uRockMottle) * (0.86 + 0.28 * rockA.r) * mix(1.0, 0.62 + 0.38 * rockA.g, uRockPit) * (1.0 + uRockSpeck * rockSp);
#include <color_fragment>
diffuseColor.rgb = mix(diffuseColor.rgb, uRockVein.rgb, rockVein);`;
const FRAG_NORMAL = `normal = rockPerturb(-vViewPosition, normal, vec2(dFdx(rockHt), dFdy(rockHt)), faceDirection);
#include <normal_fragment_maps>`;

/**
 * 岩の材質（岩1つにつき1つ。切り口の色を頂点カラーから決めるため共有しない）。batched：まとめた岩（rockBatch.js）用。
 * look：{ scale（1m あたりの繰り返し）, bump（凹凸の高さ m）, pit（穴の強さ 0..1）, mottle（色むら）, speck（粒：正で明るく負で暗く）,
 *        vein（白い筋の色。無ければ筋なし）, veinAmt（筋の濃さ）, roughness }
 */
export function rockMaterial(look, { batched = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: look.roughness ?? 0.95 });
  const uniforms = {
    uRockTex: { value: detailTexture() },
    uRockScale: { value: look.scale ?? 7 },
    uRockBump: { value: look.bump ?? 0.004 },
    uRockPit: { value: look.pit ?? 0.4 },
    uRockMottle: { value: look.mottle ?? 0.35 },
    uRockSpeck: { value: look.speck ?? 0 },
    uRockVein: { value: new THREE.Vector4(...(look.vein ?? [1, 1, 1]), look.vein ? look.veinAmt ?? 0.85 : 0) },
  };
  const extend = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', batched ? VERT_DECL_BATCH : VERT_DECL)
      .replace('#include <begin_vertex>', batched ? VERT_BODY_BATCH : VERT_BODY);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', FRAG_DECL)
      .replace('#include <color_fragment>', FRAG_COLOR)
      .replace('#include <normal_fragment_maps>', FRAG_NORMAL);
  };
  m.userData.extend = extend;
  m.userData.programKey = batched ? '-rockb' : '-rock';
  m.onBeforeCompile = extend;
  m.customProgramCacheKey = () => (batched ? 'rock-detail-b' : 'rock-detail');
  return m;
}
