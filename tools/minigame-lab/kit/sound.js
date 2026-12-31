/** 合成した効果音と短い伴奏（音の素材ファイルを使わない）。最初のタップのあと resume() で鳴らす */
const N = (n) => 440 * 2 ** ((n - 69) / 12);
const FX = {
  ui: [[660, 0.05, 'triangle', 0.18]], tick: [[880, 0.04, 'square', 0.06]], no: [[180, 0.12, 'square', 0.09]],
  tap: [[520, 0.05, 'sine', 0.25, 700]], pop: [[420, 0.09, 'sine', 0.35, 900]], good: [[784, 0.08, 'triangle', 0.25], [1175, 0.12, 'triangle', 0.22, 0, 0.06]],
  great: [[784, 0.08, 'triangle', 0.24], [988, 0.08, 'triangle', 0.22, 0, 0.06], [1568, 0.18, 'triangle', 0.22, 0, 0.12]],
  coin: [[988, 0.06, 'square', 0.09], [1319, 0.16, 'square', 0.09, 0, 0.06]], bad: [[220, 0.22, 'sawtooth', 0.14, 110]], hit: [[160, 0.12, 'square', 0.18, 60], ['n', 0.1, 900, 0.22]],
  splash: [['n', 0.32, 1500, 0.32], [300, 0.16, 'sine', 0.2, 120]], whoosh: [['n', 0.18, 2600, 0.14]], shot: [['n', 0.07, 3200, 0.12], [900, 0.06, 'sine', 0.12, 300]], bubble: [[300, 0.08, 'sine', 0.25, 760], [420, 0.07, 'sine', 0.2, 980, 0.07]],
  eat: [[260, 0.06, 'triangle', 0.3, 420], [390, 0.06, 'triangle', 0.25, 560, 0.05]], boom: [['n', 0.5, 420, 0.5], [90, 0.4, 'sine', 0.4, 36]], ice: [['n', 0.09, 5200, 0.2], [1900, 0.05, 'triangle', 0.1]], wood: [[240, 0.06, 'triangle', 0.4, 170]],
  up: [[523, 0.09, 'triangle', 0.25], [659, 0.09, 'triangle', 0.25, 0, 0.08], [784, 0.09, 'triangle', 0.25, 0, 0.16], [1047, 0.26, 'triangle', 0.25, 0, 0.24]],
  win: [[523, 0.14, 'triangle', 0.25], [659, 0.14, 'triangle', 0.25, 0, 0.12], [784, 0.14, 'triangle', 0.25, 0, 0.24], [1047, 0.5, 'triangle', 0.28, 0, 0.36]], lose: [[392, 0.2, 'triangle', 0.25], [330, 0.2, 'triangle', 0.25, 0, 0.18], [262, 0.5, 'triangle', 0.25, 0, 0.36]],
  shutter: [['n', 0.05, 4200, 0.3], ['n', 0.06, 2600, 0.25, 0, 0.09]], squeak: [[1500, 0.07, 'sine', 0.06, 1900]],
};
/** 伴奏：和音（音階の番号）と速さ。mood ごとに雰囲気を変える */
const MOOD = {
  calm: { bpm: 84, root: 60, ch: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], wave: 'sine', vol: 0.07 },
  happy: { bpm: 122, root: 62, ch: [[0, 4, 7, 12], [7, 11, 14, 19], [9, 12, 16, 21], [5, 9, 12, 17]], wave: 'triangle', vol: 0.06, bass: true },
  rush: { bpm: 148, root: 57, ch: [[0, 3, 7, 12], [8, 12, 15, 20], [3, 7, 10, 15], [10, 14, 17, 22]], wave: 'triangle', vol: 0.055, bass: true, hat: true },
  deep: { bpm: 66, root: 50, ch: [[0, 7, 10, 14], [3, 7, 12, 15], [-2, 5, 10, 14], [0, 7, 12, 15]], wave: 'sine', vol: 0.085 },
  puzzle: { bpm: 100, root: 65, ch: [[0, 4, 9, 12], [2, 5, 9, 14], [7, 11, 14, 17], [0, 7, 12, 16]], wave: 'triangle', vol: 0.05 },
  battle: { bpm: 132, root: 52, ch: [[0, 7, 12, 15], [0, 7, 12, 15], [8, 12, 15, 20], [10, 14, 17, 22]], wave: 'sawtooth', vol: 0.028, bass: true, hat: true },
};

export class Sound {
  constructor() { this.muted = false; this.ctx = null; this.mood = null; this.last = {}; }
  resume() {
    const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.9; this.master.connect(this.ctx.destination);
      const b = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.6, this.ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = b;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  mute(v) { this.muted = v; if (this.master) this.master.gain.value = v ? 0 : 0.9; }
  /** pitch：半音の上げ下げ（連続成功で音を上げる） */
  play(name, { pitch = 0 } = {}) {
    const x = this.ctx;
    if (!x || x.state !== 'running' || !FX[name] || x.currentTime - (this.last[name] ?? -1) < 0.03) return;
    this.last[name] = x.currentTime;
    const k = 2 ** (pitch / 12);
    for (const [f, len, a, vol, to = 0, delay = 0] of FX[name]) {
      const at = x.currentTime + delay, g = x.createGain();
      g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0008, at + len); g.connect(this.master);
      if (f === 'n') { const s = x.createBufferSource(), q = x.createBiquadFilter(); s.buffer = this.noise; q.type = 'bandpass'; q.frequency.value = a; q.Q.value = 0.8; s.connect(q); q.connect(g); s.start(at); s.stop(at + len); } else this._osc(f * k, a, at, len, g, to * k);
    }
  }
  /** 音の高さ（MIDI）を直接鳴らす */
  note(n, len = 0.4, wave = 'sine', vol = 0.3, to) {
    const x = this.ctx; if (!x || x.state !== 'running') return;
    const g = x.createGain(), at = x.currentTime; g.gain.setValueAtTime(0.001, at); g.gain.linearRampToValueAtTime(vol, at + 0.03); g.gain.exponentialRampToValueAtTime(0.001, at + len); g.connect(this.master); this._osc(N(n), wave, at, len, g, to ? N(to) : 0);
  }
  _osc(f, type, at, len, out, to) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len); o.connect(out); o.start(at); o.stop(at + len + 0.02); }
  bgm(mood) { this.mood = MOOD[mood] ?? null; this.beat = 0; this.nextAt = 0; }
  /** 毎フレーム呼ぶ：少し先の音まで予約する */
  tick() {
    const x = this.ctx, m = this.mood;
    if (!x || !m || x.state !== 'running') return;
    const step = 30 / m.bpm;
    if (this.nextAt < x.currentTime) this.nextAt = x.currentTime + 0.05;
    while (this.nextAt < x.currentTime + 0.2) {
      const i = this.beat++, ch = m.ch[Math.floor(i / 8) % 4], at = this.nextAt, s = i % 8;
      const put = (n, len, wave, vol) => { const g = x.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, at + len); g.connect(this.master); this._osc(N(n), wave, at, len, g, 0); };
      if ((i * 5 + (i >> 3)) % 8 !== 3) put(m.root + ch[[0, 1, 2, 3, 2, 1, 3, 2][s]] + 12 * ((i >> 5) % 2 && s % 4 === 2 ? 1 : 0), step * 2.6, m.wave, m.vol);
      if (m.bass && s % 2 === 0) put(m.root - 24 + ch[0] + (s === 6 ? 7 : 0), step * 1.6, 'triangle', m.vol * 1.9);
      else if (!m.bass && s === 0) put(m.root - 12 + ch[0], step * 7, 'sine', m.vol * 1.2);
      if (m.hat && s % 2) { const b = x.createBufferSource(), g = x.createGain(), q = x.createBiquadFilter(); b.buffer = this.noise; q.type = 'highpass'; q.frequency.value = 7000; g.gain.setValueAtTime(0.035, at); g.gain.exponentialRampToValueAtTime(0.0005, at + 0.05); b.connect(q); q.connect(g); g.connect(this.master); b.start(at); b.stop(at + 0.06); }
      this.nextAt += step;
    }
  }
}
export const SILENT = { play() {}, note() {}, bgm() {}, tick() {}, resume() {}, mute() {} };
