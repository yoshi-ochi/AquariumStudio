import * as THREE from 'three';
import { at, rod } from './creatureKit.js';

/**
 * モデル待ちのあいだの仮の形（ヒトデ・クモヒトデ・ウニ・ナマコ・ウミユリ・貝・海綿・サンゴ・ヒカリボヤ・ウミサボテン・陸上動物）。モデル確認ビューアーで見るだけで、ゲームには出ない。
 * 全長1、底にすむ種は足の裏が y=0。本物の形は batches/buildNN.js で作る。
 */
const SHAPES = {
  starfish: ({ body, belly }, { solid }) => [
    solid(new THREE.SphereGeometry(0.16, 10, 6).scale(1, 0.5, 1), body, at(0, 0.08, 0)),
    ...Array.from({ length: 5 }, (_, k) => (k / 5) * Math.PI * 2).map((a) => rod(solid, 0.11, 0.04, [0, 0.11, 0], [Math.cos(a) * 0.46, 0.04, Math.sin(a) * 0.46], k5(a) ? body : belly)),
  ],
  brittlestar: ({ body, belly }, { solid }) => [
    solid(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 12), body, at(0, 0.05, 0)),
    ...Array.from({ length: 5 }, (_, k) => (k / 5) * Math.PI * 2).map((a) => rod(solid, 0.025, 0.008, [Math.cos(a) * 0.08, 0.04, Math.sin(a) * 0.08], [Math.cos(a) * 0.5, 0.02, Math.sin(a) * 0.5], k5(a) ? body : belly)),
  ],
  crinoid: ({ body, belly }, { solid }) => [
    solid(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), body, at(0, 0.2, 0)),
    ...Array.from({ length: 10 }, (_, k) => (k / 10) * Math.PI * 2).map((a) => rod(solid, 0.025, 0.01, [0, 0.4, 0], [Math.cos(a) * 0.4, 0.9, Math.sin(a) * 0.4], k5(a) ? body : belly)),
  ],
  seapen: ({ body }, { solid }) => [solid(new THREE.CapsuleGeometry(0.12, 0.76, 4, 10), body, at(0, 0.5, 0))],
  beast: ({ body, belly, fin }, { solid }) => [
    solid(new THREE.CapsuleGeometry(0.13, 0.42, 4, 10).rotateZ(Math.PI / 2), body, at(-0.05, 0.32, 0)),
    solid(new THREE.SphereGeometry(0.11, 10, 8), belly, at(0.38, 0.42, 0)),
    ...[[0.18, 0.07], [0.18, -0.07], [-0.26, 0.07], [-0.26, -0.07]].map(([x, z]) => rod(solid, 0.035, 0.025, [x, 0.28, z], [x, 0, z], fin)),
  ],
  urchin: ({ body, fin }, { solid }) => [
    solid(new THREE.SphereGeometry(0.16, 12, 8).scale(1, 0.75, 1), body, at(0, 0.14, 0)),
    ...Array.from({ length: 40 }, (_, i) => {
      const y = 1 - ((i + 0.5) / 40) * 1.2;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.39996;
      const p = [Math.cos(a) * r, y, Math.sin(a) * r];
      return rod(solid, 0.012, 0.002, [p[0] * 0.13, 0.14 + p[1] * 0.1, p[2] * 0.13], [p[0] * 0.5, Math.max(0.01, 0.14 + p[1] * 0.46), p[2] * 0.5], fin);
    }),
  ],
  seacucumber: ({ body }, { solid }) => [solid(new THREE.CapsuleGeometry(0.12, 0.76, 4, 10).rotateZ(Math.PI / 2), body, at(0, 0.12, 0))],
  shell: ({ body, belly }, { solid }) => [
    solid(new THREE.ConeGeometry(0.2, 0.62, 10).rotateZ(Math.PI / 2), body, at(-0.19, 0.2, 0)),
    solid(new THREE.SphereGeometry(0.2, 10, 7), body, at(0.16, 0.2, 0)),
    solid(new THREE.SphereGeometry(0.2, 10, 5).scale(1.5, 0.2, 0.8), belly, at(0.2, 0.04, 0)),
  ],
  sponge: ({ body }, { solid }) => [solid(new THREE.CylinderGeometry(0.16, 0.08, 1, 12), body, at(0, 0.5, 0))],
  coral: ({ body, belly }, { solid }) => [rod(solid, 0.05, 0.03, [0, 0, 0], [0, 0.55, 0], body), solid(new THREE.SphereGeometry(0.24, 10, 8), belly, at(0, 0.74, 0))],
  pyrosome: ({ body }, { solid }) => [solid(new THREE.CylinderGeometry(0.14, 0.07, 1, 12).rotateZ(-Math.PI / 2), body, at(0, 0, 0))],
};
/** 前（+X）の腕だけ色を変えない */
const k5 = (a) => a < 0.1;

export const placeholder = (c, helpers) => (SHAPES[c.form] ? { parts: SHAPES[c.form](c.colors, helpers), mode: 3 } : null);
