import { SplashScene } from './scene.js';
import { pixelRatio } from '../../core/quality.js';
import { watchSize } from '../../core/watchSize.js';

/** 裏のスレッドで WebGL を描けるか（iPhone は iOS 17 から。それより前は OffscreenCanvas が無いか、WebGL を使えない） */
function canUseWorker() {
  if (typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function' || !HTMLCanvasElement.prototype.transferControlToOffscreen) return false;
  try {
    const gl = new OffscreenCanvas(1, 1).getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/**
 * スプラッシュの絵を動かす。裏のスレッドで描き、使えない端末・始められなかったときは画面のスレッドで描く。
 * 戻り値の stop() で止めて片づける
 */
export function runSplashScene(canvas) {
  const box = canvas.parentElement; // キャンバスは CSS で親いっぱいに広がる
  const size = () => ({ width: box.clientWidth || window.innerWidth, height: box.clientHeight || window.innerHeight, pixelRatio: pixelRatio() });
  let worker = null;
  let scene = null;
  let stopped = false;

  const startWorker = () => {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    let ready = false;
    worker.onmessage = () => (ready = true);
    worker.onerror = (e) => {
      console.warn('splash worker', e.message);
      if (ready || stopped) return; // 動き出したあとの失敗は、絵が止まるだけ
      worker.terminate();
      worker = null;
      // 渡した canvas は取り戻せないので、新しい canvas に替えて画面のスレッドで描く
      const el = canvas.cloneNode();
      canvas.replaceWith(el);
      try {
        scene = new SplashScene(el, size());
      } catch (err) {
        console.warn(err); // 絵が無くても読み込みは続ける
      }
    };
    const off = canvas.transferControlToOffscreen();
    worker.postMessage({ type: 'start', canvas: off, size: size() }, [off]);
  };

  if (canUseWorker()) startWorker();
  else scene = new SplashScene(canvas, size());

  const onResize = () => {
    const { width, height } = size();
    if (worker) worker.postMessage({ type: 'resize', width, height });
    else scene?.resize(width, height);
  };
  const unwatch = watchSize(box, onResize);

  return {
    stop() {
      stopped = true;
      unwatch();
      worker?.postMessage({ type: 'stop' });
      scene?.dispose();
    },
  };
}
