import * as THREE from 'three';
import { EDITED } from './edited/index.js';
import { tagFin } from './finTag.js';
import { restPose } from './creatureSoftLumpRest.js';

/**
 * モデルエディターで手直しした形を読む。データ（edited/<id>.json）：
 *   { v: 1, id, groups: { <組>: { name, pair } }, parts: [{ g 組, role, fin, clear, base, center, p 位置, i 面, c 面の色, r 休む姿の追加のずれ }] }
 *   p・r は 1/SCALE 刻みの Int16、i は Uint16、c は面ごとの RGB（どれも base64）。座標は組み立てと同じ（全長1、+X が頭）
 */
export const SCALE = 20000;

const toB64 = (arr) => {
  const b = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(s);
};
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
export const packPos = (a) => toB64(Int16Array.from(a, (v) => Math.max(-32767, Math.min(32767, Math.round(v * SCALE)))));
export const packIdx = (a) => toB64(Uint16Array.from(a));
export const packCol = (a) => toB64(Uint8Array.from(a));
export const readPos = (s) => Float32Array.from(new Int16Array(fromB64(s)), (v) => v / SCALE);
export const readIdx = (s) => Array.from(new Uint16Array(fromB64(s)));
export const readCol = (s) => Array.from(new Uint8Array(fromB64(s)));

/** 保存したデータ → ゲームで使う部品 */
export function partsOf(data) {
  const color = new THREE.Color();
  const parts = data.parts.map((d) => {
    const [P, I, C] = [readPos(d.p), readIdx(d.i), readCol(d.c)];
    const pos = new Float32Array(I.length * 3);
    const col = new Float32Array(I.length * 3);
    I.forEach((v, k) => {
      pos.set(P.subarray(v * 3, v * 3 + 3), k * 3);
      const f = Math.floor(k / 3) * 3;
      color.setRGB(C[f] / 255, C[f + 1] / 255, C[f + 2] / 255, THREE.SRGBColorSpace).toArray(col, k * 3);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    Object.assign(g.userData, { wound: true, photo: true, meta: { g: d.g, role: d.role, fin: d.fin, base: d.base, center: d.center } });
    if (d.clear) Object.assign(g.userData, { clear: true, opacity: d.clear });
    if (d.fin && d.base?.length) tagFin(g, d.fin, d.base);
    return g;
  });
  restPose(parts);
  data.parts.forEach((d, k) => {
    if (!d.r) return;
    const [R, I, A, B] = [readPos(d.r), readIdx(d.i), parts[k].attributes.aPoseA.array, parts[k].attributes.aPoseB.array];
    I.forEach((v, j) => {
      for (let a = 0; a < 3; a++) {
        A[j * 3 + a] += R[v * 3 + a] * 0.5;
        B[j * 3 + a] += R[v * 3 + a];
      }
    });
  });
  return parts;
}

/** 手直しした形があればそれを使う。raw を付けた種のデータでは、組み立てのコードの形のまま（エディターの「最初の形」） */
export const editedKind = (c) => (!c.raw && EDITED[c.id] ? { parts: partsOf(EDITED[c.id]), mode: 0, rest: 1 } : null);
