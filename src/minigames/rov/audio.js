// WebAudio だけで鳴らす簡易効果音（外部ファイルなし）
export class Sfx {
  constructor() { this.ctx = null; this.muted = false; }

  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = (this.ctx = new Ctx());
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(ctx.destination);

    // 吸引音: ノイズ → バンドパス
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 650; bp.Q.value = 0.7;
    this.suck = ctx.createGain();
    this.suck.gain.value = 0;
    src.connect(bp); bp.connect(this.suck); this.suck.connect(this.master);
    src.start();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.5, this.ctx.currentTime, 0.02);
    return this.muted;
  }

  setSuction(on) {
    if (this.ctx) this.suck.gain.setTargetAtTime(on ? 0.22 : 0, this.ctx.currentTime, 0.06);
  }

  beep(freq, dur = 0.12, type = 'sine', vol = 0.3, delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  catch(combo, rare) {
    const f = 620 + Math.min(combo, 6) * 70;
    this.beep(f, 0.1, 'triangle', 0.3);
    this.beep(f * 1.5, 0.16, 'triangle', 0.3, 0.08);
    if (rare) this.beep(f * 2, 0.3, 'triangle', 0.3, 0.18);
  }
  grab() { this.beep(240, 0.08, 'square', 0.1); }
  miss() { this.beep(150, 0.12, 'square', 0.1); }
  ping() { this.beep(1500, 0.7, 'sine', 0.05); }
  tick() { this.beep(880, 0.06, 'square', 0.08); }
  end() { this.beep(440, 0.5, 'sawtooth', 0.15); this.beep(330, 0.8, 'sawtooth', 0.15, 0.25); }
}
