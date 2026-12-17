/**
 * 漁法の PR リールの素材を撮る：ゲームの「漁の様子」（src/expedition/fishingScene.js）を、時刻を止めて1コマずつ進めて写す。
 * 舞台・船・網・魚群・カメラの動きはゲームと同じコード。下の説明カードと上の題は写さない（字幕は編集で重ねる）。
 * 進む速さだけ変えられる（speed。ゲームは 1）。
 *
 * 使い方（開発サーバー dev-reel で /privacy.html を開き、コンソールから。コマは localhost:5297 の受け取りへ送る）：
 *   const { createGearReel } = await import('/tools/reel/gearReel.js');
 *   const reel = createGearReel('bouke');
 *   await reel.still(2, 0.5, 'st/a.jpg');     // 作業 2（0 始まり）の半分の時点を1枚
 *   await reel.capture('bouke/', 1.25);        // 全作業を 1.25 倍の速さで（30コマ/秒）。戻り値は作業ごとの始まりのコマ
 */
import { FishingScene } from '/src/expedition/fishingScene.js';

export const FPS = 30;
const W = 1080;
const H = 1920;
const RECV = 'http://localhost:5297/';

export function createGearReel(methodId, { water = 'sea', zoom = 1, lift = 0.1, filter = 'none' } = {}) {
  // ゲームと同じ画面の形（540×960 の縦長を2倍の細かさで）
  const el = document.createElement('section');
  el.id = 'fishing-scene';
  el.style.cssText = `position:fixed;left:0;top:0;width:${W / 2}px;height:${H / 2}px;z-index:9999;background:#0a2438`;
  document.body.append(el);
  const fs = new FishingScene(el);
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const ctx = out.getContext('2d');
  let now = 0;
  const clock = performance.now.bind(performance);

  /** 最初から始め直す（描画はこちらで1コマずつ進める） */
  function reset() {
    fs.play(methodId, '', water);
    fs.renderer.setAnimationLoop(null);
    fs.renderer.setPixelRatio(2);
    fs._resize();
    // 寄り：注視点はそのまま、カメラの距離だけ縮める。lift は景色を上へ寄せる割合（ゲームは 0.1）
    fs.view.far *= zoom;
    fs.view.camera.setViewOffset(W / 2, H / 2, 0, (H / 2) * lift, W / 2, H / 2);
    fs.view.camera.updateProjectionMatrix();
    el.querySelectorAll('.fs-top, .fs-card').forEach((e) => (e.style.display = 'none'));
    now = 0;
    fs.last = 0;
  }

  /** dt 秒進めて1コマ描き、出力のキャンバスへ写す */
  function tick(dt) {
    now += dt * 1000;
    performance.now = () => now;
    try {
      fs._frame();
    } finally {
      performance.now = clock;
    }
    ctx.filter = filter;
    ctx.drawImage(fs.renderer.domElement, 0, 0, W, H);
    ctx.filter = 'none';
  }

  const send = async (name, quality = 0.93) => (await fetch(`${RECV}?name=${name}`, { method: 'POST', body: out.toDataURL('image/jpeg', quality).split(',')[1] })).text();

  /** 作業 step の進み p（0〜1）まで進めた1枚 */
  async function still(step, p, name) {
    reset();
    const steps = fs.method.steps;
    for (let i = 0; i < 4000 && (fs.stepIndex < step || (fs.stepIndex === step && fs.stepTime / steps[step].sec < p)); i++) tick(1 / FPS);
    return send(name, 0.85);
  }

  /** 全作業を撮る。speed はゲームに対する速さ。戻り値は作業ごとの始まりのコマ番号 */
  async function capture(dir = '', speed = 1) {
    reset();
    const steps = fs.method.steps;
    const starts = [0];
    let n = 0;
    let done = false;
    const finish = fs._complete.bind(fs);
    fs._complete = () => (done = true);
    while (!done && n < 6000) {
      const before = fs.stepIndex;
      tick(speed / FPS);
      if (done) break;
      if (fs.stepIndex !== before) starts.push(n);
      await send(`${dir}f_${String(n).padStart(4, '0')}.jpg`);
      n++;
    }
    fs._complete = finish;
    return { frames: n, starts, titles: steps.map((s) => s.title) };
  }

  return { reset, tick, still, capture, canvas: out, scene: fs };
}
