import * as THREE from 'three';
import { POSE_MODE } from '../creaturePose.js';
import { buildBird } from '../creatureBirdBuild.js';
import { HUNT86 } from './birds86hunt.js';
import { LAND86 } from './birds86land.js';
import { SEA86 } from './birds86sea.js';
import { WADE86 } from './birds86wade.js';
import { PENGUINS86, penguin86 } from './penguins86.js';

/** 第86弾（鳥類30種）の組み立て（id → 関数）。鳥は寸法の表（birds86*.js）を creatureBirdBuild.js へ、ペンギンは penguins86.js */
const BIRDS = { ...SEA86, ...WADE86, ...HUNT86, ...LAND86 };
const each = (list, fn) => Object.fromEntries(Object.keys(list).map((id) => [id, fn(id)]));

/**
 * 水かき足は、指の線で左右の水かきと指の側面の4枚が1本の辺を共有する（向きはどれも上でそろっている）。
 * 1本の辺が2枚までになるよう、重なる面を別の部品に分ける。形・色・枚数は変わらない。脚の印のある部品だけに使う
 */
function unshare(g) {
  const names = Object.keys(g.attributes);
  const p = g.attributes.position;
  const key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e5)).join();
  const sheets = [];
  for (let t = 0; t < p.count; t += 3) {
    const k = [key(t), key(t + 1), key(t + 2)];
    const e = [0, 1, 2].map((i) => `${k[i]}>${k[(i + 1) % 3]}`);
    let s = sheets.find((x) => !e.some((v) => x.edges.has(v)));
    if (!s) sheets.push((s = { edges: new Set(), at: [] }));
    e.forEach((v) => s.edges.add(v));
    s.at.push(t, t + 1, t + 2);
  }
  if (sheets.length < 2) return [g];
  return sheets.map(({ at }) => {
    const out = new THREE.BufferGeometry();
    for (const name of names) {
      const { array, itemSize: n } = g.attributes[name];
      out.setAttribute(name, new THREE.Float32BufferAttribute(at.flatMap((i) => Array.from(array.subarray(i * n, i * n + n))), n));
    }
    Object.assign(out.userData, g.userData);
    return out;
  });
}

const bird = (id) => (c, helpers) => ({
  parts: buildBird(BIRDS[id], helpers).flatMap((g) => (BIRDS[id].leg.web && g.attributes.aFin && !g.index ? unshare(g) : [g])),
  mode: POSE_MODE.wader,
});

export default {
  ...each(PENGUINS86, () => (c, helpers) => ({ parts: penguin86(c, helpers), mode: POSE_MODE.penguin })),
  ...each(BIRDS, bird),
};
