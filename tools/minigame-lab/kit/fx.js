import { txt } from './draw.js';

/** 粒・文字・輪・揺れの演出（どのゲームも共通） */
export class Fx {
  constructor(g) { this.g = g; this.p = []; this.texts = []; this.rings = []; this.shakeT = 0; this.shakeK = 0; this.flashT = 0; this.ban = null; }
  /** kind: dot（丸）bubble（泡）bit（四角い破片）star spark */
  burst(x, y, o = {}) {
    const { n = 12, color = '#fff', speed = 140, life = 0.6, size = 5, kind = 'dot', grav = 0, up = 0, spread = Math.PI * 2, dir = 0 } = o;
    const g = this.g;
    for (let i = 0; i < n && this.p.length < 260; i++) {
      const a = dir + (Math.random() - 0.5) * spread, v = speed * (0.35 + Math.random() * 0.75);
      this.p.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, life: life * (0.6 + Math.random() * 0.6), t: 0, size: size * (0.5 + Math.random() * 0.8), color: Array.isArray(color) ? color[i % color.length] : color, kind, grav, rot: Math.random() * 6 });
    }
    return g;
  }
  splash(x, y, k = 1) { this.burst(x, y, { n: Math.round(16 * k), color: ['#fff', '#bfeefa', '#7fd4ea'], speed: 190 * k, up: 90 * k, grav: 520, life: 0.7, size: 5 }); }
  pop(text, x, y, { color = '#fff', size = 24, life = 0.9, vy = -52 } = {}) { this.texts.push({ text, x: Math.max(34, Math.min(356, x)), y: Math.max(66, y), color, size, life, t: 0, vy }); if (this.texts.length > 18) this.texts.shift(); }
  ring(x, y, { r = 46, color = '#fff', life = 0.4, w = 5 } = {}) { this.rings.push({ x, y, r, color, life, t: 0, w }); }
  shake(k = 6, sec = 0.25) { this.shakeK = k; this.shakeT = this.shakeMax = sec; }
  flash(color = '#fff', sec = 0.18, a = 0.5) { this.flashC = color; this.flashT = this.flashMax = sec; this.flashA = a; }
  banner(text, { color = '#fff', sub, life = 1.3 } = {}) { this.ban = { text, color, sub, life, t: 0 }; }
  update(dt) {
    for (const p of this.p) { p.t += dt; p.vy += p.grav * dt; if (p.kind === 'bubble') { p.vy -= 260 * dt; p.vx *= 0.96; } p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.985; p.rot += dt * 6; }
    this.p = this.p.filter((p) => p.t < p.life);
    for (const t of this.texts) { t.t += dt; t.y += t.vy * dt; t.vy *= 0.95; }
    this.texts = this.texts.filter((t) => t.t < t.life);
    for (const r of this.rings) r.t += dt;
    this.rings = this.rings.filter((r) => r.t < r.life);
    this.shakeT = Math.max(0, this.shakeT - dt); this.flashT = Math.max(0, this.flashT - dt);
    if (this.ban && (this.ban.t += dt) > this.ban.life) this.ban = null;
  }
  applyShake(c) { if (this.shakeT > 0) { const k = this.shakeK * this.shakeT / this.shakeMax; c.translate((Math.random() - 0.5) * 2 * k, (Math.random() - 0.5) * 2 * k); } }
  draw(c) {
    for (const r of this.rings) { const k = r.t / r.life; c.globalAlpha = 1 - k; c.strokeStyle = r.color; c.lineWidth = r.w * (1 - k) + 0.5; c.beginPath(); c.arc(r.x, r.y, r.r * (0.3 + 0.7 * k), 0, 7); c.stroke(); }
    for (const p of this.p) {
      c.globalAlpha = Math.min(1, 2 * (1 - p.t / p.life));
      if (p.kind === 'bubble') { c.strokeStyle = p.color; c.lineWidth = 1.5; c.beginPath(); c.arc(p.x, p.y, p.size, 0, 7); c.stroke(); } else if (p.kind === 'bit') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.color; c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7); c.restore(); } else { c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.size * (1 - 0.5 * p.t / p.life), 0, 7); c.fill(); }
    }
    c.globalAlpha = 1;
  }
  drawTop(c) {
    const { W, H } = this.g;
    if (this.flashT > 0) { c.globalAlpha = this.flashA * this.flashT / this.flashMax; c.fillStyle = this.flashC; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    for (const t of this.texts) {
      const k = t.t / t.life, s = k < 0.15 ? 0.6 + k / 0.15 * 0.55 : 1.15 - Math.min(0.15, (k - 0.15));
      c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      txt(c, t.text, t.x, t.y, { size: t.size * s, color: t.color, stroke: 'rgba(6,34,52,.85)', sw: 5, base: 'middle', weight: 800 });
    }
    c.globalAlpha = 1;
    if (this.ban) {
      const b = this.ban, k = Math.min(1, b.t / 0.18), out = Math.min(1, (b.life - b.t) / 0.25);
      c.globalAlpha = Math.max(0, out);
      c.fillStyle = 'rgba(6,34,52,.72)'; const h = b.sub ? 104 : 76; c.fillRect(0, H * 0.4 - h / 2, W * k, h);
      txt(c, b.text, W / 2 + (1 - k) * 60, H * 0.4 - (b.sub ? 14 : 0), { size: 38, color: b.color, base: 'middle', weight: 800, maxW: 360 });
      if (b.sub) txt(c, b.sub, W / 2, H * 0.4 + 27, { size: 16, color: '#cfeaf3', base: 'middle', weight: 700, maxW: 360 });
      c.globalAlpha = 1;
    }
  }
}
