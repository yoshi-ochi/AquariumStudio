import * as THREE from 'three';
import * as D from './data.js';
import { makeCreature, creatureGeo, trashGeo, shipGeo, flat, solid, ico } from './models.js';
import { Tag, Gate, Pool, BLUE, RED, short } from './labels.js';

const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E3 = new THREE.Euler();
const P = new THREE.Vector3();
const S = new THREE.Vector3();
/** インスタンス1つの置き場所 */
export function put(mesh, i, x, y, z, ry = 0, s = 1, sy = s, rx = 0) {
  mesh.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E3.set(rx, ry, 0)), S.set(s, sy, s)));
}
export function instanced(scene, geo, mat, max) {
  const m = new THREE.InstancedMesh(geo, mat, max);
  m.frustumCulled = false;
  m.count = 0;
  scene.add(m);
  return m;
}
const netMat = (hex, o) => new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: o, depthWrite: false });
const AHEAD = Math.PI / 2; // 頭が +x の生き物を、奥（-z）へ向ける
const MAX_PETS = 8;
/** 助けた生き物の並び：船の両わき後ろへ V の形 */
const seat = (i) => ({ x: (i % 2 ? 1 : -1) * (1.9 + Math.floor(i / 2) * 0.55), z: 1 + Math.floor(i / 2) * 1.5 });
const label = (o, good) => (good ? (o.mul ? `×${o.mul}` : `+${short(o.gain)}`) : `−${short(o.loss)}`);

/** 進行（sim.js）の中身を、そのまま3Dに映す */
export class View {
  constructor(scene) {
    this.scene = scene;
    this.stars = instanced(scene, creatureGeo('onihitode'), new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.3, 1.15, 1.5) }), 60);
    this.trash = instanced(scene, trashGeo(), flat, 90);
    const disc = new THREE.RingGeometry(0.74, 1, 28).rotateX(-Math.PI / 2);
    const discMat = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false });
    this.discs = { true: instanced(scene, disc, discMat(BLUE), 30), false: instanced(scene, disc, discMat(RED), 30) };
    this.netGeo = new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1, 1));
    this.tags = new Pool(() => new Tag(scene));
    this.gates = new Pool(() => new Gate(scene));
    this.animals = new Map(); // 列にいる生き物。id → { root, net }
    this.convoy = [];
    this.ship = new THREE.Mesh(shipGeo(0), flat);
    this.shipLv = 0;
    this.pop = 0;
    this.hurt = 0;
    this.power = new Tag(scene);
    this.shown = D.START;
    this.tagSize = 3.5;
    scene.add(this.ship);
    this._boss(scene);
  }

  _boss(scene) {
    this.boss = new THREE.Group();
    this.shark = makeCreature('jinbei', 6.4);
    const net = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1, 3)), netMat('#ffffff', 0.85));
    net.scale.set(5.3, 2.2, 3.2);
    const bits = [];
    for (let i = 0; i < 14; i++) { const k = i * 0.449; bits.push([ico(i % 3 ? 0.34 : 0.5, 1), i % 2 ? '#ff6b3d' : '#ffd23f', Math.cos(k) * 5.2, 0.4 + (i % 4) * 0.3, Math.sin(k) * 3.2]); }
    this.bossNet = [net, new THREE.Mesh(solid(bits), flat)];
    this.shark.position.y = 0.8;
    this.boss.add(this.shark, ...this.bossNet);
    this.boss.visible = false;
    scene.add(this.boss);
  }

  reset() {
    for (const v of this.animals.values()) this._drop(v);
    this.animals.clear();
    for (const r of this.convoy) this._free(r);
    this.convoy = [];
    this.boss.visible = false;
    this.leave = false;
    this.shown = D.START;
    this._setShip(0);
  }

  _free(root) { this.scene.remove(root); root.userData.mat.dispose(); }
  _drop(v) { this._free(v.root); this.scene.remove(v.net); v.net.material.dispose(); }
  _setShip(lv) {
    this.shipLv = lv;
    this.ship.geometry.dispose();
    this.ship.geometry = shipGeo(lv);
  }

  /** 助けた生き物を、船の後ろの列に加える */
  join(e) {
    const v = this.animals.get(e.id);
    if (!v) return;
    this.scene.remove(v.net);
    v.net.material.dispose();
    this.animals.delete(e.id);
    this.convoy.unshift(v.root);
    if (this.convoy.length > MAX_PETS) this._free(this.convoy.pop());
  }

  tick(sim, dt, T) {
    this.pop = Math.max(0, this.pop - dt * 2.6);
    this.hurt = Math.max(0, this.hurt - dt * 2.2);
    if (sim.level !== this.shipLv) this._setShip(sim.level);
    this.tags.begin();
    this.gates.begin();
    this._things(sim, dt, T);
    this._ship(sim, dt, T);
    this._bossTick(sim, dt, T);
    this.tags.end();
    this.gates.end();
  }

  _things(sim, dt, T) {
    const n = { star: 0, trash: 0, true: 0, false: 0 };
    const seen = new Set();
    const wall = sim.things.find((o) => o.type === 'boss' && o.z > -24)?.z ?? -Infinity; // 漁網が近いとき、その奥の数字は隠す
    for (const o of sim.things) {
      if (o.gone || o.type === 'boss') continue;
      const good = sim.good(o);
      const passed = o.z > 1.4 || o.z < wall; // 通りすぎた物の数字は消す
      if (o.type === 'bit') {
        if (n.trash < 90) put(this.trash, n.trash++, o.x, 0.12 + Math.sin(T * 3 + o.id) * 0.08, o.z, o.id + T, 0.85);
        continue;
      }
      if (o.type === 'gate') {
        if (!passed) this.gates.next().show(o.x, o.z, label(o, good), good);
        continue;
      }
      const big = o.type === 'pet' ? 1 : good ? 1 : 1.35; // 勝てない相手は大きく見える
      if (n[good] < 30) put(this.discs[good], n[good]++, o.x, 0.06, o.z, 0, 1.6 * big + Math.sin(T * 6) * 0.05);
      if (!passed) this.tags.next().show(o.x, 2.5 * big, o.z, label(o, good), good ? BLUE : RED, 2.7 * big);
      if (o.type === 'foe') {
        if (n.star < 58) {
          put(this.stars, n.star++, o.x, 0.1, o.z, o.id + T * 0.5, 2.5 * big);
          put(this.stars, n.star++, o.x + 0.3, 0.55 * big, o.z + 0.1, o.id * 2 - T * 0.5, 1.6 * big);
        }
        continue;
      }
      seen.add(o.id);
      let v = this.animals.get(o.id);
      if (!v) {
        v = { root: makeCreature(o.kind, D.ANIMALS[o.kind].len), net: new THREE.LineSegments(this.netGeo, netMat('#ffffff', 0.9)) };
        v.root.rotation.y = AHEAD;
        this.scene.add(v.root, v.net);
        this.animals.set(o.id, v);
      }
      v.root.position.set(o.x, 0.7, o.z);
      v.root.userData.uT.value += dt * 0.5;
      v.net.position.copy(v.root.position);
      v.net.scale.set(1.5, 0.9, 1.5);
    }
    for (const [id, v] of this.animals) if (!seen.has(id)) { this._drop(v); this.animals.delete(id); }
    this.stars.count = n.star;
    this.trash.count = n.trash;
    this.discs.true.count = n.true;
    this.discs.false.count = n.false;
    for (const m of [this.stars, this.trash, this.discs.true, this.discs.false]) m.instanceMatrix.needsUpdate = true;
  }

  _ship(sim, dt, T) {
    const m = this.ship;
    const spring = Math.sin(this.pop * Math.PI * 3) * 0.3 * this.pop;
    const size = (0.95 + sim.level * 0.06) * (1 + spring);
    m.scale.set(size, size * (1 + spring * 0.6), size);
    const ram = sim.fight ? Math.abs(Math.sin(T * 22)) * 0.8 : 0;
    m.position.set(sim.x + (this.hurt > 0 ? Math.sin(T * 60) * 0.18 * this.hurt : 0), 0.05 + Math.sin(T * 5) * 0.06, -ram);
    m.rotation.set(sim.dash > 0 ? 0.13 : 0.03, -sim.vx * 0.022, -sim.vx * 0.02);
    m.visible = this.hurt <= 0 || Math.sin(T * 45) > -0.3;
    // 数字は、増えた分だけ転がって上がる
    this.shown += (sim.power - this.shown) * Math.min(1, dt * 14);
    if (Math.abs(sim.power - this.shown) < 0.6) this.shown = sim.power;
    const w = this.tagSize * (1 + Math.max(0, spring));
    this.power.show(sim.x, 1.4 + this.tagSize * 0.6 + sim.level * 0.13, 0.4, short(Math.round(this.shown)), this.hurt > 0.3 ? RED : '#0b3a5e', w);
    this.convoy.forEach((r, i) => {
      const s = seat(i);
      const k = Math.min(1, dt * (9 - i * 0.6));
      r.position.x += (sim.x + s.x - r.position.x) * k;
      r.position.z += (s.z - r.position.z) * k;
      r.position.y = 0.45 + Math.sin(T * 3 + i) * 0.1;
      r.rotation.y = AHEAD;
      const want = 0.62;
      r.scale.setScalar(r.scale.x + (want - r.scale.x) * k);
      r.userData.uT.value += dt * 2.4;
    });
  }

  _bossTick(sim, dt, T) {
    const b = sim.things.find((o) => o.type === 'boss');
    if (b) {
      const good = sim.fight ? sim.fight.win : sim.good(b);
      this.leave = true;
      this.boss.visible = true;
      for (const m of this.bossNet) m.visible = true;
      this.boss.position.set(sim.fight ? Math.sin(T * 50) * 0.12 : 0, 0.1, b.z);
      this.shark.position.set(0, 0.8, 0);
      this.shark.rotation.y = Math.sin(T * 0.7) * 0.2;
      this.bossNet[0].rotation.y = Math.sin(T) * 0.05;
      if (b.z > -64) this.tags.next().show(0, 4.7, b.z, short(b.left ?? b.need), good ? BLUE : RED, 5);
    } else if (this.leave) {
      // ほどけた：ジンベエザメは、先を泳いで帰る
      for (const m of this.bossNet) m.visible = false;
      this.shark.rotation.y += (AHEAD - this.shark.rotation.y) * Math.min(1, dt * 4);
      this.boss.position.z -= dt * 26;
      this.boss.position.x += dt * 2;
      if (this.boss.position.z < -90) this.leave = this.boss.visible = false;
    }
    this.shark.userData.uT.value += dt * (b ? 0.6 : 2.4);
  }
}
