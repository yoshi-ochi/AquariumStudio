/**
 * 地図の指・マウスの操作を「移動」「拡大縮小」「タップ」に分ける。
 *   1本指（マウスは左ボタン）のドラッグ … 移動
 *   2本指 … 拡大縮小と移動（2本の指の中点に合わせる）。ホイールは拡大縮小
 *   タップ … 1本だけで、押してから離すまでが短く、ほとんど動かなかったとき
 * タップにしないもの：2本目の指が触れた操作（指を全部離すまで）とその直後、動かした操作、長押し、
 * マウスの左以外のボタン、中断された操作（pointercancel）。
 */
export const TAP = {
  slop: { mouse: 5, touch: 10 }, // これより動いたらドラッグ（px）
  ms: 500, // これより長く押したらタップにしない
  afterMultiMs: 350, // 2本指の操作を終えた直後のタップは無視する（離し際に指が触れ直すため）
};

export class MapGesture {
  /** onPan(dx, dy)・onZoom(x, y, 倍率)・onTap(x, y) は要素の左上からの px */
  constructor(el, { onPan, onZoom, onTap, now = () => performance.now() }) {
    Object.assign(this, { el, onPan, onZoom, onTap, now });
    this.pts = new Map();
    this.tap = null;
    this.multi = false;
    this.multiEnd = -Infinity;
    el.addEventListener('pointerdown', (e) => this._down(e));
    el.addEventListener('pointermove', (e) => this._move(e));
    el.addEventListener('pointerup', (e) => this._up(e, true));
    el.addEventListener('pointercancel', (e) => this._up(e, false));
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      // ctrl 付きはトラックパッドのピンチ（動きの量が小さい）
      this.onZoom(e.offsetX, e.offsetY, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
    }, { passive: false });
  }

  _down(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    try {
      this.el.setPointerCapture(e.pointerId);
    } catch {
      // 既に離れたポインタ（つかめなくても操作は続けられる）
    }
    this.pts.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    if (this.pts.size === 1) {
      this.tap = { id: e.pointerId, x: e.offsetX, y: e.offsetY, t: this.now(), slop: e.pointerType === 'mouse' ? TAP.slop.mouse : TAP.slop.touch };
    } else {
      this.tap = null;
      this.multi = true;
    }
  }

  _move(e) {
    const prev = this.pts.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.offsetX, y: e.offsetY };
    if (this.pts.size === 2) {
      const other = [...this.pts].find(([id]) => id !== e.pointerId)[1];
      const before = Math.hypot(prev.x - other.x, prev.y - other.y);
      const after = Math.hypot(cur.x - other.x, cur.y - other.y);
      this.onPan((cur.x - prev.x) / 2, (cur.y - prev.y) / 2);
      if (before > 4) this.onZoom((cur.x + other.x) / 2, (cur.y + other.y) / 2, after / before);
    } else if (this.pts.size === 1) {
      if (this.tap && Math.hypot(cur.x - this.tap.x, cur.y - this.tap.y) > this.tap.slop) this.tap = null;
      if (!this.tap) this.onPan(cur.x - prev.x, cur.y - prev.y);
    }
    this.pts.set(e.pointerId, cur);
  }

  _up(e, lifted) {
    if (!this.pts.delete(e.pointerId)) return;
    const tap = this.tap;
    const t = this.now();
    this.tap = null;
    if (this.pts.size === 0 && this.multi) {
      this.multi = false;
      this.multiEnd = t;
    }
    if (!lifted || !tap || tap.id !== e.pointerId) return;
    if (t - tap.t > TAP.ms || t - this.multiEnd < TAP.afterMultiMs) return;
    if (Math.hypot(e.offsetX - tap.x, e.offsetY - tap.y) > tap.slop) return;
    this.onTap(tap.x, tap.y);
  }
}
