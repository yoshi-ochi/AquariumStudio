import * as THREE from 'three';
import { buildLand } from '../tanks/landShape.js';
import { FLOE_FREE } from '../tanks/landData.js';
import { FIELD } from './fieldData.js';

/**
 * 流氷の海の氷：水面に浮かぶ板（水槽の流氷と同じ形を大きくする）と、その上の割れた氷の塊。波に合わせて上下する。
 * 泳ぐ範囲の中の板は、泳ぐ人が通り抜けない（下はくぐれる）。
 */
const UNIT = { w: 0.8, h: 0.16, d: 0.72 };

function shape(land, seed, size) {
  const g = new THREE.Group();
  buildLand(g, { land, finish: 'ice', size }, { seed });
  return g.children[0];
}

export function buildFloes(f, { n, r }, rand) {
  const floes = Array.from({ length: 5 }, (_, i) => shape('floe', 11 + i * 7, UNIT));
  const chunks = Array.from({ length: 3 }, (_, i) => shape('chunk', 5 + i * 13, { w: 0.8, h: 0.44, d: 0.64 }));
  const list = [];
  // 大きい板から置き、重ならない所を探す。入口（手前の中ほど）の真上は空ける
  for (let tries = 0; list.length < n && tries < n * 30; tries++) {
    const w = 1.6 + rand() ** 2.2 * 8 * (1 - list.length / (n * 1.4));
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * r;
    const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
    if (Math.hypot(x, z - FIELD.half * 0.7) < w * 0.5 + 3) continue;
    if (list.some((o) => Math.hypot(o.x - x, o.z - z) < (o.w + w) * 0.46)) continue;
    const t = 0.3 + w * 0.07 + rand() * 0.2; // 厚み m
    list.push({ x, z, w, t, yaw: rand() * Math.PI * 2, kind: Math.floor(rand() * floes.length), rubble: w > 3 && rand() < 0.55 ? Math.floor(rand() * chunks.length) : -1, ph: rand() * 6.28, ox: (rand() - 0.5) * w * 0.4, oz: (rand() - 0.5) * w * 0.4, cs: 0.5 + rand() * 1.1 });
  }
  // 下から見た氷が黒い板にならないように、少しだけ自分で光らせる
  for (const src of [...floes, ...chunks]) src.material.emissive?.set(0x2a4650);
  const meshes = floes.map((src, k) => new THREE.InstancedMesh(src.geometry, src.material, Math.max(1, list.filter((o) => o.kind === k).length)));
  const tops = chunks.map((src, k) => new THREE.InstancedMesh(src.geometry, src.material, Math.max(1, list.filter((o) => o.rubble === k).length)));
  const all = [...meshes, ...tops];
  for (const m of all) {
    m.frustumCulled = false;
    m.count = 0;
  }
  const slot = list.map((o) => ({ i: meshes[o.kind].count++, j: o.rubble >= 0 ? tops[o.rubble].count++ : -1 }));
  const solids = list.filter((o) => Math.hypot(o.x, o.z) < FIELD.half * 1.45).map((o) => ({ x: o.x, z: o.z, r: o.w * 0.4, top: f.depth + o.t * FLOE_FREE, bottom: f.depth - o.t * (1 - FLOE_FREE) }));
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const place = (time, waterAt) => {
    list.forEach((o, k) => {
      // 大きい板ほど波に揺られない
      const rock = 0.05 / o.w;
      const water = waterAt ? waterAt(o.x, o.z, time) : f.depth;
      const y = f.depth + (water - f.depth) * Math.min(1, 2 / o.w) - o.t * (1 - FLOE_FREE);
      q.setFromEuler(e.set(Math.sin(time * 0.7 + o.ph) * rock, o.yaw, Math.cos(time * 0.55 + o.ph) * rock));
      m4.compose(pos.set(o.x, y, o.z), q, scl.set(o.w / UNIT.w, o.t / UNIT.h, o.w / UNIT.w));
      meshes[o.kind].setMatrixAt(slot[k].i, m4);
      if (slot[k].j >= 0) {
        m4.compose(pos.set(o.x + o.ox, y + o.t * 0.97, o.z + o.oz), q, scl.setScalar(o.cs));
        tops[o.rubble].setMatrixAt(slot[k].j, m4);
      }
    });
    for (const m of all) m.instanceMatrix.needsUpdate = true;
  };
  place(0);
  return {
    objects: all,
    solids,
    update: place,
    dispose: () => {
      for (const src of [...floes, ...chunks]) {
        src.geometry.dispose();
        src.material.dispose();
      }
      for (const m of all) m.dispose();
    },
  };
}
