import * as THREE from 'three';
import { instanced, put } from './view.js';

const BITS = 260;
const C = new THREE.Color();
const rand = (a, b) => a + Math.random() * (b - a);

/** 飛び散るかけら・波・広がる輪（見た目だけ） */
export class Effects {
  constructor(scene) {
    this.mesh = instanced(scene, new THREE.TetrahedronGeometry(0.24), new THREE.MeshBasicMaterial({ fog: false }), BITS);
    this.mesh.setColorAt(0, C.set('#fff')); // 色の入れ物を作っておく
    this.rings = Array.from({ length: 5 }, () => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.84, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false }));
      m.visible = false;
      scene.add(m);
      return { m, t: 9, size: 1 };
    });
    this.reset();
  }

  reset() { this.bits = []; this.trail = 0; }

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
    const v = sim.speed;
    // 船の両わきに上がる波
    if (v > 0 && (this.trail += dt * v) > 1) {
      this.trail = 0;
      for (const s of [-1, 1]) if (this.bits.length < BITS) this.bits.push({ x: sim.x + s * (0.7 + sim.level * 0.05), y: 0.2, z: -0.6, vx: s * rand(1.5, 2.8), vy: rand(0.8, 1.8), vz: v * 0.75, g: 6, t: 0, life: 0.6, s: 1.2, color: sim.dash > 0 ? '#ffe05c' : '#ffffff' });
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
      r.t += dt * 2.6;
      r.m.visible = r.t < 1;
      r.m.scale.setScalar(r.size * (0.25 + 0.75 * Math.sqrt(Math.min(1, r.t))));
      r.m.material.opacity = Math.max(0, 1 - r.t);
    }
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
