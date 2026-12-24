import { Sfx } from '../rov/audio.js';

const PENTA = [0, 2, 4, 7, 9]; // 続けて切ると、この音階を上がっていく
const BASS = [0, 0, 7, 0, 5, 5, 7, 9];

/** 効果音と、短い伴奏（外部ファイルなし）。続けて鳴る音は間引く */
export class RescueSfx extends Sfx {
  constructor() { super(); this.last = {}; this.step = 0; this.next = 0; }

  _gap(key, ms) {
    const now = performance.now();
    if (now - (this.last[key] ?? -1e9) < ms) return false;
    this.last[key] = now;
    return true;
  }

  hold(on) { if (this.ctx) on ? this.ctx.suspend() : this.ctx.resume(); }

  /** 伴奏：先の 0.15 秒ぶんだけ置いていく。ラッシュ中は速く、にぎやかになる */
  music(rush, area) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (this.next < now) this.next = now + 0.05;
    while (this.next < now + 0.15) {
      const i = this.step++ % 16;
      const at = this.next - now;
      const root = 98 * 2 ** (((area * 2) % 7) / 12);
      if (i % 2 === 0) this.beep(root * 2 ** (BASS[i / 2] / 12), 0.13, 'triangle', 0.2, at);
      if (i % 4 === 0) this.beep(68, 0.11, 'sine', 0.4, at);
      if (i % 4 === 2) this.beep(5200, 0.03, 'square', 0.012, at);
      if (rush || i % 4 === 3) this.beep(root * 4 * 2 ** (PENTA[(i * 3) % 5] / 12), 0.09, 'triangle', rush ? 0.09 : 0.05, at);
      this.next += rush ? 0.095 : 0.118;
    }
  }

  play(type, e = {}, combo = 0) {
    if (!this.ctx) return;
    const b = (...a) => this.beep(...a);
    const up = (list, len, vol, gap) => list.forEach((f, i) => b(f, len, 'triangle', vol, i * gap));
    switch (type) {
      case 'cut': {
        if (!e.mine || !this._gap('cut', 34)) break;
        const k = Math.min(24, combo);
        b(330 * 2 ** ((PENTA[k % 5] + 12 * Math.floor(k / 10)) / 12), 0.09, 'triangle', 0.26);
        b(e.kind === 'big' ? 70 : 150, e.kind === 'big' ? 0.3 : 0.06, 'square', e.kind === 'big' ? 0.2 : 0.07);
        break;
      }
      case 'hit': if (e.boss && this._gap('hit', 70)) b(180 + Math.random() * 60, 0.05, 'square', 0.08); break;
      case 'give': if (this._gap('give', 45)) b(520 + Math.random() * 120, 0.05, 'triangle', 0.16); break;
      case 'coin': if (this._gap('coin', 45)) { b(1180, 0.05, 'sine', 0.13); b(1570, 0.08, 'sine', 0.11, 0.025); } break;
      case 'pay': if (this._gap('pay', 40)) { this.payK = (this.payK ?? 0) + 1; b(520 + (this.payK % 14) * 45, 0.05, 'triangle', 0.14); } break;
      case 'up': this.payK = 0; up([523, 659, 784, 1047], 0.18, 0.28, 0.05); break;
      case 'freed': up([587, 880, 1175], 0.14, 0.24, 0.06); break;
      case 'admit': if (this._gap('admit', 60)) b(420, 0.12, 'sine', 0.2); break;
      case 'release': if (this._gap('release', 80)) up([659, 784, 988, 1319], 0.14, 0.2, 0.05); break;
      case 'rush': up([392, 523, 659, 784, 1047, 1319], 0.2, 0.3, 0.045); break;
      case 'sail': b(196, 0.7, 'sawtooth', 0.12); b(247, 0.7, 'sawtooth', 0.1); up([392, 494, 587, 784], 0.3, 0.24, 0.1); break;
      case 'boss': b(60, 0.6, 'square', 0.25); up([392, 523, 659, 784, 1047, 1319], 0.3, 0.3, 0.08); break;
      default:
    }
  }
}
