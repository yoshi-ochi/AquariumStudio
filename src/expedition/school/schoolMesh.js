import * as THREE from 'three';
import { VERT_DECL, VERT_BODY, shapeOf, swimDefines } from '../creatureBuilder.js';
import { swimOf } from '../swimStyles.js';
import { addCaustics, causticUniforms } from '../../tanks/caustics.js';
import { STRIDE, BEAT } from './schoolPack.js';

/**
 * 群れを1回の描画命令で描く（インスタンス描画。試作）。形は creatureBuilder.js の種類ごとの形、泳ぎは同じ頂点シェーダー。
 * 1匹ずつの位置・速度・尾の振りの進み・体の曲がりは Int16 の2組（A・B）で持ち、新しい結果が届くたびに古い方へ書き込む（uFlip で前後を入れ替える）。
 * 表示は2組の間を uAlpha で補間し、体の向きは速度から、尾の振りの位相は個体の番号（aId）と、速く泳いだぶんの進み（aTA・aTB）から頂点シェーダーで作る。
 * 透けるひれの膜があれば2回目の描画命令（同じバッファーを共有）。CPU は毎コマ uniform を変えるだけ
 */
const INST_DECL = `attribute vec3 aPA;
attribute vec3 aVA;
attribute vec3 aPB;
attribute vec3 aVB;
attribute vec2 aTA;
attribute vec2 aTB;
attribute float aId;
uniform float uFlip;
uniform float uAlpha;
uniform vec3 uCenter;
uniform vec3 uHalf;
uniform float uVs;
uniform float uLen;
uniform float uCruise;
${VERT_DECL}`;

// 1匹ずつの値（位相・尾の振りの強さ）は、uTime などの uniform の代わりにローカル変数で渡す
const PRE = `
  vec3 iP = mix(mix(aPA, aPB, uFlip), mix(aPB, aPA, uFlip), uAlpha) * uHalf + uCenter;
  vec3 iV = mix(mix(aVA, aVB, uFlip), mix(aVB, aVA, uFlip), uAlpha) * uVs;
  float iS = length(iV);
  vec2 t0 = mix(aTA, aTB, uFlip);
  vec2 t1 = mix(aTB, aTA, uFlip);
  float tStep = t1.x - t0.x;
  if (tStep < -1.0) tStep += 2.0;
  float tBeat = (t0.x + max(tStep, 0.0) * uAlpha) * ${(32767 / BEAT).toFixed(3)};
  float tI = uTime * (0.85 + 0.3 * fract(aId * 0.6180339)) + aId * 7.31 + tBeat;
  float kI = clamp(iS / max(uCruise, 1e-5), 0.6, 2.6);
  float bI = mix(t0.y, t1.y, uAlpha);
  float aI = 0.0;`;
const POST = `
  vec3 fw = iS > 1e-6 ? iV / iS : vec3(1.0, 0.0, 0.0);
  vec3 sd = cross(fw, vec3(0.0, 1.0, 0.0));
  float sl = length(sd);
  sd = sl > 1e-4 ? sd / sl : vec3(0.0, 0.0, 1.0);
  vec3 up = cross(sd, fw);
  transformed = (fw * transformed.x + up * transformed.y + sd * transformed.z) * uLen + iP;`;
const INST_BODY = VERT_BODY.replace(/\buTime\b/g, 'tI').replace(/\buKick\b/g, 'kI').replace(/\buBend\b/g, 'bI').replace(/\buArch\b/g, 'aI').replace('#include <begin_vertex>', `#include <begin_vertex>${PRE}`) + POST;

/** 形 src に、群れ n 匹ぶんの属性を付けた形（形の頂点は複製する：共有の形を捨てられないように） */
function instGeo(src, A, B, ids, sphere) {
  const g = new THREE.InstancedBufferGeometry().copy(src);
  g.userData = {};
  g.setAttribute('aPA', new THREE.InterleavedBufferAttribute(A, 3, 0, true));
  g.setAttribute('aVA', new THREE.InterleavedBufferAttribute(A, 3, 3, true));
  g.setAttribute('aPB', new THREE.InterleavedBufferAttribute(B, 3, 0, true));
  g.setAttribute('aVB', new THREE.InterleavedBufferAttribute(B, 3, 3, true));
  g.setAttribute('aTA', new THREE.InterleavedBufferAttribute(A, 2, 6, true));
  g.setAttribute('aTB', new THREE.InterleavedBufferAttribute(B, 2, 6, true));
  g.setAttribute('aId', ids);
  g.instanceCount = ids.count;
  g.boundingSphere = sphere; // カメラの外の水槽では描かない（群れが泳ぐ箱を囲む球）
  return g;
}

/**
 * c の群れ n 匹を描く物を作る。L は1匹の体長（m）、pack は packScale()（Int16 を水槽の座標に戻す範囲）。
 * 返す物：group（水槽の子にする）・uni（uTime・uAlpha・uFlip と水紋）・push(int16)（新しい結果を書き込む）
 */
export function buildSchoolMesh(c, n, L, cruise, pack) {
  const shape = shapeOf(c);
  const sw = swimOf(c);
  const A = new THREE.InstancedInterleavedBuffer(new Int16Array(n * STRIDE), STRIDE, 1).setUsage(THREE.DynamicDrawUsage);
  const B = new THREE.InstancedInterleavedBuffer(new Int16Array(n * STRIDE), STRIDE, 1).setUsage(THREE.DynamicDrawUsage);
  const ids = new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1);
  const uni = {
    uTime: { value: 0 }, uGlow: { value: 1 }, uMode: { value: shape.mode }, uBend: { value: 0 }, uArch: { value: 0 }, uKick: { value: 1 }, uWave: { value: shape.wave },
    uSwimA: { value: new THREE.Vector4(...sw.a) }, uSwimB: { value: new THREE.Vector4(...sw.b) }, uSwimC: { value: new THREE.Vector4(...sw.c) },
    uFlip: { value: 0 }, uAlpha: { value: 1 }, uCenter: { value: new THREE.Vector3(...pack.center) }, uHalf: { value: new THREE.Vector3(...pack.half) },
    uVs: { value: pack.vs }, uLen: { value: L }, uCruise: { value: cruise },
    ...causticUniforms(0),
  };
  const sphere = new THREE.Sphere(new THREE.Vector3(...pack.center), Math.hypot(...pack.half) + L);
  const group = new THREE.Group();
  const add = (src, alpha) => {
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide, transparent: alpha < 1, opacity: alpha, depthWrite: alpha >= 1 });
    mat.defines = swimDefines(src, shape.mode);
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uni);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', INST_DECL).replace('#include <begin_vertex>', INST_BODY);
      addCaustics(shader, uni);
    };
    mat.customProgramCacheKey = () => 'creature-school-cau';
    const mesh = new THREE.Mesh(instGeo(src, A, B, ids, sphere), mat);
    mesh.raycast = () => {};
    group.add(mesh);
  };
  add(shape.geo, shape.opacity);
  if (shape.clearGeo) add(shape.clearGeo, shape.clearAlpha);
  let got = 0;
  /** 新しい結果を古い方の組へ書き込み、前後を入れ替える。最初の1回は両方に書く */
  const push = (data) => {
    const slot = uni.uFlip.value < 0.5 ? A : B;
    slot.array.set(data);
    slot.needsUpdate = true;
    if (!got++) {
      (slot === A ? B : A).array.set(data);
      (slot === A ? B : A).needsUpdate = true;
    }
    uni.uFlip.value = 1 - uni.uFlip.value;
  };
  return { group, uni, push, ready: () => got > 0, triangles: (shape.geo.index ? shape.geo.index.count : shape.geo.attributes.position.count) / 3 };
}
