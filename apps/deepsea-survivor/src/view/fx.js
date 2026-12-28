import { txt } from './draw.js';
import { TAU } from '../core/math.js';

const DOTS = 220, TEXTS = 18;
/** 粒・数字・輪・揺れ・見出し。粒と数字と輪は海の座標、揺れと見出しは画面の座標 */
export class Fx {
  constructor() { this.reset(); }
  reset() { this.dots = []; this.texts = []; this.rings = []; this.shakeT = 0; this.flashT = 0; this.ban = null; }
  burst(x, y, { n = 6, colors = ['#fff'], speed = 110, life = 0.5, size = 4 } = {}) {
    for (let i = 0; i < n && this.dots.length < DOTS; i++) {
      const a = Math.random() * TAU, v = speed * (0.35 + Math.random() * 0.75);
      this.dots.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: life * (0.6 + Math.random() * 0.6), size: size * (0.5 + Math.random() * 0.8), color: colors[i % colors.length] });
    }
  }
  pop(text, x, y, { color = '#fff', size = 13, life = 0.45 } = {}) { this.texts.push({ text, x, y, color, size, life, t: 0 }); if (this.texts.length > TEXTS) this.texts.shift(); }
  ring(x, y, { r = 60, color = '#fff', life = 0.4, w = 5 } = {}) { this.rings.push({ x, y, r, color, life, w, t: 0 }); }
  shake(k = 6, sec = 0.25) { this.shakeK = k; this.shakeT = this.shakeMax = sec; }
  flash(color, sec = 0.3, a = 0.16) { this.flashC = color; this.flashT = this.flashMax = sec; this.flashA = a; }
  banner(text, { color = '#fff', sub = '', life = 1.6 } = {}) { this.ban = { text, color, sub, life, t: 0 }; }
  update(dt) {
    for (const p of this.dots) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96; }
    for (const t of this.texts) { t.t += dt; t.y -= 40 * dt; }
    for (const r of this.rings) r.t += dt;
    const live = (o) => o.t < o.life;
    this.dots = this.dots.filter(live); this.texts = this.texts.filter(live); this.rings = this.rings.filter(live);
    this.shakeT = Math.max(0, this.shakeT - dt); this.flashT = Math.max(0, this.flashT - dt);
    if (this.ban && (this.ban.t += dt) > this.ban.life) this.ban = null;
  }
  shakeOffset() { if (this.shakeT <= 0) return [0, 0]; const k = this.shakeK * this.shakeT / this.shakeMax; return [(Math.random() - 0.5) * 2 * k, (Math.random() - 0.5) * 2 * k]; }
  drawWorld(c) {
    for (const r of this.rings) { const k = r.t / r.life; c.globalAlpha = 1 - k; c.strokeStyle = r.color; c.lineWidth = r.w * (1 - k) + 0.5; c.beginPath(); c.arc(r.x, r.y, r.r * (0.3 + 0.7 * k), 0, TAU); c.stroke(); }
    for (const p of this.dots) { const k = p.t / p.life; c.globalAlpha = Math.min(1, 2 * (1 - k)); c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.size * (1 - 0.5 * k), 0, TAU); c.fill(); }
    c.globalAlpha = 1;
  }
  /** 暗がりの上に描くもの（数字） */
  drawTexts(c) {
    for (const t of this.texts) { const k = t.t / t.life; c.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1; txt(c, t.text, t.x, t.y, { size: t.size, color: t.color, stroke: 'rgba(4,20,38,.85)', sw: 3.5, base: 'middle' }); }
    c.globalAlpha = 1;
  }
  drawScreen(c, W, H) {
    if (this.flashT > 0) { c.globalAlpha = this.flashA * this.flashT / this.flashMax; c.fillStyle = this.flashC; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    const b = this.ban;
    if (!b) return;
    const k = Math.min(1, b.t / 0.18), y = H * 0.27;
    c.globalAlpha = Math.max(0, Math.min(1, (b.life - b.t) / 0.25)) * k;
    txt(c, b.text, W / 2 + (1 - k) * 50, y, { size: 32, color: b.color, stroke: 'rgba(3,14,28,.9)', sw: 8, base: 'middle', maxW: 350 });
    if (b.sub) txt(c, b.sub, W / 2, y + 31, { size: 15, color: '#cfeaf3', stroke: 'rgba(3,14,28,.9)', sw: 5, base: 'middle', maxW: 350 });
    c.globalAlpha = 1;
  }
}
