/**
 * 音の土台（#353）：AudioContext と出口の音量、鳴らし始め、裏に回ったときの停止と戻ったときの再開。
 * ・ブラウザは利用者の操作の前に音を出せないので、最初のタップ（キー）で AudioContext を作って始める。
 *   戻ったときの再開や着信のあとの中断（interrupted）で resume が効かなかったときも、次のタップでやり直す。
 * ・iPhone（Safari 16.4〜・アプリ）では種類を playback にして、本体が消音（マナー）モードでもスピーカーから鳴らす。
 *   ほかのアプリの音楽は止まるので、音の設定をどちらもオフにしている間は ambient にして止めない。
 */
const AC = window.AudioContext || window.webkitAudioContext;

export class AudioCore {
  constructor() {
    this.ctx = null;
    this.out = null;
    this.hidden = document.hidden;
    /** 操作のたび（鳴らし始め・やり直し）と、裏に回ったときに呼ぶ */
    this.onWake = null;
    this.onSleep = null;
    const wake = () => this.wake();
    for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, wake, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => this._visibility());
  }

  /** 音の設定がどれかオンか（iPhone の音の種類を決める） */
  setAudible(on) {
    try {
      if ('audioSession' in navigator) navigator.audioSession.type = on ? 'playback' : 'ambient';
    } catch {
      /* 対応していない環境 */
    }
  }

  get running() {
    return this.ctx?.state === 'running' && !this.hidden;
  }

  /** 利用者の操作の中で呼ぶ（それ以外から呼んでも、始められなければ次の操作で始まる） */
  wake() {
    if (this.hidden || !AC) return;
    if (!this.ctx) {
      try {
        this.ctx = new AC({ latencyHint: 'playback' });
      } catch {
        return;
      }
      this.out = this.ctx.createGain();
      this.out.connect(this.ctx.destination);
    }
    // resume は操作の外だと返ってこないことがある（iPhone）ので待たない
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    this.onWake?.();
  }

  _visibility() {
    this.hidden = document.hidden;
    if (!this.ctx) return;
    if (this.hidden) {
      this.onSleep?.();
      this.ctx.suspend().catch(() => {});
    } else this.wake();
  }

  /** 出口の音量（なめらかに変える） */
  setVolume(v) {
    if (this.out) this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.15);
  }
}
