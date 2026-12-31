import { runSplashScene } from './splash/host.js';

/**
 * 起動の段階と、1本のバーの中で受け持つ範囲（0〜1）。段階の中の進み具合を全体に直して出し、バーは前にしか進まない。
 * 範囲は時間の目安（プレビューで測った）。撮影済みのサムネイル・計算済みの水面がある2回目からは、その段階は一瞬で過ぎる（バーはそこを飛ばす）。
 * 重い処理の続く所（館の用意・セーブの反映）は、paint() で1コマ描かせてから次へ進む（バーと文字を画面に出すため）
 */
const STAGES = {
  latest: [0, 0.3], // 新しい版を取る（iPhone アプリで、新しい版があるときだけ。取れたら最初から読み込み直す）
  data: [0, 0.05], // 生き物の設定・サムネイルの一覧を読む
  shots: [0.05, 0.25], // 配信に無いサムネイルを撮る（初回だけ）
  waves: [0.25, 0.3], // 水面の動き（初回だけ計算）
  setup: [0.3, 0.55], // 館の部品を用意する
  login: [0.55, 0.6], // ログインとセーブの読み込み
  rocks: [0.6, 0.9], // 岩の形を先に作る（岩の多い館で長い）
  apply: [0.9, 1], // セーブを館に反映する
};

/** 起動画面の文の下に出すボタン */
export function splashButton(label, text, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'primary splash-retry';
  b.textContent = text;
  b.onclick = onClick;
  label.after(b);
  return b;
}

/** 起動時スプラッシュ：ローポリの地球の周りを鯨類が層を分けて周回する（絵は splash/host.js が裏のスレッドで描く） */
export class Splash {
  /** still：絵を動かさない（軽い起動。core/bootGuard.js） */
  constructor({ root, canvas, bar, label, still = false }) {
    this.root = root;
    this.bar = bar;
    this.label = label;
    this.ratio = 0;

    this.view = still ? null : runSplashScene(canvas);
  }

  /** 文と、押すまで進まないボタンを出す */
  ask(text, button) {
    this.label.textContent = text;
    return new Promise((resolve) => {
      const b = splashButton(this.label, button, () => {
        b.remove();
        resolve();
      });
    });
  }

  /** 段階 stage（STAGES）の中の進み具合 r（0〜1）。text は今していること */
  step(stage, r = 0, text) {
    const [a, b] = STAGES[stage];
    this.setProgress(a + (b - a) * Math.min(1, Math.max(0, r)), text);
  }

  /** step() のあと、画面に1コマ描かせてから戻る（重い処理の前に、バーと文字を出しておく）。裏のタブで描かれないときも 100ms で進む */
  paint(stage, r, text) {
    this.step(stage, r, text);
    return this._painted();
  }

  /**
   * 途中で進み具合を出せない重い処理の前に呼ぶ：1コマ描かせ、処理の間は段階 stage の r まで ms ミリ秒かけてバーを進める
   * （transform の transition なので、画面のスレッドが止まっていても動く）
   */
  creep(stage, r, text, ms = 8000) {
    this.step(stage, r, text);
    this.bar.style.transitionDuration = `${ms}ms`;
    return this._painted();
  }

  _painted() {
    return new Promise((resolve) => {
      let done = false;
      const go = () => !done && ((done = true), setTimeout(resolve, 0));
      requestAnimationFrame(() => requestAnimationFrame(go));
      setTimeout(go, 100);
    });
  }

  /** ms ミリ秒かけて、段階 stage の進み具合 r までバーを滑らかに進める（最低限見せる時間の待ちに使う） */
  glide(stage, r, ms) {
    const [a, b] = STAGES[stage];
    const from = this.ratio;
    const to = a + (b - a) * r;
    const t0 = performance.now();
    return new Promise((resolve) => {
      const tick = () => {
        const k = ms > 0 ? Math.min(1, (performance.now() - t0) / ms) : 1;
        this.setProgress(from + (to - from) * k);
        if (k < 1) setTimeout(tick, 50);
        else resolve();
      };
      tick();
    });
  }

  /** 全体の進み具合（0〜1）。前より小さい値では戻さない */
  setProgress(ratio, text) {
    this.ratio = Math.max(this.ratio, ratio);
    this.bar.style.transitionDuration = '';
    this.bar.style.transform = `scaleX(${this.ratio.toFixed(4)})`;
    if (text) this.label.textContent = text;
  }

  /** フェードアウトして WebGL リソースを解放する */
  hide() {
    return new Promise((resolve) => {
      this.root.classList.add('fade');
      setTimeout(() => {
        this.view?.stop();
        this.root.remove();
        resolve();
      }, 850);
    });
  }
}
