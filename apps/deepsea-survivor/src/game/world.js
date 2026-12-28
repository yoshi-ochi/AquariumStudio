import { Rng } from '../core/rng.js';
import { Grid } from '../core/grid.js';
import { HEROES } from '../data/heroes.js';
import { needXp } from '../data/powers.js';
import { GOAL } from '../data/foes.js';
import { CEILING, depthOf, yOf, limitOf, crush, deepness, zoneAt, START, DEPTH_POINT } from '../data/depth.js';
import { spawnTick } from './spawner.js';
import { fireAll } from './arms.js';
import { moveShots } from './shots.js';
import { moveFoes } from './foes.js';
import { moveGems, levelUp, takePower } from './growth.js';

/** 途中から再開するために保存する値（すべて、そのまま JSON にできる形で持つ） */
const KEEP = ['hero', 'perm', 'T', 'x', 'y', 'dx', 'dy', 'face', 'inv', 'hp', 'hpMax', 'lv', 'xp', 'arms', 'gifts', 'cd', 'foes', 'shots', 'gems', 'inks', 'waves', 'nextSpawn', 'bossN', 'kills', 'coin', 'score', 'nid', 'offers', 'deepest', 'zone', 'ache'];

/**
 * 1回の潜水。画面も音も知らない。起きたことは on(種類, 値, 値) で外へ知らせる。
 * 種類：zone press hurt kill boss bossDown hit fire gem level take end
 * 進め方：step(dt, stick)。stick は { x, y, k }（向きの単位ベクトルと、強さ 0〜1）か null（指を離している）
 */
export class World {
  constructor({ hero = 'mendako', perm = {}, seed, viewH = 760, on = () => {} } = {}) {
    const h = HEROES[hero];
    Object.assign(this, { on, viewH, hero, rng: new Rng(seed), grid: new Grid(), bolts: [], ended: null, moving: false });
    this.perm = { hp: 0, pow: 0, luck: 0, ...perm };
    Object.assign(this, { T: 0, x: 0, y: 0, dx: 1, dy: 0, face: 1, inv: 0 });
    this.hpMax = h.hp + this.perm.hp * 8; this.hp = this.hpMax;
    Object.assign(this, { lv: 1, xp: 0, arms: { [h.first]: 1 }, gifts: {}, cd: {}, offers: null });
    Object.assign(this, { foes: [], shots: [], gems: [], inks: [], waves: [] });
    Object.assign(this, { nextSpawn: 0, bossN: 0, kills: 0, coin: 0, score: 0, nid: 1 });
    Object.assign(this, { deepest: this.depth, zone: zoneAt(this.depth), ache: 0 });
  }

  // ---- 値の計算
  gift(k) { return this.gifts[k] ?? 0; }
  power(v) { return v * (1 + 0.15 * this.gift('might') + 0.05 * this.perm.pow); }
  get rate() { return 1 - 0.09 * this.gift('haste'); }
  get speed() { return HEROES[this.hero].sp * (1 + 0.1 * this.gift('speed')); }
  get need() { return needXp(this.lv); }
  get depth() { return depthOf(this.y); }
  get limit() { return limitOf(this.lv); }
  get deep() { return deepness(this.depth); }
  get left() { return Math.max(0, GOAL - this.T); }

  step(dt, stick) {
    if (this.ended || this.offers) return;
    this.T += dt; this.inv -= dt;
    this.swim(dt, stick);
    this.press(dt);
    if (this.ended) return;
    spawnTick(this, dt);
    this.grid.rebuild(this.foes);
    fireAll(this, dt);
    moveShots(this, dt);
    if (this.ended) return;
    moveFoes(this, dt);
    if (this.ended) return;
    moveGems(this, dt);
    if (this.xp >= this.need) levelUp(this);
  }
  swim(dt, stick) {
    this.moving = !!stick && stick.k > 0;
    if (!this.moving) return;
    this.dx = stick.x; this.dy = stick.y;
    const v = this.speed * Math.min(1, stick.k);
    this.x += this.dx * v * dt; this.y = Math.max(yOf(CEILING), this.y + this.dy * v * dt);
    if (Math.abs(this.dx) > 0.2) this.face = Math.sign(this.dx);
  }
  /** 深さの記録と、水圧。耐圧をこえているあいだ、体力がけずられる */
  press(dt) {
    const m = this.depth, z = zoneAt(m), over = m - this.limit;
    if (m > this.deepest) { this.deepest = m; if (z > this.zone) { this.zone = z; this.on('zone', z); } }
    if (over <= 0) { this.ache = 0; return; }
    this.hp -= crush(over) * dt; this.ache -= dt;
    if (this.ache <= 0) { this.ache = 0.9; this.on('press', over); }
    if (this.hp <= 0) { this.hp = 0; this.finish(false); }
  }
  /** 3択から選ぶ */
  choose(i) { takePower(this, i); }

  finish(won) {
    if (this.ended) return;
    const base = this.deepest * 0.02 + this.coin + this.kills * 0.12 + this.T * 0.25 + (won ? 150 : 0);
    this.score += Math.round((this.deepest - START) * DEPTH_POINT);
    this.ended = { won, sec: this.T, kills: this.kills, score: this.score, lv: this.lv, deepest: this.deepest, coins: Math.round(base * (1 + 0.1 * this.perm.luck)) };
    this.on('end', this.ended);
  }

  // ---- 保存と再開
  snapshot() { const s = { v: 1, rng: this.rng.state }; for (const k of KEEP) s[k] = this[k]; return structuredClone(s); }
  static restore(s, { viewH, on } = {}) {
    if (s?.v !== 1 || !HEROES[s.hero]) return null;
    const w = new World({ hero: s.hero, perm: s.perm, viewH, on }), d = structuredClone(s);
    for (const k of KEEP) w[k] = d[k];
    w.rng.state = d.rng;
    return w;
  }
}
