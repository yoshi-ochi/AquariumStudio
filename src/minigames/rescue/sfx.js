import { Sfx } from '../rov/audio.js';

const PENTA = [0, 2, 4, 7, 9]; // 続けて切ると、この音階を上がっていく
const BASS = [0, 0, 7, 0, 5, 5, 7, 9];

/** 効果音と、短い伴奏（外部ファイルなし）。続けて鳴る音は間引く */
export class CampSfx extends Sfx {
  constructor() { super(); this.last = {}; this.step = 0; this.next = 0; }

  _gap(key, ms) {
    const now = performance.now();
    if (now - (this.last[key] ?? -1e9) < ms) return false;
    this.last[key] = now;
    return true;
  }

  hold(on) { if (this.ctx) on ? this.ctx.suspend() : this.ctx.resume(); }

  /** 伴奏：先の 0.15 秒ぶんだけ置いていく。巨大ガニが来ている間は速くなる */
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
      case 'swing': if (this._gap('swing', 90)) b(260, 0.07, 'sawtooth', 0.05); break;
      case 'hit': if (e.mine && this._gap('hit', 45)) b(150 + Math.random() * 40, 0.05, 'square', 0.1); break;
      case 'kill': {
        if (!e.mine || !this._gap('kill', 30)) break;
        const k = Math.min(24, combo);
        b(330 * 2 ** ((PENTA[k % 5] + 12 * Math.floor(k / 10)) / 12), 0.09, 'triangle', 0.26);
        b(e.big ? 70 : 130, e.big ? 0.25 : 0.07, 'square', e.big ? 0.2 : 0.09);
        break;
      }
      case 'full': if (this._gap('full', 900)) { b(660, 0.07, 'square', 0.1); b(660, 0.07, 'square', 0.1, 0.12); } break;
      case 'give': if (this._gap('give', 45)) b(440 + Math.random() * 120, 0.05, 'triangle', 0.17); break;
      case 'serve': if (this._gap('serve', 70)) { b(880, 0.05, 'sine', 0.13); b(1175, 0.07, 'sine', 0.12, 0.05); } break;
      case 'cash': if (this._gap('cash', 40)) { this.cashK = ((this.cashK ?? 0) + 1) % 16; b(900 + this.cashK * 50, 0.05, 'sine', 0.15); } break;
      case 'pay': if (this._gap('pay', 40)) { this.payK = (this.payK ?? 0) + 1; b(480 + (this.payK % 16) * 45, 0.05, 'triangle', 0.15); } break;
      case 'up': this.payK = 0; up(e.id === 'stove' ? [392, 523, 659, 784, 1047, 1319] : [523, 659, 784, 1047], 0.2, 0.3, 0.055); if (e.id === 'stove') b(70, 0.8, 'sine', 0.4); break;
      case 'raid': for (let i = 0; i < 3; i++) { b(330, 0.2, 'sawtooth', 0.16, i * 0.4); b(247, 0.2, 'sawtooth', 0.16, i * 0.4 + 0.2); } break;
      case 'bossdown': b(60, 0.6, 'square', 0.25); up([392, 523, 659, 784, 1047, 1319], 0.3, 0.3, 0.08); break;
      case 'smash': b(110, 0.5, 'sawtooth', 0.25); b(70, 0.6, 'square', 0.2, 0.1); break;
      default:
    }
  }
}
