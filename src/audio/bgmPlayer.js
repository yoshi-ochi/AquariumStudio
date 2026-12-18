/**
 * 館内 BGM を流す（#353）。曲は `<audio>` 2つで交互に鳴らす（丸ごと展開しないので、メモリは小さい）。
 * ファイルは「曲（loop 秒）＋余韻」。1つ目が loop 秒まで来たら2つ目を頭から鳴らし、1つ目の余韻と重ねてつなぐ。
 * 音量は Web Audio の GainNode で決める（iPhone は `<audio>` の音量を JS から変えられない）。
 */
const FADE_IN = 2.5;
const FADE_OUT = 1.0;

export class BgmPlayer {
  constructor(core, { url, loop }) {
    Object.assign(this, { core, url, loop });
    this.els = [];
    this.cur = 0;
    this.want = false;
    this.level = 1;
    this.gain = null;
    this._stopTimer = 0;
  }

  _build() {
    const ctx = this.core.ctx;
    this.gain = ctx.createGain();
    this.gain.gain.value = 0;
    this.gain.connect(this.core.out);
    for (let i = 0; i < 2; i++) {
      const el = new Audio();
      el.preload = i === 0 ? 'auto' : 'none';
      el.src = this.url;
      try {
        ctx.createMediaElementSource(el).connect(this.gain);
      } catch {
        this.direct = true; // Web Audio に通せない環境：要素の音量で鳴らす
      }
      this.els.push(el);
    }
    this.primed = false;
  }

  get playing() {
    return this.els.some((el) => !el.paused);
  }

  /** 流したいか（設定の入・切）。音は操作のあと（core.ctx ができてから）鳴る */
  setWanted(on) {
    this.want = on;
    if (on) this.resume();
    else this._fadeOut();
  }

  /** 音量（0〜1。BGM を下げるときにも使う） */
  setLevel(v) {
    this.level = v;
    if (this.gain && this.want) this.gain.gain.setTargetAtTime(v, this.core.ctx.currentTime, 0.4);
    if (this.direct) this.els.forEach((el) => (el.volume = Math.min(1, v)));
  }

  /** 操作のたびと戻ったときに呼ぶ：流したいのに止まっていれば鳴らす */
  resume() {
    if (!this.want || !this.core.ctx || this.core.hidden) return; // ctx の再開（resume）を待たずに鳴らす（操作の中で play() を呼ぶため）
    if (!this.gain) this._build();
    clearTimeout(this._stopTimer);
    // iPhone の Safari は要素ごとに操作の中で一度 play() が要る。2つ目は音を消して一度だけ鳴らして止める
    if (!this.primed) {
      this.primed = true;
      const b = this.els[1 - this.cur];
      b.muted = true;
      b.play().then(() => {
        if (!b.ended && b.currentTime < this.loop / 2 && b !== this.els[this.cur]) b.pause();
        b.muted = false;
      }).catch(() => (b.muted = false));
    }
    const a = this.els[this.cur];
    if (a.paused) {
      a.play().catch(() => {});
      const g = this.gain.gain;
      const t = this.core.ctx.currentTime;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(this.level, t + FADE_IN);
    }
  }

  /** 裏に回ったとき：止める（位置はそのまま） */
  sleep() {
    this.els.forEach((el) => el.pause());
  }

  _fadeOut() {
    if (!this.gain) return;
    const t = this.core.ctx.currentTime;
    this.gain.gain.setTargetAtTime(0, t, FADE_OUT / 4);
    clearTimeout(this._stopTimer);
    this._stopTimer = setTimeout(() => !this.want && this.sleep(), FADE_OUT * 1000 + 200);
  }

  /** 毎コマ：曲の終わりで次の回を重ねて鳴らす */
  tick() {
    if (!this.want || !this.gain) return;
    const a = this.els[this.cur];
    if (a.paused || a.currentTime < this.loop) return;
    const b = this.els[1 - this.cur];
    b.currentTime = 0;
    b.play().catch(() => {});
    this.cur = 1 - this.cur;
  }
}
