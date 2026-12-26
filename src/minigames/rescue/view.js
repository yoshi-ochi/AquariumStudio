import * as THREE from 'three';
import * as D from './data.js';
import { heroGeo, axeGeo, penguinGeo, bearGeo, scarfGeo, flat, cyl } from './models.js';
import { Pad, Tag, mat } from './labels.js';
import { t } from '../../i18n/i18n.js';

const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E3 = new THREE.Euler(0, 0, 0, 'YXZ');
const P = new THREE.Vector3();
const S = new THREE.Vector3();
const C = new THREE.Color();
/** インスタンス1つの置き場所 */
export function put(mesh, i, x, y, z, ry = 0, s = 1, sy = s, rx = 0, rz = 0) {
  mesh.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E3.set(rx, ry, rz)), S.set(s, sy, s)));
}
export function instanced(scene, geo, material, max, tint = false) {
  const m = new THREE.InstancedMesh(geo, material, max);
  m.frustumCulled = false;
  m.count = 0;
  if (tint) m.setColorAt(0, C.set('#fff')); // 色の入れ物を作っておく
  scene.add(m);
  return m;
}
const turn = (from, to, k) => { const d = to - from; return from + Math.atan2(Math.sin(d), Math.cos(d)) * k; };
const TINT = D.BEAR_COLORS.map((c) => new THREE.Color(c));
const PLAIN = new THREE.Color('#ffffff');
const HOT = new THREE.Color('#ffffff').multiplyScalar(2.2);
const COLD = new THREE.Color('#b4e0ff');
const WARM = new THREE.Color('#ffffff');
const TRAIL = 9;
const AXE_GLOW = ['#ffffff', '#9fe8ff', '#5cc8ff', '#ffe45c', '#ff9f3d', '#ff7fe0', '#c79bff'];

/** 進行（sim.js）の中身を、そのまま3Dに映す */
export class View {
  constructor(scene) {
    this.scene = scene;
    this.bears = instanced(scene, bearGeo(), flat, 90, true);
    this.scarves = instanced(scene, scarfGeo(), flat, 90, true);
    this.guests = instanced(scene, penguinGeo('guest'), flat, 60, true);
    this.hunters = instanced(scene, penguinGeo('hunter'), flat, 10);
    this.carriers = instanced(scene, penguinGeo('carrier'), flat, 10);
    this.shade = instanced(scene, new THREE.CircleGeometry(0.62, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#23405f', transparent: true, opacity: 0.22, depthWrite: false }), 170);
    this.boss = new THREE.Mesh(bearGeo(true), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    this.boss.add(new THREE.Mesh(scarfGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, color: D.BOSS.color })));
    this.boss.visible = false;
    this.hero = new THREE.Group();
    this.axe = new THREE.Mesh(axeGeo(0), flat);
    this.axe.position.set(0.5, 1.15, 0.05);
    this.hero.add(new THREE.Mesh(heroGeo(), flat), this.axe);
    this.slash = new THREE.Mesh(new THREE.RingGeometry(0.55, 1, 24, 1, 0, 2.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    this.whirl = new THREE.Mesh(new THREE.RingGeometry(0.62, 1, 40, 1, 0, 5.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    this.trail = instanced(scene, new THREE.ShapeGeometry(new THREE.Shape([[-0.5, -0.32], [0, 0.18], [0.5, -0.32], [0.5, 0.05], [0, 0.55], [-0.5, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd21f', side: THREE.DoubleSide, depthWrite: false, transparent: true }), TRAIL);
    this.mark = new THREE.Mesh(cyl(0.62, 0, 1.1, 10), new THREE.MeshBasicMaterial({ color: '#ffd21f' }));
    scene.add(this.boss, this.hero, this.slash, this.whirl, this.mark);
    this.pads = Object.keys(D.PADS).map((id) => ({ id, pad: new Pad(scene) }));
    this.shopMat = mat(scene, D.SHOP.x, D.SHOP.z - 1.7, 3.4, 1.7, '#ff7a5c');
    this.cashMat = mat(scene, D.CASH.x, D.CASH.z, 2.9, 2.5, '#3ecb72');
    this.fullTag = new Tag(scene);
    this.bossTag = new Tag(scene);
    this.reset();
  }

  reset() {
    this.leaving = [];
    this.axeLv = -1;
    this.pop = 0;
    this.side = 1;
  }

  /** 食べ終わったペンギンが、温まって帰る */
  leave(e) { if (this.leaving.length < 34) this.leaving.push({ x: e.x, z: e.z, t: 0, lane: Math.random() }); }

  tick(sim, dt, T, goal) {
    this.n = 0;
    this._bears(sim, T);
    this._birds(sim, dt, T);
    this._hero(sim, dt, T);
    this._guide(sim, T, goal);
    const shown = sim.shown;
    for (const { id, pad } of this.pads) pad.update(shown.find((u) => u.id === id), sim.coins, T);
    this.shade.count = this.n;
    this.shade.instanceMatrix.needsUpdate = true;
  }

  _shade(x, z, s) { if (this.n < 170) put(this.shade, this.n++, x, 0.045, z, 0, s); }

  _bears(sim, T) {
    let i = 0;
    for (const c of sim.bears) {
      if (i >= 90) break;
      const s = 1.05;
      const deep = Math.max(0, 1 - c.age * 3.5) * 1.5; // 雪の中から出てくる（大きさは変えない）
      const w = Math.sin(T * 13 + c.id * 1.7);
      // 走ると前後に揺れ、斬られると縮む
      for (const m of [this.bears, this.scarves]) put(m, i, c.x, Math.abs(w) * 0.12 - deep, c.z, c.yaw, s * (1 + c.hit * 0.18), s * (1 - c.hit * 0.25), w * 0.1, w * 0.04);
      this.bears.setColorAt(i, c.hit > 0.45 ? HOT : PLAIN);
      this.scarves.setColorAt(i++, TINT[Math.min(c.area, TINT.length - 1)]);
      if (!deep) this._shade(c.x, c.z, s * 1.25);
    }
    for (const m of [this.bears, this.scarves]) { m.count = i; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
    const b = sim.boss;
    this.boss.visible = Boolean(b);
    if (!b) return this.bossTag.hide();
    const step = Math.sin(T * 6);
    // 鼻先が体の円に収まるよう、少し後ろへずらす
    this.boss.position.set(b.x - Math.sin(b.yaw) * 1.2, Math.abs(step) * 0.25, b.z - Math.cos(b.yaw) * 1.2);
    this.boss.rotation.set(0, b.yaw, step * 0.07);
    this.boss.scale.setScalar(D.BOSS.size * (1 + b.hit * 0.06));
    this.boss.material.emissive.setRGB(b.hit > 0.5 ? 0.3 : 0, 0, 0);
    this._shade(b.x, b.z, 5);
    this.bossTag.show(b.x, 5.6, b.z, t('巨大グマ'), '#ff4a3c', Math.max(0, b.hp / b.max), 4.4);
  }

  _birds(sim, dt, T) {
    let n = 0;
    const add = (x, z, yaw, id, color, hop = 0.1, y = 0) => {
      if (n >= 60) return;
      put(this.guests, n, x, y + Math.abs(Math.sin(T * 9 + id)) * hop, z, yaw, 0.95, undefined, 0, Math.sin(T * 9 + id) * 0.07);
      this.guests.setColorAt(n++, color);
      this._shade(x, z, 0.85);
    };
    // 待っている客は、凍えて青く、ふるえている
    for (const g of sim.queue) add(g.x + Math.sin(T * 38 + g.id) * 0.03, g.z, Math.PI * 0.32, g.id, COLD, 0.03);
    for (const l of this.leaving) {
      l.t += dt;
      const k = l.t;
      const x = k < 0.5 ? l.x : l.x - (k - 0.5) * 6.5;
      const z = l.z + Math.min(1, k * 2.2) * (1.5 + l.lane * 0.5);
      add(x, z, k < 0.5 ? 0 : -Math.PI / 2, l.lane * 9, WARM, k < 0.5 ? 0.6 : 0.22);
    }
    this.leaving = this.leaving.filter((l) => l.t < 2.6);
    this.guests.count = n;
    this.guests.instanceMatrix.needsUpdate = true;
    this.guests.instanceColor.needsUpdate = true;
    sim.hunters.slice(0, 10).forEach((h, i) => { put(this.hunters, i, h.x, Math.abs(Math.sin(T * 12 + i)) * 0.15, h.z, h.yaw + (h.hit > 0 ? Math.sin((h.hit / 0.26) * Math.PI) * 1.3 : 0), 1.1, undefined, h.hit > 0 ? 0.35 : 0.1); this._shade(h.x, h.z, 1); });
    sim.carriers.slice(0, 10).forEach((c, i) => { put(this.carriers, i, c.x, Math.abs(Math.sin(T * 12 + i)) * 0.15, c.z, c.yaw, 1.1, undefined, 0.12); this._shade(c.x, c.z, 1); });
    this.hunters.count = Math.min(10, sim.hunters.length);
    this.carriers.count = Math.min(10, sim.carriers.length);
    this.hunters.instanceMatrix.needsUpdate = this.carriers.instanceMatrix.needsUpdate = true;
  }

  _hero(sim, dt, T) {
    const p = sim.p;
    if (this.axeLv !== sim.lv.axe) { this.axeLv = sim.lv.axe; this.axe.geometry.dispose(); this.axe.geometry = axeGeo(this.axeLv); }
    this.pop = Math.max(0, this.pop - dt * 3);
    const run = Math.min(1, Math.hypot(p.vx, p.vz) / 7);
    const h = this.hero;
    h.position.set(p.x, Math.abs(Math.sin(T * 13)) * 0.2 * run, p.z);
    const k = 1 - sim.swing / D.SWING; // 0→1 で振り抜く
    const on = sim.swing > 0;
    this.face = turn(this.face ?? 0, p.yaw, Math.min(1, dt * 18));
    const whirl = on && sim.spin;
    h.rotation.set(0, this.face + (whirl ? k * Math.PI * 2 : 0), Math.sin(T * 13) * 0.06 * run);
    const spring = Math.sin(this.pop * Math.PI * 2) * 0.25 * this.pop;
    h.scale.set(1.12 - spring * 0.5, 1.12 + spring, 1.12 - spring * 0.5);
    this.axe.rotation.set(on ? 0.9 : -0.35 + Math.sin(T * 13) * 0.25 * run, whirl ? 0 : on ? 1.5 - k * 3 : 0, 0);
    this._shade(p.x, p.z, 1.05);
    // 振った跡の弧。大回転では、まわり全部を光の輪がなぎ払う
    const glow = AXE_GLOW[Math.min(AXE_GLOW.length - 1, sim.lv.axe)];
    this.slash.visible = on;
    this.slash.position.set(p.x, 0.9, p.z);
    this.slash.rotation.y = p.yaw + 1.6 - k * 3.2 - 2.9;
    this.slash.scale.setScalar(sim.reach * (whirl ? D.SPIN.reach : 1));
    this.slash.material.opacity = on ? (1 - k) * 0.85 : 0;
    this.slash.material.color.set(glow);
    this.whirl.visible = whirl;
    this.whirl.position.copy(this.slash.position);
    this.whirl.rotation.y = this.slash.rotation.y + k * 4;
    this.whirl.scale.setScalar(sim.reach * D.SPIN.reach * (0.6 + 0.4 * Math.sqrt(k)));
    this.whirl.material.opacity = whirl ? 1 - k * k : 0;
    this.whirl.material.color.set(glow);
    if (sim.full) this.fullTag.show(p.x, 3.3 + Math.min(4, sim.cap * 0.05), p.z, t('満杯'), '#ff5a3c');
    else this.fullTag.hide();
  }

  /** 足元から次の行き先まで、矢印を流す */
  _guide(sim, T, goal) {
    const p = sim.p;
    const dx = goal ? goal.x - p.x : 0;
    const dz = goal ? goal.z - p.z : 0;
    const d = Math.hypot(dx, dz);
    let n = 0;
    if (goal && d > 2.4) {
      const yaw = Math.atan2(dx, dz);
      for (let r = 1.5 + ((T * 3) % 1.1); r < d - 0.8 && n < TRAIL; r += 1.1) put(this.trail, n++, p.x + (dx / d) * r, 0.09, p.z + (dz / d) * r, yaw, 0.75);
    }
    this.trail.count = n;
    this.trail.instanceMatrix.needsUpdate = true;
    this.mark.visible = Boolean(goal) && goal.why !== 'hunt' && goal.why !== 'boss' && d > 1.6;
    if (goal) this.mark.position.set(goal.x, (goal.why === 'shop' ? 3.6 : 2.4) + Math.sin(T * 7) * 0.3, goal.z);
    this.mark.rotation.y = T * 3;
    this.shopMat.material.opacity = goal?.why === 'shop' ? 0.6 + Math.sin(T * 8) * 0.2 : 0.4;
    this.cashMat.material.opacity = goal?.why === 'cash' ? 0.6 + Math.sin(T * 8) * 0.2 : 0.4;
  }
}
