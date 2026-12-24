import * as THREE from 'three';
import * as D from './data.js';
import { makeCreature, creatureGeo, trashGeo, jellyGeo, diver, person, solid, flat, box, cyl, ico } from './models.js';
import { Pad, Tag, floorSign } from './labels.js';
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

/** 進行（sim.js）の中身を、そのまま3Dに映す */
export class View {
  constructor(scene) {
    this.scene = scene;
    const starMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.stars = instanced(scene, creatureGeo('onihitode'), starMat, 48);
    this.trash = instanced(scene, trashGeo(), flat, 24);
    this.jelly = instanced(scene, jellyGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.78, depthWrite: false }), D.JELLY.n);
    this.netGeo = new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1, 2));
    this.animals = new Map(); // id → { root, net, tag }
    this.leaving = [];

    // 潜水士と、切る刃
    this.player = new THREE.Mesh(diver(), flat);
    scene.add(this.player);
    this.blade = new THREE.Group();
    const arc = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
    for (let i = 0; i < 3; i++) {
      const g = new THREE.RingGeometry(0.8, 1, 10, 1, i * 2.094, 1.15);
      this.blade.add(new THREE.Mesh(g.rotateX(-Math.PI / 2), arc));
    }
    this.bladeMat = arc;
    this.blade.position.y = 0.35;
    scene.add(this.blade);
    this.rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#fff3c4' }));
    this.rope.frustumCulled = false;
    scene.add(this.rope);
    this.arrow = new THREE.Mesh(solid([[cyl(0, 0.42, 0.75, 4), '#ffe05c', 0, 0.1, 0.35, Math.PI / 2]]), new THREE.MeshBasicMaterial({ vertexColors: true }));
    scene.add(this.arrow);
    this.mark = new THREE.Mesh(solid([[cyl(0.42, 0, 0.8, 4), '#ffe05c']]), new THREE.MeshBasicMaterial({ vertexColors: true }));
    scene.add(this.mark);
    this.fullTag = new Tag(scene, 1.7);

    this._base(scene);
    this._boss(scene);
  }

  _base(scene) {
    this.bench = new THREE.Mesh(solid([
      [box(2.6, 0.9, 1.3), '#2f8fbf', 0, 0.45], [box(2.8, 0.14, 1.5), '#e8f7ff', 0, 0.95], [cyl(0.34, 0.42, 0.7), '#ffb347', -0.75, 1.35], [cyl(0.12, 0.12, 0.5), '#5b6b7a', -0.75, 1.9], [box(0.9, 0.5, 0.8), '#ff7a2f', 0.6, 1.25],
    ]), flat);
    this.bench.position.set(D.BENCH.x, 0, D.BENCH.z);
    this.till = new THREE.Mesh(solid([[box(3.2, 0.12, 2.4), '#2fae7a', 0, 0.06], [box(3.4, 0.08, 2.6), '#ffffff', 0, 0.03]]), flat);
    this.till.position.set(D.TILL.x, 0, D.TILL.z);
    scene.add(this.bench, this.till);
    floorSign(scene, t('加工台'), D.BENCH.x, D.BENCH.z + 1.5);
    floorSign(scene, t('受付'), D.TILL.x, D.TILL.z + 1.7);
    this.pools = D.POOLS.map((q) => {
      const g = new THREE.Group();
      const rim = new THREE.Mesh(solid([[new THREE.TorusGeometry(1.72, 0.24, 6, 18), '#ffffff', 0, 0.28, 0, Math.PI / 2], [cyl(1.7, 1.7, 0.1, 18), '#1d86b8', 0, 0.08]]), flat);
      const water = new THREE.Mesh(new THREE.CircleGeometry(1.6, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#7fe9ff', transparent: true, opacity: 0.45, depthWrite: false }));
      water.position.y = 0.42;
      g.add(rim, water);
      g.position.set(q.x, 0, q.z);
      scene.add(g);
      return { g, tag: new Tag(scene) };
    });
    this.pads = [...D.UPGRADES, D.GATE].map((u) => new Pad(scene, u));
    this.staff = [person('#2fae7a', '#ffffff'), person('#ffffff', '#ff9db0'), person('#6a5cff', '#ffd23f')].map((g) => {
      const m = new THREE.Mesh(g, flat);
      scene.add(m);
      return m;
    });
  }

  _boss(scene) {
    this.boss = new THREE.Group();
    const r = D.BOSS.r;
    this.shark = makeCreature('jinbei', 5.6);
    this.shark.position.y = 1;
    const a = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(r, 3)), netMat('#c9f2d0', 0.8));
    const b = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(r * 0.9, 2)), netMat('#5fc7a0', 0.7));
    a.scale.y = b.scale.y = 0.5;
    a.position.y = b.position.y = 1;
    const bits = [];
    for (let i = 0; i < 14; i++) { const k = i * 0.449; bits.push([ico(i % 3 ? 0.28 : 0.42, 1), i % 2 ? '#ff6b3d' : '#ffd23f', Math.cos(k) * r, 0.5 + (i % 4) * 0.35, Math.sin(k) * r]); }
    const junk = new THREE.Mesh(solid(bits), flat);
    this.boss.add(this.shark, a, b, junk);
    this.boss.position.set(D.BOSS.x, 0, D.BOSS.z);
    this.bossNet = [a, b, junk];
    scene.add(this.boss);
  }

  /** 新しい回を始める */
  reset() {
    for (const v of this.animals.values()) this._dropAnimal(v);
    this.animals.clear();
    for (const l of this.leaving) this._free(l.root);
    this.leaving = [];
    this.boss.visible = true;
    for (const n of this.bossNet) n.visible = true;
    this.shark.position.set(0, 1, 0);
    this.shark.rotation.y = 0;
  }

  _free(root) { this.scene.remove(root); root.userData.mat.dispose(); }
  _dropAnimal(v) {
    this._free(v.root);
    this.scene.remove(v.net, v.tag.sprite);
    v.net.material.dispose();
    v.tag.tex.dispose();
    v.tag.sprite.material.dispose();
  }

  /** 元気になった生き物が、プールから海へ跳んで帰る */
  release(e) {
    const root = makeCreature(e.kind, D.ANIMALS[e.kind].len);
    root.position.set(e.x, 0.6, e.z);
    this.scene.add(root);
    this.leaving.push({ root, t: 0, x: e.x, z: e.z });
  }

  tick(sim, dt, T, goal) {
    this._targets(sim, T);
    this._animals(sim, dt, T);
    this._player(sim, dt, T, goal);
    this.pools.forEach((q, i) => {
      q.g.visible = i < sim.poolCount;
      const a = sim.pools[i].animal;
      if (!a || !q.g.visible) return q.tag.hide();
      const need = D.ANIMALS[a.kind].kits;
      q.tag.show(q.g.position.x, 2.5, q.g.position.z, a.state === 'well' ? '♥' : `${a.kits}/${need}`, a.kits / need, a.state === 'well' ? '#ff6f91' : '#40cd78');
    });
    for (const p of this.pads) p.update(sim, dt);
    this._staff(sim, T);
    // ボス
    if (sim.boss.alive) {
      const k = 0.72 + 0.28 * (sim.boss.hp / sim.boss.max);
      this.boss.scale.setScalar(k + (sim.cutting && sim.boss.hp < sim.boss.max ? Math.sin(T * 40) * 0.012 : 0));
      this.bossNet[0].rotation.y = T * 0.12;
      this.bossNet[1].rotation.y = -T * 0.16;
      this.shark.rotation.y = Math.sin(T * 0.7) * 0.25;
    } else if (this.boss.visible) {
      for (const n of this.bossNet) n.visible = false;
      this.boss.scale.setScalar(1);
      this.shark.position.x += dt * 5;
      this.shark.position.y += dt * 0.5;
      if (this.shark.position.x > 26) this.boss.visible = false;
    }
    this.shark.userData.uT.value += dt * (sim.boss.alive ? 0.6 : 1.6);
  }

  _targets(sim, T) {
    let s = 0;
    let k = 0;
    for (const o of sim.targets) {
      if (o.hp <= 0) continue;
      const hurt = o.hp / o.max;
      const shake = hurt < 1 ? Math.sin(T * 50 + o.id) * 0.06 : 0;
      const big = o.zone ? 1.4 : 1;
      if (o.kind.startsWith('star')) put(this.stars, s++, o.x + shake, 0.05, o.z, o.yaw + T * 0.1, 1.25 * big * (0.75 + 0.25 * hurt));
      else put(this.trash, k++, o.x + shake, 0.05 + Math.sin(T * 1.6 + o.id) * 0.05, o.z, o.yaw, big * (0.75 + 0.25 * hurt));
    }
    sim.jellies.forEach((j, i) => {
      const pulse = Math.sin(T * 2.6 + j.ph);
      put(this.jelly, i, j.x, 0.35 + pulse * 0.12, j.z, 0, 1.1 - pulse * 0.08, 1.1 + pulse * 0.12);
    });
    for (const [m, n] of [[this.stars, s], [this.trash, k], [this.jelly, sim.jellies.length]]) {
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
    }
  }

  _animals(sim, dt, T) {
    const seen = new Set();
    for (const a of sim.animals) {
      seen.add(a.id);
      let v = this.animals.get(a.id);
      const d = D.ANIMALS[a.kind];
      if (!v) {
        v = { root: makeCreature(a.kind, d.len), net: new THREE.LineSegments(this.netGeo, netMat('#e6ffe9', 0.85)), tag: new Tag(this.scene, 1.8) };
        this.scene.add(v.root, v.net);
        this.animals.set(a.id, v);
      }
      const show = a.wait <= 0;
      v.root.visible = show;
      v.net.visible = show && a.state === 'net';
      const netted = a.state === 'net';
      const inPool = a.state === 'pool' || a.state === 'well';
      v.root.position.set(a.x, inPool ? 0.55 : 0.7 + Math.sin(T * 1.8 + a.id) * 0.08, a.z);
      v.root.rotation.y = inPool ? T * (a.state === 'well' ? 6 : 0.5) + a.id : face(a.yaw);
      v.root.scale.setScalar(inPool ? Math.min(1, 2.5 / d.len) : 1);
      v.root.userData.uT.value += dt * (netted ? 0.5 : a.state === 'well' ? 2.4 : 1);
      if (v.net.visible) {
        const k = 0.8 + 0.2 * (a.net / d.net);
        v.net.position.copy(v.root.position);
        v.net.scale.set(d.len * 0.62 * k, 0.75 * k, d.len * 0.62 * k);
        v.net.rotation.y = a.id + (a.net < d.net ? Math.sin(T * 45) * 0.05 : 0);
      }
      if (show && netted) v.tag.show(a.x, 2.3, a.z, 'SOS', 1 - a.net / d.net, '#ff5a3c');
      else v.tag.hide();
    }
    for (const [id, v] of this.animals) if (!seen.has(id)) { this._dropAnimal(v); this.animals.delete(id); }
    for (const l of this.leaving) {
      l.t += dt;
      const hop = Math.min(1, l.t / 0.9);
      const z1 = -3;
      l.root.position.set(l.x, 0.6 + Math.sin(hop * Math.PI) * 3.2, hop < 1 ? l.z + (z1 - l.z) * hop : z1 - (l.t - 0.9) * 7);
      l.root.rotation.y = Math.PI / 2;
      l.root.rotation.z = hop < 1 ? Math.cos(hop * Math.PI) * 0.7 : 0;
      l.root.userData.uT.value += dt * 2;
      if (l.t > 3.4) { l.gone = true; this._free(l.root); }
    }
    this.leaving = this.leaving.filter((l) => !l.gone);
  }

  _player(sim, dt, T, goal) {
    const p = sim.p;
    const v = Math.hypot(p.vx, p.vz);
    const sea = p.z < -0.6;
    const m = this.player;
    m.position.set(p.x, (sea ? 0.18 + Math.sin(T * 3) * 0.06 : Math.abs(Math.sin(T * 11)) * 0.16 * Math.min(1, v / 4)), p.z);
    let turn = p.yaw - m.rotation.y;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    m.rotation.y += turn * Math.min(1, dt * 14);
    m.rotation.z = p.stun > 0 ? Math.sin(T * 60) * 0.18 : Math.sin(T * 11) * 0.06 * Math.min(1, v / 4);
    m.scale.setScalar(1.15);
    this.blade.visible = sea;
    this.blade.position.set(p.x, 0.35, p.z);
    this.blade.scale.setScalar(sim.reach);
    this.blade.rotation.y -= dt * (sim.cutting ? 15 : 5);
    this.bladeMat.opacity = sim.cutting ? 0.75 : 0.28;
    const tow = sim.towed;
    this.rope.visible = Boolean(tow);
    if (tow) {
      const a = this.rope.geometry.attributes.position;
      a.setXYZ(0, p.x, 0.9, p.z);
      a.setXYZ(1, tow.x, 0.8, tow.z);
      a.needsUpdate = true;
    }
    if (sim.full) this.fullTag.show(p.x, 3.4 + Math.min(1.6, sim.stack.length * 0.03), p.z, t('満杯'), null, '#ff5a3c');
    else this.fullTag.hide();
    // 次の行き先：遠いときは足もとの矢印、近いときは真上の印
    const dx = goal ? goal.x - p.x : 0;
    const dz = goal ? goal.z - p.z : 0;
    const far = Math.hypot(dx, dz);
    this.arrow.visible = Boolean(goal) && far > 3;
    this.mark.visible = Boolean(goal) && goal.why !== 'cut';
    if (this.arrow.visible) {
      const a = Math.atan2(dx, dz);
      const r = 1.75 + Math.sin(T * 6) * 0.12;
      this.arrow.position.set(p.x + Math.sin(a) * r, 0.3, p.z + Math.cos(a) * r);
      this.arrow.rotation.y = a;
    }
    if (this.mark.visible) {
      this.mark.position.set(goal.x, 3.5 + Math.sin(T * 5) * 0.25, goal.z);
      this.mark.rotation.y = T * 2;
    }
  }

  /** スタッフ（見た目だけ。働きは sim.js の _staff） */
  _staff(sim, T) {
    const [a, b, c] = this.staff;
    const lv = sim.lv.staff;
    const walk = (m, on, x0, z0, x1, z1, sec) => {
      m.visible = on;
      if (!on) return;
      const k = (T / sec) % 2;
      const u = k < 1 ? k : 2 - k;
      m.position.set(x0 + (x1 - x0) * u, Math.abs(Math.sin(T * 10)) * 0.12, z0 + (z1 - z0) * u);
      m.rotation.y = Math.atan2((x1 - x0) * (k < 1 ? 1 : -1), (z1 - z0) * (k < 1 ? 1 : -1));
    };
    a.visible = lv >= 1;
    a.position.set(D.TILL.x - 2.3, Math.abs(Math.sin(T * 5)) * 0.08, D.TILL.z);
    a.rotation.y = Math.PI / 2;
    walk(b, lv >= 2, D.BENCH.x + 1.9, D.BENCH.z, D.POOLS[0].x - 2.1, D.POOLS[0].z, 1.3);
    walk(c, lv >= 3, D.BENCH.x + 1, D.BENCH.z - 1.6, D.BENCH.x + 3.4, -3, 1.6);
  }
}
