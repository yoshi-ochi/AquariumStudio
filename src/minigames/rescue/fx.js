import * as THREE from 'three';
import * as D from './data.js';
import { SEA_Y } from './world.js';
import { itemGeo, flat } from './models.js';
import { instanced, put } from './view.js';

const FLY = 0.26;
const BITS = 320;
const C = new THREE.Color();
const rand = (a, b) => a + Math.random() * (b - a);

/** 積み上がる荷物・コインの山・飛んでいく物・飛び散るかけらと泡（見た目だけ） */
export class Effects {
  constructor(scene) {
    this.mesh = { mat: instanced(scene, itemGeo.mat(), flat, 240), coin: instanced(scene, itemGeo.coin(), flat, 330) };
    this.bitMesh = instanced(scene, new THREE.TetrahedronGeometry(0.2), new THREE.MeshBasicMaterial(), BITS);
    this.bitMesh.setColorAt(0, C.set('#fff')); // 色の入れ物を作っておく
    this.rings = Array.from({ length: 6 }, () => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
      m.visible = false;
      scene.add(m);
      return { m, t: 9, size: 1 };
    });
    this.reset();
  }

  reset() {
    this.fly = [];
    this.bits = [];
    this.lag = { x: 0, z: 0 };
    this.trail = 0;
  }

  /** to が無ければ、いまの潜水士へ飛ぶ */
  send(item, from, to = null, delay = 0) {
    if (this.fly.length < 120) this.fly.push({ item, from, to, t: -delay, spin: rand(0, 6), side: rand(-0.7, 0.7) });
  }

  /** かけらが飛び散る */
  burst(x, y, z, n, colors, power = 5) {
    for (let i = 0; i < n && this.bits.length < BITS; i++) {
      const a = Math.random() * 6.28;
      const v = rand(0.35, 1) * power;
      this.bits.push({ x, y, z, vx: Math.cos(a) * v, vy: rand(2, 6), vz: Math.sin(a) * v, g: 15, t: 0, life: rand(0.35, 0.65), s: rand(0.7, 1.5), color: colors[i % colors.length] });
    }
  }

  ring(x, y, z, size, color) {
    const r = this.rings.reduce((a, b) => (b.t > a.t ? b : a));
    Object.assign(r, { t: 0, size });
    r.m.position.set(x, y, z);
    r.m.material.color.set(color);
  }

  tick(sim, dt, playerY) {
    const n = { mat: 0, coin: 0 };
    const add = (item, x, y, z, ry = 0, s = 1) => {
      const m = this.mesh[item];
      if (n[item] < m.instanceMatrix.count) put(m, n[item]++, x, y, z, ry, s);
    };
    const p = sim.p;
    // 背中の山：上へいくほど遅れてついてくる
    this.lag.x += (p.vx - this.lag.x) * Math.min(1, dt * 8);
    this.lag.z += (p.vz - this.lag.z) * Math.min(1, dt * 8);
    const bx = -Math.sin(p.yaw);
    const bz = -Math.cos(p.yaw);
    const wide = sim.cap > 60 ? 4 : sim.cap > 28 ? 3 : 2;
    const shown = Math.min(100, sim.bag);
    for (let i = 0; i < shown; i++) {
      const row = Math.floor(i / wide);
      const side = ((i % wide) - (wide - 1) / 2) * 0.54;
      const bend = (row * row) / 1100;
      add('mat', p.x + bx * 0.75 + bz * side - this.lag.x * bend, playerY + 0.7 + row * 0.27, p.z + bz * 0.75 - bx * side - this.lag.z * bend, p.yaw);
    }
    for (const d of sim.drops) add('mat', d.x, SEA_Y + 0.2, d.z, d.id, Math.min(2, 0.9 + d.n * 0.05));
    for (let i = 0; i < Math.min(48, sim.mats); i++) add('mat', D.BENCH.x - 0.9 + (i % 4) * 0.55, 1.75 + Math.floor(i / 4) * 0.27, D.BENCH.z);
    const coins = Math.min(210, Math.ceil(Math.sqrt(sim.pile) * 5));
    for (let i = 0; i < coins; i++) {
      const c = i % 28;
      add('coin', D.PILE.x - 1.6 + (c % 7) * 0.53, 0.17 + Math.floor(i / 28) * 0.1, D.PILE.z - 0.8 + Math.floor(c / 7) * 0.53);
    }
    for (const f of this.fly) {
      if ((f.t += dt) < 0) continue;
      const k = Math.min(1, f.t / FLY);
      const e = k * k * (1.6 - 0.6 * k); // 吸い込まれるように、だんだん速く
      const to = f.to ?? { x: p.x, y: playerY + 1.4, z: p.z };
      const arc = Math.sin(k * Math.PI);
      add(f.item, f.from.x + (to.x - f.from.x) * e + arc * f.side, f.from.y + (to.y - f.from.y) * e + arc * 1.5, f.from.z + (to.z - f.from.z) * e, f.spin + f.t * 14, 1);
    }
    this.fly = this.fly.filter((f) => f.t < FLY);
    for (const [k, m] of Object.entries(this.mesh)) { m.count = n[k]; m.instanceMatrix.needsUpdate = true; }
    this._bits(sim, dt);
    for (const r of this.rings) {
      r.t += dt * 2.6;
      r.m.visible = r.t < 1;
      r.m.scale.setScalar(r.size * (0.25 + 0.75 * Math.sqrt(Math.min(1, r.t))));
      r.m.material.opacity = Math.max(0, 1 - r.t);
    }
  }

  _bits(sim, dt) {
    // 泳いだあとの泡の筋
    const p = sim.p;
    const v = Math.hypot(p.vx, p.vz);
    if (!sim.aboard && !p.hop && v > 4 && (this.trail += dt * v) > 0.7) {
      this.trail = 0;
      for (const s of [-0.4, 0.4]) if (this.bits.length < BITS) this.bits.push({ x: p.x - Math.sin(p.yaw) * 0.9 + Math.cos(p.yaw) * s, y: SEA_Y + 0.3, z: p.z - Math.cos(p.yaw) * 0.9 - Math.sin(p.yaw) * s, vx: Math.cos(p.yaw) * s * 2.4, vy: 0.4, vz: -Math.sin(p.yaw) * s * 2.4, g: 0, t: 0, life: 0.6, s: 1.1, color: sim.rush > 0 ? '#ffe05c' : '#e8ffff' });
    }
    let i = 0;
    for (const b of this.bits) {
      b.t += dt;
      if (b.t >= b.life) continue;
      b.vy -= b.g * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      this.bitMesh.setColorAt(i, C.set(b.color));
      put(this.bitMesh, i++, b.x, b.y, b.z, b.t * 9, b.s * (1 - b.t / b.life), undefined, b.t * 7);
    }
    this.bits = this.bits.filter((b) => b.t < b.life);
    this.bitMesh.count = i;
    this.bitMesh.instanceMatrix.needsUpdate = true;
    this.bitMesh.instanceColor.needsUpdate = true;
  }
}

/** 画面に浮かぶ文字（点・お知らせ）。要素を使い回す */
export class Floaters {
  constructor(root, camera) {
    this.camera = camera;
    this.v = new THREE.Vector3();
    this.list = Array.from({ length: 12 }, () => {
      const el = document.createElement('div');
      el.className = 'float';
      root.append(el);
      return { el, t: 9, x: 0, y: 0, z: 0, w: 0 };
    });
  }

  add(text, x, z, cls = '', y = 1.6) {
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
      f.t = Math.min(1, f.t + dt * 1.4);
      this.v.set(f.x, f.y + f.t * 1.8, f.z).project(this.camera);
      const half = Math.min(innerWidth / 2, f.w / 2 + 8); // 画面の端で切れないようにする
      const x = Math.max(half, Math.min(innerWidth - half, ((this.v.x + 1) / 2) * innerWidth));
      f.el.style.opacity = f.t < 0.6 ? 1 : (1 - f.t) / 0.4;
      f.el.style.transform = `translate(${x}px, ${((1 - this.v.y) / 2) * innerHeight}px) translate(-50%, -50%) scale(${f.t < 0.12 ? 0.5 + f.t * 7.5 : 1.4 - Math.min(0.4, (f.t - 0.12) * 1.6)})`;
    }
  }
}
