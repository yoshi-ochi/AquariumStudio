import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const FIELD_RADIUS = 70;

// 海底の高さ。地形メッシュと当たり判定で同じ式を使う
export function heightAt(x, z) {
  return Math.sin(x * 0.05) * 1.6 + Math.cos(z * 0.043) * 1.4
    + Math.sin((x + z) * 0.11) * 0.6 + Math.sin(x * 0.23) * Math.cos(z * 0.19) * 0.35;
}

function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function scatter(mesh, count, rand, place) {
  const o = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * (FIELD_RADIUS + 25);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    place(o, x, z, rand);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.matrixAutoUpdate = false;
}

export function createWorld(scene) {
  const rand = mulberry32(6500);

  // --- 海底 ---
  const SIZE = 260, SEG = 130;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const base = new THREE.Color(0x8d877b);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const y = heightAt(x, z);
    pos.setY(i, y);
    const s = 0.78 + 0.16 * Math.sin(x * 0.7) * Math.cos(z * 0.6) + y * 0.045;
    col[i * 3] = base.r * s; col[i * 3 + 1] = base.g * s; col[i * 3 + 2] = base.b * s;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const floor = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
  floor.matrixAutoUpdate = false;
  scene.add(floor);

  // --- 岩 ---
  const rockGeo = new THREE.IcosahedronGeometry(1, 1);
  const rp = rockGeo.attributes.position;
  for (let i = 0; i < rp.count; i++) {
    const k = 0.8 + 0.35 * Math.sin(rp.getX(i) * 5.1 + rp.getY(i) * 3.3) * Math.cos(rp.getZ(i) * 4.7);
    rp.setXYZ(i, rp.getX(i) * k, rp.getY(i) * k, rp.getZ(i) * k);
  }
  rockGeo.computeVertexNormals();
  const rocks = new THREE.InstancedMesh(rockGeo,
    new THREE.MeshStandardMaterial({ color: 0x3d4047, roughness: 0.95, flatShading: true }), 80);
  scatter(rocks, 80, rand, (o, x, z, r) => {
    const s = 0.35 + r() * r() * 2.6;
    o.position.set(x, heightAt(x, z) + s * 0.15, z);
    o.rotation.set(r() * 3, r() * 6, r() * 3);
    o.scale.set(s, s * (0.5 + r() * 0.5), s);
  });
  scene.add(rocks);

  // --- マンガン団塊 ---
  const nodules = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 6, 5),
    new THREE.MeshStandardMaterial({ color: 0x1c1a19, roughness: 0.8 }), 600);
  scatter(nodules, 600, rand, (o, x, z, r) => {
    const s = 0.6 + r() * 1.4;
    o.position.set(x, heightAt(x, z) + 0.04, z);
    o.rotation.set(0, 0, 0);
    o.scale.set(s, s * 0.7, s);
  });
  scene.add(nodules);

  // --- ウミエラ（淡く発光） ---
  const penGeo = mergeGeometries([
    new THREE.CylinderGeometry(0.02, 0.035, 1.4, 5).translate(0, 0.7, 0),
    new THREE.SphereGeometry(0.2, 8, 6).scale(0.5, 1.7, 1).translate(0, 1.55, 0),
  ]);
  const pens = new THREE.InstancedMesh(penGeo,
    new THREE.MeshStandardMaterial({ color: 0x2c4e66, roughness: 0.6, emissive: 0x1e7fc0, emissiveIntensity: 0.9 }), 50);
  scatter(pens, 50, rand, (o, x, z, r) => {
    const s = 0.7 + r() * 0.9;
    o.position.set(x, heightAt(x, z) - 0.05, z);
    o.rotation.set((r() - 0.5) * 0.3, r() * 6, (r() - 0.5) * 0.3);
    o.scale.setScalar(s);
  });
  scene.add(pens);

  // --- マリンスノー（カメラの周囲だけを循環させる） ---
  const N = 1400, BX = 56, BY = 30, BZ = 56;
  const seed = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    seed[i * 3] = rand() * BX; seed[i * 3 + 1] = rand() * BY; seed[i * 3 + 2] = rand() * BZ;
  }
  const snowPos = new Float32Array(N * 3);
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3).setUsage(THREE.DynamicDrawUsage));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({
    color: 0xcfe2f2, size: 0.085, sizeAttenuation: true, transparent: true, opacity: 0.75, depthWrite: false,
  }));
  snow.frustumCulled = false;
  scene.add(snow);

  const wrap = (v, c, L) => ((((v - c) % L) + L) % L) - L / 2 + c;
  let fall = 0;

  return {
    update(dt, t, center) {
      fall += dt * 0.28;
      for (let i = 0; i < N; i++) {
        const j = i * 3;
        snowPos[j] = wrap(seed[j] + Math.sin(t * 0.3 + i) * 0.4, center.x, BX);
        snowPos[j + 1] = wrap(seed[j + 1] - fall, center.y, BY);
        snowPos[j + 2] = wrap(seed[j + 2] + Math.cos(t * 0.25 + i * 1.3) * 0.4, center.z, BZ);
      }
      snowGeo.attributes.position.needsUpdate = true;
    },
  };
}
