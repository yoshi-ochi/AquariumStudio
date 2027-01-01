import * as THREE from 'three';
import { LeapMist, seaOrder } from './leapMist.js';
import { BlowFx } from './blowFx.js';

/**
 * 水面のしぶき（跳躍・飛び込みで、生き物が水へ落ちたとき。ペンギンは陸へ跳び上がるときも）。座標は水槽ローカル。
 * 小さな粒の InstancedMesh（飛ぶ向きへ伸ばす。重力で落ちて水面で消える。水槽の外へは飛ばさない）
 */
const DROPS = 420;
/** この体長（m）以上の生き物は、しぶきに白い水煙が加わる（leapMist.js） */
export const BIG = 4;
const STRETCH = 0.5; // 速い粒ほど飛ぶ向きへ伸ばす量（速さ ÷ 立てたときの速さ の倍数）
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _v = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

export class LeapFx {
  /** surf は水面の高さ、inside(x, z) は水槽の中か */
  constructor(surf, inside, field = false) {
    this.surf = surf;
    this.field = field; // 保護区のフィールド
    this.inside = inside;
    this.group = new THREE.Group();
    this.group.name = 'leapFx';
    const dropMat = new THREE.MeshBasicMaterial({ color: 0xf2f9ff, transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false });
    this.drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), dropMat, DROPS);
    this.drops.renderOrder = 1.9; // 水（1）の後・ガラス（2）の前：水面の色で沈まないように
    if (field) this.drops.onBeforeRender = seaOrder(this.drops, surf, 1.9);
    this.drops.frustumCulled = false;
    this.drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.drops.count = 0;
    this.group.add(this.drops);
    this.mist = null; // 大きな生き物が跳んだときに作る
    this.blow = null; // クジラ・イルカが潮を吹いたときに作る（保護区）
    this.d = []; // { x, y, z, vx, vy, vz, g, r }
  }

  /**
   * しぶきを立てる。L は体長、v は縦の速さの大きさ。
   * (fx, fz) は進む向きの単位ベクトル × 前へ飛ばす強さ（0 なら四方へ）、k は粒の数の倍率、up は上がる高さの倍率
   */
  splash(x, z, L, v, { fx = 0, fz = 0, k = 1, up = 1 } = {}) {
    const g = Math.max(0.5, (v * v) / (L * 1.4)); // しぶきは体長の半分ほどまで上がる重力にする
    if (L >= BIG) {
      if (!this.mist) this.group.add((this.mist = new LeapMist(this.surf, undefined, this.field)).points);
      this.mist.burst(x, z, L, k);
      k *= 2;
    }
    const n = Math.min(DROPS - this.d.length, Math.round((40 + 40 * Math.min(1, v / 2)) * 1.5 * k));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const h = (0.15 + Math.random() * 0.45) * v;
      this.d.push({
        x: x + Math.cos(a) * L * 0.15,
        y: this.surf,
        z: z + Math.sin(a) * L * 0.15,
        vx: Math.cos(a) * h * 0.6 + fx * v * (0.3 + Math.random() * 0.7),
        vy: (0.4 + Math.random() * 0.8) * v * 0.6 * up,
        vz: Math.sin(a) * h * 0.6 + fz * v * (0.3 + Math.random() * 0.7),
        g,
        r: Math.min(L, 4 + (L - 4) * 0.2) * (0.01 + Math.random() ** 2 * 0.026), // 細かい粒ほど多い。クジラでも粒は大きくしすぎない
        v0: v,
      });
    }
  }

  /** 潮吹き。m はクジラ・イルカの動き（lifeMotion.js）、(vx, vz) は体の速さ */
  spout(m, vx, vz) {
    if (!this.blow) this.group.add((this.blow = new BlowFx(this.surf)).points);
    const { kind, high } = m.whale;
    const size = m.L / m.c.len;
    const head = m.L * (kind === 'slant' ? 0.44 : 0.33); // 噴気孔の位置（マッコウクジラは頭の先）
    this.blow.spout(m.rx + Math.cos(m.ryaw) * head, this.surf + m.L * 0.02, m.rz - Math.sin(m.ryaw) * head, m.ryaw, vx, vz, kind, high * Math.sqrt(size)); // 体を縮めて見せる種でも、潮は低くなりすぎないように
  }

  /** ぬれた体から滴が落ちる。(x, y, z) は体の中心、(vx, vz) は体の速さ */
  drip(x, y, z, L, vx, vz) {
    if (this.d.length >= DROPS) return;
    const s = () => (Math.random() - 0.5) * L * 0.35;
    this.d.push({ x: x + s(), y: y + s() * 0.4, z: z + s(), vx: vx * 0.5, vy: 0, vz: vz * 0.5, g: Math.max(0.5, L * 6), r: L * (0.01 + Math.random() * 0.012), v0: L * 3 });
  }

  get busy() {
    return this.d.length > 0 || !!this.mist?.p.length;
  }

  update(dt) {
    this.mist?.update(dt);
    this.blow?.update(dt);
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
      _m.compose(_p.set(p.x, p.y, p.z), _q.setFromUnitVectors(UP, _v.set(p.vx, p.vy, p.vz).normalize()), _s.set(p.r, p.r * (1 + Math.min(1.5, STRETCH * (Math.hypot(p.vx, p.vy, p.vz) / p.v0) * 2)), p.r));
      this.drops.setMatrixAt(i, _m);
    });
    this.drops.count = this.d.length;
    this.drops.instanceMatrix.needsUpdate = true;
  }
}
