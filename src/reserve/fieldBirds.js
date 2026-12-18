import * as THREE from 'three';
import { SEABIRD, senseRange } from './seabirdData.js';
import { buildBirdMesh, BIRD_COLOR } from './fieldBirdMesh.js';

/**
 * 保護区のフィールドの海鳥。1羽ずつ次の状態を行き来する（値は seabirdData.js の型ごと）：
 *   patrol（巡回・滑空。ミズナギドリは波すれすれを S 字に上下）→ ナブラに気づく → circle（上で旋回）→ hover（アジサシ）・roll（ペリカン）
 *   → dive（突っ込む・浅く飛び込む・水面でつまむ）→ under（水の中）→ float（水面で波に揺られる）→ takeoff（離水）→ patrol
 *   ウミウは空から突っ込まず、水面に降りて（land）から潜る。カモメ・ミズナギドリは何もなくてもときどき水面に降りて休む（ミズナギドリは集まってラフトになる）
 * ナブラは fieldNabura.js。気づく距離は、そこへ飛び込んでいる仲間の数で広がる（局所強化 senseRange）
 */
const AREA = 62; // 鳥が飛び回る範囲（中心からの半径 m。泳げる範囲 25m の外の陸や海の上まで）
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();
const between = (r, [a, b]) => a + (b - a) * r();

export class Seabirds {
  constructor(stage, nabura, seed = 1) {
    Object.assign(this, { stage, nabura });
    this.rand = ((s) => () => ((s = (s * 48271) % 2147483647) - 1) / 2147483646)(seed * 31 + 7);
    this.birds = [];
    this.mesh = null;
  }

  /** 飛ばす鳥を決め直す。list：[{ kind, n, span?, color?: [胴, 翼の先] }] */
  set(list) {
    const want = list.flatMap((g) => Array.from({ length: g.n }, () => g));
    if (!this.mesh || this.mesh.mesh.count !== want.length || this.sig !== JSON.stringify(list)) {
      this.sig = JSON.stringify(list);
      this._drop();
      if (!want.length) return;
      this.mesh = buildBirdMesh(want.length, this.stage.uni);
      this.mesh.mesh.count = want.length;
      this.stage.scene.add(this.mesh.mesh);
      this.birds = want.map((g, i) => this._spawn(g, i));
    }
  }

  _spawn(g, i) {
    const b = SEABIRD[g.kind];
    const r = this.rand;
    const a = r() * Math.PI * 2;
    const d = 10 + r() * 40;
    const [body, tip] = g.color ?? BIRD_COLOR[g.kind];
    _c.set(body).toArray(this.mesh.body.array, i * 3);
    _c.set(tip).toArray(this.mesh.wing.array, i * 3);
    this.mesh.body.needsUpdate = this.mesh.wing.needsUpdate = true;
    return {
      kind: g.kind, b, span: g.span ?? b.span * (0.92 + 0.16 * r()),
      p: new THREE.Vector3(Math.cos(a) * d, this.stage.waterAt(0, 0, 0) + between(r, b.cruise), Math.sin(a) * d),
      v: new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(b.speed),
      alt: between(r, b.cruise), goal: null, state: 'patrol', t: 0, dur: 0,
      yaw: a, pitch: 0, roll: 0, ph: r() * 6.28, flap: 0, fold: 0, target: null, look: r(), restIn: 20 + r() * 60,
    };
  }

  update(dt, time) {
    if (!this.mesh) return;
    const boils = this.nabura.boils;
    // ナブラごとの「飛び込んでいる・水の中にいる仲間」の数（局所強化の合図）
    for (const n of boils) n.busy = 0;
    for (const o of this.birds) if (o.target?.boil && (o.state === 'dive' || o.state === 'under' || o.state === 'circle')) o.target.boil.busy++;
    for (let i = 0; i < this.birds.length; i++) {
      this._think(this.birds[i], dt, time, boils);
      this._write(this.birds[i], i, dt, time);
    }
    this.mesh.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.flap.needsUpdate = true;
  }

  _think(o, dt, time, boils) {
    const { b, p, v } = o;
    const r = this.rand;
    const sea = this.stage.waterAt(p.x, p.z, time);
    const ground = Math.max(sea, this.stage.heightAt(p.x, p.z));
    o.t += dt;
    // 0.3 秒ごとにナブラを探す（巡回・休み中）
    o.look -= dt;
    if (o.look <= 0 && (o.state === 'patrol' || (o.state === 'float' && !o.target?.boil))) {
      o.look = 0.3;
      let best = null;
      for (const n of boils) {
        const d = Math.hypot(n.x - p.x, n.z - p.z);
        if (d < senseRange(b, n.busy) * n.power && (!best || d < best.d)) best = { d, boil: n };
      }
      if (best) {
        o.target = { x: best.boil.x, z: best.boil.z, boil: best.boil };
        if (o.state === 'float') this._go(o, 'takeoff', b.takeoff);
        else this._go(o, b.dive === 'surface' ? 'land' : 'circle', 1.5 + r() * 2.5);
      }
    }
    const boilAlive = !!o.target?.boil?.on;
    if (o.target?.boil && boilAlive) Object.assign(o.target, { x: o.target.boil.x, z: o.target.boil.z });
    switch (o.state) {
      case 'patrol': {
        // 行き先へ向かって巡る。着いたら次の行き先
        if (!o.goal || Math.hypot(o.goal.x - p.x, o.goal.z - p.z) < 6) {
          const a = r() * Math.PI * 2;
          const d = r() * AREA * 0.8;
          o.goal = { x: Math.cos(a) * d, z: Math.sin(a) * d };
          o.alt = between(r, b.cruise);
        }
        let y = ground + o.alt;
        // ミズナギドリ：波すれすれから上がっては下りる S 字（風を使う滑空）
        if (b.soar) y = sea + b.cruise[0] + (b.cruise[1] - b.cruise[0]) * (0.5 + 0.5 * Math.sin(time * 0.9 + o.ph)) ** 2;
        this._steer(o, o.goal.x, y, o.goal.z, b.speed, dt, 1.2);
        // 何もなくても、ときどき水面に降りて休む
        o.restIn -= dt;
        if (o.restIn <= 0 && b.rest[1] > 0 && this.stage.heightAt(p.x, p.z) < sea - 0.5) {
          o.target = b.raft ? this._raftSpot(o) : null;
          this._go(o, 'land', 0);
        }
        break;
      }
      case 'circle': {
        // ナブラの上で旋回しながら、飛び込む高さまで下りる
        if (!boilAlive) return this._go(o, 'patrol', 0);
        const a = time * (b.speed / Math.max(3, b.circle)) + o.ph;
        const h = between(() => o.ph / 6.28, b.from);
        this._steer(o, o.target.x + Math.cos(a) * b.circle, sea + h, o.target.z + Math.sin(a) * b.circle, b.speed * 0.8, dt, 2.5);
        if (o.t > o.dur) {
          if (b.hover) this._go(o, 'hover', between(r, b.hover));
          else if (b.roll) this._go(o, 'roll', 0.7);
          else this._go(o, 'dive', 0);
          o.target.y = sea;
          o.target.jx = (r() - 0.5) * o.target.boil.r;
          o.target.jz = (r() - 0.5) * o.target.boil.r;
        }
        break;
      }
      case 'hover': {
        // アジサシ：獲物の真上で羽ばたいて止まる
        this._steer(o, o.target.x + o.target.jx, sea + b.from[1] * 0.7, o.target.z + o.target.jz, 0.6, dt, 4);
        if (o.t > o.dur) this._go(o, 'dive', 0);
        break;
      }
      case 'roll': {
        // ペリカン：背面へ返してから突っ込む（スプリット S）
        o.roll = Math.PI * Math.min(1, o.t / o.dur);
        v.y -= 6 * dt;
        if (o.t > o.dur) this._go(o, 'dive', 0);
        break;
      }
      case 'dive': {
        const tx = o.target ? o.target.x + (o.target.jx ?? 0) : p.x;
        const tz = o.target ? o.target.z + (o.target.jz ?? 0) : p.z;
        if (b.dive === 'dip') {
          // カモメ：水面すれすれまで下りて、通りすがりにつまむ
          this._steer(o, tx, sea + 0.15, tz, b.speed * 0.8, dt, 3);
          if (p.y < sea + 0.35 && Math.hypot(tx - p.x, tz - p.z) < 1.5) {
            this.nabura.splash(p.x, p.z, 0.8, 4, time);
            this._go(o, 'patrol', 0);
          }
        } else {
          // 突っ込む：入水の速さまで加速しながら、ほぼ真下（浅い型は斜め）へ
          const steep = b.dive === 'plunge' ? 0.92 : 0.6;
          const d = _p.set(tx - p.x, 0, tz - p.z);
          const h = d.length() || 1;
          d.multiplyScalar((1 - steep) / h).setY(-steep).normalize();
          const sp = Math.min(b.entry, v.length() + 18 * dt);
          v.lerp(d.multiplyScalar(sp), Math.min(1, dt * 5));
          o.fold = Math.min(1, o.fold + dt * 3);
          if (p.y <= sea) {
            this.nabura.splash(p.x, p.z, Math.min(3, b.entry / 7), Math.round(4 + b.entry), time);
            o.depth = sea - between(r, b.depth);
            this._go(o, 'under', between(r, b.under));
          }
        }
        break;
      }
      case 'land': {
        // 水面へ滑り降りる（ウミウはナブラのそば、ミズナギドリは仲間のそば）
        const tx = o.target?.x ?? p.x + v.x;
        const tz = o.target?.z ?? p.z + v.z;
        this._steer(o, tx, sea, tz, b.speed * 0.6, dt, 2);
        if (p.y <= sea + 0.1) {
          this.nabura.splash(p.x, p.z, 0.5, 3, time);
          this._go(o, 'float', b.dive === 'surface' && o.target?.boil ? 1 + r() : between(r, b.rest));
        }
        break;
      }
      case 'under': {
        // 水の中：狙った深さまで潜って戻る（ウミウは足で泳いで長く）
        const bottom = this.stage.heightAt(p.x, p.z) + 0.3;
        const y = Math.max(bottom, o.t < o.dur * 0.6 ? o.depth : sea - 0.2);
        v.y += (y - p.y) * dt * 4 - v.y * dt * 3;
        v.x *= 1 - dt * 2;
        v.z *= 1 - dt * 2;
        if (b.dive === 'surface') {
          v.x += Math.cos(o.ph + o.t) * dt * 2;
          v.z += Math.sin(o.ph + o.t) * dt * 2;
        }
        o.fold = 1;
        if (o.t > o.dur) {
          p.y = Math.max(p.y, sea - 0.1);
          this._go(o, 'float', b.rest[1] > 0 ? between(r, b.rest) : 0);
        }
        break;
      }
      case 'float': {
        // 水面で波に揺られる。ラフトは仲間へゆっくり寄る。ウミウはナブラのそばなら跳ねて潜る
        p.y = sea;
        v.set(v.x * (1 - dt), 0, v.z * (1 - dt));
        if (o.target && !o.target.boil) v.add(_p.set(o.target.x - p.x, 0, o.target.z - p.z).clampLength(0, 1).multiplyScalar(dt * 0.4));
        o.fold = 0.9;
        if (o.t > o.dur) {
          if (b.dive === 'surface' && boilAlive) {
            this.nabura.splash(p.x, p.z, 0.6, 3, time);
            o.depth = sea - between(r, b.depth);
            this._go(o, 'under', between(r, b.under));
          } else this._go(o, 'takeoff', b.takeoff);
        }
        break;
      }
      case 'takeoff': {
        // 離水：水面を走って（run）羽ばたき、風上へ上がる
        const a = o.yaw;
        const sp = b.speed * Math.min(1, o.t / Math.max(0.3, o.dur));
        v.set(Math.sin(a) * sp, o.t > o.dur * 0.6 || !b.run ? 2.5 : 0, Math.cos(a) * sp);
        if (b.run && o.t < o.dur * 0.6 && Math.floor(o.t * 6) !== Math.floor((o.t - dt) * 6)) this.nabura.splash(p.x, p.z, 0.4, 2, time);
        o.fold = 0;
        if (o.t > o.dur + 0.6) {
          o.restIn = 30 + r() * 90;
          this._go(o, boilAlive ? 'circle' : 'patrol', 1 + r() * 2);
        }
        break;
      }
    }
    p.addScaledVector(v, dt);
    // 範囲の外へ出ない・陸や水面より下へ飛ばない（水の中と水面の鳥は除く）
    const d = Math.hypot(p.x, p.z);
    if (d > AREA) p.multiplyScalar(AREA / d).setY(p.y);
    if (o.state !== 'under' && o.state !== 'float' && o.state !== 'dive' && o.state !== 'land') p.y = Math.max(p.y, ground + 0.25);
  }

  _go(o, state, dur) {
    o.state = state;
    o.t = 0;
    o.dur = dur;
    if (state !== 'roll') o.roll = 0;
    if (state === 'patrol' || state === 'circle' || state === 'takeoff') o.fold = 0;
    if (state === 'patrol' && o.target?.boil) o.target = null;
  }

  /** ラフト：休んでいる仲間（同じ型）のそば。いなければ自分の下 */
  _raftSpot(o) {
    const mate = this.birds.find((u) => u !== o && u.kind === o.kind && u.state === 'float');
    return mate ? { x: mate.p.x + (this.rand() - 0.5) * 2, z: mate.p.z + (this.rand() - 0.5) * 2 } : { x: o.p.x + o.v.x * 2, z: o.p.z + o.v.z * 2 };
  }

  /** (x, y, z) へ速さ sp で向かう。k は曲がりやすさ */
  _steer(o, x, y, z, sp, dt, k) {
    _p.set(x - o.p.x, y - o.p.y, z - o.p.z);
    const want = _p.clampLength(0, sp).setLength(Math.max(0.01, Math.min(sp, _p.length() * 1.5 + 0.5)));
    o.v.lerp(want, Math.min(1, dt * k));
  }

  /** 向き（進む向き・傾き・旋回で横に傾ける）・羽ばたきを模型に書く */
  _write(o, i, dt, time) {
    const { v, b } = o;
    const h = Math.hypot(v.x, v.z);
    if (o.state !== 'float' || h > 0.05) {
      const yaw = Math.atan2(v.x, v.z);
      let dy = yaw - o.yaw;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      o.yaw += dy * Math.min(1, dt * 6);
      if (o.state !== 'roll') o.roll += (Math.max(-0.9, Math.min(0.9, (-dy / Math.max(dt, 1e-3)) * 0.12)) - o.roll) * Math.min(1, dt * 3);
    }
    const flying = o.state !== 'float' && o.state !== 'under';
    o.pitch = flying || o.state === 'under' ? -Math.atan2(v.y, Math.max(h, 0.01)) : 0;
    if (o.state === 'float') o.pitch = Math.sin(o.t * 1.7 + o.ph) * 0.06;
    // 羽ばたき：上がる・離水・止まる・遅いときは羽ばたき、それ以外は glide の割合で滑る
    const climbing = v.y > 0.6 || o.state === 'takeoff' || o.state === 'hover';
    const glide = !climbing && Math.sin(o.ph * 3 + time * 0.3) * 0.5 + 0.5 < b.glide;
    if (flying && o.state !== 'dive' && !glide) o.flap += dt * b.flap * Math.PI * 2 * (o.state === 'hover' ? 1.6 : 1);
    const amp = !flying ? 0 : glide || o.state === 'dive' ? 0 : 0.75;
    const a = flying ? Math.sin(o.flap) * amp + (glide ? 0.06 : 0.1) : -0.15;
    this.mesh.flap.setXY(i, a, o.fold);
    _e.set(o.pitch, o.yaw, o.roll);
    _q.setFromEuler(_e);
    _m.compose(o.p, _q, _s.setScalar(o.span));
    this.mesh.mesh.setMatrixAt(i, _m);
  }

  _drop() {
    if (!this.mesh) return;
    this.mesh.mesh.removeFromParent();
    this.mesh.mesh.geometry.dispose();
    this.mesh.mesh.material.dispose();
    this.mesh = null;
    this.birds = [];
  }

  dispose() {
    this._drop();
  }
}
