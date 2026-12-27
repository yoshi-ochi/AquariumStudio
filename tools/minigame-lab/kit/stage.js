import { Fx } from './fx.js';
import { txt, rr, clamp } from './draw.js';

/** 乱数（種つき。テストで同じ展開を再現する） */
export function rngOf(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * 1ゲームの舞台。画面・音・保存は env から受け取るので、Node だけでも動く（dev/sim.mjs）。
 * 座標は横 390 固定、縦は画面の比に合わせて 620〜844。上の 54px は得点と時間の帯。
 * ゲーム（def）：{ id, name, time?, stars?, unit?, create(g) → { update(dt), draw(c), down(p), move(p), up(p), bot(skill, dt) } }
 */
export class Stage {
  constructor(def, env) {
    Object.assign(this, { def, env, W: 390, H: Math.round(env.H ?? 760), sfx: env.sfx, store: env.store });
    this.rnd = rngOf(env.seed ?? (Math.random() * 1e9) | 0);
    this.t = 0; this.score = 0; this.shown = 0; this.over = false; this.info = {};
    this.timeLeft = def.time ?? Infinity; this.timeMax = def.time ?? 0;
    this.btns = []; this.next = []; this.ptr = null; this.touched = false;
    this.frozen = 0; this.slowT = 0; this.slowK = 1; this.hudOn = !def.noHud; this.timers = [];
    this.fx = new Fx(this);
    this.s = def.create(this);
  }

  // ---- 乱数の小道具
  rand(a = 1, b) { return b === undefined ? this.rnd() * a : a + this.rnd() * (b - a); }
  int(a, b) { return Math.floor(this.rand(a, b + 1)); }
  pick(list) { return list[Math.floor(this.rnd() * list.length)]; }
  shuffle(list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ---- 進行
  add(n, x, y, opt = {}) {
    if (this.over) return;
    this.score = Math.max(0, this.score + n);
    if (x !== undefined) this.fx.pop(`${n > 0 ? '+' : ''}${n}`, x, y, { color: n > 0 ? '#fff' : '#ff8d7a', ...opt });
  }
  /** 時間の追加。長く続くほど減り、もとの時間の1.7倍でゼロになる（上手い人でも必ず終わる） */
  bonusTime(s, x, y) { const n = Math.round(s * clamp(1.7 - this.t / this.timeMax, 0, 1) * 10) / 10; if (n < 0.2) return; this.timeLeft += n; if (x !== undefined) this.fx.pop(`+${n}秒`, x, y, { color: '#ffe27a', size: 22 }); }
  after(sec, fn) { this.timers.push({ at: this.t + sec, fn }); }
  freeze(sec) { this.frozen = Math.max(this.frozen, sec); }
  slow(sec, k = 0.35) { this.slowT = sec; this.slowK = k; }
  /** 1回の終わり。delay の間は演出だけ続ける */
  finish(info = {}, delay = 1.1) {
    if (this.over) return;
    this.over = true; this.info = info; this.endAt = delay;
    this.sfx.play(info.fail ? 'lose' : 'win');
  }
  get done() { return this.over && this.endAt <= 0; }
  get stars() { const st = this.def.stars; return st ? st.filter((v) => this.score >= v).length : 0; }

  step(dt) {
    if (this.frozen > 0) { this.frozen -= dt; this.fx.update(dt * 0.3); return; }
    if (this.slowT > 0) { this.slowT -= dt; dt *= this.slowK; }
    this.t += dt;
    this.fx.update(dt);
    this.shown += (this.score - this.shown) * Math.min(1, dt * 14);
    if (Math.abs(this.score - this.shown) < 0.6) this.shown = this.score;
    if (this.over) { this.endAt -= dt; this.s.after?.(dt); return; }
    for (const m of this.timers.filter((x) => x.at <= this.t)) m.fn();
    this.timers = this.timers.filter((x) => x.at > this.t);
    this.s.update(dt);
    if (this.over || this.timeLeft === Infinity || this.s.pauseClock) return;
    const prev = Math.ceil(this.timeLeft);
    this.timeLeft -= dt;
    if (Math.ceil(this.timeLeft) !== prev && this.timeLeft < 5 && this.timeLeft > 0) this.sfx.play('tick');
    if (this.timeLeft <= 0) { this.timeLeft = 0; if (this.s.timeUp) this.s.timeUp(); else this.finish(); if (this.over) this.fx.banner('そこまで！'); }
  }

  draw(c) {
    this.next = [];
    c.save();
    this.fx.applyShake(c);
    this.s.draw(c);
    this.fx.draw(c);
    c.restore();
    if (this.hudOn) this._hud(c);
    this.s.over?.(c);
    this.fx.drawTop(c);
    this.btns = this.next;
  }
  _hud(c) {
    const st = this.def;
    if (st.stars) {
      rr(c, 10, 9, 150, 38, 19, 'rgba(6,34,52,.62)');
      txt(c, `${Math.round(this.shown).toLocaleString('ja-JP')}`, 24, 29, { size: this.score >= 1e5 ? 15 : this.score >= 1e4 ? 18 : 22, align: 'left', base: 'middle', weight: 800 });
      const goal = st.stars.find((v) => this.score < v), n = this.stars;
      for (let i = 0; i < st.stars.length; i++) star(c, 111 + i * 13, 24, 6, i < n ? '#ffd44f' : 'rgba(255,255,255,.25)');
      const base = n ? st.stars[n - 1] : 0, k = goal ? clamp((this.score - base) / (goal - base), 0, 1) : 1;
      rr(c, 105, 35, 44, 4, 2, 'rgba(255,255,255,.2)'); if (k > 0.05) rr(c, 105, 35, 44 * k, 4, 2, '#ffd44f');
    }
    if (this.timeLeft !== Infinity) {
      const low = this.timeLeft < 5, k = clamp(this.timeLeft / this.timeMax, 0, 1);
      rr(c, 268, 9, 112, 38, 19, low && Math.sin(this.t * 14) > 0 ? '#c8412f' : 'rgba(6,34,52,.62)');
      txt(c, `${Math.ceil(this.timeLeft)}`, 352, 29, { size: 21, base: 'middle', weight: 800 });
      rr(c, 280, 25, 50, 7, 3.5, 'rgba(255,255,255,.2)'); if (k > 0.03) rr(c, 280, 25, 50 * k, 7, 3.5, low ? '#ff9a7a' : '#7fe0f0');
    }
  }

  // ---- ボタン（描くたびに登録する。id で自動プレイからも押せる）
  btn(c, o, fn) {
    const { x, y, w, h, label = '', sub, id = label, color = '#ffd44f', ink = '#123246', off = false, size = 17, r = 14, icon } = o;
    const hot = this.ptr?.btn === id && !off;
    if (!o.ghost) {
      rr(c, x, y + 4, w, h, r, off ? '#6d8794' : shade(color, -0.28));
      rr(c, x, y + (hot ? 3 : 0), w, h, r, off ? '#8fa7b3' : color);
    }
    const oy = y + (hot ? 3 : 0), mid = oy + h / 2;
    if (icon) icon(c, x, oy, w, h);
    if (label) txt(c, label, x + w / 2 + (o.dx ?? 0), sub ? mid - 8 : mid + 1, { size, color: off ? '#dbe6ec' : ink, base: 'middle', weight: 800, maxW: w - 12 });
    if (sub) txt(c, sub, x + w / 2 + (o.dx ?? 0), mid + 12, { size: 12, color: off ? '#dbe6ec' : ink, base: 'middle', weight: 700, maxW: w - 10 });
    this.next.push({ x, y, w, h, id, fn, off });
  }
  press(id) { const b = this.btns.find((x) => x.id === id && !x.off); if (b) { b.fn(); return true; } return false; }

  // ---- 入力（座標は舞台の座標）
  pointer(type, x, y) {
    if (this.over) return;
    if (type === 'down') {
      this.touched = true;
      const b = [...this.btns].reverse().find((k) => x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h);
      this.ptr = { x, y, sx: x, sy: y, dx: 0, dy: 0, t0: this.t, btn: b?.id, b };
      if (!b) this.s.down?.(this.ptr);
      return;
    }
    const p = this.ptr;
    if (!p) return;
    p.dx = x - p.x; p.dy = y - p.y; p.x = x; p.y = y;
    if (type === 'move') { if (!p.b) this.s.move?.(p); return; }
    this.ptr = null;
    if (p.b) { const b = p.b; if (x >= b.x - 12 && x <= b.x + b.w + 12 && y >= b.y - 12 && y <= b.y + b.h + 12) { if (b.off) this.sfx.play('no'); else { this.sfx.play('ui'); b.fn(); } } } else this.s.up?.(p);
  }
  /** 自動プレイ用 */
  tap(x, y) { this.pointer('down', x, y); this.pointer('up', x, y); }
  swipe(x0, y0, x1, y1, n = 4) { this.pointer('down', x0, y0); for (let i = 1; i <= n; i++) this.pointer('move', x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); this.pointer('up', x1, y1); }

  // ---- 画像。w は余白を除いた絵の横幅（h を渡すと高さで決める）
  spr(c, id, x, y, w, o = {}) {
    const m = this.env.sprite(id);
    const { rot = 0, flip = false, alpha = 1, sx = 1, sy = 1, sil, h, tilt = TILT[id] ?? m.tilt ?? 0 } = o;
    const k = h ? h / m.h : w / m.w;
    c.save();
    c.translate(x, y);
    if (alpha !== 1) c.globalAlpha *= alpha;
    if (flip) c.scale(-1, 1);
    c.rotate((flip ? -rot : rot) + tilt);
    c.scale(sx * k, sy * k);
    const src = sil ? this.env.silhouette(id, sil) : m.src;
    if (src) c.drawImage(src, m.x, m.y, m.w, m.h, -m.w / 2, -m.h / 2, m.w, m.h);
    c.restore();
  }
  ratio(id) { const m = this.env.sprite(id); return m.h / m.w; }
  cache(key, w, h, fn) { return this.env.cache(key, w, h, fn); }
}

/** 3/4 の角度で撮った画像は鼻先が下がるので、泳ぐ種は少し起こす */
const U = -0.24;
export const TILT = Object.fromEntries('kakure nanyouhagi maiwashi katsuo kuromaguro jinbei manta mola surume daiou harisenbon utsubo hohojirozame hammer tsumaguro itachizame shachi bandou shiroiruka archerfish ryugu demenigisu seela amago yamame iwana ayu arapaima arowana piranha redtail bluegill largemouth angelfish oscar oikawa miyakotanago kamuruchi maaji madai buri kinmedai torafugu kawahagi ishidai hatatate flameangel rurisuzume kingyohana kiirohagi deba kumanomi hamakumanomi hanahige onikamasu napoleon tamakai fuusen dangouo zatoukujira makkoukujira shironagasu megamouth hakofugu tsunodashi hotaruika tsubame shiira bashou mendako tobiuo sake gingame hatahata hikarikinmedai houraieso onibouzugisu'.split(' ').map((k) => [k, U]));
Object.assign(TILT, { hanahige: -0.3, utsubo: -0.28, mendako: 0, manta: -0.1, hotaruika: -0.2 });

export function star(c, x, y, r, color) {
  c.fillStyle = color; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * 0.48 : r; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); }
  c.closePath(); c.fill();
}
/** #rrggbb の色を明るく（+）暗く（−）する */
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
