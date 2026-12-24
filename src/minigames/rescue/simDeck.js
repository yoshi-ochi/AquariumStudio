import * as D from './data.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** 助けた生き物の列と、甲板での進行（RescueSim のメソッドになる）。甲板に乗るだけで、降ろす・治す・受け取るが一気に進む */
export const deckRules = {
  /** 助けた生き物は、列になってついてくる */
  _train(dt) {
    let lead = this.p;
    let n = 0;
    const max = D.towOf(this.lv.rope);
    for (const a of this.animals) {
      if (a.state === 'free' && dist(a, this.p) < 5 && this.towed.length < max) { a.state = 'tow'; this.emit('tow', { n: this.towed.length }); }
      if (a.state !== 'tow') continue;
      const gap = n++ ? 1.45 : 1.7;
      const d = dist(a, lead);
      if (d > gap) {
        const k = ((d - gap) / d) * Math.min(1, dt * 22);
        a.x += (lead.x - a.x) * k;
        a.z += (lead.z - a.z) * k;
        a.yaw = Math.atan2(lead.x - a.x, lead.z - a.z);
      }
      lead = a;
    }
  },

  _deck(dt) {
    const value = D.valueOf(this.lv.bench) * D.grow.coin(this.area);
    if (this.aboard && !this.p.hop) {
      // 荷物は、量が多くても 0.4 秒ほどで降ろし切る
      if (this.bag > 0) {
        const n = Math.min(this.bag, Math.max(1, Math.ceil(this.cap * dt * 2.6)));
        this.bag -= n;
        this.mats += n;
        this.emit('give', { n });
      }
      for (const a of this.animals) {
        if (a.state !== 'tow') continue;
        const pool = D.POOLS.findIndex((_, i) => this.animals.filter((b) => b.pool === i).length < D.POOL_MAX);
        if (pool < 0) break;
        const used = this.animals.filter((b) => b.pool === pool).map((b) => b.slot);
        const slot = [0, 1, 2].find((s) => !used.includes(s));
        const from = { x: a.x, z: a.z };
        Object.assign(a, { state: 'pool', pool, slot, t: 0, from, x: D.POOLS[pool].x + Math.cos(slot * 2.1) * 0.75, z: D.POOLS[pool].z + Math.sin(slot * 2.1) * 0.75 });
        this.emit('admit', { x: a.x, z: a.z, kind: a.kind });
      }
      if (this.pile >= 1) {
        const n = Math.min(Math.floor(this.pile), Math.max(1, Math.ceil(this.pile * dt * 7)));
        this.pile -= n;
        this.coins += n;
        this.emit('coin', { n });
      }
      this._pads(dt);
    }
    // 加工台：素材1つで、コインになり、治療も1つ進む。溜まるほど速い
    if (this.mats > 0) {
      this.clock.make += dt * Math.max(24, this.mats * 3);
      const n = Math.min(this.mats, Math.floor(this.clock.make));
      this.clock.make -= n;
      this.mats -= n;
      this.pile += n * value;
      if (n) this.emit('make', { n });
      for (let i = 0; i < n; i++) this._treat();
    } else this.clock.make = 0;
    for (const a of [...this.animals]) {
      a.t += dt;
      if (a.state !== 'well' || a.t < 0.35) continue;
      const d = D.ANIMALS[a.kind];
      this.animals.splice(this.animals.indexOf(a), 1);
      const coin = Math.round(d.coin * D.grow.coin(a.area));
      this.pile += coin;
      this.stats.freed++;
      const pts = this._gain(d.pts, 2);
      this.emit('release', { x: a.x, z: a.z, kind: a.kind, pts, coin });
    }
  },

  _treat() {
    const a = this.animals.find((b) => b.state === 'pool');
    if (!a) return;
    a.kits++;
    if (a.kits < D.ANIMALS[a.kind].kits * D.grow.mats(a.area)) return;
    a.state = 'well';
    a.t = 0;
  },

  /** 強化の床：乗るとコインが一気に吸い込まれる（歩きながらでも払える） */
  _pads(dt) {
    this.clock.pad = Math.max(0, this.clock.pad - dt);
    if (this.coins < 1 || this.clock.pad > 0) return;
    const u = D.UPGRADES.find((q) => dist(this.p, q) < D.PAD_R);
    const cost = u && this.costOf(u);
    if (!cost) return;
    const left = cost - (this.paid[u.id] ?? 0);
    const n = Math.min(left, this.coins, Math.max(1, Math.ceil(cost * dt * 4.5)));
    this.coins -= n;
    this.paid[u.id] = (this.paid[u.id] ?? 0) + n;
    this.emit('pay', { x: u.x, z: u.z, n });
    if (n < left) return;
    this.paid[u.id] = 0;
    this.lv[u.id]++;
    this.clock.pad = 0.12;
    this.emit('up', { id: u.id, x: u.x, z: u.z, lv: this.lv[u.id] });
  },
};
