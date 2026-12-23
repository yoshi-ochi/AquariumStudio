import * as THREE from 'three';
import { loft } from './creatureKit.js';
import { limb } from './creatureArthro.js';
import { walker } from './creatureLobsterKit.js';
import { tagLimb, LIMB } from './creaturePose.js';

/**
 * 平たいエビ（セミエビ・ウチワエビ）で使う部品。板状の第2触角・輪郭から張る甲・短い歩脚。
 * 体長（甲の前縁 → 尾節の端）を 1 とし、+X が頭、海底が y = 0
 */

const mean = (P) => P.reduce((m, p) => [m[0] + p[0] / P.length, m[1] + p[1] / P.length], [0, 0]);

/**
 * 平たい板：真上から見た輪郭 [[x, z], …]（一周）から、上の面を盛り、下の面を平らに張る。
 * yOf(x) は縁の高さ。hexFn(面 0 上の中・1 下, i)
 */
export function flatPlate(outline, yOf, thick, hexFn) {
  const c = mean(outline);
  const ring = (k, up) => outline.map(([x, z]) => {
    const [px, pz] = [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k];
    return [px, yOf(px) + up, pz];
  });
  return loft([ring(0.55, thick * 0.65), ring(0.86, thick * 0.45), ring(1, 0), ring(0.7, -thick * 0.35)], (j, i) => hexFn(j, i));
}

/** 左右を返した輪郭（z の符号を変え、回る向きを保つ） */
export const mirror = (outline, s) => (s > 0 ? outline : outline.map(([x, z]) => [x, -z]).reverse());

/**
 * 短い歩脚5対。rows: [付け根の x, 開く向き yaw, 長さの倍率]。hz・hy は付け根の左右と高さ。
 * 脚の印は、面の向きをそろえた後で付ける（tags に積む）
 */
export function shortLegs(rows, { hz, hy, lens, radii, hexFn, n = 5 }, tags) {
  const parts = [];
  for (const z of [-1, 1]) rows.forEach(([x, yaw, k], q) => {
    const hip = [x, hy, z * hz];
    const [coxa, merus, carpus, prop, dactyl] = lens.map((l) => l * k);
    const segs = [[yaw, -8, coxa], [yaw, 30, merus], [yaw + 3, -6, carpus], [yaw + 6, 0, prop], [yaw + 6, 0, dactyl]];
    const g = walker(hip, segs, radii, z, (s, t, i) => hexFn(s, t, i, q), { n, steps: 2 }).parts;
    const reach = coxa + merus + carpus + prop;
    const odd = (q + (z > 0 ? 1 : 0)) % 2;
    tags.push(() => g.forEach((part) => tagLimb(part, odd ? LIMB.LEG : LIMB.LEG_R, (p) => Math.min(1, Math.max(0, Math.hypot(p.x - hip[0], p.z - hip[2]) - 0.03) / reach))));
    parts.push(...g);
  });
  return parts;
}

/**
 * 真上から見た格子で甲を張る。rows: 前から後ろへ、正中 → 縁の点 [[x, z], …]（どの行も同じ数）。
 * topY(x, z, 縁, 行)・lowY(縁) は面の高さ。hexFn(行 i, 列 j) は背の色（i 行と i+1 行の間、j 列と j+1 列の間）
 */
export function gridShell(rows, topY, lowY, hexFn, rimHex, lowHex) {
  const pos = [];
  const col = [];
  const C = new THREE.Color();
  const tri = (pts, hex) => { C.set(hex); for (const p of pts) { pos.push(...p); col.push(C.r, C.g, C.b); } };
  const nr = rows.length;
  const nc = rows[0].length;
  for (const s of [1, -1]) {
    const at = (i, j, under) => {
      const [x, z] = rows[i][j];
      const edge = j === nc - 1;
      return [x, under ? lowY(edge, x) : topY(x, z, edge, i), s * z];
    };
    // 左右で回る向きをそろえる
    const quad = (a, b, c, d, hex) => (s > 0 ? [[a, b, c], [c, b, d]] : [[a, c, b], [c, d, b]]).forEach((t) => tri(t, hex));
    for (let i = 0; i < nr - 1; i++) {
      for (let j = 0; j < nc - 1; j++) quad(at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1), hexFn(i, j));
      quad(at(i, 0, true), at(i, nc - 1, true), at(i + 1, 0, true), at(i + 1, nc - 1, true), lowHex);
      quad(at(i, nc - 1), at(i + 1, nc - 1), at(i, nc - 1, true), at(i + 1, nc - 1, true), rimHex);
    }
    for (let j = 0; j < nc - 1; j++) {
      quad(at(0, j, true), at(0, j), at(0, j + 1, true), at(0, j + 1), rimHex);
      quad(at(nr - 1, j), at(nr - 1, j, true), at(nr - 1, j + 1), at(nr - 1, j + 1, true), rimHex);
    }
    // 前と後ろの下の面（縁の点を正中の点へ寄せて閉じる）
    for (const i of [0, nr - 1]) for (let j = 1; j < nc - 1; j++) {
      const t = [at(i, 0, true), at(i, j, true), at(i, j + 1, true)];
      tri((i === 0) === (s > 0) ? [t[0], t[2], t[1]] : t, lowHex);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** 縁の歯：底が a → b、先が tip の平たいとがり（上下に厚み h） */
export function tooth(a, b, tip, h, hex) {
  const up = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + h, (a[2] + b[2]) / 2];
  const dn = [up[0], up[1] - h * 1.8, up[2]];
  const g = new THREE.BufferGeometry();
  const pos = [a, up, tip, up, b, tip, b, dn, tip, dn, a, tip, a, b, up, a, dn, b].flat();
  const C = new THREE.Color(hex);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, () => [C.r, C.g, C.b]).flat(), 3));
  return g;
}

/** 第1触角：細い柄の先に、短い2本の鞭 */
export function antennule(from, to, z, hex, tip) {
  const mid = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 0.01, z * (Math.abs(from[2] + to[2]) / 2)];
  return [
    limb([from, mid, to], [0.0065, 0.0052, 0.004], (j) => (j % 2 ? tip : hex), { n: 4, steps: 5 }),
    limb([to, [to[0] + 0.07, to[1] + 0.035, to[2] + z * 0.012]], [0.0032, 0.001], () => tip, { n: 3 }),
    limb([to, [to[0] + 0.055, to[1] - 0.004, to[2] + z * 0.03]], [0.0028, 0.001], () => tip, { n: 3 }),
  ];
}
