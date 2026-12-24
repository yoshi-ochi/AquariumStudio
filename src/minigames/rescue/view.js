import * as THREE from 'three';
import * as D from './data.js';
import { SEA_Y } from './world.js';
import { makeCreature, creatureGeo, trashGeo, diver, solid, flat, box, cyl, ico } from './models.js';
import { Pad, Tag } from './labels.js';
import { t } from '../../i18n/i18n.js';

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
const face = (yaw) => yaw - Math.PI / 2; // 進む向き → 頭が +x のモデルの回転
const netMat = (hex, o) => new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: o, depthWrite: false });
const turn = (from, to, k) => { const d = to - from; return from + Math.atan2(Math.sin(d), Math.cos(d)) * k; };

/** 進行（sim.js）の中身を、そのまま3Dに映す */
export class View {
  constructor(scene) {
    this.scene = scene;
    this.stars = instanced(scene, creatureGeo('onihitode'), new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.3, 1.15, 1.5) }), 110); // 海の色に沈まないよう、赤紫に明るくする
    this.trash = instanced(scene, trashGeo(), flat, 50);
    this.netGeo = new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1, 1));
    this.animals = new Map(); // id → { root, net }
    this.leaving = [];
    this.pop = 0; // 強化したときの、体のはずみ

    this.player = new THREE.Mesh(diver(), flat);
    this.player.rotation.order = 'YXZ';
    scene.add(this.player);
    this.crew = instanced(scene, diver('#7a5cff'), flat, 8);
    this._blade(scene);
    this.rope = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(30), 3)), new THREE.LineBasicMaterial({ color: '#fff3c4' }));
    this.rope.frustumCulled = false;
    scene.add(this.rope);
    this.arrow = new THREE.Mesh(solid([[cyl(0, 0.5, 0.9, 4), '#ffe05c', 0, 0.1, 0.35, Math.PI / 2]]), new THREE.MeshBasicMaterial({ vertexColors: true }));
    this.mark = new THREE.Mesh(solid([[cyl(0.45, 0, 0.85, 4), '#ffe05c']]), new THREE.MeshBasicMaterial({ vertexColors: true }));
    scene.add(this.arrow, this.mark);
    this.fullTag = new Tag(scene, 1.9);
    this._deckGear(scene);
    this._boss(scene);
  }

  /** 回る刃：3枚の弧と、うすい円 */
  _blade(scene) {
    this.blade = new THREE.Group();
    this.bladeMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide });
    this.discMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.12, depthWrite: false });
    for (let i = 0; i < 3; i++) {
      this.blade.add(new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 10, 1, i * 2.094, 1.25).rotateX(-Math.PI / 2), this.bladeMat));
      this.blade.add(new THREE.Mesh(new THREE.RingGeometry(0.5, 0.58, 8, 1, i * 2.094 + 0.7, 0.9).rotateX(-Math.PI / 2), this.bladeMat));
    }
    this.blade.add(new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), this.discMat));
    scene.add(this.blade);
  }

  _deckGear(scene) {
    this.bench = new THREE.Mesh(solid([
      [box(3, 0.9, 1.3), '#2f8fbf', 0, 0.45], [box(3.2, 0.14, 1.5), '#e8f7ff', 0, 0.95], [cyl(0.4, 0.55, 0.7), '#ffb347', -0.8, 1.35], [box(1, 0.6, 0.9), '#ff7a2f', 0.7, 1.3], [box(0.5, 0.3, 0.92), '#2fbf5b', 0.7, 1.3],
    ]), flat);
    this.bench.position.set(D.BENCH.x, 0, D.BENCH.z);
    const mat = new THREE.Mesh(solid([[box(4, 0.06, 2.7), '#ffffff', 0, 0.05], [box(3.8, 0.08, 2.5), '#2fae7a', 0, 0.06]]), flat);
    mat.position.set(D.PILE.x, 0, D.PILE.z);
    scene.add(this.bench, mat);
    this.pools = D.POOLS.map((q) => {
      const rim = new THREE.Mesh(solid([[new THREE.TorusGeometry(1.75, 0.24, 6, 18), '#ffffff', 0, 0.28, 0, Math.PI / 2], [cyl(1.7, 1.7, 0.1, 18), '#1d86b8', 0, 0.08]]), flat);
      const water = new THREE.Mesh(new THREE.CircleGeometry(1.6, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#7fe9ff', transparent: true, opacity: 0.45, depthWrite: false }));
      water.position.set(q.x, 0.42, q.z);
      rim.position.set(q.x, 0, q.z);
      scene.add(rim, water);
      return new Tag(scene);
    });
    this.pads = D.UPGRADES.map((u) => new Pad(scene, u));
  }

  _boss(scene) {
    const r = D.BOSS.r;
    this.boss = new THREE.Group();
    this.shark = makeCreature('jinbei', 5.8);
    this.shark.position.y = 1;
    const a = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(r, 3)), netMat('#e2ffe4', 0.85));
    const b = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(r * 0.9, 2)), netMat('#7fe0b5', 0.7));
    a.scale.y = b.scale.y = 0.5;
    a.position.y = b.position.y = 1;
    const bits = [];
    for (let i = 0; i < 14; i++) { const k = i * 0.449; bits.push([ico(i % 3 ? 0.28 : 0.42, 1), i % 2 ? '#ff6b3d' : '#ffd23f', Math.cos(k) * r, 0.5 + (i % 4) * 0.35, Math.sin(k) * r]); }
    this.bossNet = [a, b, new THREE.Mesh(solid(bits), flat)];
    this.boss.add(this.shark, ...this.bossNet);
    this.boss.visible = false;
    scene.add(this.boss);
  }

  /** 新しい回を始める */
  reset() {
    for (const v of this.animals.values()) this._drop(v);
    this.animals.clear();
    for (const l of this.leaving) this._free(l.root);
    this.leaving = [];
    this.boss.visible = false;
    this.escape = false;
  }

  _free(root) { this.scene.remove(root); root.userData.mat.dispose(); }
  _drop(v) { this._free(v.root); this.scene.remove(v.net); v.net.material.dispose(); }

  /** 元気になった生き物が、プールから海へ跳んで帰る */
  release(e) {
    const root = makeCreature(e.kind, D.ANIMALS[e.kind].len);
    this.scene.add(root);
    this.leaving.push({ root, t: 0, x: e.x, z: e.z, x1: Math.sign(e.x) * 9.6 });
  }

  tick(sim, dt, T, goal) {
    this.pop = Math.max(0, this.pop - dt * 3.2);
    this._sea(sim, T);
    this._animals(sim, dt, T);
    this._player(sim, dt, T, goal);
    this.pools.forEach((tag, i) => {
      const list = sim.animals.filter((a) => a.pool === i);
      if (!list.length) return tag.hide();
      const need = list.reduce((n, a) => n + D.ANIMALS[a.kind].kits * D.grow.mats(a.area), 0);
      const got = list.reduce((n, a) => n + a.kits, 0);
      tag.show(D.POOLS[i].x, 2.4, D.POOLS[i].z, `♥ ${list.length}`, Math.min(1, got / need), '#40cd78');
    });
    for (const p of this.pads) p.update(sim, dt);
    const work = sim.mats > 0 ? 1 : 0;
    this.bench.scale.set(1 + work * Math.sin(T * 42) * 0.03, 1 + work * Math.sin(T * 38) * 0.07, 1);
    this._bossTick(sim, dt, T);
  }

  _bossTick(sim, dt, T) {
    const b = sim.boss;
    if (b) {
      this.escape = false;
      this.boss.visible = true;
      for (const n of this.bossNet) n.visible = true;
      this.boss.position.set(b.x, SEA_Y, b.z);
      this.boss.scale.setScalar(0.72 + 0.28 * Math.max(0, b.hp / b.max) + (sim.cutting && b.hp < b.max ? Math.sin(T * 40) * 0.015 : 0));
      this.bossNet[0].rotation.y = T * 0.12;
      this.bossNet[1].rotation.y = -T * 0.16;
      this.shark.position.set(0, 1, 0);
      this.shark.rotation.y = Math.sin(T * 0.7) * 0.25;
    } else if (this.boss.visible) {
      // ほどけた：ジンベエザメは、船の先を泳いで帰る
      for (const n of this.bossNet) n.visible = false;
      this.boss.scale.setScalar(1);
      this.shark.rotation.y = turn(this.shark.rotation.y, Math.PI / 2, Math.min(1, dt * 3));
      this.shark.position.z -= dt * 9;
      if (this.shark.position.z < -26) this.boss.visible = false;
    }
    this.shark.userData.uT.value += dt * (b ? 0.6 : 2);
  }

  _sea(sim, T) {
    const n = [0, 0];
    for (const o of sim.targets) {
      if (o.hp <= 0) continue;
      const hurt = o.hp / o.max;
      const shake = hurt < 1 ? Math.sin(T * 50 + o.id) * 0.09 : 0;
      const k = (o.kind === 'big' ? 2.3 : 1) * (0.7 + 0.3 * hurt);
      if (o.kind === 'trash') { if (n[1] < 50) put(this.trash, n[1]++, o.x + shake, SEA_Y + 0.05 + Math.sin(T * 1.6 + o.id) * 0.06, o.z, o.yaw, k); } else if (n[0] < 110) put(this.stars, n[0]++, o.x + shake, SEA_Y, o.z, o.yaw + T * 0.15, 1.4 * k);
    }
    [this.stars, this.trash].forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; });
    sim.crew.forEach((c, i) => put(this.crew, i, c.x, sim.cruise > 0 || c.z > D.deckZ(c.x) ? 0 : SEA_Y + 0.15 + Math.sin(T * 4 + i) * 0.08, sim.cruise > 0 ? Math.max(c.z, D.deckZ(c.x) + 0.8) : c.z, c.yaw, 0.9, 0.9, 0.5));
    this.crew.count = sim.crew.length;
    this.crew.instanceMatrix.needsUpdate = true;
  }

  _animals(sim, dt, T) {
    const seen = new Set();
    for (const a of sim.animals) {
      seen.add(a.id);
      let v = this.animals.get(a.id);
      const d = D.ANIMALS[a.kind];
      if (!v) {
        v = { root: makeCreature(a.kind, d.len), net: new THREE.LineSegments(this.netGeo, netMat('#ffffff', 0.9)), y: SEA_Y + 0.6 };
        this.scene.add(v.root, v.net);
        this.animals.set(a.id, v);
      }
      const { root, net } = v;
      const inPool = a.state === 'pool' || a.state === 'well';
      const hop = inPool ? Math.min(1, a.t / 0.35) : 1;
      const from = inPool && a.from ? a.from : a;
      const wantY = inPool ? 0.55 + a.slot * 0.12 : a.z > D.deckZ(a.x) ? 0.6 : SEA_Y + 0.65;
      v.y += (wantY - v.y) * Math.min(1, dt * 12);
      root.position.set(from.x + (a.x - from.x) * hop, v.y + (inPool ? Math.sin(hop * Math.PI) * 2.2 : Math.sin(T * 1.8 + a.id) * 0.08), from.z + (a.z - from.z) * hop);
      root.rotation.y = inPool ? T * (a.state === 'well' ? 9 : 0.6) + a.id : a.state === 'net' ? face(a.yaw) : turn(root.rotation.y, face(a.yaw), Math.min(1, dt * 12));
      const size = inPool ? Math.min(1, 1.7 / d.len) : 1;
      root.scale.setScalar(root.scale.x + (size - root.scale.x) * Math.min(1, dt * 10));
      root.userData.uT.value += dt * (a.state === 'net' ? 0.5 : a.state === 'tow' ? 2.2 : 1);
      net.visible = a.state === 'net';
      if (!net.visible) continue;
      const k = 0.75 + 0.25 * (a.net / a.max);
      net.position.copy(root.position);
      net.scale.set(d.len * 0.62 * k, 0.8 * k, d.len * 0.62 * k);
      net.rotation.y = a.id + (a.net < a.max ? Math.sin(T * 45) * 0.08 : 0);
    }
    for (const [id, v] of this.animals) if (!seen.has(id)) { this._drop(v); this.animals.delete(id); }
    for (const l of this.leaving) {
      l.t += dt;
      const h = Math.min(1, l.t / 0.7);
      l.root.position.set(l.x + (l.x1 - l.x) * h, (h < 1 ? 0.6 : SEA_Y + 0.4) + Math.sin(h * Math.PI) * 3.4, l.z - h * 6 - Math.max(0, l.t - 0.7) * 13);
      l.root.rotation.set(0, Math.PI / 2, h < 1 ? Math.cos(h * Math.PI) * 0.8 : 0);
      l.root.userData.uT.value += dt * 3;
      if (l.t > 2.8) { l.gone = true; this._free(l.root); }
    }
    this.leaving = this.leaving.filter((l) => !l.gone);
  }

  _player(sim, dt, T, goal) {
    const p = sim.p;
    const v = Math.hypot(p.vx, p.vz);
    const run = Math.min(1, v / 8);
    const sea = !sim.aboard && !p.hop;
    const m = this.player;
    const y = p.hop ? SEA_Y * (1 - p.hop.t) + Math.sin(p.hop.t * Math.PI) * 3 : sea ? SEA_Y + 0.2 + Math.sin(T * 4) * 0.06 : Math.abs(Math.sin(T * 14)) * 0.22 * run;
    this.y = p.hop ? y : (this.y ?? 0) + (y - (this.y ?? 0)) * Math.min(1, dt * 18);
    m.position.set(p.x, this.y, p.z);
    m.rotation.y = turn(m.rotation.y, p.yaw, Math.min(1, dt * 20));
    m.rotation.x = sea ? 0.25 + run * 0.5 : run * 0.22; // 進む向きへ前のめりになる
    m.rotation.z = Math.sin(T * 14) * 0.07 * run;
    const spring = Math.sin(this.pop * Math.PI * 2) * 0.28 * this.pop;
    m.scale.set(1.2 - spring * 0.5, 1.2 + spring, 1.2 - spring * 0.5);

    const rush = sim.rush > 0;
    this.blade.visible = sea;
    this.blade.position.set(p.x, SEA_Y + 0.5, p.z);
    const want = sim.reach * (1 + (sim.cutting ? Math.sin(T * 40) * 0.03 : 0));
    this.blade.scale.setScalar(this.blade.scale.x + (want - this.blade.scale.x) * Math.min(1, dt * 12));
    this.blade.rotation.y -= dt * (rush ? 26 : sim.cutting ? 19 : 11);
    const lv = sim.lv.cutter;
    this.bladeMat.color.set(rush ? '#ffd23f' : lv > 9 ? '#ff8fe0' : lv > 5 ? '#9dffb0' : lv > 2 ? '#8ff0ff' : '#ffffff');
    this.bladeMat.opacity = sim.cutting ? 0.95 : 0.6;
    this.discMat.color.copy(this.bladeMat.color);
    this.discMat.opacity = rush ? 0.3 : 0.13;

    const line = this.rope.geometry.attributes.position;
    let n = 1;
    line.setXYZ(0, p.x, this.y + 0.8, p.z);
    for (const a of sim.animals) if (a.state === 'tow' && n < 10) line.setXYZ(n++, a.x, a.z > D.deckZ(a.x) ? 0.6 : SEA_Y + 0.6, a.z);
    line.needsUpdate = true;
    this.rope.geometry.setDrawRange(0, n);
    this.rope.visible = n > 1;
    if (sim.full && sea) this.fullTag.show(p.x, 3.6, p.z + 0.6, t('満杯'), null, '#ff5a3c');
    else this.fullTag.hide();

    // 次の行き先：遠いときは足もとの矢印、設備と生き物には真上の印
    const dx = goal ? goal.x - p.x : 0;
    const dz = goal ? goal.z - p.z : 0;
    this.arrow.visible = Boolean(goal) && goal.why !== 'cut' && Math.hypot(dx, dz) > 3;
    this.mark.visible = Boolean(goal) && goal.why !== 'cut' && goal.why !== 'home';
    const a = Math.atan2(dx, dz);
    const r = 2 + Math.sin(T * 7) * 0.15;
    this.arrow.position.set(p.x + Math.sin(a) * r, this.y + 0.5, p.z + Math.cos(a) * r);
    this.arrow.rotation.y = a;
    if (goal) this.mark.position.set(goal.x, 3.2 + Math.sin(T * 6) * 0.3, goal.z);
    this.mark.rotation.y = T * 3;
  }
}
