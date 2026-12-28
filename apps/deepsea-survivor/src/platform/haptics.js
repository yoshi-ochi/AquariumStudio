/** 振動。iPhone アプリでは Capacitor の Haptics、対応する端末のブラウザでは vibrate を使う。無ければ何もしない */
const native = () => globalThis.Capacitor?.Plugins?.Haptics;
export class Haptics {
  constructor() { this.on = true; this.last = 0; }
  _go(style, ms) {
    const now = performance.now();
    if (!this.on || now - this.last < 60) return;
    this.last = now;
    if (native()) native().impact({ style }).catch(() => {}); else globalThis.navigator?.vibrate?.(ms);
  }
  light() { this._go('LIGHT', 10); }
  medium() { this._go('MEDIUM', 20); }
  heavy() { this._go('HEAVY', 35); }
  success() { if (!this.on) return; if (native()) native().notification({ type: 'SUCCESS' }).catch(() => {}); else globalThis.navigator?.vibrate?.([20, 60, 30]); }
}
