import * as THREE from 'three';
import { syncLife, updateLife } from '../expedition/tankLife.js';
import { lifeOf } from '../tanks/tankLod.js';

/**
 * イルカプールの生き物。水槽と同じ泳ぎ（expedition/tankLife.js）を使う：プールを「楕円の水槽」として渡し、
 * 種ごとの行動・旋回・跳躍・水しぶき・体の収め方をそのまま使う。体はいつも進む向きを向く。
 */
const MAX_PER_SPECIES = 4; // 種ごとに見せる数
const WATER = { x: 9, z: 4.8, top: 1.12, floor: 0.03 }; // 水面の楕円の半径と、水面・底の高さ（dolphinPool.js の _buildPool と同じ）
const SINK = 0.2; // 跳んだあと沈みきる時間の下限（秒）。水槽（0.4）より短くし、浅いプールでも高く跳ばせる
const SHOW = [5, 10]; // ショーの跳躍の間隔（秒）。跳ぶ種の1匹に順番に合図を出す

const ellipse = (rx, rz, n = 32) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * rx, Math.sin((i / n) * Math.PI * 2) * rz]);

export class PoolLife {
  constructor(parent) {
    this.tank = new THREE.Group();
    this.tank.name = 'pool-life';
    this.tank.userData = {
      uid: 1,
      creatures: {},
      interior: { shape: 'cylinder', halfW: WATER.x, halfD: WATER.z, rim: ellipse(WATER.x, WATER.z), floorY: WATER.floor, waterTop: WATER.top, sink: SINK },
      look: { light: { on: true, intensity: 4 } }, // 屋外で明るい：発光する生き物は弱く光る
    };
    parent.add(this.tank);
    this.next = 0;
    this.turn = 0;
  }

  /** creatures（{ id: 匹数 }）に合わせてモデルを作り直す */
  sync(creatures) {
    this.tank.userData.creatures = Object.fromEntries(Object.entries(creatures).map(([id, n]) => [id, Math.min(n, MAX_PER_SPECIES)]));
    syncLife(this.tank);
  }

  update(time) {
    this._cue(time);
    updateLife(this.tank, time);
  }

  /** 跳ぶ種（行動に leap のある種）へ、順番に跳躍の合図を出す。跳べる所へ来たら跳ぶ（lifeCruise.js） */
  _cue(time) {
    if (time < this.next) return;
    this.next = time + SHOW[0] + Math.random() * (SHOW[1] - SHOW[0]);
    const list = lifeOf(this.tank)?.children.map((f) => f.userData.motion).filter((m) => m.evs?.includes('leap') && !m.partner) ?? [];
    if (!list.length) return;
    const m = list[this.turn++ % list.length];
    if (!m.ev) Object.assign(m, { evT: 0, evWant: 'leap', evTry: 0 });
  }
}
