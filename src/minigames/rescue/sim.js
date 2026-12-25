import * as D from './data.js';

/**
 * レスキュー号の進行（描画なし。Node でも動く）。
 * 船は z=0 にいて、物が奥（z が負）から手前へ流れてくる。起きたことは events に積む。
 * things: { id, type, x, z, need?, gain, loss, mul? }
 *   bit 小さなゴミ／foe オニヒトデの群れ（need 以上のパワーなら勝てる）／pet 絡まった生き物／gate 左右の門／boss 巨大漁網
 */
export class RescueSim {
  constructor(seed = 1) {
    this.seed = (seed % 2147483646) + 1;
    this.time = D.TIME;
    this.power = D.START;
    this.level = 0;
    this.area = 0;
    this.x = 0;
    this.want = 0; // 指が示す位置
    this.vx = 0;
    this.travel = 0;
    this.dash = 0;
    this.combo = 0;
    this.keep = 0;
    this.fight = null; // { boss, t, win, from }
    this.things = [];
    this.pets = []; // 助けた生き物の種（後ろをついてくる）
    this.events = [];
    this.stats = { freed: 0, foes: 0, trash: 0, boss: 0 };
    this.nextId = 1;
    this.rows = 0;
    this.gap = 0.9;
    this.laid = 0; // 漁網を置き終えた海の数
    this._opening();
  }

  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  pick(list) { return list[Math.floor(this.rnd() * list.length)]; }
  get speed() { return this.fight ? 0 : D.speedOf(this.area) + (this.dash > 0 ? D.DASH.speed : 0); }
  /** 当たると増えるか */
  good(o) { return o.need ? this.power >= o.need : !o.loss; }
  /** 船の当たりの幅（大きくなるほど広い） */
  get reach() { return 1 + this.level * 0.05; }

  _add(o) { this.things.push({ id: this.nextId++, ...o }); }

  /** はじめの数秒：青に当たる → 赤をよける → 門を選ぶ、を1つずつ見せる */
  _opening() {
    for (let i = 0; i < 6; i++) this._add({ type: 'bit', x: 0, z: -14 - i * 2.2, gain: 1, loss: 0 });
    this._add({ type: 'foe', x: 0, z: -36, need: 1, gain: 5, loss: 0 });
    this._add({ type: 'foe', x: 0, z: -56, need: 200, gain: 30, loss: 5 });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) this._add({ type: 'bit', x: s * 3.4, z: -53 - i * 2.2, gain: 1, loss: 0 });
    this._add({ type: 'gate', x: -2.7, z: -D.FAR, gain: 10, loss: 0 });
    this._add({ type: 'gate', x: 2.7, z: -D.FAR, gain: 0, loss: 10 });
  }

  /** @param {{dx?:number, key?:number}} input dx 指を動かした幅、key キーの向き */
  step(dt, input) {
    if (this.time <= 0) return;
    this.time = Math.max(0, this.time - dt);
    this.want = Math.max(-D.EDGE, Math.min(D.EDGE, this.want + (input.dx ?? 0) + (input.key ?? 0) * 13 * dt));
    const x0 = this.x;
    this.x += (this.want - this.x) * (1 - Math.exp(-dt * 20));
    this.vx = (this.x - x0) / dt;
    this.dash = Math.max(0, this.dash - dt);
    if ((this.keep -= dt) <= 0) this.combo = 0;
    if (this.fight) this._fight(dt);
    else this._flow(dt);
    if (this.time <= 0) this.events.push({ type: 'end' });
  }

  _flow(dt) {
    const dz = this.speed * dt;
    this.travel += dz;
    for (const o of this.things) {
      const z0 = o.z;
      o.z += dz;
      if (o.gone) continue;
      if (o.type === 'boss') {
        if (o.z >= -5) { o.z = -5; this.fight = { boss: o, t: 0, win: this.power >= o.need, from: o.need }; this.events.push({ type: 'fight' }); return; }
      } else if (o.type === 'gate') {
        if (z0 < 0 && o.z >= 0) {
          const mine = this.x < 0 === o.x < 0;
          if (mine) this._hit(o);
          else o.gone = true;
        }
      } else {
        const wide = o.type === 'bit' ? 1.1 : 1.3;
        if (Math.abs(o.z) < 1.1 && Math.abs(o.x - this.x) < wide * this.reach) this._hit(o);
      }
    }
    this.things = this.things.filter((o) => !o.gone && o.z < 12);
    this._spawn(dt);
  }

  _hit(o) {
    o.gone = true;
    const good = this.good(o);
    const was = this.power;
    this.power = good ? (o.mul ? was * o.mul : was + o.gain) : Math.max(1, was - o.loss);
    if (good) { this.combo++; this.keep = 1.4; } else this.combo = 0;
    if (good && o.type === 'bit') this.stats.trash++;
    if (good && o.type === 'foe') this.stats.foes++;
    if (o.type === 'pet') { this.stats.freed++; this.pets.push(o.kind); }
    if (good && (o.type === 'pet' || o.type === 'gate')) this.dash = D.DASH.sec;
    this.events.push({ type: 'hit', kind: o.type, id: o.id, good, x: o.x, z: o.z, mul: o.mul, diff: this.power - was, animal: o.kind });
    this._level();
  }

  _level() {
    while (D.LEVELS[this.level + 1] <= this.power) this.events.push({ type: 'level', level: ++this.level });
  }

  /** 巨大漁網：数字を削り合う。足りないと3割減るが、道は必ず開く */
  _fight(dt) {
    const f = this.fight;
    f.t += dt;
    f.boss.left = Math.ceil(f.from * Math.max(0, 1 - f.t / 1.1));
    if (f.t < 1.1) return;
    const was = this.power;
    this.power = f.win ? was + D.nice(f.from * 0.2) : Math.max(1, Math.floor(was * 0.7));
    f.boss.gone = true;
    this.things = this.things.filter((o) => o !== f.boss);
    this.fight = null;
    this.stats.boss += f.win ? 1 : 0;
    this.dash = D.DASH.sec * 1.6;
    this.area = Math.min(D.AREAS.length - 1, this.area + 1);
    this.events.push({ type: 'boss', good: f.win, x: 0, z: -5, diff: this.power - was });
    if (this.time > 6) this.events.push({ type: 'sail', area: this.area });
    this._level();
  }

  _spawn(dt) {
    const lead = D.FAR / D.speedOf(this.area);
    const end = D.TIME - (this.laid + 1) * D.SEA_SEC + 1.6; // 残り時間がここまで減ったら、漁網に着いているようにする
    if (this.laid < D.AREAS.length && this.time <= end + lead) {
      this._add({ type: 'boss', x: 0, z: -D.FAR - 4, need: D.nice(this.power * (this.laid ? 1 + this.rnd() * 0.15 : 0.7)) });
      this.laid++;
      this.gap = 0.9; // 漁網の向こうにも続けて置き、突破したらすぐ次が来るようにする
      return;
    }
    if (this.time <= end + lead + 0.8 && this.laid < D.AREAS.length) return;
    if ((this.gap -= dt * (this.speed / D.speedOf(this.area))) > 0) return;
    this.gap = D.gapOf(this.area);
    this._row(this.rows++);
  }

  /** 1列ぶんを奥に置く。どの列にも、必ず青い道がある */
  _row(n) {
    const P = this.power;
    const z = -D.FAR;
    const some = (a, b) => D.nice(P * (a + this.rnd() * (b - a)));
    const kind = ['bits', 'foes', 'pet', 'foes', 'gate', 'bits', 'foes', 'bits', 'foes', 'gate'][n % 10];
    if (kind === 'gate') {
      const best = n % 30 === 9 ? { mul: 2, gain: 1, loss: 0 } : { gain: some(0.2, 0.3), loss: 0 };
      const other = this.rnd() < 0.7 ? { gain: 0, loss: some(0.15, 0.25) } : { gain: some(0.04, 0.08), loss: 0 };
      const side = this.rnd() < 0.5 ? -1 : 1;
      this._add({ type: 'gate', x: side * 2.7, z, ...best });
      this._add({ type: 'gate', x: -side * 2.7, z, ...other });
    } else if (kind === 'pet') {
      const lane = this.pick(D.LANES);
      this._add({ type: 'pet', kind: this.pick(D.AREAS[this.area].kinds), x: lane, z, gain: some(0.1, 0.15), loss: 0 });
      if (this.area > 0) this._foe(this.pick(D.LANES.filter((x) => x !== lane)), z, some(1.5, 2.2));
    } else if (kind === 'foes') {
      const safe = this.pick(D.LANES);
      this._foe(safe, z, some(0.4, 0.7));
      for (const x of D.LANES) if (x !== safe && this.rnd() < 0.45 + this.area * 0.06) this._foe(x, z, some(1.12, 2));
    } else {
      // ゴミの筋：左右に曲がる線をなぞると、続けて取れる
      const from = this.pick(D.LANES);
      const to = this.pick(D.LANES);
      const count = 7;
      for (let i = 0; i < count; i++) {
        const k = i / (count - 1);
        this._add({ type: 'bit', x: from + (to - from) * k * k * (3 - 2 * k), z: z - i * 1.9, gain: Math.max(1, Math.round(P * 0.005)), loss: 0 });
      }
    }
  }

  _foe(x, z, need) { this._add({ type: 'foe', x, z, need, gain: D.nice(need * 0.1), loss: D.nice(need * 0.08) }); }
}
