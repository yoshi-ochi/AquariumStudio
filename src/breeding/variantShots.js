import { getCreature } from '../expedition/creatureData.js';
import { buildCreature } from '../expedition/creatureBuilder.js';
import { generatePreviews } from '../core/previewRenderer.js';
import { kindRev } from './variantKinds.js';
import { shortUrl, thumbKey } from '../core/thumbCache.js';
import { loadMany, saveMany } from '../water/waveCache.js';

/** 色違いの画像。手に入れた物だけ、初めて出すときに端末で撮って保存する（配信はしない） */
const urls = new Map(); // `種id|種類` → 画像の URL
const asked = new Set();
let queue = [];
let busy = false;
let onReady = () => {};
export const setVariantShotsReady = (fn) => (onReady = fn);

const dispose = (o) => o.traverse((m) => m.material?.dispose?.()); // 形は種類ごとの共有なので捨てない
const cacheKey = (d) => `thumb:v:${d.id}:${thumbKey('c', d.c)}${kindRev(d.kind)}`;

async function run() {
  busy = true;
  try {
    await null; // 同じ描画で頼まれた分をまとめる
    while (queue.length) {
      const list = queue.splice(0, 24);
      const found = await loadMany(list.map(cacheKey));
      const rest = list.filter((d) => typeof found.get(cacheKey(d)) !== 'string');
      const shots = rest.length ? await generatePreviews(rest, (d) => buildCreature(d.c, d.kind), { dispose, transparent: true }) : new Map();
      for (const d of list) {
        const url = shots.get(d.id) ?? found.get(cacheKey(d));
        if (url) urls.set(d.id, shortUrl(url));
      }
      onReady();
      await saveMany(rest.filter((d) => shots.has(d.id)).map((d) => [cacheKey(d), shots.get(d.id)]));
    }
  } catch (err) {
    console.warn(err); // 撮れなければふつうの色の画像のまま
  } finally {
    busy = false;
  }
}

/** 画像の URL。まだ無ければ '' を返して撮影を頼む（撮れたら onReady） */
export function variantShot(id, kind) {
  const key = `${id}|${kind}`;
  if (!asked.has(key)) {
    asked.add(key);
    queue.push({ id: key, c: getCreature(id), kind });
    if (!busy) run();
  }
  return urls.get(key) ?? '';
}
