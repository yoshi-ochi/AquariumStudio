import * as THREE from 'three';
import { buildLand } from '../tanks/landShape.js';
import { FLOE_FREE } from '../tanks/landData.js';
import { prismOf } from '../expedition/landSolid.js';
import { FIELD } from './fieldData.js';
import { onCoast } from './fieldCoast.js';

/**
 * 流氷の海の氷：水面に浮かぶ板（水槽の流氷と同じ形を大きくする）と、その上の割れた氷の塊。波に合わせて上下する。
 * 泳ぐ範囲の中の板は、泳ぐ人が通り抜けず（下はくぐれる）、ホッキョクグマやアザラシが上がる足場になる（footing）。足場は動かないので、近くの板は揺れを小さくする。
 * ridge：陸の奥（生き物の来ない所）に積む氷の塊の数
 */
const UNIT = { w: 0.8, h: 0.16, d: 0.72 };

function shape(land, seed, size) {
  const g = new THREE.Group();
  buildLand(g, { land, finish: 'ice', size }, { seed });
  return g.children[0];
}

/** 氷の板を置けない所：岸と、陸域（南極の氷原）では生き物が暮らす範囲 */
const shut = (f, heightAt, x, z, gap) => (f.land ? Math.max(Math.abs(x), Math.abs(z)) < f.land.r + gap || [-gap, gap].some((d) => heightAt(x + d, z) > f.depth - 1.5) : onCoast(f, x, z, gap));

export function buildFloes(f, { n, r, ridge = 0, glow = 0x2a4650 }, rand, heightAt) {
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
    if (shut(f, heightAt, x, z, w * 0.5 + 0.6)) continue;
    if (list.some((o) => Math.hypot(o.x - x, o.z - z) < (o.w + w) * 0.46)) continue;
    const t = 0.3 + w * 0.07 + rand() * 0.2; // 厚み m
    list.push({ x, z, w, t, yaw: rand() * Math.PI * 2, kind: Math.floor(rand() * floes.length), rubble: w > 3 && rand() < 0.55 ? Math.floor(rand() * chunks.length) : -1, ph: rand() * 6.28, ox: (rand() - 0.5) * w * 0.4, oz: (rand() - 0.5) * w * 0.4, cs: 0.5 + rand() * 1.1, calm: Math.hypot(x, z) < FIELD.half * 1.45 ? 0.25 : 1 });
  }
  // 陸の奥の氷の塊
  const piles = Array.from({ length: ridge }, () => {
    const t = (rand() * 2 - 1) * 45;
    const d = -(FIELD.half + 2.5 + rand() ** 1.5 * 22);
    const [x, z] = rand() < 0.5 ? [d, t] : [t, d];
    return { x, z, s: 1.5 + rand() ** 2 * 5, yaw: rand() * 6.28, kind: Math.floor(rand() * chunks.length) };
  }).filter((o) => onCoast(f, o.x, o.z, -f.coast.shelf[0] - 2));
  // 下から見た氷が黒い板にならないように、少しだけ自分で光らせる（glow）
  for (const src of [...floes, ...chunks]) src.material.emissive?.set(glow);
  const meshes = floes.map((src, k) => new THREE.InstancedMesh(src.geometry, src.material, Math.max(1, list.filter((o) => o.kind === k).length)));
  const tops = chunks.map((src, k) => new THREE.InstancedMesh(src.geometry, src.material, Math.max(1, list.filter((o) => o.rubble === k).length + piles.filter((o) => o.kind === k).length)));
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
  for (const o of piles) {
    m4.compose(pos.set(o.x, heightAt(o.x, o.z) - 0.1 * o.s, o.z), q.setFromEuler(e.set(0, o.yaw, 0)), scl.setScalar(o.s));
    tops[o.kind].setMatrixAt(tops[o.kind].count++, m4);
  }
  const footing = footingOf(f, list, floes);
  const place = (time, waterAt) => {
    list.forEach((o, k) => {
      // 大きい板ほど波に揺られない
      const rock = (0.05 / o.w) * o.calm;
      const water = waterAt ? waterAt(o.x, o.z, time) : f.depth;
      const y = f.depth + (water - f.depth) * Math.min(1, 2 / o.w) * o.calm - o.t * (1 - FLOE_FREE);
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
    footing,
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

/** 生き物の範囲にかかる板の足場。上に積もった氷の塊は、乗れない飾り（chunks）として避けさせる */
function footingOf(f, list, floes) {
  const out = { solids: [], land: [], chunks: [] };
  for (const o of list) {
    if (Math.max(Math.abs(o.x), Math.abs(o.z)) > FIELD.half + o.w * 0.5) continue;
    const { outline } = floes[o.kind].userData.landShape;
    const k = o.w / UNIT.w;
    const [c, s] = [Math.cos(o.yaw), Math.sin(o.yaw)];
    const pts = outline.map(([x, z]) => [o.x + (x * c + z * s) * k, o.z + (z * c - x * s) * k]);
    const [y0, y1] = [f.depth - o.t * (1 - FLOE_FREE), f.depth + o.t * FLOE_FREE];
    out.solids.push(prismOf(pts, { x: o.x, z: o.z, y0, y1, floating: true }));
    const [xs, zs] = [pts.map((p) => p[0]), pts.map((p) => p[1])];
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    out.land.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, y0, h: y1 - y0, r: o.w / 2, bx: o.x, bz: o.z, id: 'floe' });
    if (o.rubble < 0) continue;
    const ball = { t: 'ball', x: o.x + o.ox, y: y1, z: o.z + o.oz, r: 0.36 * o.cs };
    out.solids.push(ball);
    out.chunks.push(ball);
  }
  return out;
}
