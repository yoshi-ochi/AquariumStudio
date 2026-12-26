import { getCreature } from '../expedition/creatureData.js';
import { generatePreviews } from '../core/previewRenderer.js';
import { shortUrl } from '../core/thumbCache.js';
import { loadMany, saveMany } from '../water/waveCache.js';

let onReady = () => {};
/** 繁殖の画像（幼体・妊娠中の親）が撮れたときに呼ぶ関数 */
export const setBreedShotsReady = (fn) => (onReady = fn);

/**
 * 端末で撮って保存する画像の列。最初に使うときに撮り、次からは保存した物を出す。
 * load：撮る準備（読めなければ null）、has：撮れる種か、key：保存先の名前、build：形、dispose：片付け
 * 返り値は、種id → 画像の URL（まだ無ければ '' を返して撮影を頼む）
 */
export function shotQueue({ load = async () => true, has = () => true, key, build, dispose }) {
  const urls = new Map();
  const asked = new Set();
  const queue = [];
  let busy = false;

  async function run() {
    busy = true;
    try {
      const ctx = await load();
      if (!ctx) {
        for (const id of queue.splice(0)) asked.delete(id);
        return;
      }
      while (queue.length) {
        const list = queue.splice(0, 12).filter((id) => has(id, ctx)).map((id) => ({ id, key: key(id, ctx) }));
        const found = await loadMany(list.map((d) => d.key));
        const rest = list.filter((d) => typeof found.get(d.key) !== 'string');
        const shots = rest.length ? await generatePreviews(rest, (d) => build(d.id, ctx), { dispose, transparent: true }) : new Map();
        for (const d of list) {
          const url = shots.get(d.id) ?? found.get(d.key);
          if (url) urls.set(d.id, shortUrl(url));
        }
        if (list.length) onReady();
        await saveMany(rest.filter((d) => shots.has(d.id)).map((d) => [d.key, shots.get(d.id)]));
      }
    } catch (err) {
      console.warn(err); // 撮れなければ、いつもの親の画像のまま
    } finally {
      busy = false;
    }
  }

  return (id) => {
    if (!asked.has(id) && getCreature(id)) {
      asked.add(id);
      queue.push(id);
      if (!busy) run();
    }
    return urls.get(id) ?? '';
  };
}
