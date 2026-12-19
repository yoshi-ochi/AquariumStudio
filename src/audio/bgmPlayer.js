/**
 * 館内 BGM を流す（#353）。曲は `<audio>` 2つで交互に鳴らす（丸ごと展開しないので、メモリは小さい）。
 * ファイルは「曲（loop 秒）＋余韻」。1つ目が loop 秒まで来たら2つ目を頭から鳴らし、1つ目の余韻と重ねてつなぐ。
 * 2つ目を鳴らせなかったときは、鳴っている方を頭へ戻して続ける（曲を止めない）。毎コマの tick が止まっていても、
 * 鳴っている要素の loop で頭へ戻る。音量は Web Audio の GainNode で決める（iPhone は `<audio>` の音量を JS から変えられない）。
 */
const FADE_IN = 2.5;
const FADE_OUT = 1.0;
const DIP = 0.25; // 鳴っている方を頭へ戻すときに、音を下げる・上げる秒
const WAIT = 1.5; // 次の回が鳴り始めるのを待つ秒。過ぎたら鳴っている方を頭へ戻す
const RETRY = 2000; // 思わず止まっていたときに、鳴らし直す間隔（ミリ秒）

export class BgmPlayer {
  constructor(core, { url, loop }) {
    Object.assign(this, { core, url, loop });
    this.els = [];
    this.trims = []; // 要素ごとの音量（準備の無音と、頭へ戻すとき）
    this.cur = 0;
    this.want = false;
    this.level = 1;
    this.gain = null;
    this.primed = false;
    this.turn = null; // 交代の途中か（null・'start'＝次の回を待っている・'rewind'＝頭へ戻している）
    this._stopTimer = 0;
    this._retryAt = 0;
  }

  _build() {
    const ctx = this.core.ctx;
    this.gain = ctx.createGain();
    this.gain.gain.value = 0;
    this.gain.connect(this.core.out);
    for (let i = 0; i < 2; i++) {
      const el = new Audio();
      el.preload = i === 0 ? 'auto' : 'none';
      el.loop = i === 0;
      el.src = this.url;
      const trim = ctx.createGain();
      trim.connect(this.gain);
      try {
        ctx.createMediaElementSource(el).connect(trim);
      } catch {
        this.direct = true; // Web Audio に通せない環境：要素の音量で鳴らす
      }
      this.els.push(el);
      this.trims.push(trim);
    }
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
    if (!this.primed && !this.turn) this._prime();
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

  /**
   * iPhone の Safari は、要素ごとに操作の中で一度 play() が要る。2つ目も無音で一度だけ鳴らして止める。
   * 指を触れた瞬間（pointerdown）は操作と認められず断られるので、通るまで操作のたびにやり直す。
   * muted にすると操作の外でも通ってしまい、準備できたか分からないので、音量 0 で鳴らす。
   */
  _prime() {
    const i = 1 - this.cur;
    const b = this.els[i];
    this.trims[i].gain.value = 0;
    if (this.direct) b.muted = true;
    b.play().then(() => {
      if (this.primed) return;
      this.primed = true;
      b.pause();
      b.currentTime = 0;
      b.muted = false;
      this.trims[i].gain.value = 1;
    }).catch(() => {});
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
    if (a.paused) {
      // 着信などで思わず止まった：操作を待たずに鳴らし直してみる
      const now = performance.now();
      if (!this.core.running || now < this._retryAt) return;
      this._retryAt = now + RETRY;
      this.resume();
      return;
    }
    if (this.turn === 'start' && a.currentTime > this.loop + WAIT) this._rewind();
    else if (!this.turn && a.currentTime >= this.loop) this._next();
  }

  /** 次の回を、もう一方の要素で頭から鳴らす。鳴ったのを確かめてから交代する */
  _next() {
    const i = 1 - this.cur;
    const [a, b] = [this.els[this.cur], this.els[i]];
    this.turn = 'start';
    this.trims[i].gain.value = 1;
    b.muted = false;
    b.currentTime = 0;
    b.play().then(() => {
      if (this.turn !== 'start') return b.pause(); // 待ちきれずに頭へ戻したあと
      this.turn = null;
      this.cur = i;
      this.primed = true;
      a.loop = false; // 余韻まで鳴ったら止まる
      b.loop = true;
    }).catch(() => {
      if (this.turn !== 'start') return;
      if (this.want && !this.core.hidden) this._rewind();
      else this.turn = null; // 止めたので断られた。戻ったときにやり直す
    });
  }

  /** 次の回を鳴らせない：鳴っている方を、音を一度下げて頭へ戻す。2つ目の準備もやり直す */
  _rewind() {
    this.turn = 'rewind';
    this.primed = false;
    const a = this.els[this.cur];
    const g = this.trims[this.cur].gain;
    g.setTargetAtTime(0, this.core.ctx.currentTime, DIP / 4);
    setTimeout(() => {
      a.currentTime = 0;
      g.setTargetAtTime(1, this.core.ctx.currentTime, DIP / 4);
      this.turn = null;
    }, DIP * 1000);
  }
}
