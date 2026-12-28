/** 画面のどこでも、指を置いた所が中心になる操作つまみ。値は横 390 の座標 */
const DEAD = 8, FULL = 36, REACH = 60;
export class Stick {
  constructor(el, at) {
    this.el = el; this.at = at; this.p = null; this.pid = null; this.enabled = false; this.used = false;
    el.addEventListener('pointerdown', (e) => { if (!this.enabled || this.pid !== null) return; this.pid = e.pointerId; try { el.setPointerCapture(e.pointerId); } catch { /* 合成のイベント */ } const [x, y] = at(e); this.p = { sx: x, sy: y, x, y }; e.preventDefault(); });
    el.addEventListener('pointermove', (e) => { if (e.pointerId === this.pid && this.p) this._move(...at(e)); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, (e) => { if (e.pointerId === this.pid) this.release(); });
    for (const t of ['touchstart', 'touchmove', 'contextmenu']) el.addEventListener(t, (e) => e.preventDefault(), { passive: false });
  }
  _move(x, y) {
    const p = this.p, a = x - p.sx, b = y - p.sy, d = Math.hypot(a, b);
    p.x = x; p.y = y;
    if (d > REACH) { p.sx = x - a / d * REACH; p.sy = y - b / d * REACH; }
    if (d > DEAD) this.used = true;
  }
  release() { this.p = null; this.pid = null; }
  /** world.step に渡す向き（指を離している・動かしていないときは null） */
  get value() {
    if (!this.p) return null;
    const a = this.p.x - this.p.sx, b = this.p.y - this.p.sy, d = Math.hypot(a, b);
    return d > DEAD ? { x: a / d, y: b / d, k: Math.min(1, d / FULL) } : null;
  }
}
