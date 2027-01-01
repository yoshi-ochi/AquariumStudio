import * as THREE from 'three';
import { mulberry32 } from '../tanks/random.js';
import { buildProp } from './fieldProps.js';
import { buildFloes } from './fieldFloes.js';
import { buildSkyline } from './fieldSkyline.js';
import { buildVents } from './fieldVents.js';
import { buildCave } from './fieldCave.js';

/**
 * 区画ごとの景色の部品（f.extras と f.skyline）。
 * 返す物：{ objects, solids（泳ぐ人が通り抜けない [{ x, z, r, top, bottom? }]）, update(time, waterAt), dispose() }
 */
export function buildExtras(f, seed, { heightAt, uni }) {
  const rand = mulberry32(seed * 3571 + 29);
  const objects = [];
  const solids = [];
  const updates = [];
  const disposers = [];
  const footing = { solids: [], land: [], chunks: [] }; // 生き物が上がれる物（流氷）
  const add = (part) => {
    objects.push(...part.objects);
    solids.push(...(part.solids ?? []));
    for (const k of Object.keys(footing)) footing[k].push(...(part.footing?.[k] ?? []));
    if (part.update) updates.push(part.update);
    disposers.push(part.dispose);
  };
  for (const e of f.extras ?? []) {
    if (e.kind === 'floes') add(buildFloes(f, e, rand, heightAt));
    else if (e.kind === 'vents') add(buildVents(f, e, rand, heightAt, uni));
    else if (e.kind === 'cave') add(buildCave(f, e, rand, heightAt, uni));
    else add(placeProps(f, e, rand, heightAt));
  }
  if (f.skyline) add(buildSkyline(f, rand));
  return {
    objects,
    solids,
    footing,
    update: (time, waterAt) => updates.forEach((u) => u(time, waterAt)),
    dispose: () => disposers.forEach((d) => d()),
  };
}

/** 草木と物を area の中へ置く（3つの形を作って分けて並べる）。float は水面に浮かべる。solid は泳ぐ人が通り抜けない（true は海に立つ岩、'tree' は木の幹） */
function placeProps(f, e, rand, heightAt) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, emissive: e.glow ?? 0 }); // glow：氷の中で散る光（日陰の面も青白い）
  const kinds = 3;
  const per = Math.ceil(e.n / kinds);
  const solids = [];
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const sizes = e.area.map(([x0, x1, z0, z1]) => (x1 - x0) * (z1 - z0));
  const total = sizes.reduce((s, a) => s + a, 0);
  let left = e.n;
  const objects = Array.from({ length: kinds }, (_, i) => {
    const geo = buildProp(e.kind, rand, { ...e, i });
    const count = Math.min(per, left);
    left -= count;
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.frustumCulled = false;
    for (let i = 0; i < count; i++) {
      let pick = rand() * total;
      const k = sizes.findIndex((a) => (pick -= a) <= 0);
      const [x0, x1, z0, z1] = e.area[Math.max(0, k)];
      let x = x0 + rand() * (x1 - x0);
      let z = z0 + rand() * (z1 - z0);
      // below：水面からこの高さより低い所だけに置く（崖の上には置かない）
      for (let t = 0; t < 20 && e.below && heightAt(x, z) > f.depth + e.below; t++) (x = x0 + rand() * (x1 - x0)), (z = z0 + rand() * (z1 - z0));
      const s = e.scale[0] + rand() * (e.scale[1] - e.scale[0]);
      const y = e.float ? f.depth : heightAt(x, z) - 0.02;
      // 産卵の跡は水ぎわ（-x）へ向ける。ほかは向きを散らす
      const yaw = e.kind === 'nest' ? (rand() - 0.5) * 0.4 : rand() * Math.PI * 2;
      m4.compose(pos.set(x, y, z), q.setFromAxisAngle(up, yaw), scl.setScalar(s));
      mesh.setMatrixAt(i, m4);
      if (e.solid) solids.push(e.solid === 'tree' ? { x, z, r: 0.6 * s, top: y + 11 * s, tree: true } : { x, z, r: 1.8 * s, top: y + 8.5 * s });
    }
    mesh.instanceMatrix.needsUpdate = true;
    return mesh;
  });
  return {
    objects,
    solids,
    dispose: () => {
      for (const m of objects) {
        m.geometry.dispose();
        m.dispose();
      }
      mat.dispose();
    },
  };
}
