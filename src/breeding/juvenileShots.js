import { getCreature } from '../expedition/creatureData.js';
import { generatePreviews } from '../core/previewRenderer.js';
import { shortUrl, thumbKey } from '../core/thumbCache.js';
import { loadMany, saveMany } from '../water/waveCache.js';

/** 幼体モデル（juvenile/）の読み込みと画像。データが大きいので、保育の段階の子がいるときに初めて読む */
export const JUVENILE_REV = 1; // 形の作り方（juvenile/*.js）を変えたら上げる（端末の画像を撮り直す合図。種ごとの値の変更は自動で分かる）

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

const urls = new Map(); // 種id → 画像の URL
const asked = new Set();
let queue = [];
let busy = false;
let onReady = () => {};
export const setJuvenileShotsReady = (fn) => (onReady = fn);

const dispose = (o) => o.traverse((m) => m.material?.dispose?.()); // 形は種ごとの共有なので捨てない

async function run() {
  busy = true;
  try {
    juveniles();
    const J = await wait;
    if (!J) {
      for (const id of queue.splice(0)) asked.delete(id);
      return;
    }
    while (queue.length) {
      const list = queue.splice(0, 12).filter(J.hasJuvenile).map((id) => ({ id, key: `thumb:j:${id}:${JUVENILE_REV}:${thumbKey('j', { id, look: J.juvenileData(id) })}` }));
      const found = await loadMany(list.map((d) => d.key));
      const rest = list.filter((d) => typeof found.get(d.key) !== 'string');
      const shots = rest.length ? await generatePreviews(rest, (d) => J.buildJuvenile(d.id), { dispose, transparent: true }) : new Map();
      for (const d of list) {
        const url = shots.get(d.id) ?? found.get(d.key);
        if (url) urls.set(d.id, shortUrl(url));
      }
      if (list.length) onReady();
      await saveMany(rest.filter((d) => shots.has(d.id)).map((d) => [d.key, shots.get(d.id)]));
    }
  } catch (err) {
    console.warn(err); // 撮れなければ親の画像のまま
  } finally {
    busy = false;
  }
}

/** 幼体の画像の URL。まだ無ければ '' を返して撮影を頼む（撮れたら onReady）。幼体のモデルが無い種はずっと '' */
export function juvenileShot(id) {
  if (!asked.has(id) && getCreature(id)) {
    asked.add(id);
    queue.push(id);
    if (!busy) run();
  }
  return urls.get(id) ?? '';
}
