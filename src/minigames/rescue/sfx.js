import { Sfx } from '../rov/audio.js';

/** 効果音（外部ファイルなし）。続けて鳴る音は間引く */
export class RescueSfx extends Sfx {
  constructor() { super(); this.last = {}; this.run = 0; }

  _gap(key, ms) {
    const now = performance.now();
    if (now - (this.last[key] ?? -1e9) < ms) return false;
    this.last[key] = now;
    return true;
  }

  play(type, e = {}) {
    if (!this.ctx) return;
    const b = (...a) => this.beep(...a);
    switch (type) {
      case 'hit': if (this._gap('hit', 90)) b(190, 0.05, 'square', 0.05); break;
      case 'cut': if (this._gap('cut', 50)) { b(330, 0.07, 'triangle', 0.22); b(520, 0.09, 'triangle', 0.18, 0.04); } break;
      case 'pick': case 'give': case 'treat': {
        // 続けて積むと音が上がっていく
        this.run = performance.now() - (this.last.run ?? 0) < 260 ? Math.min(16, this.run + 1) : 0;
        this.last.run = performance.now();
        if (this._gap('pick', 40)) b((type === 'treat' ? 620 : 460) * 2 ** (this.run / 12), 0.07, 'triangle', 0.2);
        break;
      }
      case 'coin': if (!e.auto && this._gap('coin', 55)) { b(1180, 0.06, 'sine', 0.12); b(1560, 0.09, 'sine', 0.1, 0.03); } break;
      case 'pay': if (this._gap('pay', 60)) b(720, 0.05, 'triangle', 0.12); break;
      case 'up': [523, 659, 784, 1047].forEach((f, i) => b(f, 0.18, 'triangle', 0.26, i * 0.07)); break;
      case 'freed': case 'admit': b(587, 0.12, 'triangle', 0.24); b(880, 0.2, 'triangle', 0.24, 0.09); break;
      case 'release': [659, 784, 988].forEach((f, i) => b(f, 0.16, 'sine', 0.26, i * 0.08)); break;
      case 'sting': b(140, 0.3, 'sawtooth', 0.14); break;
      case 'boss': [392, 523, 659, 784, 1047, 1319].forEach((f, i) => b(f, 0.3, 'triangle', 0.3, i * 0.09)); break;
      default:
    }
  }
}
