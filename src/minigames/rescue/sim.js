import * as D from './data.js';
import { campRules } from './simCamp.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * ペンギンキャンプの進行（描画なし。Node でも動く）。step(dt, {x, z}) を呼ぶ。
 * 起きたことは events に積むので、描く側が読んで空にする。
 */
export class CampSim {
  constructor(seed = 1) {
    this.seed = (seed % 2147483646) + 1;
    this.time = D.TIME;
    this.coins = 0;
    this.earned = 0; // かせいだ合計（点数）
    this.bag = 0;
    this.stock = 0; // 売り場にある肉
    this.cash = 0; // 置かれた代金
    this.lv = Object.fromEntries(Object.keys(D.PADS).map((k) => [k, 0]));
    this.paid = {};
    this.p = { x: 0, z: 1.4, vx: 0, vz: 0, yaw: Math.PI };
    this.crabs = [];
    this.drops = [];
    this.hunters = [];
    this.carriers = [];
    this.boss = null;
    this.raids = 0;
    this.queue = [];
    this.swing = 0; // 振っている間は正
    this.swings = 0;
    this.spin = false; // 大回転の最中
    this.clock = { hit: 0, serve: 0, pad: 0 };
    this.stats = { crabs: 0, served: 0, boss: 0, ups: 0 };
    this.events = [];
    this.nextId = 1;
    for (let i = 0; i < D.CRAB.n; i++) this._crab(i < 6);
    for (let i = 0; i < D.QUEUE.n; i++) this._guest(true);
  }

  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  emit(type, data = {}) { this.events.push({ type, ...data }); }
  get area() { return this.lv.stove; }
  get warm() { return D.WARM[Math.min(this.area, D.WARM.length - 1)]; }
  get cap() { return D.capOf(this.lv.bag); }
  get full() { return this.bag >= this.cap; }
  get power() { return D.powerOf(this.lv.axe); }
  get reach() { return D.reachOf(this.lv.axe); }
  get price() { return D.priceOf(this.area); }

  /** 雪の上に1匹。near なら、ストーブの近くの縁に出す */
  _crab(near = false) {
    const R = this.warm;
    let q = null;
    for (let i = 0; i < 20; i++) {
      const a = -Math.PI * (0.12 + this.rnd() * 0.76);
      const r = R + 1.2 + (near ? this.rnd() * 2 : this.rnd() * 10);
      q = { x: D.STOVE.x + Math.cos(a) * r, z: D.STOVE.z + Math.sin(a) * r };
      if (Math.abs(q.x) < D.HALF_W && q.z > D.Z0 && dist(q, this.p) > (near ? 3 : 6)) break;
    }
    const big = !near && this.rnd() < D.BIG.rate;
    const hp = D.crabHp(this.area) * (big ? D.BIG.hp : 1);
    this.crabs.push({ id: this.nextId++, x: Math.max(-D.HALF_W, Math.min(D.HALF_W, q.x)), z: Math.max(D.Z0, q.z), yaw: this.rnd() * 6.28, hp, max: hp, big, area: this.area, hit: 0, age: 0, walk: this.rnd() * 9 });
  }

  step(dt, dir) {
    if (this.time <= 0) return;
    this.time = Math.max(0, this.time - dt);
    this._move(dt, dir);
    this._crabs(dt);
    this._raid(dt);
    this._swing(dt);
    this._helpers(dt);
    this._pick();
    this._camp(dt);
    if (this.time <= 0) this.emit('end');
  }

  _move(dt, dir) {
    const p = this.p;
    const n = Math.hypot(dir.x, dir.z);
    const v = D.SPEED * Math.min(1, n);
    const k = 1 - Math.exp(-dt * 16);
    p.vx += ((n ? dir.x / n : 0) * v - p.vx) * k;
    p.vz += ((n ? dir.z / n : 0) * v - p.vz) * k;
    p.x = Math.max(-D.HALF_W, Math.min(D.HALF_W, p.x + p.vx * dt));
    p.z = Math.max(D.Z0, Math.min(D.Z1, p.z + p.vz * dt));
    for (const s of [{ ...D.STOVE }, { x: D.SHOP.x, z: D.SHOP.z, r: D.SHOP.solid }]) this._push(p, s, s.r + 0.35);
    if (n > 0.05) p.yaw = Math.atan2(dir.x, dir.z);
  }

  /** 丸い物の外へ押し出す */
  _push(o, c, r) {
    const d = dist(o, c);
    if (d >= r) return;
    const k = r / (d || 0.01);
    o.x = c.x + (o.x - c.x) * k;
    o.z = c.z + (o.z - c.z) * k;
  }

  /** カニ：近づくと向かってくる。暖かい所には入れない */
  _crabs(dt) {
    for (const c of this.crabs) {
      c.age += dt;
      c.hit = Math.max(0, c.hit - dt * 5);
      const d = dist(c, this.p);
      const cold = dist(this.p, D.STOVE) > this.warm - 1.2;
      let v = 0.5;
      if (d < D.CRAB.see && cold) {
        c.yaw = Math.atan2(this.p.x - c.x, this.p.z - c.z);
        v = d > 1.3 ? D.CRAB.speed : 0;
      } else if ((c.walk -= dt) < 0) { c.walk = 2 + this.rnd() * 3; c.yaw = this.rnd() * 6.28; }
      c.x = Math.max(-D.HALF_W, Math.min(D.HALF_W, c.x + Math.sin(c.yaw) * v * dt));
      c.z = Math.max(D.Z0, Math.min(1, c.z + Math.cos(c.yaw) * v * dt));
      this._push(c, D.STOVE, this.warm + 0.5);
    }
    // 重ならないように離す
    for (let i = 0; i < this.crabs.length; i++) for (let j = i + 1; j < this.crabs.length; j++) {
      const a = this.crabs[i];
      const b = this.crabs[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const r = 1.05 + (a.big || b.big ? 0.6 : 0);
      if (Math.abs(dx) > r || Math.abs(dz) > r) continue;
      const d = Math.hypot(dx, dz) || 0.01;
      if (d >= r) continue;
      const k = ((r - d) / d) * 0.45;
      a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k;
    }
    while (this.crabs.length < D.CRAB.n + this.area * 3) this._crab();
  }

  /** 巨大ガニ：キャンプのストーブへまっすぐ歩いてくる */
  _raid(dt) {
    if (!this.boss && this.raids < D.RAIDS.length && D.TIME - this.time >= D.RAIDS[this.raids]) {
      this.raids++;
      const hp = (this.power / D.SWING) * D.BOSS.sec;
      this.boss = { x: this.rnd() * 6 - 3, z: Math.max(D.Z0, D.STOVE.z - this.warm - 11), hp, max: hp, yaw: 0, hit: 0 };
      this.emit('raid');
    }
    const b = this.boss;
    if (!b) return;
    b.hit = Math.max(0, b.hit - dt * 5);
    const d = dist(b, D.STOVE);
    b.yaw = Math.atan2(D.STOVE.x - b.x, D.STOVE.z - b.z);
    b.x += Math.sin(b.yaw) * D.BOSS.speed * dt;
    b.z += Math.cos(b.yaw) * D.BOSS.speed * dt;
    if (d > D.STOVE.r + D.BOSS.r) return;
    // 着いてしまった：置かれた代金の半分を持っていく
    const lost = Math.floor(this.cash / 2 + this.coins * 0.2);
    this.coins -= Math.floor(this.coins * 0.2);
    this.cash -= Math.floor(this.cash / 2);
    this.boss = null;
    this.emit('smash', { x: b.x, z: b.z, lost });
  }

  _swing(dt) {
    this.swing = Math.max(0, this.swing - dt);
    this.clock.hit -= dt;
    if (this.clock.hit > 0) return;
    const spin = (this.swings + 1) % D.SPIN.every === 0;
    const reach = this.reach * (spin ? D.SPIN.reach : 1);
    const power = this.power * (spin ? D.SPIN.power : 1);
    const near = this.crabs.filter((c) => dist(c, this.p) < reach + (c.big ? 0.5 : 0));
    const b = this.boss && dist(this.boss, this.p) < reach + D.BOSS.r ? this.boss : null;
    if (!near.length && !b) return;
    this.swings++;
    this.spin = spin;
    this.clock.hit = D.SWING;
    this.swing = D.SWING;
    this.emit('swing', { spin, reach });
    for (const c of near) this._hurt(c, power, true);
    if (b) this._hurtBoss(power);
  }

  _hurt(c, n, mine) {
    c.hp -= n;
    c.hit = 1;
    const d = dist(c, this.p) || 1;
    if (mine) { c.x += ((c.x - this.p.x) / d) * 0.35; c.z += ((c.z - this.p.z) / d) * 0.35; }
    if (c.hp > 0) return this.emit('hit', { x: c.x, z: c.z, mine });
    this.crabs.splice(this.crabs.indexOf(c), 1);
    this.stats.crabs++;
    this.emit('kill', { x: c.x, z: c.z, big: c.big, mine, area: c.area });
    this._drop(c.x, c.z, D.crabMeat(c.area) * (c.big ? D.BIG.meat : 1));
  }

  _hurtBoss(n) {
    const b = this.boss;
    b.hp -= n;
    b.hit = 1;
    if (b.hp > 0) return this.emit('hit', { x: b.x, z: b.z, boss: true, mine: true });
    this.boss = null;
    this.stats.boss++;
    for (let i = 0; i < 8; i++) this._drop(b.x + Math.cos(i * 0.785) * 1.8, b.z + Math.sin(i * 0.785) * 1.8, Math.ceil((D.BOSS.meat * D.crabMeat(this.area)) / 8));
    const coin = Math.round(this.shown[0] ? this.shown[0].cost * 0.8 : this.earned * 0.08);
    this.cash += coin;
    this.earned += coin;
    this.emit('bossdown', { x: b.x, z: b.z, coin });
  }

  _drop(x, z, n) {
    const near = this.drops.find((d) => dist(d, { x, z }) < 0.7) ?? (this.drops.length >= 60 ? this.drops[0] : null);
    if (near) near.n += n;
    else this.drops.push({ id: this.nextId++, x, z, n });
  }

  /** 落ちた肉を拾う（近くなら吸い寄せる） */
  _pick() {
    for (const d of this.drops) {
      const room = this.cap - this.bag;
      if (room <= 0) break;
      if (dist(d, this.p) > this.reach + 0.6) continue;
      const n = Math.min(room, d.n);
      d.n -= n;
      this.bag += n;
      this.emit('pick', { x: d.x, z: d.z, n });
      if (this.bag >= this.cap) this.emit('full');
    }
    this.drops = this.drops.filter((d) => d.n > 0);
  }
}
Object.defineProperties(CampSim.prototype, Object.getOwnPropertyDescriptors(campRules));
