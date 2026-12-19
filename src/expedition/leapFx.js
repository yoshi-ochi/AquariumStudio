import * as THREE from 'three';

/**
 * 水面のしぶき（跳躍・飛び込みで、生き物が水へ落ちたとき）。座標は水槽ローカル。
 * 小さな球の InstancedMesh（重力で落ちて水面で消える。水槽の外へは飛ばさない）
 */
const DROPS = 160;
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();

export class LeapFx {
  /** surf は水面の高さ、inside(x, z) は水槽の中か */
  constructor(surf, inside) {
    this.surf = surf;
    this.inside = inside;
    this.group = new THREE.Group();
    this.group.name = 'leapFx';
    const dropMat = new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.85, depthWrite: false });
    this.drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), dropMat, DROPS);
    this.drops.frustumCulled = false;
    this.drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.drops.count = 0;
    this.group.add(this.drops);
    this.d = []; // { x, y, z, vx, vy, vz, g, r }
  }

  /** 生き物が水へ落ちた。L は体長、v は縦の速さの大きさ */
  splash(x, z, L, v) {
    const g = Math.max(0.5, (v * v) / (L * 1.4)); // しぶきは体長の半分ほどまで上がる重力にする
    const n = Math.min(DROPS - this.d.length, Math.round((18 + 18 * Math.min(1, v / 2)) * 1.5));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const h = (0.15 + Math.random() * 0.45) * v;
      this.d.push({
        x: x + Math.cos(a) * L * 0.15,
        y: this.surf,
        z: z + Math.sin(a) * L * 0.15,
        vx: Math.cos(a) * h * 0.6,
        vy: (0.4 + Math.random() * 0.8) * v * 0.6,
        vz: Math.sin(a) * h * 0.6,
        g,
        r: L * (0.035 + Math.random() * 0.045),
      });
    }
  }

  get busy() {
    return this.d.length > 0;
  }

  update(dt) {
    if (!this.busy) return;
    // 水面より下へ落ちたら・ガラスまで飛んだら消える
    this.d = this.d.filter((p) => {
      p.vy -= p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      return p.y > this.surf - p.r && this.inside(p.x, p.z);
    });
    this.d.forEach((p, i) => {
      _m.compose(_p.set(p.x, p.y, p.z), _q.identity(), _s.setScalar(p.r));
      this.drops.setMatrixAt(i, _m);
    });
    this.drops.count = this.d.length;
    this.drops.instanceMatrix.needsUpdate = true;
  }
}
