/** 合成した効果音と短い伴奏（音の素材ファイルを使わない）。最初のタップのあと resume() で鳴らす */
const N = (n) => 440 * 2 ** ((n - 69) / 12);
/** 1音：[高さ（'n' は雑音）, 長さ, 波形（雑音は中心の高さ）, 音量, 行き先の高さ, 遅れ] */
const FX = {
  ui: [[660, 0.05, 'triangle', 0.18]],
  tick: [[880, 0.04, 'square', 0.06]],
  no: [[180, 0.12, 'square', 0.09]],
  good: [[784, 0.08, 'triangle', 0.25], [1175, 0.12, 'triangle', 0.22, 0, 0.06]],
  coin: [[988, 0.06, 'square', 0.09], [1319, 0.16, 'square', 0.09, 0, 0.06]],
  hit: [[160, 0.12, 'square', 0.18, 60], ['n', 0.1, 900, 0.22]],
  shot: [['n', 0.07, 3200, 0.12], [900, 0.06, 'sine', 0.12, 300]],
  creak: [[110, 0.35, 'sawtooth', 0.12, 62], ['n', 0.2, 300, 0.2, 0, 0.05]],
  boom: [['n', 0.5, 420, 0.5], [90, 0.4, 'sine', 0.4, 36]],
  up: [[523, 0.09, 'triangle', 0.25], [659, 0.09, 'triangle', 0.25, 0, 0.08], [784, 0.09, 'triangle', 0.25, 0, 0.16], [1047, 0.26, 'triangle', 0.25, 0, 0.24]],
  win: [[523, 0.14, 'triangle', 0.25], [659, 0.14, 'triangle', 0.25, 0, 0.12], [784, 0.14, 'triangle', 0.25, 0, 0.24], [1047, 0.5, 'triangle', 0.28, 0, 0.36]],
  lose: [[392, 0.2, 'triangle', 0.25], [330, 0.2, 'triangle', 0.25, 0, 0.18], [262, 0.5, 'triangle', 0.25, 0, 0.36]],
};
/** 伴奏：和音（音階の番号）と速さ */
const MOOD = {
  deep: { bpm: 66, root: 50, ch: [[0, 7, 10, 14], [3, 7, 12, 15], [-2, 5, 10, 14], [0, 7, 12, 15]], wave: 'sine', vol: 0.085 },
  battle: { bpm: 132, root: 52, ch: [[0, 7, 12, 15], [0, 7, 12, 15], [8, 12, 15, 20], [10, 14, 17, 22]], wave: 'sawtooth', vol: 0.028, bass: true, hat: true },
};

export class Sound {
  constructor() { this.on = { se: true, bgm: true }; this.ctx = null; this.mood = null; this.last = {}; }
  resume() {
    const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      const x = this.ctx = new AC();
      this.master = x.createGain(); this.master.gain.value = 0.9; this.master.connect(x.destination);
      this.noise = x.createBuffer(1, x.sampleRate * 0.6, x.sampleRate);
      const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    // iPhone は着信などで interrupted になる
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }
  suspend() { this.ctx?.suspend().catch(() => {}); }
  get live() { return this.ctx?.state === 'running'; }
  /** pitch：半音の上げ下げ */
  play(name, { pitch = 0 } = {}) {
    if (!this.on.se || !this.live || !FX[name]) return;
    const x = this.ctx, k = 2 ** (pitch / 12);
    if (x.currentTime - (this.last[name] ?? -1) < 0.03) return;
    this.last[name] = x.currentTime;
    for (const [f, len, a, vol, to = 0, delay = 0] of FX[name]) {
      const at = x.currentTime + delay, g = this._env(at, vol, len, 0);
      if (f === 'n') this._noise('bandpass', a, at, len, g); else this._osc(f * k, a, at, len, g, to * k);
    }
  }
  _env(at, vol, len, attack) {
    const g = this.ctx.createGain();
    if (attack) { g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + attack); } else g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0006, at + len); g.connect(this.master);
    return g;
  }
  _osc(f, type, at, len, out, to) {
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at);
    if (to) o.frequency.exponentialRampToValueAtTime(to, at + len);
    o.connect(out); o.start(at); o.stop(at + len + 0.02);
  }
  _noise(type, freq, at, len, out) {
    const s = this.ctx.createBufferSource(), q = this.ctx.createBiquadFilter();
    s.buffer = this.noise; q.type = type; q.frequency.value = freq; q.Q.value = 0.8; s.connect(q); q.connect(out); s.start(at); s.stop(at + len);
  }
  bgm(mood) { const m = MOOD[mood] ?? null; if (m === this.mood) return; this.mood = m; this.beat = 0; this.nextAt = 0; }
  /** 毎コマ呼ぶ：少し先の音まで予約する */
  tick() {
    const m = this.mood;
    if (!m || !this.on.bgm || !this.live) return;
    const x = this.ctx, step = 30 / m.bpm;
    if (this.nextAt < x.currentTime) this.nextAt = x.currentTime + 0.05;
    while (this.nextAt < x.currentTime + 0.2) { this._beat(m, this.beat++, this.nextAt, step); this.nextAt += step; }
  }
  _beat(m, i, at, step) {
    const ch = m.ch[Math.floor(i / 8) % 4], s = i % 8;
    const put = (n, len, wave, vol) => this._osc(N(n), wave, at, len, this._env(at, vol, len, 0.02), 0);
    if ((i * 5 + (i >> 3)) % 8 !== 3) put(m.root + ch[[0, 1, 2, 3, 2, 1, 3, 2][s]] + 12 * ((i >> 5) % 2 && s % 4 === 2 ? 1 : 0), step * 2.6, m.wave, m.vol);
    if (m.bass && s % 2 === 0) put(m.root - 24 + ch[0] + (s === 6 ? 7 : 0), step * 1.6, 'triangle', m.vol * 1.9);
    else if (!m.bass && s === 0) put(m.root - 12 + ch[0], step * 7, 'sine', m.vol * 1.2);
    if (m.hat && s % 2) this._noise('highpass', 7000, at, 0.05, this._env(at, 0.035, 0.05, 0));
  }
}
