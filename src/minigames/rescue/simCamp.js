import * as D from './data.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** 目的地へ歩く。着いたら true */
function walk(o, to, v, stop = 0.3) {
  const d = dist(o, to);
  if (d <= stop) return true;
  const k = Math.min(1, v / d);
  o.yaw = Math.atan2(to.x - o.x, to.z - o.z);
  o.x += (to.x - o.x) * k;
  o.z += (to.z - o.z) * k;
  return false;
}

/** キャンプでの進行：売り場・ペンギンの列・代金・強化の床・仲間（CampSim のメソッドになる） */
export const campRules = {
  _guest(there = false) {
    const i = this.queue.length;
    const x = D.QUEUE.x - i * D.QUEUE.gap;
    this.queue.push({ id: this.nextId++, x: there ? x : Math.min(x, -9) - 5, z: D.SHOP.z });
  },

  _camp(dt) {
    const p = this.p;
    if (this.bag > 0 && dist(p, D.SHOP) < D.SHOP.r) {
      const n = Math.min(this.bag, Math.max(1, Math.ceil(this.cap * dt * 2.4)));
      this.bag -= n;
      this.stock += n;
      this.emit('give', { n });
    }
    // 列は前へつめる。先頭のペンギンに渡すと、代金を置いて帰る
    this.queue.forEach((g, i) => { g.x = Math.min(D.QUEUE.x - i * D.QUEUE.gap, g.x + dt * 9); });
    this.clock.serve -= dt;
    const g = this.queue[0];
    if (this.stock > 0 && this.clock.serve <= 0 && D.QUEUE.x - g.x < 0.5) {
      this.clock.serve = Math.max(0.13, 0.34 - this.lv.shop * 0.03);
      const n = Math.min(this.stock, 1 + Math.ceil(this.stock * 0.2));
      this.stock -= n;
      const coin = Math.round(n * this.price);
      this.cash += coin;
      this.earned += coin;
      this.stats.served++;
      this.queue.shift();
      this._guest();
      this.emit('serve', { x: g.x, z: g.z, n, coin });
    }
    if (this.cash > 0 && dist(p, D.CASH) < D.CASH.r) {
      const n = Math.min(this.cash, Math.max(1, Math.ceil(this.cash * dt * 9)));
      this.cash -= n;
      this.coins += n;
      this.emit('cash', { n });
    }
    this._pads(dt);
  },

  /** 床に出ている強化 */
  get shown() { return this.open.filter((i) => i < D.ORDER.length).map((i) => ({ i, id: D.ORDER[i], ...D.PADS[D.ORDER[i]], cost: D.costAt(i), left: D.costAt(i) - (this.paid[i] ?? 0) })); },

  _pads(dt) {
    this.clock.pad -= dt;
    if (this.coins < 1 || this.clock.pad > 0) return;
    const u = this.shown.find((q) => dist(this.p, q) < D.PAD_R);
    if (!u) return;
    const n = Math.min(u.left, this.coins, Math.max(1, Math.ceil(u.cost * dt * 3.6)));
    this.coins -= n;
    this.paid[u.i] = (this.paid[u.i] ?? 0) + n;
    this.emit('pay', { x: u.x, z: u.z, n });
    if (n < u.left) return;
    this.lv[u.id]++;
    this.bought++;
    this.stats.ups++;
    this.clock.pad = 0.35;
    // 同じ種類の床が2枚重ならないよう、次に出すものは飛ばさず待つ
    const next = Math.max(...this.open) + 1;
    this.open = [...this.open.filter((i) => i !== u.i), next];
    const [a, b] = this.open;
    if (D.ORDER[a] && D.ORDER[a] === D.ORDER[b]) this.open = [Math.min(a, b)];
    if (this.open.length < 2 && D.ORDER[this.open[0]] !== D.ORDER[next + 1]) this.open.push(next + 1);
    if (u.id === 'hunter') this.hunters.push({ x: D.PADS.hunter.x, z: D.PADS.hunter.z, yaw: Math.PI, t: 0, hit: 0 });
    if (u.id === 'carrier') this.carriers.push({ x: D.PADS.carrier.x, z: D.PADS.carrier.z, yaw: Math.PI, n: 0 });
    this.emit('up', { id: u.id, x: u.x, z: u.z, lv: this.lv[u.id] });
  },

  /** 仲間：狩り係はカニを倒し、運び係は落ちた肉を売り場へ運ぶ */
  _helpers(dt) {
    const taken = new Set();
    for (const h of this.hunters) {
      h.hit = Math.max(0, h.hit - dt);
      const boss = this.boss;
      let to = boss;
      if (!boss) {
        let best = Infinity;
        for (const c of this.crabs) {
          if (taken.has(c)) continue;
          const d = dist(c, h) + dist(c, D.STOVE) * 0.4;
          if (d < best) { best = d; to = c; }
        }
      }
      if (!to) continue;
      taken.add(to);
      const near = walk(h, to, D.HUNTER.speed * dt, D.HUNTER.reach + (boss ? D.BOSS.r : 0));
      if (!near || (h.t -= dt) > 0) continue;
      h.t = 0.42;
      h.hit = 0.26;
      if (boss) this._hurtBoss(this.power * D.HUNTER.power);
      else this._hurt(to, this.power * D.HUNTER.power * 1.6, false);
    }
    for (const c of this.carriers) {
      const cap = D.CARRIER.cap * D.crabMeat(this.area) * (1 + this.lv.carrier * 0.3);
      const d = c.n < cap && this.drops.filter((q) => !taken.has(q)).sort((a, b) => dist(a, c) - dist(b, c))[0];
      if (d && !(c.home && c.n > 0)) {
        taken.add(d);
        if (walk(c, d, D.CARRIER.speed * dt, 0.7)) { const n = Math.min(d.n, Math.ceil(cap - c.n)); d.n -= n; c.n += n; if (c.n >= cap) c.home = true; }
      } else if (c.n > 0) {
        c.home = true;
        if (walk(c, D.SHOP, D.CARRIER.speed * dt, 1.7)) { this.stock += c.n; this.emit('bring', { x: c.x, z: c.z, n: c.n }); c.n = 0; c.home = false; }
      } else walk(c, { x: 3, z: 0.5 }, D.CARRIER.speed * dt, 0.6);
    }
    this.drops = this.drops.filter((d) => d.n > 0);
  },
};
