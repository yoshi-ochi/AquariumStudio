import * as D from './data.js';
import { deckRules } from './simDeck.js';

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
const HIT = 0.1; // 切る間隔

/**
 * レスキュー号の進行（描画を持たない。Node でも動く：tools/minigame-bake/rescuePlay.mjs で3分を通しで確かめる）。
 * step(dt, { x, z }) を呼ぶ。起きたことは events に積むので、描く側が読んで空にする。
 * 船は動かさない。次の海へ進むときは、海の物のほうを手前へ流す（cruise）。
 */
export class RescueSim {
  constructor(seed = 1) {
    this.rand = rng(seed);
    this.time = D.TIME;
    this.score = 0;
    this.coins = 0;
    this.pile = 0; // 甲板に積まれたコイン
    this.lv = Object.fromEntries(D.UPGRADES.map((u) => [u.id, 0]));
    this.paid = {};
    this.area = 0;
    this.go = 0; // 次の海へ進むゲージ
    this.cruise = 0;
    this.travel = 0; // 船が進んだ長さ（海底を流すのに使う）
    this.combo = 0;
    this.keep = 0;
    this.rush = 0;
    this.p = { x: 0, z: 1.2, vx: 0, vz: 0, yaw: Math.PI, hop: null };
    this.bag = 0;
    this.mats = 0; // 加工台で順番を待つ素材
    this.stats = { freed: 0, stars: 0, trash: 0, boss: 0, areas: 1, combo: 0 };
    this.targets = [];
    this.drops = [];
    this.animals = [];
    this.crew = [];
    this.boss = null;
    this.clock = { hit: 0, crew: 0, make: 0, pad: 0 };
    this.events = [];
    this.nextId = 1;
    this._fill(0);
  }

  get cap() { return D.capOf(this.lv.bag); }
  get full() { return this.bag >= this.cap; }
  get reach() { return D.reachOf(this.lv.cutter) * (this.rush > 0 ? D.RUSH.reach : 1); }
  get power() { return D.powerOf(this.lv.cutter) * (this.rush > 0 ? D.RUSH.power : 1); }
  get speed() { return D.speedOf(this.lv.fins) * (this.rush > 0 ? D.RUSH.speed : 1); }
  get aboard() { return this.p.z > D.deckZ(this.p.x); }
  get towed() { return this.animals.filter((a) => a.state === 'tow'); }
  get need() { return D.needOf(this.area); }
  costOf(u) { return this.lv[u.id] >= u.max ? null : Math.round(u.cost * D.PAD_UP ** this.lv[u.id]); }

  emit(type, data = {}) { this.events.push({ type, ...data }); }

  /** 空いている所。群れ（cx, cz）を渡すと、その近くに寄せる */
  _spot(gap, near = null, away = 5) {
    for (let i = 0; i < 18; i++) {
      const q = near && i < 10
        ? { x: near.x + (this.rand() - 0.5) * 6, z: near.z + (this.rand() - 0.5) * 5 }
        : { x: (this.rand() * 2 - 1) * (D.HALF_W - 0.8), z: -4.2 - this.rand() * (-D.SEA_Z - 5) };
      if (Math.abs(q.x) > D.HALF_W - 0.6 || q.z > -3.8 || q.z < D.SEA_Z + 0.6) continue;
      if (dist(q, this.p) < away || (this.boss && dist(q, this.boss) < this.boss.r + 1)) continue;
      if (this.targets.some((o) => o.hp > 0 && !o.old && Math.abs(o.x - q.x) < gap && dist(o, q) < gap)) continue;
      return q;
    }
    return { x: (this.rand() * 2 - 1) * (D.HALF_W - 1), z: -5 - this.rand() * 18 };
  }

  _animal() {
    const { kinds } = D.areaOf(this.area);
    const kind = kinds[Math.floor(this.rand() * kinds.length)];
    const net = D.ANIMALS[kind].net * D.grow.hp(this.area);
    this.animals.push({ id: this.nextId++, kind, area: this.area, ...this._spot(1.4), yaw: this.rand() * 6.28, net, max: net, kits: 0, state: 'net', pool: -1, slot: 0, t: 0 });
  }

  /** 海域に、群れになったオニヒトデとゴミ・絡まった生き物・ボスを置く */
  _fill(shift) {
    const a = this.area;
    this.boss = D.areaOf(a).boss ? { ...D.BOSS, hp: D.BOSS.hp * D.grow.hp(a), max: D.BOSS.hp * D.grow.hp(a) } : null;
    const herds = Array.from({ length: 6 }, (_, i) => ({ x: ((i % 3) - 1) * 6.4 + (this.rand() - 0.5) * 2, z: i < 3 ? -8 : -18 + (this.rand() - 0.5) * 3 }));
    const from = this.targets.length;
    for (const [kind, n] of Object.entries(D.SPAWN)) for (let i = 0; i < n; i++) {
      const hp = D.TARGETS[kind].hp * D.grow.hp(a);
      this.targets.push({ id: this.nextId++, kind, ...this._spot(kind === 'big' ? 2 : 1.15, herds[i % 6]), hp, max: hp, yaw: this.rand() * 6.28, wait: 0 });
    }
    const first = this.animals.length;
    for (let i = 0; i < D.CASES; i++) this._animal();
    for (const o of [...this.targets.slice(from), ...this.animals.slice(first)]) o.z -= shift;
    if (this.boss) this.boss.z -= shift;
  }

  step(dt, dir) {
    if (this.time <= 0) return;
    this.time = Math.max(0, this.time - dt);
    this.rush = Math.max(0, this.rush - dt);
    this._move(dt, dir);
    if (this.cruise > 0) this._cruise(dt);
    else {
      this._cut(dt);
      this._crew(dt);
      this._respawn(dt);
    }
    this._train(dt);
    this._deck(dt);
    if (this.time <= 0) this.emit('end');
  }

  _move(dt, dir) {
    const p = this.p;
    if (p.hop) {
      // 船が進み出すとき：甲板へ跳び乗る
      p.hop.t = Math.min(1, p.hop.t + dt / 0.38);
      p.x = p.hop.x0 + (p.hop.x1 - p.hop.x0) * p.hop.t;
      p.z = p.hop.z0 + (p.hop.z1 - p.hop.z0) * p.hop.t;
      if (p.hop.t >= 1) p.hop = null;
      return;
    }
    const n = Math.hypot(dir.x, dir.z);
    const v = this.speed * Math.min(1, n);
    const k = 1 - Math.exp(-dt * (n > 0.05 ? 16 : 11));
    p.vx += ((n ? dir.x / n : 0) * v - p.vx) * k;
    p.vz += ((n ? dir.z / n : 0) * v - p.vz) * k;
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    if (p.z > 1) {
      if (Math.abs(p.x) > D.DECK.x) p.x = Math.sign(p.x) * Math.max(D.DECK.x, Math.abs(p.x) - 24 * dt); // 船の角では、甲板へ滑り込ませる
    }
    p.x = Math.max(-D.HALF_W, Math.min(D.HALF_W, p.x));
    p.z = Math.min(D.DECK.z1, Math.max(this.cruise > 0 ? D.deckZ(p.x) + 0.3 : D.SEA_Z, p.z));
    if (n > 0.05) p.yaw = Math.atan2(dir.x, dir.z);
  }

  /** 近くのものを自動で切る（届く範囲の全部に同時に当たる。止まらずに通り抜けられる） */
  _cut(dt) {
    if (!this.aboard && this.keep > 0 && (this.keep -= dt) <= 0 && this.rush <= 0) this.combo = 0;
    if ((this.clock.hit += dt) < HIT) return;
    this.clock.hit -= HIT;
    this.cutting = !this.aboard && this._slash(this.p, this.reach, this.power * HIT, true);
  }

  /** at のまわりに dmg を与える。mine：自分が切った（連続の数と、背中の荷物になる） */
  _slash(at, reach, dmg, mine) {
    let hit = false;
    const a = this.area;
    for (const o of this.targets) {
      const d = D.TARGETS[o.kind];
      if (o.hp <= 0 || o.old || dist(o, at) > reach + d.r) continue;
      o.hp -= dmg;
      hit = true;
      if (o.hp > 0) { this.emit('hit', { x: o.x, z: o.z }); continue; }
      o.hp = 0;
      o.wait = D.RESPAWN * (0.7 + this.rand() * 0.6);
      this.stats[o.kind === 'trash' ? 'trash' : 'stars']++;
      const pts = this._gain(d.pts, d.go);
      this.emit('cut', { x: o.x, z: o.z, kind: o.kind, pts, mine });
      this._loot(o, Math.round(d.mats * D.grow.mats(a)), mine);
      if (mine) this._combo();
    }
    for (const an of this.animals) {
      if (an.state !== 'net' || dist(an, at) > reach + 1) continue;
      an.net -= dmg;
      hit = true;
      this.emit('hit', { x: an.x, z: an.z });
      if (an.net > 0) continue;
      an.state = 'free';
      this._gain(20, D.ANIMAL_GO);
      this.emit('freed', { x: an.x, z: an.z, kind: an.kind });
      if (mine) this._combo();
    }
    const b = this.boss;
    if (b && dist(b, at) < reach + b.r) {
      b.hp -= dmg;
      hit = true;
      this.emit('hit', { x: b.x, z: b.z, boss: true });
      if (b.hp <= 0) this._bossDown(b);
    }
    return hit;
  }

  _gain(pts, go) {
    const n = Math.round(pts * D.grow.pts(this.area) * (this.rush > 0 ? D.RUSH.pts : 1));
    this.score += n;
    if (!this.boss) {
      this.go += go;
      if (this.go >= this.need && this.cruise <= 0) this._sail();
    }
    return n;
  }

  _combo() {
    this.combo++;
    this.keep = D.COMBO_KEEP;
    this.stats.combo = Math.max(this.stats.combo, this.combo);
    if (this.rush > 0 || this.combo % D.RUSH.need) return;
    this.rush = D.RUSH.sec;
    this.emit('rush', { x: this.p.x, z: this.p.z });
  }

  _loot(at, n, mine) {
    if (!mine) { this.mats += n; this.emit('send', { x: at.x, z: at.z, n }); return; }
    const take = Math.min(n, this.cap - this.bag);
    this.bag += take;
    if (take) this.emit('pick', { x: at.x, z: at.z, n: take });
    if (n > take) this.drops.push({ id: this.nextId++, x: at.x, z: at.z, n: n - take, t: 0 });
    if (this.drops.length > 40) this.drops.shift();
  }

  _bossDown(b) {
    this.stats.boss++;
    this.pile += Math.round(D.BOSS.coin * D.grow.coin(this.area));
    const pts = this._gain(b.pts, 0);
    this.boss = null;
    this.emit('boss', { x: b.x, z: b.z, pts });
    this._loot(b, D.BOSS.mats, true);
    this._sail();
  }

  /** 次の海へ：残りの海の物は後ろへ流れ、新しい海が奥から来る */
  _sail() {
    const p = this.p;
    this.area++;
    this.go = 0;
    this.stats.areas = this.area + 1;
    this.cruise = D.CRUISE;
    for (const o of this.targets) o.old = true;
    for (const a of this.animals) if (a.state === 'net') a.old = true; else if (a.state === 'free') a.state = 'tow';
    this.drops = [];
    this._fill(D.CRUISE_LEN);
    if (!this.aboard) {
      const x1 = Math.max(-6, Math.min(6, p.x * 0.7));
      p.hop = { t: 0, x0: p.x, z0: p.z, x1, z1: D.deckZ(x1) + 1.2 };
      p.vx = p.vz = 0;
      p.yaw = Math.PI;
    }
    this.emit('sail', { area: this.area });
  }

  _cruise(dt) {
    // ぐっと加速して、着く前にゆるめる
    const ease = (k) => k * k * (3 - 2 * k);
    const k0 = ease(1 - this.cruise / D.CRUISE);
    this.cruise = Math.max(0, this.cruise - dt);
    const dz = (ease(1 - this.cruise / D.CRUISE) - k0) * D.CRUISE_LEN;
    this.travel += dz;
    for (const o of this.targets) o.z += dz;
    for (const a of this.animals) if (a.state === 'net') a.z += dz;
    if (this.boss) this.boss.z += dz;
    if (this.cruise > 0) return;
    this.targets = this.targets.filter((o) => !o.old);
    this.animals = this.animals.filter((a) => !a.old);
    this.keep = D.COMBO_KEEP;
    this.emit('arrive', { area: this.area });
  }

  _respawn(dt) {
    for (const o of this.targets) {
      if (o.hp > 0 || (o.wait -= dt) > 0) continue;
      Object.assign(o, this._spot(1.1, null, 6), { hp: o.max });
      this.emit('grow', { x: o.x, z: o.z });
    }
    if (this.animals.filter((a) => a.state === 'net').length < D.CASES - 1) this._animal();
    const p = this.p;
    this.drops = this.drops.filter((d) => {
      d.t += dt;
      if (d.t < 0.3 || this.full || dist(d, p) > 4.5) return d.t < 12;
      const take = Math.min(d.n, this.cap - this.bag);
      this.bag += take;
      this.emit('pick', { x: d.x, z: d.z, n: take });
      return (d.n -= take) > 0;
    });
  }

  /** 仲間の潜水士 */
  _crew(dt) {
    while (this.crew.length < this.lv.crew) this.crew.push({ id: this.crew.length, x: this.crew.length * 1.4 - 3, z: -1, yaw: Math.PI, goal: null });
    const hit = (this.clock.crew += dt) >= HIT;
    if (hit) this.clock.crew -= HIT;
    for (const c of this.crew) {
      if (!c.goal || c.goal.hp <= 0 || c.goal.old) {
        // 持ち場：左右に分かれて、自分に近いものから
        const home = ((c.id % 3) - 1) * 6.5;
        c.goal = null;
        let best = 1e9;
        for (const o of this.targets) {
          if (o.hp <= 0 || o.old || o.kind === 'big') continue;
          const s = dist(o, c) + Math.abs(o.x - home) * 0.7;
          if (s < best) { best = s; c.goal = o; }
        }
      }
      if (!c.goal) continue;
      const d = dist(c.goal, c);
      if (d > 1.2) {
        const v = Math.min(d, D.CREW.speed * dt) / d;
        c.x += (c.goal.x - c.x) * v;
        c.z += (c.goal.z - c.z) * v;
        c.yaw = Math.atan2(c.goal.x - c.x, c.goal.z - c.z);
      }
      if (hit) this._slash(c, D.CREW.reach, D.powerOf(this.lv.cutter) * D.CREW.power * HIT, false);
      if (this.cruise > 0) return;
    }
  }
}
Object.assign(RescueSim.prototype, deckRules);
