import * as D from './data.js';
import { baseRules } from './simBase.js';

/** 種の決まった乱数（その日は全員が同じ並び） */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * レスキュー基地の進行（描画を持たない。Node でも動く：tools/minigame-bake/rescuePlay.mjs で3分を通しで確かめる）。
 * step(dt, { x, z }) を呼ぶ。起きたことは events に積むので、描く側が読んで空にする。
 */
export class RescueSim {
  constructor(seed = 1) {
    this.rand = rng(seed);
    this.time = D.TIME;
    this.score = 0;
    this.coins = 0;
    this.till = 0; // 受付に積まれたコイン
    this.due = []; // 見学客がこれから置くコイン { n, t }
    this.lv = { cutter: 0, bag: 0, fins: 0, pool: 0, bench: 0, staff: 0, gate: 0 };
    this.paid = {}; // 強化の床に入れた途中のコイン
    this.p = { x: 0, z: 1.5, vx: 0, vz: 0, yaw: Math.PI, stun: 0, safe: 0 };
    this.stack = []; // 背中の荷物（'mat'・'kit'）
    this.bench = { mats: 0, kits: 2, t: 0 };
    this.stats = { freed: 0, stars: 0, trash: 0, boss: false };
    this.targets = [];
    this.drops = [];
    this.animals = [];
    this.jellies = [];
    this.boss = { ...D.BOSS, max: D.BOSS.hp, alive: true };
    this.pools = D.POOLS.map((q) => ({ ...q, animal: null }));
    this.turn = [0, 0];
    this.clock = { hit: 0, move: 0, kit: 0, mat: 0 };
    this.events = [];
    this.nextId = 1;
    this._fill(0);
    // はじめの1頭は、もうプールにいる（すぐ最初のコインが手に入る）
    const first = this._animal('aoumigame', 0, 0);
    Object.assign(first, { state: 'pool', net: 0, pool: 0, x: this.pools[0].x, z: this.pools[0].z });
    this.pools[0].animal = first;
  }

  get cap() { return D.CAP[this.lv.bag]; }
  get reach() { return D.REACH[this.lv.cutter]; }
  get poolCount() { return D.POOL_N[this.lv.pool]; }
  get full() { return this.stack.length >= this.cap; }
  get towed() { return this.animals.find((a) => a.state === 'tow') ?? null; }
  get minZ() { return this.lv.gate ? D.ZONES[1].z0 : -19; }
  /** 押せる床の一覧（強化と海域） */
  get pads() { return this.lv.gate ? D.UPGRADES : [...D.UPGRADES, D.GATE]; }
  costOf(u) { return u.cost[this.lv[u.id]] ?? null; }

  emit(type, data = {}) { this.events.push({ type, ...data }); }

  _spot(zone, gap) {
    const { z0, z1 } = D.ZONES[zone];
    for (let i = 0; i < 24; i++) {
      const q = { x: (this.rand() * 2 - 1) * (D.HALF_W - 1), z: z0 + 1 + this.rand() * (z1 - z0 - 1.5) };
      if (dist(q, this.p) < (i < 16 ? 7 : 3)) continue;
      if (zone === 0 && dist(q, D.GATE) < 2.4) continue;
      if (zone === 1 && dist(q, D.BOSS) < D.BOSS.r + 1.4) continue;
      if ([...this.targets, ...this.animals].some((o) => o.hp !== 0 && dist(o, q) < gap)) continue;
      return q;
    }
    return { x: (this.rand() * 2 - 1) * (D.HALF_W - 1), z: z0 + 2 };
  }

  _animal(kind, zone, delay) {
    const q = this._spot(zone, 2.6);
    const a = { id: this.nextId++, kind, zone, ...q, yaw: this.rand() * 6.28, net: D.ANIMALS[kind].net, kits: 0, state: 'net', wait: delay, pool: -1, t: 0 };
    this.animals.push(a);
    return a;
  }

  /** 海域に、ゴミ・オニヒトデ・絡まった生き物を置く */
  _fill(zone) {
    for (let i = 0; i < D.CASES[zone].n; i++) this._nextCase(zone, 0);
    for (const [kind, n] of Object.entries(D.SPAWN[zone])) for (let i = 0; i < n; i++) {
      const hp = D.TARGETS[kind].hp;
      this.targets.push({ id: this.nextId++, kind, zone, ...this._spot(zone, 1.5), hp, max: hp, yaw: this.rand() * 6.28, wait: 0, hit: 0 });
    }
    if (zone === 1) for (let i = 0; i < D.JELLY.n; i++) {
      const q = this._spot(1, 1);
      this.jellies.push({ x: q.x, z: q.z, x0: q.x, z0: q.z, ph: this.rand() * 6.28 });
    }
  }

  _nextCase(zone, delay) {
    const { order } = D.CASES[zone];
    this._animal(order[this.turn[zone]++ % order.length], zone, delay);
  }

  step(dt, dir) {
    if (this.time <= 0) return;
    this.time = Math.max(0, this.time - dt);
    this._move(dt, dir);
    this._cut(dt);
    this._gather(dt);
    this._stations(dt);
    this._pads(dt);
    this._staff(dt);
    this._world(dt);
    if (this.time <= 0) this.emit('end');
  }

  _move(dt, dir) {
    const p = this.p;
    p.stun = Math.max(0, p.stun - dt);
    p.safe = Math.max(0, p.safe - dt);
    const m = Math.min(1, Math.hypot(dir.x, dir.z));
    const v = D.SPEED[this.lv.fins] * (p.stun > 0 ? 0.25 : 1);
    const k = 1 - Math.exp(-dt * 12);
    const n = Math.hypot(dir.x, dir.z) || 1;
    p.vx += ((dir.x / n) * m * v - p.vx) * k;
    p.vz += ((dir.z / n) * m * v - p.vz) * k;
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    const w = p.z > -0.5 ? D.BASE.x : D.HALF_W;
    // 岸の角：海の端から基地へ入るときは、滑らせて中へ寄せる
    p.x = Math.abs(p.x) > w ? Math.sign(p.x) * Math.max(w, Math.abs(p.x) - 14 * dt) : p.x;
    p.x = Math.max(-D.HALF_W, Math.min(D.HALF_W, p.x));
    p.z = Math.max(this.minZ, Math.min(D.BASE.z1, p.z));
    // 加工台は通り抜けない
    const d = dist(p, D.BENCH);
    if (d < D.BENCH.solid) {
      const s = D.BENCH.solid / (d || 1);
      p.x = D.BENCH.x + (p.x - D.BENCH.x || 0.01) * s;
      p.z = D.BENCH.z + (p.z - D.BENCH.z) * s;
    }
    if (m > 0.05) p.yaw = Math.atan2(dir.x, dir.z);
  }

  /** 近くのものを自動で切る（届く範囲の全部に同時に当たる） */
  _cut(dt) {
    this.clock.hit += dt;
    if (this.clock.hit < 0.2) return;
    this.clock.hit -= 0.2;
    const dmg = D.DPS[this.lv.cutter] * 0.2;
    const p = this.p;
    let hit = false;
    for (const o of this.targets) {
      const d = D.TARGETS[o.kind];
      if (o.hp <= 0 || dist(o, p) > this.reach + d.r) continue;
      o.hp = Math.max(0, o.hp - dmg);
      hit = true;
      this.emit('hit', { x: o.x, z: o.z, target: o });
      if (o.hp > 0) continue;
      o.wait = D.RESPAWN;
      this.score += d.pts;
      this.stats[o.kind.startsWith('star') ? 'stars' : 'trash']++;
      this.emit('cut', { x: o.x, z: o.z, kind: o.kind, pts: d.pts });
      this._drop(o, d.mats);
    }
    for (const a of this.animals) {
      if (a.state !== 'net' || a.wait > 0 || dist(a, p) > this.reach + 1) continue;
      a.net = Math.max(0, a.net - dmg);
      hit = true;
      this.emit('hit', { x: a.x, z: a.z, animal: a });
      if (a.net > 0) continue;
      a.state = 'free';
      this.emit('freed', { x: a.x, z: a.z, kind: a.kind });
      this._drop(a, 2);
    }
    const b = this.boss;
    if (this.lv.gate && b.alive && dist(b, p) < this.reach + b.r) {
      b.hp = Math.max(0, b.hp - dmg);
      hit = true;
      this.emit('hit', { x: b.x, z: b.z, boss: true });
      if (b.hp <= 0) {
        b.alive = false;
        this.stats.boss = true;
        this.score += b.pts;
        this.due.push({ n: b.coin, t: 2.5 });
        this._drop(b, b.mats);
        this.emit('boss', { x: b.x, z: b.z, pts: b.pts });
      }
    }
    this.cutting = hit;
  }

  _drop(at, n, type = 'mat', wait = 0) {
    for (let i = 0; i < n; i++) {
      const a = this.rand() * 6.28;
      const r = 0.3 + this.rand() * (n > 6 ? 2.4 : 0.9);
      this.drops.push({ id: this.nextId++, x: at.x + Math.cos(a) * r, z: at.z + Math.sin(a) * r, x0: at.x, z0: at.z, type, t: 0, wait });
    }
    while (this.drops.length > 70) this.drops.shift();
  }

  _gather(dt) {
    const p = this.p;
    for (const d of this.drops) d.t += dt;
    this.drops = this.drops.filter((d) => {
      if (d.t > 25) return false;
      if (d.t < 0.25 + d.wait || this.full || dist(d, p) > 2.7) return true;
      this.stack.push(d.type);
      this.emit('pick', { x: d.x, z: d.z, item: d.type });
      return false;
    });
    const tow = this.towed;
    if (tow) {
      const d = dist(tow, p);
      const want = 1.7;
      if (d > want) {
        const k = Math.min(1, (d - want) / d * Math.min(1, dt * 14));
        tow.x += (p.x - tow.x) * k;
        tow.z += (p.z - tow.z) * k;
        tow.yaw = Math.atan2(p.x - tow.x, p.z - tow.z);
      }
    } else {
      const near = this.animals.find((a) => a.state === 'free' && dist(a, p) < 3.2);
      if (near) { near.state = 'tow'; this.emit('tow', { kind: near.kind }); }
    }
  }

  _world(dt) {
    for (const o of this.targets) {
      if (o.hp > 0) continue;
      o.wait -= dt;
      if (o.wait <= 0) Object.assign(o, this._spot(o.zone, 1.5), { hp: o.max });
    }
    for (const a of [...this.animals]) {
      a.wait = Math.max(0, a.wait - dt);
      a.t += dt;
      if (a.state === 'well' && a.t > 0.7) {
        const d = D.ANIMALS[a.kind];
        this.pools[a.pool].animal = null;
        this.animals.splice(this.animals.indexOf(a), 1);
        this.score += d.pts;
        this.stats.freed++;
        this.due.push({ n: d.coin, t: 1 });
        this.emit('release', { x: a.x, z: a.z, kind: a.kind, pts: d.pts, coin: d.coin });
      }
    }
    // 生き物の補充：海域ごとに、海にいる数を保つ
    for (let z = 0; z <= this.lv.gate; z++) {
      if (this.animals.filter((a) => a.zone === z && a.state === 'net').length < D.CASES[z].n) this._nextCase(z, 2.5);
    }
    for (const c of this.due) {
      c.t -= dt;
      if (c.t <= 0) { this.till += c.n; this.emit('paidIn', { n: c.n }); }
    }
    this.due = this.due.filter((c) => c.t > 0);
    const T = D.TIME - this.time;
    for (const j of this.jellies) {
      j.x = j.x0 + Math.sin(T * 0.35 + j.ph) * 2.2;
      j.z = j.z0 + Math.cos(T * 0.27 + j.ph * 1.7) * 1.8;
      if (this.p.safe > 0 || dist(j, this.p) > D.JELLY.r) continue;
      this.p.stun = D.JELLY.slow;
      this.p.safe = D.JELLY.safe;
      const lost = this.stack.splice(-Math.min(D.JELLY.drop, this.stack.length));
      for (const type of lost) this._drop(this.p, 1, type, 0.9);
      this.emit('sting', { x: this.p.x, z: this.p.z });
    }
  }
}

Object.assign(RescueSim.prototype, baseRules);
