import * as THREE from 'three';
import * as D from './data.js';
import { itemGeo, person, flat } from './models.js';
import { instanced, put } from './view.js';

const FLY = 0.32;
const ease = (k) => k * k * (3 - 2 * k);
const GUESTS = 14;

/** 積み上がる荷物・コインの山・飛んでいく物・見学客（見た目だけ） */
export class Effects {
  constructor(scene) {
    this.mesh = {
      mat: instanced(scene, itemGeo.mat(), flat, 230),
      kit: instanced(scene, itemGeo.kit(), flat, 150),
      coin: instanced(scene, itemGeo.coin(), flat, 260),
    };
    this.guests = ['#ff8fa3', '#ffd166', '#7bd389', '#8ecae6'].map((hex, i) => instanced(scene, person(hex, ['#5b3a29', '#2b2b2b', '#c98a3b', '#ffffff'][i]), flat, GUESTS));
    this.reset();
  }

  reset() {
    this.fly = [];
    this.walkers = [];
    this.lag = { x: 0, z: 0 };
  }

  /** to が無ければ、いまの潜水士へ飛ぶ */
  send(item, from, to = null, delay = 0) {
    if (this.fly.length < 90) this.fly.push({ item, from, to, t: -delay });
  }

  /** 見学客が来て、受付にコインを置いて帰る */
  visit(n) {
    for (let i = 0; i < n && this.walkers.length < GUESTS * 3; i++) this.walkers.push({ t: -i * 0.18, x: -1.6 + (i % 3) * 0.9, look: this.walkers.length % 4 });
  }

  tick(sim, dt) {
    const n = { mat: 0, kit: 0, coin: 0 };
    const add = (item, x, y, z, ry = 0, s = 1) => {
      const m = this.mesh[item];
      if (n[item] < m.instanceMatrix.count) put(m, n[item]++, x, y, z, ry, s);
    };
    const p = sim.p;
    // 背中の山：上へいくほど遅れてついてくる
    this.lag.x += (p.vx - this.lag.x) * Math.min(1, dt * 7);
    this.lag.z += (p.vz - this.lag.z) * Math.min(1, dt * 7);
    const back = { x: -Math.sin(p.yaw), z: -Math.cos(p.yaw) };
    const wide = sim.cap > 20 ? 2 : 1;
    sim.stack.forEach((item, i) => {
      const row = Math.floor(i / wide);
      const side = wide === 2 ? (i % 2 ? 0.29 : -0.29) : 0;
      const bend = (row * row) / 900;
      add(item, p.x + back.x * 0.62 + back.z * side - this.lag.x * bend, 0.75 + row * 0.28, p.z + back.z * 0.62 - back.x * side - this.lag.z * bend, p.yaw, 1);
    });
    for (const d of sim.drops) {
      const k = Math.min(1, d.t / 0.3);
      add(d.type, d.x0 + (d.x - d.x0) * k, 0.2 + Math.sin(k * Math.PI) * 1.1, d.z0 + (d.z - d.z0) * k, d.id, 0.9);
    }
    // 加工台の左に素材、右にキット
    for (let i = 0; i < Math.min(40, sim.bench.mats); i++) add('mat', D.BENCH.x - 1.9 - (i % 2) * 0.55, 0.14 + Math.floor(i / 2) * 0.27, D.BENCH.z + 0.2);
    for (let i = 0; i < Math.min(30, sim.bench.kits); i++) add('kit', D.BENCH.x + 1.75 + (i % 2) * 0.55, 0.14 + Math.floor(i / 2) * 0.27, D.BENCH.z + 0.2);
    // 受付のコインの山
    const coins = Math.min(180, Math.ceil(sim.till / 4));
    for (let i = 0; i < coins; i++) {
      const c = i % 20;
      add('coin', D.TILL.x - 1.05 + (c % 5) * 0.52, 0.17 + Math.floor(i / 20) * 0.1, D.TILL.z - 0.78 + Math.floor(c / 5) * 0.52);
    }
    for (const f of this.fly) {
      f.t += dt;
      if (f.t < 0) continue;
      const k = ease(Math.min(1, f.t / FLY));
      const to = f.to ?? { x: p.x, y: 1.4, z: p.z };
      add(f.item, f.from.x + (to.x - f.from.x) * k, (f.from.y ?? 0.8) + ((to.y ?? 0.8) - (f.from.y ?? 0.8)) * k + Math.sin(k * Math.PI) * 1.5, f.from.z + (to.z - f.from.z) * k, f.t * 12, 0.95);
    }
    this.fly = this.fly.filter((f) => f.t < FLY);
    for (const [k, m] of Object.entries(this.mesh)) {
      m.count = n[k];
      m.instanceMatrix.needsUpdate = true;
    }
    this._guests(dt);
  }

  _guests(dt) {
    const n = [0, 0, 0, 0];
    for (const w of this.walkers) {
      w.t += dt;
      if (w.t < 0) continue;
      // 手前の左から来て、受付の前で跳ねて、帰る
      const k = w.t < 1 ? w.t : w.t < 2.2 ? 1 : 3.2 - w.t;
      const x = D.TILL.x + w.x + (1 - k) * -7;
      const z = D.TILL.z + 2.9;
      const hop = Math.abs(Math.sin(w.t * (w.t > 1 && w.t < 2.2 ? 9 : 12))) * (w.t > 1 && w.t < 2.2 ? 0.45 : 0.14);
      if (n[w.look] < GUESTS) put(this.guests[w.look], n[w.look]++, x, hop, z, w.t < 1 ? Math.PI / 2 : w.t < 2.2 ? Math.PI : -Math.PI / 2);
    }
    this.walkers = this.walkers.filter((w) => w.t < 3.2);
    this.guests.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; });
  }
}

/** 画面に浮かぶ文字（点・お知らせ）。要素を使い回す */
export class Floaters {
  constructor(root, camera) {
    this.camera = camera;
    this.v = new THREE.Vector3();
    this.list = Array.from({ length: 14 }, () => {
      const el = document.createElement('div');
      el.className = 'float';
      root.append(el);
      return { el, t: 9, x: 0, y: 0, z: 0 };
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
      f.t = Math.min(1, f.t + dt * 1.1);
      this.v.set(f.x, f.y + f.t * 1.6, f.z).project(this.camera);
      const half = Math.min(innerWidth / 2, f.w / 2 + 8); // 画面の端で切れないようにする
      f.el.style.opacity = f.t < 0.7 ? 1 : (1 - f.t) / 0.3;
      f.el.style.transform = `translate(${Math.max(half, Math.min(innerWidth - half, ((this.v.x + 1) / 2) * innerWidth))}px, ${((1 - this.v.y) / 2) * innerHeight}px) translate(-50%, -50%) scale(${f.t < 0.1 ? 0.6 + f.t * 6 : 1.2 - Math.min(0.2, f.t * 0.4)})`;
    }
  }
}
