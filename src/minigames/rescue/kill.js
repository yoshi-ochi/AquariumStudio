import * as THREE from 'three';
import * as D from './data.js';
import { bearGeo, scarfGeo, flat } from './models.js';
import { instanced, put } from './view.js';

const BODY = 46;
const STAR = 40;
const C = new THREE.Color();
const rand = (a, b) => a + Math.random() * (b - a);

/** とげとげの衝撃マーク。白い芯のまわりに黄色のふち */
function starGeo(points, inner) {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : i % 4 ? 0.82 : 1;
    const a = (i / (points * 2)) * Math.PI * 2;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ShapeGeometry(s);
}

/** 倒した瞬間の演出：ホッキョクグマが回りながら吹っ飛ぶ・衝撃マーク・時間差の爆発 */
export class KillFx {
  constructor(scene, fx) {
    this.fx = fx;
    this.mesh = instanced(scene, bearGeo(), flat, BODY, true);
    this.scarf = instanced(scene, scarfGeo(), flat, BODY, true);
    const star = (color, order) => {
      const m = instanced(scene, starGeo(9, 0.5), new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false }), STAR);
      m.renderOrder = order;
      return m;
    };
    this.out = star('#ffb81f', 10);
    this.core = star('#ffffff', 11);
    this.reset();
  }

  reset() { this.bodies = []; this.stars = []; this.later = []; }

  star(x, y, z, size) { if (this.stars.length < STAR) this.stars.push({ x, y, z, size, t: 0, a: rand(0, 6) }); }

  /** 主人公から遠ざかる向きへ吹っ飛ばす */
  launch(x, z, from, size, color, power = 1) {
    if (this.bodies.length >= BODY) this.bodies.shift();
    const a = Math.atan2(x - from.x, z - from.z) + rand(-0.4, 0.4);
    const v = rand(7, 13) * power;
    this.bodies.push({ x, y: 0.5, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: rand(9, 14) * power, rx: rand(-14, 14), rz: rand(-14, 14), yaw: a, size, color, t: 0, life: size > 3 ? 1.5 : 0.85 });
  }

  /** @param {boolean} mine 主人公が倒した（仲間のときは控えめ） */
  kill(e, hero) {
    const color = D.BEAR_COLORS[Math.min(e.area, 6)];
    this.launch(e.x, e.z, e.mine ? hero : D.STOVE, 1.05, color);
    this.star(e.x, 0.9, e.z, e.mine ? 1.9 : 1);
    this.fx.burst(e.x, 0.6, e.z, e.mine ? 16 : 6, [color, '#ffffff', '#ffe05c'], 9);
  }

  /** 巨大グマ：連続で爆発してから、空へ吹っ飛ぶ */
  boss(e, hero) {
    for (let i = 0; i < 7; i++) {
      const last = i === 6;
      this.later.push({ t: i * 0.09, run: () => {
        const x = last ? e.x : e.x + rand(-2.4, 2.4);
        const z = last ? e.z : e.z + rand(-2, 2);
        this.star(x, last ? 2 : rand(1, 3.4), z, last ? 8 : rand(2.4, 4));
        this.fx.burst(x, 1.6, z, last ? 120 : 24, ['#ff4a3c', '#ffb81f', '#ffffff', '#ffe05c'], last ? 20 : 11);
        this.fx.ring(x, z, last ? 15 : 5, last ? '#ffe05c' : '#ffffff');
      } });
    }
    this.launch(e.x, e.z, hero, D.BOSS.size, D.BOSS.color, 1.25);
  }

  /** @param {number} tilt カメラの傾き（衝撃マークを正面に向ける） */
  tick(dt, tilt) {
    for (const l of this.later) if ((l.t -= dt) <= 0) l.run();
    this.later = this.later.filter((l) => l.t > 0);
    let i = 0;
    for (const b of this.bodies) {
      b.t += dt;
      b.vy -= 26 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      if (b.y < 0.3 && b.vy < 0) { b.y = 0.3; b.vy *= -0.45; b.vx *= 0.6; b.vz *= 0.6; }
      if (b.t >= b.life) continue;
      const k = b.t / b.life;
      this.mesh.setColorAt(i, b.t < 0.07 ? C.set('#ffffff').multiplyScalar(2.4) : C.set('#ffffff'));
      this.scarf.setColorAt(i, C.set(b.color));
      // 最後は雪に沈んで消える（大きさは変えない）
      for (const m of [this.mesh, this.scarf]) put(m, i, b.x, b.y - Math.max(0, k - 0.7) * 6 * b.size, b.z, b.yaw, b.size, undefined, b.rx * b.t, b.rz * b.t);
      i++;
    }
    this.bodies = this.bodies.filter((b) => b.t < b.life);
    for (const m of [this.mesh, this.scarf]) { m.count = i; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
    i = 0;
    for (const s of this.stars) {
      s.t += dt / 0.24;
      if (s.t >= 1) continue;
      const k = s.t < 0.25 ? 0.4 + s.t * 2.4 : (1 - s.t) / 0.75;
      put(this.out, i, s.x, s.y, s.z, 0, s.size * k, undefined, tilt, s.a);
      put(this.core, i++, s.x, s.y, s.z, 0, s.size * k * 0.62, undefined, tilt, s.a + 0.3);
    }
    this.stars = this.stars.filter((s) => s.t < 1);
    for (const m of [this.out, this.core]) { m.count = i; m.instanceMatrix.needsUpdate = true; }
  }
}
