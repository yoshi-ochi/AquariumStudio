/**
 * iPhone の消音（マナー）モードでも、本体のスピーカーから鳴らすための「鍵」。
 * iPhone は、Web Audio だけで鳴らしている間は消音モードに従い、Web Audio を通さない `<audio>` が鳴っている間は従わない。
 * そこで、聞こえない大きさの短い音（public/audio/quiet.mp3）を `<audio>` のまま流し続ける。BGM と水槽の音も一緒に鳴るようになる。
 * Web Audio に通したり、muted・音量 0 にしたりすると効かない。
 */
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

export class SpeakerKey {
  /** @param {{ url: string, enabled?: boolean }} o enabled：iPhone・iPad だけで使う */
  constructor({ url, enabled = IOS }) {
    this.url = url;
    this.enabled = enabled;
    this.el = null;
  }

  /** 利用者の操作の中で呼ぶ（断られたら次の操作でやり直す）。鳴り始めたら onPlay を呼ぶ */
  start(onPlay) {
    if (!this.enabled) return;
    if (!this.el) {
      this.el = new Audio();
      this.el.loop = true;
      this.el.preload = 'auto';
      this.el.disableRemotePlayback = true;
      this.el.src = this.url;
    }
    if (this.el.paused) this.el.play().then(onPlay).catch(() => {});
  }

  stop() {
    this.el?.pause();
  }
}
