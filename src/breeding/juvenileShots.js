import { thumbKey } from '../core/thumbCache.js';
import { shotQueue } from './shotQueue.js';

/** 幼体モデル（juvenile/）の読み込みと画像。データが大きいので、保育の段階の子がいるときに初めて読む */
export const JUVENILE_REV = 2; // 形の作り方（juvenile/*.js）を変えたら上げる（端末の画像を撮り直す合図。種ごとの値の変更は自動で分かる）

let mod = null; // 読めた juvenile/index.js
let wait = null;
/** モデルを読み込む。読めていれば返し、まだなら null（読み込みを始める） */
export function juveniles() {
  // 失敗したら（通信が切れたなど）、しばらくしてから読み直す
  wait ??= import('./juvenile/index.js').then((m) => (mod = m)).catch((err) => {
    console.warn(err);
    setTimeout(() => (wait = null), 30000);
    return null;
  });
  return mod;
}

/** 幼体の画像の URL。まだ無ければ ''（撮れたら知らせる）。幼体のモデルが無い種はずっと '' */
export const juvenileShot = shotQueue({
  load: () => juveniles() ?? wait,
  has: (id, J) => J.hasJuvenile(id),
  key: (id, J) => `thumb:j:${id}:${JUVENILE_REV}:${thumbKey('j', { id, look: J.juvenileData(id) })}`,
  build: (id, J) => J.buildJuvenile(id),
  dispose: (o) => o.traverse((m) => m.material?.dispose?.()), // 形は種ごとの共有なので捨てない
});
