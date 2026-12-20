/**
 * 曲の進み（秒）と、押したときにどの獲物を取るか。
 * 進みは performance.now() で数え、音はそれに合わせて鳴らす。iPhone は着信・イヤホンの抜き差しなどで音が止まることがあり、
 * 音の時計（AudioContext.currentTime）で数えるとゲームごと固まる。機種によっては音の時計が粗く、獲物の動きもがたつく。
 */
const sec = () => performance.now() / 1000;

export class SongClock {
  constructor(now = sec) {
    Object.assign(this, { now, t0: 0, pausedAt: 0, lat: 0, base: null, lastA: -1 });
  }

  /** delay 秒後に曲の頭が来るように始める */
  start(delay, lat = 0) {
    this.t0 = this.now() + delay;
    this.pausedAt = 0;
    this.base = null;
    this.lat = lat;
  }

  pause() {
    if (!this.pausedAt) this.pausedAt = this.now();
  }

  resume() {
    if (!this.pausedAt) return;
    this.t0 += this.now() - this.pausedAt;
    this.pausedAt = 0;
    this.base = null;
  }

  /** 曲の位置（音が耳に届くまでの遅れを引いたもの） */
  get pos() {
    return (this.pausedAt || this.now()) - this.t0 - this.lat;
  }

  /** 音の時計との差を合わせる。音が動いていれば true */
  sync(ac) {
    if (ac?.state !== 'running') {
      this.base = null;
      return false;
    }
    const a = ac.currentTime;
    if (a !== this.lastA) {
      const d = this.now() - a;
      this.base = this.base === null || Math.abs(d - this.base) > 0.2 ? d : this.base + (d - this.base) * 0.03;
      this.lastA = a;
    }
    return this.base !== null;
  }

  /** 曲の t 秒の音を鳴らす、音の時計の時刻（sync が true のときだけ使う） */
  audioTime(t) {
    return this.t0 + t - this.base;
  }
}

/**
 * 判定の幅に入っている獲物から1つ選ぶ。速い曲では幅が隣の獲物と重なるので、押した色と同じ獲物を先に、
 * その中でいちばん近いものを取る（前のヒトデや別の色を押したことにしない）。
 */
export function pickNote(notes, color, t, win) {
  let best = null;
  let bestRank = Infinity;
  for (const n of notes) {
    const d = Math.abs(n.t - t);
    if (n.st !== 0 || d > win) continue;
    const rank = d + (n.b === color ? 0 : 10);
    if (rank < bestRank) {
      best = n;
      bestRank = rank;
    }
  }
  return best;
}
