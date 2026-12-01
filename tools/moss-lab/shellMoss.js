import * as THREE from 'three';

/**
 * 苔の殻（シェルテクスチャ）。岩と同じ形を InstancedMesh で最大 32 枚重ね、各層を法線の向きへ少しずつずらす。
 *   p = position + normal × 厚み × 苔の量 × t（t = 層の高さ 0〜1。根元 → 葉先）
 * 各層は自分の高さの断面（mossSlices.js）を読み、茎も葉も通らない画素を discard する（半透明の合成は使わない）。
 *   → 不透明の描画なので、深度を書く・並べ替えが要らない・ガラスや水（半透明）より先に描かれる。
 * 材質は MeshLambertMaterial に追加する形で、追加分は userData.extend に置く。
 *   → 水槽に入れると src/tanks/tankClip.js が extend ごと組み込み、壁でのクリップと水紋がそのまま付く（floraMaterial.js と同じ約束）。
 */
export const MAX_LAYERS = 32;
/** 風の時刻（秒）。全部の苔で共有 */
export const MOSS_TIME = { value: 0 };

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * 頂点ごとの苔の量（0〜1）。上を向いた面ほど多く、低い周波数のむらで房に分かれ、合間に岩肌が残る。
 * amount：全体の多さ（0〜1）。geometry は position と normal（なめらかな法線）を持つこと
 */
export function mossCover(geometry, { amount = 0.55, seed = 1 } = {}) {
  const pos = geometry.attributes.position;
  const nor = geometry.attributes.normal;
  geometry.computeBoundingBox();
  const size = geometry.boundingBox.getSize(new THREE.Vector3());
  const k = (Math.PI * 2) / Math.max(size.x, size.y, size.z);
  const ph = [1.3, 4.1, 2.2, 5.6, 0.7, 3.4].map((v) => v * seed);
  const out = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) * k;
    const y = pos.getY(i) * k;
    const z = pos.getZ(i) * k;
    const up = smooth(-0.2, 0.6, nor.getY(i));
    const patch = Math.sin(x * 1.7 + ph[0]) * Math.sin(z * 1.9 + ph[1]) + 0.5 * Math.sin(y * 2.3 + x * 1.1 + ph[2]); // 大きなむら
    const tuft = 0.7 + 0.3 * Math.sin(x * 6.1 + ph[3]) * Math.sin(z * 5.3 + ph[4]) * Math.sin(y * 4.7 + ph[5]); // 房ごとの背丈
    out[i] = Math.min(1, Math.max(0, (up * 0.9 + patch * 0.4 + amount - 1) / 0.35)) * tuft;
  }
  return out;
}

/** 岩肌の頂点カラーを、苔のある所だけ苔の色に塗る（殻を描かない遠景は、この色だけになる） */
export function paintRock(geometry, baseColors, cover, mossColor) {
  const col = geometry.attributes.color;
  for (let i = 0; i < col.count; i++) {
    const m = smooth(0.02, 0.25, cover[i]);
    col.setXYZ(
      i,
      baseColors[i * 3] + (mossColor.r - baseColors[i * 3]) * m,
      baseColors[i * 3 + 1] + (mossColor.g - baseColors[i * 3 + 1]) * m,
      baseColors[i * 3 + 2] + (mossColor.b - baseColors[i * 3 + 2]) * m,
    );
  }
  col.needsUpdate = true;
}

const VERT_DECL = `#include <common>
attribute float aMoss;
attribute float aShell;
uniform float uMossH;
uniform float uMossWind;
uniform float uMossTime;
varying vec3 vMossP;
varying vec3 vMossN;
varying float vMossT;
varying float vMossA;`;
const VERT_BODY = `#include <begin_vertex>
{
  float h = uMossH * aMoss;
  transformed += normal * h * aShell;
  // 風：根元は動かさず、葉先ほど大きく（t の 2 乗）
  float ph = uMossTime * 1.7 + position.x * 9.0 + position.z * 7.0;
  transformed.xz += vec2(sin(ph) + 0.4 * sin(ph * 2.3 + 1.1), 0.6 * cos(ph * 0.8 + 0.5)) * uMossWind * h * aShell * aShell;
  vMossP = position;
  vMossN = normal;
  vMossT = aShell;
  vMossA = aMoss;
}`;
const FRAG_DECL = `#include <common>
uniform sampler2DArray uMossTex;
uniform float uMossTexSize;
uniform float uMossTile;
uniform float uMossCut;
uniform float uMossRoot;
uniform vec3 uMossColA;
uniform vec3 uMossColB;
uniform vec3 uMossColTip;
varying vec3 vMossP;
varying vec3 vMossN;
varying float vMossT;
varying float vMossA;`;
// 断面は岩の表面の位置（ずらす前）で引くので、同じ茎が層をまたいで法線の向きに立つ
const FRAG_BODY = `#include <color_fragment>
{
  vec3 an = abs(vMossN);
  vec2 muv = (an.y >= max(an.x, an.z) ? vMossP.xz : an.x > an.z ? vMossP.zy : vMossP.xy) / uMossTile;
  vec4 leaf = texture(uMossTex, vec3(muv, floor(clamp(vMossT * ${MAX_LAYERS}.0 - 1.0, 0.0, ${MAX_LAYERS - 1}.0) + 0.5)));
  // 離れて縮小されると断面がぼけて薄くなるので、そのぶんしきい値を下げる
  float mpx = max(length(dFdx(muv)), length(dFdy(muv))) * uMossTexSize;
  float cut = uMossCut * mix(1.0, 0.3, clamp(log2(max(mpx, 1.0)) / 3.0, 0.0, 1.0));
  if (leaf.r * smoothstep(0.02, 0.4, vMossA) < cut) discard;
  float tint = clamp(leaf.g / max(leaf.r, 0.01), 0.0, 1.0);
  vec3 mc = mix(uMossColA, uMossColB, tint);
  float mpatch = sin(vMossP.x * 21.0 + 2.0 * sin(vMossP.z * 17.0)) * sin(vMossP.z * 19.0 + vMossP.y * 13.0);
  mc = mix(mc, uMossColTip, smoothstep(0.25, 0.7, mpatch) * (0.35 + 0.45 * vMossT));
  diffuseColor.rgb = mc * mix(1.0 - uMossRoot, 1.0, vMossT); // 下の層ほど暗く（房のあいだの影）
}`;
// 裏から見えた層（輪郭の向こう側）も、表と同じ向きの法線で照らす
const FRAG_NORMAL = `#include <normal_fragment_begin>
#ifdef DOUBLE_SIDED
normal *= faceDirection;
#endif`;

/**
 * 岩の形（rockGeometry）に重ねる殻を作る。cover：頂点ごとの苔の量（mossCover）、slices：bakeMossSlices() の戻り値
 * 戻り値 { mesh, uniforms, setLayers(n), setCover(cover) }。mesh は岩と同じ親に入れる
 */
export function createShell(rockGeometry, cover, slices, { thickness = 0.012, tile = 0.03 } = {}) {
  const geo = new THREE.BufferGeometry();
  geo.setIndex(rockGeometry.index);
  geo.setAttribute('position', rockGeometry.attributes.position);
  geo.setAttribute('normal', rockGeometry.attributes.normal);
  geo.setAttribute('aMoss', new THREE.BufferAttribute(cover, 1));
  const shell = new THREE.InstancedBufferAttribute(new Float32Array(MAX_LAYERS), 1);
  geo.setAttribute('aShell', shell);

  const uniforms = {
    uMossH: { value: thickness },
    uMossWind: { value: 0.25 },
    uMossTime: MOSS_TIME,
    uMossTex: { value: slices.texture },
    uMossTexSize: { value: slices.size },
    uMossTile: { value: tile },
    uMossCut: { value: 0.18 },
    uMossRoot: { value: 0.55 },
    uMossColA: { value: new THREE.Color(0x2f6b2a) },
    uMossColB: { value: new THREE.Color(0x5c9a3a) },
    uMossColTip: { value: new THREE.Color(0xb9c860) },
  };
  const extend = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', VERT_DECL).replace('#include <begin_vertex>', VERT_BODY);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', FRAG_DECL)
      .replace('#include <color_fragment>', FRAG_BODY)
      .replace('#include <normal_fragment_begin>', FRAG_NORMAL);
  };
  const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  material.userData.extend = extend; // tankClip.js が、クリップ・水紋と一緒に組み込む
  material.userData.programKey = '-moss';
  material.onBeforeCompile = extend;
  material.customProgramCacheKey = () => 'moss-shell';

  const mesh = new THREE.InstancedMesh(geo, material, MAX_LAYERS);
  mesh.name = 'mossShell';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.raycast = () => {}; // つかむ・なぞる相手は岩（殻には当てない）
  const sphere = () => {
    rockGeometry.computeBoundingSphere();
    geo.boundingSphere = rockGeometry.boundingSphere.clone();
    geo.boundingSphere.radius += uniforms.uMossH.value; // 殻のぶんだけ広げる（視野の外判定）
    mesh.boundingSphere = null;
  };
  sphere();

  const api = { mesh, uniforms, layers: 0 };
  /** 層の数を変える（0 で殻を描かない）。外側の層から先に描く（奥の層の画素は深度で早く落ちる） */
  api.setLayers = (n) => {
    n = Math.min(MAX_LAYERS, Math.max(0, n | 0));
    for (let i = 0; i < n; i++) shell.array[i] = (n - i) / n;
    shell.needsUpdate = true;
    mesh.count = n;
    mesh.visible = n > 0;
    api.layers = n;
  };
  api.setThickness = (h) => {
    uniforms.uMossH.value = h;
    sphere();
  };
  api.setCover = (c) => {
    geo.attributes.aMoss.array.set(c);
    geo.attributes.aMoss.needsUpdate = true;
  };
  api.dispose = () => {
    material.dispose();
    geo.dispose();
  };
  api.setLayers(MAX_LAYERS);
  return api;
}
