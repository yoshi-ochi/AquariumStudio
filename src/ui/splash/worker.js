import { SplashScene } from './scene.js';

/** スプラッシュの絵を裏のスレッドで描く（host.js から使う）。館の組み立てで画面のスレッドが止まっていても動き続ける */
let scene = null;

self.onmessage = ({ data }) => {
  if (data.type === 'start') {
    scene = new SplashScene(data.canvas, data.size); // 失敗は host.js の onerror へ
    self.postMessage('ready');
  } else if (data.type === 'resize') scene?.resize(data.width, data.height);
  else if (data.type === 'stop') {
    scene?.dispose();
    self.close();
  }
};
