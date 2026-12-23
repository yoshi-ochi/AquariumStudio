import * as THREE from 'three';
import { createSeaPig } from './seapig.js';
import { createYumenamako, createJumonjidako, createDaidarabotchi } from './deepsea.js';
import { createTripodFish } from './tripodfish.js';
import { heightAt, FIELD_RADIUS } from './world.js';
import { t as tr } from '../../i18n/i18n.js';

// 種の定義（5種）。新しい深海生物はここに追加する。
//   create: { root: Object3D, update(t, gait) } を返す関数（前方 = +Z、足裏 = y -0.83 相当）
//   mode:   'crawl' = 海底を歩く / 'swim' = 中層を泳ぐ / 'stand' = 海底に立ち、近づくと泳いで逃げる
export const SPECIES = {
  senju:   { name: tr('センジュナマコ'),     create: () => createSeaPig(),        size: 0.42, points: 100, mode: 'crawl', speed: 0.22 },
  yume:    { name: tr('ユメナマコ'),         create: () => createYumenamako(),    size: 0.42, points: 150, mode: 'swim', speed: 0.8, flee: 2.2 },
  jumonji: { name: tr('ジュウモンジダコ'),   create: () => createJumonjidako(),   size: 0.5,  points: 200, mode: 'swim', speed: 0.7, flee: 2.6 },
  daidara: { name: tr('ダイダラボッチ'),     create: () => createDaidarabotchi(), size: 0.68, points: 250, mode: 'crawl', speed: 0.3 },
  itohiki: { name: tr('オオイトヒキイワシ'), create: () => createTripodFish(),    size: 0.62, points: 500, mode: 'stand', flee: 4.0, rare: true },
};

const HERDS = 4;                                   // 群れの数（各: ダイダラボッチ1 + センジュナマコ3）
const LONERS = [['yume', 5], ['jumonji', 3], ['itohiki', 2]];
const VIEW_DIST = 60;                              // これより遠い個体は描画・アニメーションを止める
const CATCH_DIST = 0.9;
export const SUCK_COS = 0.7;                       // 吸引円錐の半角 ≒ 45°

const _v = new THREE.Vector3();
const rnd = (a, b) => a + Math.random() * (b - a);
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export class CreatureManager {
  constructor(scene) {
    this.list = [];
    this.herds = [];
    const add = (key) => {
      const sp = SPECIES[key];
      const obj = sp.create();
      scene.add(obj.root);
      const c = {
        sp, obj, pos: obj.root.position, heading: 0, turn: 0, wander: 0, alt: 0,
        ext: new THREE.Vector3(), sucked: 0, state: 'free', k: 1, ph: Math.random() * 10,
        respawn: 0, follow: null, flight: 0,
      };
      this.list.push(c);
      return c;
    };
    for (let h = 0; h < HERDS; h++) this.herds.push([add('daidara'), add('senju'), add('senju'), add('senju')]);
    for (const [key, n] of LONERS) for (let i = 0; i < n; i++) add(key);
  }

  _ground(c, x = c.pos.x, z = c.pos.z) { return heightAt(x, z) + c.sp.size * 0.8; }

  _spawn(c, x, z, heading) {
    c.alt = c.sp.mode === 'swim' ? rnd(1.8, 8) : 0;
    c.pos.set(x, this._ground(c, x, z) + c.alt, z);
    c.heading = heading;
    c.ext.set(0, 0, 0);
    c.state = 'free'; c.k = 1; c.sucked = 0; c.wander = 0; c.follow = null; c.flight = 0;
    c.obj.root.scale.setScalar(c.sp.size);
    c.obj.root.rotation.set(0, heading, 0);
    c.obj.root.visible = true;
  }

  _spawnRandom(c, avoid) {
    let x = 0, z = 0;
    for (let i = 0; i < 12; i++) {
      const a = rnd(0, Math.PI * 2), r = rnd(10, FIELD_RADIUS - 10);
      x = Math.cos(a) * r; z = Math.sin(a) * r;
      if (Math.hypot(x - avoid.x, z - avoid.z) > 22) break;
    }
    this._spawn(c, x, z, rnd(0, Math.PI * 2));
  }

  // 全個体を再配置。最初の群れは出発点の正面に置く
  reset(rovPos) {
    this.herds.forEach((herd, h) => {
      let cx = 1.5, cz = 14;
      if (h > 0) {
        const a = (h / HERDS) * Math.PI * 2 + rnd(-0.5, 0.5), r = rnd(24, 54);
        cx = Math.sin(a) * r; cz = Math.cos(a) * r;
      }
      const dir = rnd(0, Math.PI * 2);
      herd.forEach((c, i) => {
        const a = (i / herd.length) * Math.PI * 2 + rnd(-0.4, 0.4), r = i === 0 ? 0 : rnd(1.6, 3.6);
        this._spawn(c, cx + Math.cos(a) * r, cz + Math.sin(a) * r, dir + rnd(-0.25, 0.25));
      });
    });
    for (const c of this.list) if (c.sp.mode !== 'crawl') this._spawnRandom(c, rovPos);
  }

  update(dt, t, rovPos) {
    for (const c of this.list) {
      const root = c.obj.root;

      if (c.state === 'gone') {
        if ((c.respawn -= dt) <= 0) this._spawnRandom(c, rovPos);
        continue;
      }
      if (c.state === 'caught') {
        c.k -= dt * 7;
        if (c.follow) c.pos.lerp(c.follow.getWorldPosition(_v), Math.min(1, dt * 25));
        if (c.k <= 0) { c.state = 'gone'; c.respawn = 3; root.visible = false; }
        else root.scale.setScalar(c.sp.size * c.k);
        continue;
      }
      if (c.state === 'grabbed') {            // 位置はアーム側が制御する
        root.rotation.z = Math.sin(t * 22 + c.ph) * 0.2;
        c.obj.update(t + c.ph, 4);
        continue;
      }

      // --- free ---
      const dx = c.pos.x - rovPos.x, dz = c.pos.z - rovPos.z;
      const dist = Math.hypot(dx, dz, c.pos.y - rovPos.y);
      const ground = this._ground(c);
      let gait = 1;

      if ((c.wander -= dt) <= 0) { c.turn = rnd(-0.5, 0.5); c.wander = rnd(2, 5); }
      const edge = Math.hypot(c.pos.x, c.pos.z) > FIELD_RADIUS - 8;
      if (edge) c.heading += angDiff(Math.atan2(-c.pos.x, -c.pos.z), c.heading) * Math.min(1, dt * 2);

      if (c.sp.mode === 'crawl') {
        c.heading += c.turn * dt * 0.3;
        const lifted = c.pos.y > ground + 0.02 || c.sucked > 0;
        if (lifted) {
          c.pos.y -= 0.9 * dt;                 // 吸い損ねた個体はゆっくり沈む
          gait = 3;
        } else {
          c.pos.x += Math.sin(c.heading) * c.sp.speed * dt;
          c.pos.z += Math.cos(c.heading) * c.sp.speed * dt;
          c.pos.y = this._ground(c);
        }
      } else if (c.sp.mode === 'stand') {
        if (dist < 8) c.flight = 1.5;          // ROV が離れてもしばらく泳ぎ、また海底に立つ
        const fleeing = (c.flight -= dt) > 0;
        if (fleeing) {
          if (!edge) c.heading += angDiff(Math.atan2(dx, dz), c.heading) * Math.min(1, dt * 3);
          c.pos.x += Math.sin(c.heading) * c.sp.flee * dt;
          c.pos.z += Math.cos(c.heading) * c.sp.flee * dt;
        }
        c.pos.y += (ground + (fleeing ? 1.6 : 0) - c.pos.y) * Math.min(1, dt * 1.6);
        gait = fleeing || c.sucked > 0 || c.pos.y > ground + 0.25 ? 3 : 0.4;
      } else {
        let spd = c.sp.speed;
        if (c.sp.flee && dist < 8 && !edge) {  // ROV から逃げる
          c.heading += angDiff(Math.atan2(dx, dz), c.heading) * Math.min(1, dt * 3);
          spd = c.sp.flee; gait = 3;
        } else {
          c.heading += c.turn * dt;
          gait = 1.6;
        }
        c.pos.x += Math.sin(c.heading) * spd * dt;
        c.pos.z += Math.cos(c.heading) * spd * dt;
        const ty = ground + c.alt + Math.sin(t * 0.6 + c.ph) * 0.6;
        c.pos.y += (ty - c.pos.y) * Math.min(1, dt * 0.8);
        root.rotation.x = Math.sin(t * 1.1 + c.ph) * 0.12;
        root.rotation.z = Math.sin(t * 0.8 + c.ph * 2) * 0.1;
      }

      c.pos.addScaledVector(c.ext, dt);
      c.ext.multiplyScalar(Math.exp(-3 * dt));
      c.sucked -= dt;
      if (c.pos.y < ground) c.pos.y = ground;
      root.rotation.y = c.heading;

      root.visible = dist < VIEW_DIST;
      if (root.visible) c.obj.update(t + c.ph, gait);
    }
  }

  // 吸引円錐に入っているか（_v に origin - pos を残す）
  _inCone(c, origin, dir, range) {
    if (c.state !== 'free') return false;
    _v.subVectors(origin, c.pos);
    const dist = _v.length();
    if (dist > range) return false;
    return dist <= 1.4 || -_v.dot(dir) / dist >= SUCK_COS;
  }

  // 吸引円錐内の個体を out に集める（照準マーカー用）
  inCone(origin, dir, range, out, max) {
    out.length = 0;
    for (const c of this.list) {
      if (out.length >= max) break;
      if (this._inCone(c, origin, dir, range)) out.push(c);
    }
    return out;
  }

  // 吸引: 円錐内の個体をノズルへ引き寄せ、届いた個体を返す
  applySuction(origin, dir, range, dt) {
    const caught = [];
    for (const c of this.list) {
      if (!this._inCone(c, origin, dir, range)) continue;
      const dist = _v.length();
      if (dist < CATCH_DIST) { caught.push(c); continue; }
      const pull = (30 * (1 - dist / range) + 5) / Math.pow(c.sp.size / 0.42, 0.7);
      c.ext.addScaledVector(_v, (pull * dt) / dist);
      c.sucked = 0.25;
    }
    return caught;
  }

  // アーム: 前方 reach 以内で最も近い個体
  findTarget(origin, dir, reach, minCos = 0.5) {
    let best = null, bd = reach;
    for (const c of this.list) {
      if (c.state !== 'free') continue;
      _v.subVectors(c.pos, origin);
      const dist = _v.length();
      if (dist >= bd) continue;
      if (dist > 0.8 && _v.dot(dir) / dist < minCos) continue;
      best = c; bd = dist;
    }
    return best;
  }

  // 採集確定。follow に向かって縮みながら消える
  collect(c, follow) {
    c.state = 'caught'; c.k = 1; c.follow = follow;
    c.obj.root.rotation.z = 0;
  }
}
