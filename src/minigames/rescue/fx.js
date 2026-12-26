import * as THREE from 'three';
import * as D from './data.js';
import { itemGeo, flat } from './models.js';
import { instanced, put } from './view.js';

const FLY = 0.3;
const BITS = 620;
const SNOW = 150;
const C = new THREE.Color();
const rand = (a, b) => a + Math.random() * (b - a);

/** 背中に積み上がる肉・お札の山・飛んでいく物・かけら・雪（見た目だけ） */
export class Effects {
  constructor(scene) {
    this.items = { meat: instanced(scene, itemGeo.meat(), flat, 340), cooked: instanced(scene, itemGeo.cooked(), flat, 90), bill: instanced(scene, itemGeo.bill(), flat, 420) };
    this.mesh = instanced(scene, new THREE.TetrahedronGeometry(0.22), new THREE.MeshBasicMaterial(), BITS, true);
    this.rings = Array.from({ length: 14 }, () => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.84, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
      m.visible = false;
      scene.add(m);
      return { m, t: 9, size: 1 };
    });
    const pos = new Float32Array(SNOW * 3);
    for (let i = 0; i < SNOW; i++) pos.set([rand(-14, 14), rand(0, 13), rand(-14, 14)], i * 3);
    this.snow = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)), new THREE.PointsMaterial({ color: '#ffffff', size: 0.16, transparent: true, opacity: 0.85, depthWrite: false }));
    this.snow.frustumCulled = false;
    scene.add(this.snow);
    this.reset();
  }

  reset() {
    this.bits = [];
    this.fly = [];
    this.lag = { x: 0, z: 0 };
    this.smoke = 0;
  }

  /** to が無ければ、いまの主人公の背中へ飛ぶ */
  send(item, from, to = null, delay = 0) {
    if (this.fly.length < 130) this.fly.push({ item, from, to, t: -delay, spin: rand(0, 6), side: rand(-0.6, 0.6) });
  }

  burst(x, y, z, n, colors, power = 6) {
    for (let i = 0; i < n && this.bits.length < BITS; i++) {
      const a = Math.random() * 6.28;
      const v = rand(0.35, 1) * power;
      this.bits.push({ x, y, z, vx: Math.cos(a) * v, vy: rand(3, 8), vz: Math.sin(a) * v, g: 17, t: 0, life: rand(0.35, 0.7), s: rand(0.7, 1.6), color: colors[i % colors.length] });
    }
  }

  ring(x, z, size, color) {
    const r = this.rings.reduce((a, b) => (b.t > a.t ? b : a));
    Object.assign(r, { t: 0, size });
    r.m.position.set(x, 0.12, z);
    r.m.material.color.set(color);
  }


  tick(sim, dt) {
    const n = { meat: 0, cooked: 0, bill: 0 };
    const add = (item, x, y, z, ry = 0, s = 1) => {
      const m = this.items[item];
      if (n[item] < m.instanceMatrix.count) put(m, n[item]++, x, y, z, ry, s);
    };
    const p = sim.p;
    // 背中の山：上へいくほど遅れて、しなってついてくる
    this.lag.x += (p.vx - this.lag.x) * Math.min(1, dt * 7);
    this.lag.z += (p.vz - this.lag.z) * Math.min(1, dt * 7);
    const bx = -Math.sin(p.yaw);
    const bz = -Math.cos(p.yaw);
    const wide = sim.cap > 100 ? 4 : sim.cap > 40 ? 3 : sim.cap > 15 ? 2 : 1;
    for (let i = 0; i < Math.min(120, sim.bag); i++) {
      const row = Math.floor(i / wide);
      const side = ((i % wide) - (wide - 1) / 2) * 0.46;
      const bend = (row * row) / 900;
      add('meat', p.x + bx * 0.78 + bz * side - this.lag.x * bend, 0.75 + row * 0.25, p.z + bz * 0.78 - bx * side - this.lag.z * bend, p.yaw + Math.PI / 2);
    }
    for (const c of sim.carriers) for (let i = 0; i < Math.min(8, Math.ceil(c.n / 3)); i++) add('meat', c.x - Math.sin(c.yaw) * 0.65, 1.1 + i * 0.25, c.z - Math.cos(c.yaw) * 0.65, c.yaw);
    for (const d of sim.drops) for (let i = 0; i < Math.min(4, d.n); i++) add('meat', d.x + (i % 2) * 0.3, 0.16 + Math.floor(i / 2) * 0.24, d.z, d.id + i);
    // 売り場の肉（右で焼けている）と、置かれた代金の山
    for (let i = 0; i < Math.min(48, sim.stock); i++) add(i % 2 ? 'cooked' : 'meat', D.SHOP.x + (i % 2 ? 0.62 : -0.62) + ((i >> 1) % 2 ? 0.2 : -0.2), 1.25 + Math.floor(i / 4) * 0.25, D.SHOP.z + 0.05);
    const bills = Math.min(300, Math.ceil(Math.sqrt(sim.cash) * 4));
    for (let i = 0; i < bills; i++) {
      const c = i % 15;
      add('bill', D.CASH.x - 0.8 + (c % 3) * 0.8, 0.12 + Math.floor(i / 15) * 0.14, D.CASH.z - 0.86 + Math.floor(c / 3) * 0.43);
    }
    for (const f of this.fly) {
      if ((f.t += dt) < 0) continue;
      const k = Math.min(1, f.t / FLY);
      const e = k * k * (1.6 - 0.6 * k); // 吸い込まれるように、だんだん速く
      const to = f.to ?? { x: p.x, y: 1.5, z: p.z };
      const arc = Math.sin(k * Math.PI);
      add(f.item, f.from.x + (to.x - f.from.x) * e + arc * f.side, f.from.y + (to.y - f.from.y) * e + arc * 1.7, f.from.z + (to.z - f.from.z) * e, f.spin + f.t * 12);
    }
    this.fly = this.fly.filter((f) => f.t < FLY);
    for (const [k, m] of Object.entries(this.items)) { m.count = n[k]; m.instanceMatrix.needsUpdate = true; }
    this._air(sim, dt);
  }

  /** かけら・煙・輪・降る雪 */
  _air(sim, dt) {
    if ((this.smoke += dt) > 0.16 && this.bits.length < BITS - 20) {
      this.smoke = 0;
      this.bits.push({ x: D.STOVE.x + rand(-0.2, 0.2), y: 4.4 + sim.lv.stove * 0.3, z: D.STOVE.z, vx: rand(-0.3, 0.5), vy: 1.8, vz: 0, g: 0, t: 0, life: 1.4, s: 2.4, color: Math.random() < 0.3 ? '#ffb347' : '#dfe6ee' });
    }
    let i = 0;
    for (const b of this.bits) {
      b.t += dt;
      if (b.t >= b.life) continue;
      b.vy -= b.g * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      this.mesh.setColorAt(i, C.set(b.color));
      put(this.mesh, i++, b.x, b.y, b.z, b.t * 9, b.s * (1 - b.t / b.life), undefined, b.t * 7);
    }
    this.bits = this.bits.filter((b) => b.t < b.life);
    this.mesh.count = i;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
    for (const r of this.rings) {
      r.t += dt * 2.4;
      r.m.visible = r.t < 1;
      r.m.scale.setScalar(r.size * (0.25 + 0.75 * Math.sqrt(Math.min(1, r.t))));
      r.m.material.opacity = Math.max(0, 1 - r.t);
    }
    const a = this.snow.geometry.attributes.position;
    for (let j = 0; j < SNOW; j++) {
      let y = a.getY(j) - dt * (1.6 + (j % 5) * 0.3);
      if (y < 0) y += 13;
      a.setY(j, y);
      a.setX(j, ((a.getX(j) + dt * 0.8 + 14) % 28) - 14);
    }
    a.needsUpdate = true;
    this.snow.position.set(sim.p.x, 0, sim.p.z);
  }
}

/** 画面に浮かぶ文字（増えた数・減った数）。要素を使い回す */
export class Floaters {
  constructor(root, camera) {
    this.camera = camera;
    this.v = new THREE.Vector3();
    this.list = Array.from({ length: 8 }, () => {
      const el = document.createElement('div');
      el.className = 'float';
      root.append(el);
      return { el, t: 9, x: 0, y: 0, z: 0, w: 0 };
    });
  }

  add(text, x, z, cls = '', y = 2.2) {
    const f = this.list.reduce((a, b) => (b.t > a.t ? b : a));
    Object.assign(f, { t: 0, x, y, z });
    f.el.textContent = text;
    f.el.className = `float ${cls}`;
    f.w = f.el.offsetWidth;
  }

  clear() { for (const f of this.list) { f.t = 9; f.el.style.opacity = 0; } }

  tick(dt) {
    for (const f of this.list) {
      if (f.t >= 1) continue;
      f.t = Math.min(1, f.t + dt * 1.5);
      this.v.set(f.x, f.y + f.t * 2.2, f.z).project(this.camera);
      const half = Math.min(innerWidth / 2, f.w / 2 + 8); // 画面の端で切れないようにする
      const x = Math.max(half, Math.min(innerWidth - half, ((this.v.x + 1) / 2) * innerWidth));
      f.el.style.opacity = f.t < 0.6 ? 1 : (1 - f.t) / 0.4;
      f.el.style.transform = `translate(${x}px, ${((1 - this.v.y) / 2) * innerHeight}px) translate(-50%, -50%) scale(${f.t < 0.12 ? 0.5 + f.t * 7.5 : 1.4 - Math.min(0.4, (f.t - 0.12) * 1.6)})`;
    }
  }
}
