import * as THREE from 'three';
import { Tree as EzTree } from '@dgreenheck/ez-tree';
import ProcTree from '../vendor/proctree.js';
import { DECOR_BUILDERS } from '../../../src/decor/decorBuilders.js';
import { bendArch, helix, lieDown, toGeometry, upsideDown } from '../deform.js';

/**
 * 比べる生成方法：いまの形・ez-tree・proctree.js。
 * どれも「上へ伸びる木」を作る道具なので、形ごとに 逆さ（根張り）・寝かせる（倒木）・曲げる（アーチ）・らせん（ねじれ）で流木の形にする。
 */

/** いまの大型流木（src/decor/decorBuilders.js の buildBigwood をそのまま呼ぶ） */
export function currentGeometry(def, seed) {
  const g = new THREE.Group();
  DECOR_BUILDERS.bigwood(g, def, { seed });
  return toGeometry(g);
}

// ---- ez-tree（MIT・Three.js 用） ------------------------------------------------

const EZ = {
  branch: { levels: 2, children: { 0: 4, 1: 2 }, angle: { 1: 55, 2: 50 }, length: { 0: 22, 1: 11, 2: 4 }, gnarl: 0.25 },
  root: { levels: 2, children: { 0: 6, 1: 2 }, angle: { 1: 80, 2: 50 }, length: { 0: 10, 1: 14, 2: 5 }, gnarl: 0.3, force: -0.03 },
  arch: { levels: 2, children: { 0: 3, 1: 1 }, angle: { 1: 40, 2: 40 }, length: { 0: 30, 1: 5, 2: 2 }, gnarl: 0.12, radius: 2.2, taper: 0.35 },
  log: { levels: 1, children: { 0: 3 }, angle: { 1: 60 }, length: { 0: 26, 1: 4 }, gnarl: 0.12, radius: 3.2, taper: 0.3 },
  twist: { levels: 2, children: { 0: 3, 1: 2 }, angle: { 1: 50, 2: 40 }, length: { 0: 24, 1: 8, 2: 3 }, gnarl: 0.3 },
};

/** ez-tree の木を作る。textured のときは樹皮テクスチャ付きの網も返す（比べる用） */
export function ezTree(kind, seed, { textured = false } = {}) {
  const c = EZ[kind] ?? EZ.branch;
  const t = new EzTree();
  const o = t.options;
  o.seed = seed;
  o.leaves.count = 0;
  o.bark.textured = textured;
  o.bark.type = 'oak';
  o.bark.tint = 0xd8ccb8;
  o.branch.levels = c.levels;
  Object.assign(o.branch.children, c.children);
  Object.assign(o.branch.angle, c.angle);
  Object.assign(o.branch.length, c.length);
  for (const k of [0, 1, 2, 3]) o.branch.gnarliness[k] = c.gnarl;
  Object.assign(o.branch.radius, { 0: c.radius ?? 2.8, 1: 0.65, 2: 0.6 }); // 流木らしく太め
  o.branch.sections = { 0: 10, 1: 6, 2: 4, 3: 3 };
  o.branch.segments = { 0: 8, 1: 6, 2: 5, 3: 3 };
  if (c.taper != null) o.branch.taper[0] = c.taper;
  o.branch.force.direction = { x: 0, y: c.force < 0 ? -1 : 1, z: 0 };
  o.branch.force.strength = Math.abs(c.force ?? 0.01);
  t.generate();
  const geo = shape(kind, toGeometry(t.branchesMesh));
  if (!textured) return { geo };
  // テクスチャ付き：UV を残すため、網ごと同じ変形をかける
  const mesh = t.branchesMesh;
  const tg = mesh.geometry.clone();
  shape(kind, tg);
  return { geo, texturedMesh: new THREE.Mesh(tg, mesh.material) };
}

// ---- proctree.js（BSD-3-Clause・1ファイル） -------------------------------------

const PT_BASE = {
  clumpMax: 0.45, clumpMin: 0.4, lengthFalloffFactor: 0.85, lengthFalloffPower: 0.99, branchFactor: 2.45,
  radiusFalloffRate: 0.73, climbRate: 0.39, trunkKink: 0.09, maxRadius: 0.14, treeSteps: 5, taperRate: 0.95,
  twistRate: 3, segments: 8, levels: 4, sweepAmount: 0, initalBranchLength: 0.49, trunkLength: 2.4,
  dropAmount: -0.1, growAmount: 0.24, vMultiplier: 2.36, twigScale: 0,
};
const PT = {
  branch: { levels: 3, treeSteps: 3, trunkKink: 0.2, climbRate: 0.5, maxRadius: 0.2 },
  root: { levels: 3, treeSteps: 1, dropAmount: 0.15, growAmount: -0.2, clumpMin: 0.2, clumpMax: 0.3, initalBranchLength: 0.8, trunkLength: 1.2, maxRadius: 0.2 },
  arch: { levels: 1, treeSteps: 8, climbRate: 0.5, trunkKink: 0.12, maxRadius: 0.12, taperRate: 0.97 },
  log: { levels: 1, treeSteps: 3, climbRate: 0.8, trunkKink: 0.08, maxRadius: 0.3, taperRate: 0.97, trunkLength: 4, initalBranchLength: 0.3 },
  twist: { levels: 2, treeSteps: 6, climbRate: 0.4, trunkKink: 0.25, twistRate: 6, maxRadius: 0.13 },
};

export function procTree(kind, seed) {
  // proctree は既定値を共有のプロトタイプに書き込むので、毎回すべての値を渡す
  const t = new ProcTree({ ...PT_BASE, ...(PT[kind] ?? PT.branch), seed: seed * 31 + 7 });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(t.verts.flat(), 3));
  g.setIndex(t.faces.flat());
  // proctree の面の向きは three.js と逆回り
  return { geo: shape(kind, flipFaces(g)) };
}

function flipFaces(g) {
  const a = g.index.array;
  for (let i = 0; i < a.length; i += 3) [a[i + 1], a[i + 2]] = [a[i + 2], a[i + 1]];
  return g;
}

/** 上へ伸びる木を、形ごとの流木の姿に変える */
function shape(kind, geo) {
  switch (kind) {
    case 'root': return upsideDown(geo);
    case 'arch': return bendArch(geo);
    case 'log': return lieDown(geo);
    case 'twist': return helix(geo, 1.5, 0.28);
    default: return geo.rotateZ(-0.55); // 枝分かれ：斜めに傾ける
  }
}
