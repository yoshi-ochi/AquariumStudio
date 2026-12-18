import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * 壁をまとめて描く。壁は1枚ずつのメッシュ（room.js の _wallMesh。数百枚あるが頂点は数個ずつ）なので、
 * 材質ごとに1つの形へまとめ、1枚ずつのメッシュは隠す（描画命令 壁の枚数 → 材質の数。影の計算でも同じ）。
 *   ・低くしている壁（room.js の updateOcclusion が scale.y を変える）は、まとめから抜いて1枚ずつ描く。
 *     抜く・戻すは、その壁の三角形の番号を潰す・元に戻すだけ（形は作り直さない）
 *   ・半透明の壁（手すり）はまとめない。選ぶ操作・当たり判定は1枚ずつのメッシュのまま
 */
export class WallBatch {
  constructor() {
    this.entries = []; // { mesh, index（まとめた形の番号の配列）, keep（元の番号）, start, count, out }
  }

  /** 壁のメッシュ（親 parent の子）からまとめた形を作り、parent に足す。前のまとめは parent ごと捨てられている前提 */
  rebuild(parent) {
    this.entries = [];
    const groups = new Map(); // 材質 → 壁のメッシュ
    for (const m of parent.children) {
      if (!m.userData.wall || m.material.transparent) continue;
      if (!groups.has(m.material)) groups.set(m.material, []);
      groups.get(m.material).push(m);
    }
    for (const [material, meshes] of groups) {
      if (meshes.length < 2) continue;
      const parts = meshes.map((m) => {
        m.updateMatrix();
        return m.geometry.clone().applyMatrix4(m.matrix);
      });
      const geo = mergeGeometries(parts);
      for (const g of parts) g.dispose();
      if (!geo) continue;
      const keep = geo.index.array.slice();
      let start = 0;
      for (const m of meshes) {
        const count = m.geometry.index.count;
        this.entries.push({ mesh: m, index: geo.index, keep, start, count, out: false });
        m.visible = false;
        start += count;
      }
      const batch = new THREE.Mesh(geo, material);
      batch.castShadow = true;
      batch.receiveShadow = true;
      batch.raycast = () => {}; // 当たるのは1枚ずつの壁
      parent.add(batch);
    }
  }

  /** 毎コマ：低くしている壁をまとめから抜き、元の高さに戻った壁をまとめへ戻す */
  update() {
    for (const e of this.entries) {
      const out = e.mesh.scale.y !== 1;
      if (out === e.out) continue;
      e.out = out;
      e.mesh.visible = out;
      const a = e.index.array;
      if (out) a.fill(0, e.start, e.start + e.count);
      else a.set(e.keep.subarray(e.start, e.start + e.count), e.start);
      e.index.needsUpdate = true;
    }
  }
}
