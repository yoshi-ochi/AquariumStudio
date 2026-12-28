import { Fx } from './fx.js';
import { Sprites } from './sprites.js';
import { Backdrop } from './backdrop.js';
import { drawWorld, drawDark } from './scene.js';
import { drawHud } from './hud.js';
import { seaColor } from '../data/depth.js';

export const W = 390;
/** キャンバスの大きさ合わせと、1コマの描画。横は 390 固定、縦は画面の比で決める */
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas; this.c = canvas.getContext('2d', { alpha: false });
    this.fx = new Fx(); this.sprites = new Sprites(); this.backdrop = new Backdrop();
    this.H = 760; this.k = 1; this.safe = { top: 0, bottom: 0 }; this.t = 0;
  }
  resize() {
    const b = this.canvas.parentElement.getBoundingClientRect();
    if (!b.width) return;
    const d = Math.min(2.5, devicePixelRatio || 1), s = getComputedStyle(this.canvas.parentElement);
    this.k = b.width / W; this.H = b.height / this.k; this.px = this.k * d;
    this.canvas.width = Math.round(b.width * d); this.canvas.height = Math.round(b.height * d);
    this.safe = { top: (parseFloat(s.paddingTop) || 0) / this.k, bottom: (parseFloat(s.paddingBottom) || 0) / this.k };
    this.sprites.setDensity(this.px);
  }
  /** 画面の点を、横 390 の座標に直す */
  at(e) { const b = this.canvas.getBoundingClientRect(); return [(e.clientX - b.left) / this.k, (e.clientY - b.top) / this.k]; }
  draw(world, dt, { stick = null, hint = false, bare = false } = {}) {
    const { c, H, fx } = this;
    this.t += dt; fx.update(dt);
    const [sx, sy] = fx.shakeOffset();
    c.setTransform(this.px, 0, 0, this.px, sx * this.px, sy * this.px);
    this.backdrop.draw(c, world, H, this.t, seaColor(world.depth));
    if (bare) return;
    c.save(); c.translate(W / 2 - world.x, H / 2 - world.y);
    drawWorld(c, world, this.sprites, this.t, H);
    fx.drawWorld(c);
    c.restore();
    drawDark(c, W, H, H * (0.66 - 0.05 * Math.min(2.4, Math.max(0, world.deep))));
    c.save(); c.translate(W / 2 - world.x, H / 2 - world.y); fx.drawTexts(c); c.restore();
    c.setTransform(this.px, 0, 0, this.px, 0, 0);
    drawHud(c, world, stick, this.safe, W, H, hint);
    fx.drawScreen(c, W, H);
  }
}
