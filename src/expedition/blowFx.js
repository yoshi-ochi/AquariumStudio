import { LeapMist } from './leapMist.js';

/**
 * クジラ・イルカの潮吹き（保護区だけ。leapFx.js の spout から）。吐いた息が白い霧になって上がり、風に流れて薄れる。
 * 粒はやわらかい点（leapMist.js と同じ描き方。描画命令1回）。噴気孔から 0.5〜1.1 秒のあいだ出続ける。
 * 形（whaleData.js の kind）は、粒を飛ばす向きの広がりと、粒のふくらみ方で決める
 */
const MAX = 520;
// spread 向きの広がり・tilt 真上からの傾き・twin 左右2本・grow 粒のふくらみ（高さの倍数）・n 粒の数
const KIND = {
  column: { spread: 0.07, tilt: 0, twin: 0, grow: 0.1, n: 130 },
  bush: { spread: 0.3, tilt: 0.05, twin: 0, grow: 0.17, n: 95 },
  vee: { spread: 0.12, tilt: 0, twin: 0.42, grow: 0.13, n: 120 },
  slant: { spread: 0.17, tilt: 0.78, twin: 0, grow: 0.16, n: 90 },
  puff: { spread: 0.26, tilt: 0.12, twin: 0, grow: 0.2, n: 30 },
};
const WIND = [0.55, 0.2]; // 霧が流れる速さ m/秒

export class BlowFx extends LeapMist {
  constructor(surf) {
    super(surf, MAX, true);
    this.jets = [];
  }

  get busy() {
    return this.jets.length > 0 || this.p.length > 0;
  }

  /** (x, y, z) は噴気孔、yaw は体の向き、(vx, vz) は体の速さ、high は高さ m */
  spout(x, y, z, yaw, vx, vz, kind, high) {
    const K = KIND[kind];
    const [fx, fz] = [Math.cos(yaw), -Math.sin(yaw)];
    this.jets.push({ x, y, z, vx, vz, fx, fz, K, high, t: 0, dur: 0.35 + 0.07 * Math.min(high, 10), out: 0 });
  }

  _emit(j) {
    const { K, high } = j;
    const side = K.twin ? (Math.random() < 0.5 ? 1 : -1) : 0;
    const gauss = () => (Math.random() + Math.random() - 1) * 1.2;
    // 前へ・左へ・上への向き（体の左は (fz, -fx)）
    const fore = K.tilt * 0.75 + gauss() * K.spread;
    const left = side * K.twin + (K.tilt > 0.5 ? K.tilt * 0.65 : 0) + gauss() * K.spread;
    const l = Math.hypot(fore, left, 1);
    const reach = high * (0.35 + 0.65 * Math.random() ** 0.6) * (1 - 0.4 * (j.t / j.dur)); // 吐き終わりほど低い
    const r = Math.random();
    this.p.push({
      x0: j.x, y0: j.y, z0: j.z,
      dx: ((j.fx * fore + j.fz * left) / l) * reach, dy: (1 / l) * reach * (K.tilt > 0.5 ? 1.25 : 1), dz: ((j.fz * fore - j.fx * left) / l) * reach,
      x: j.x, y: j.y, z: j.z, vx: j.vx * 0.25, vz: j.vz * 0.25,
      r0: high * 0.018 + 0.015, r1: high * K.grow * (0.6 + 0.8 * r),
      t: 0, life: (1.3 + 0.32 * Math.min(high, 8)) * (0.6 + 0.8 * Math.random()), s: Math.random(),
    });
  }

  update(dt) {
    if (!this.busy && !this.points.geometry.drawRange.count) return;
    for (const j of this.jets) {
      (j.x += j.vx * dt), (j.z += j.vz * dt);
      j.t += dt;
      const want = Math.round(j.K.n * Math.min(1, j.t / j.dur));
      for (; j.out < want && this.p.length < MAX; j.out++) this._emit(j);
    }
    this.jets = this.jets.filter((j) => j.t < j.dur);
    this.p = this.p.filter((p) => (p.t += dt) < p.life);
    const { position, aPuff } = this.points.geometry.attributes;
    this.p.forEach((p, i) => {
      const k = p.t / p.life;
      const go = 1 - Math.exp(-p.t * 3.6); // 勢いよく出て、空気の抵抗ですぐ止まる
      p.x = p.x0 + p.dx * go + (p.vx + WIND[0] * k) * p.t;
      p.z = p.z0 + p.dz * go + (p.vz + WIND[1] * k) * p.t;
      p.y = Math.max(this.surf, p.y0 + p.dy * go - 0.32 * p.t * p.t);
      position.setXYZ(i, p.x, p.y, p.z);
      aPuff.setXYZ(i, p.r0 + (p.r1 - p.r0) * Math.sqrt(go * (0.35 + 0.65 * k)), 0.7 * Math.min(1, p.t * 14) * (1 - k) ** 1.5, p.s);
    });
    position.needsUpdate = aPuff.needsUpdate = true;
    this.points.geometry.setDrawRange(0, this.p.length);
  }
}
