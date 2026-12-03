import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CELL } from '../room/floorPlan.js';
import { CELL_SIZE, GRID_X, GRID_Z, GRID_Z0, getZone } from './blueprint.js';
import { ringSplit, sitePlan } from './siteYard.js';

/**
 * プールのまわりのバックヤード（観客席の外の角・回廊の脇の通路の外）の平屋。各階の表示の管理通路と同じマスに、
 * 回廊の脇の通路と同じ高さ（3m）のガラスの壁と白い屋根を付ける。となりが建物・プール・回廊の所には壁を付けない
 */
const H = 3;
const MAT = {
  glass: new THREE.MeshStandardMaterial({ color: 0xa8dcea, metalness: 0.25, roughness: 0.08, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }),
  white: new THREE.MeshStandardMaterial({ color: 0xf4f6f6, roughness: 0.45 }),
};
Object.values(MAT).forEach((m) => (m.userData.shared = true));
const wx = (i) => (i - GRID_X / 2) * CELL_SIZE;
const wz = (j) => (j - GRID_Z0) * CELL_SIZE;

export function yardBand(group) {
  const { band } = ringSplit();
  if (!band.size) return;
  const plan = sitePlan();
  const pool = getZone('pool')?.rects ?? [];
  const has = (i, j) => band.has(j * GRID_X + i);
  // 壁を付けない相手：建物・バックヤード・回廊（屋外のエリアと敷地の外にだけ壁を付ける）
  const solid = (i, j) => {
    if (i < 0 || j < 0 || i >= GRID_X || j >= GRID_Z) return false;
    const t = plan.at(i, j);
    if (t && t !== CELL.OUT && t !== CELL.LOCKED_OUT) return true;
    return pool.some(([x0, z0, x1, z1]) => i >= x0 && i <= x1 && j >= z0 && j <= z1);
  };
  const walls = [];
  const roof = [];
  for (let j = 0; j < GRID_Z; j++) {
    for (let i = 0; i < GRID_X; i++) {
      if (!has(i, j)) continue;
      if (!solid(i, j + 1)) walls.push(new THREE.PlaneGeometry(CELL_SIZE, H).translate(wx(i) + CELL_SIZE / 2, H / 2, wz(j + 1)));
      if (!solid(i, j - 1)) walls.push(new THREE.PlaneGeometry(CELL_SIZE, H).translate(wx(i) + CELL_SIZE / 2, H / 2, wz(j)));
      if (!solid(i + 1, j)) walls.push(new THREE.PlaneGeometry(CELL_SIZE, H).rotateY(Math.PI / 2).translate(wx(i + 1), H / 2, wz(j) + CELL_SIZE / 2));
      if (!solid(i - 1, j)) walls.push(new THREE.PlaneGeometry(CELL_SIZE, H).rotateY(Math.PI / 2).translate(wx(i), H / 2, wz(j) + CELL_SIZE / 2));
    }
    // 屋根は1行ずつ、つながったマスをまとめる
    for (let i = 0; i < GRID_X; i++) {
      if (!has(i, j)) continue;
      let e = i;
      while (has(e + 1, j)) e++;
      const w = (e - i + 1) * CELL_SIZE;
      roof.push(new THREE.BoxGeometry(w, 0.3, CELL_SIZE).translate(wx(i) + w / 2, H + 0.15, wz(j) + CELL_SIZE / 2));
      i = e;
    }
  }
  if (walls.length) group.add(new THREE.Mesh(mergeGeometries(walls), MAT.glass));
  if (roof.length) group.add(new THREE.Mesh(mergeGeometries(roof), MAT.white));
}
