import * as D from './data.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** 基地での進行：加工台・プール・受付・強化の床・スタッフ（RescueSim のメソッドになる） */
export const baseRules = {
  _take(type) {
    const i = this.stack.lastIndexOf(type);
    if (i < 0) return false;
    this.stack.splice(i, 1);
    return true;
  },

  _stations(dt) {
    const p = this.p;
    const b = this.bench;
    // 加工台：素材 → 治療キット
    if (b.mats > 0 && b.kits < D.SHELF_MAX) {
      b.t += dt;
      const sec = D.KIT_SEC[this.lv.bench];
      while (b.t >= sec && b.mats > 0 && b.kits < D.SHELF_MAX) { b.t -= sec; b.mats--; b.kits++; this.emit('kit'); }
    } else b.t = 0;
    this.clock.move += dt;
    if (this.clock.move < 0.05) return;
    this.clock.move = 0;
    if (dist(p, D.BENCH) < D.BENCH.r) {
      if (this._take('mat')) { b.mats++; this.emit('give', { x: D.BENCH.x, z: D.BENCH.z, item: 'mat' }); }
      else if (b.kits > 0 && !this.full) { b.kits--; this.stack.push('kit'); this.emit('pick', { x: D.BENCH.x + 1.2, z: D.BENCH.z, item: 'kit' }); }
    }
    for (let i = 0; i < this.poolCount; i++) {
      const q = this.pools[i];
      if (dist(p, q) > D.POOL_R) continue;
      if (!q.animal && this.towed) {
        const a = this.towed;
        Object.assign(a, { state: 'pool', pool: i, x: q.x, z: q.z });
        q.animal = a;
        this.emit('admit', { x: q.x, z: q.z, kind: a.kind });
      } else if (q.animal?.state === 'pool' && this._take('kit')) this._treat(i, p);
    }
    if (dist(p, D.TILL) < D.TILL.r && this.till > 0) {
      const n = Math.min(this.till, Math.max(3, Math.ceil(this.till * 0.12)));
      this.till -= n;
      this.coins += n;
      this.emit('coin', { n, x: D.TILL.x, z: D.TILL.z });
    }
  },

  _treat(i, from) {
    const a = this.pools[i].animal;
    a.kits++;
    this.emit('treat', { x: a.x, z: a.z, fx: from.x, fz: from.z });
    if (a.kits < D.ANIMALS[a.kind].kits) return;
    a.state = 'well';
    a.t = 0;
  },

  /** 強化の床：立っている間、コインが吸い込まれる */
  _pads(dt) {
    const p = this.p;
    for (const u of this.pads) {
      const cost = this.costOf(u);
      if (cost == null || this.coins <= 0 || dist(p, u) > D.PAD_R) continue;
      if (Math.hypot(p.vx, p.vz) > 4) continue; // 通り過ぎただけでは払わない
      const left = cost - (this.paid[u.id] ?? 0);
      const n = Math.min(left, this.coins, Math.max(1, Math.ceil(cost * dt * 1.6)));
      this.coins -= n;
      this.paid[u.id] = (this.paid[u.id] ?? 0) + n;
      this.emit('pay', { x: u.x, z: u.z, n });
      if (n < left) continue;
      this.paid[u.id] = 0;
      this.lv[u.id]++;
      this.emit('up', { id: u.id, x: u.x, z: u.z, lv: this.lv[u.id] });
      if (u.id === 'gate') this._fill(1);
      return;
    }
  },

  _staff(dt) {
    const lv = this.lv.staff;
    if (lv >= 1 && this.till > 0) {
      const n = Math.min(this.till, Math.ceil(D.STAFF_TILL * dt));
      this.till -= n;
      this.coins += n;
      this.emit('coin', { n, auto: true });
    }
    if (lv >= 2 && (this.clock.kit += dt) >= D.STAFF_KIT_SEC) {
      this.clock.kit = 0;
      const i = this.pools.findIndex((q) => q.animal?.state === 'pool');
      if (i >= 0 && this.bench.kits > 0) { this.bench.kits--; this._treat(i, D.BENCH); }
    }
    if (lv >= 3 && (this.clock.mat += dt) >= D.STAFF_MAT_SEC) {
      this.clock.mat = 0;
      this.bench.mats++;
    }
  },
};
