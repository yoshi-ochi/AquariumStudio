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
      case 'hit': {
        if (!e.good) { b(170, 0.22, 'sawtooth', 0.2); b(95, 0.3, 'square', 0.16, 0.05); break; }
        if (e.kind === 'gate') { up([523, 784, 1047], 0.16, 0.28, 0.05); break; }
        if (e.kind === 'pet') { up([587, 880, 1175], 0.14, 0.24, 0.06); break; }
        const k = Math.min(24, combo);
        b(330 * 2 ** ((PENTA[k % 5] + 12 * Math.floor(k / 10)) / 12), 0.09, 'triangle', 0.26);
        if (e.kind === 'foe') { b(90, 0.16, 'square', 0.16); b(1400, 0.05, 'square', 0.05); }
        break;
      }
      case 'level': up([523, 659, 784, 1047, 1319], 0.2, 0.3, 0.05); break;
      case 'fight': for (let i = 0; i < 12; i++) b(150 + i * 22, 0.06, 'square', 0.13, i * 0.09); break;
      case 'boss': if (e.good) { b(60, 0.6, 'square', 0.25); up([392, 523, 659, 784, 1047, 1319], 0.3, 0.3, 0.08); } else { b(120, 0.4, 'sawtooth', 0.2); b(80, 0.5, 'square', 0.16, 0.1); } break;
      case 'sail': b(196, 0.6, 'sawtooth', 0.09, 0.3); b(247, 0.6, 'sawtooth', 0.08, 0.3); break;
      default:
    }
  }
}
