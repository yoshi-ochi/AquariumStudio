/**
 * 配信サムネイルを作り直す（開発用）。水槽・オブジェ・生き物を撮影し、WebP と manifest.json を
 * 受け取りサーバー（localhost:5199 → public/thumbs/）へ送る。コミットして本番へ反映すると配信される。
 * 使い方（npm run dev 中のブラウザのコンソール）:
 *   const { bakeThumbs } = await import('/tools/thumbs/bakeThumbs.js');
 *   await bakeThumbs({ onlyMissing: true }); // いまの manifest に無い物・版が変わった物だけ撮る（種を足したあとはこれ）
 *   await bakeThumbs();                      // 全部を撮り直す（撮り方を変えて THUMB_REV を上げたとき）
 * 全部を撮り直すと、乱数で形が決まる水草・サンゴなどは版が同じでも画像のバイトが変わり、差分に入る。
 */
import { generatePreviews } from '/src/core/previewRenderer.js';
import { thumbKey, thumbFile, loadThumbManifest } from '/src/core/thumbCache.js';
import { ALL_DEFS } from '/src/tanks/tankData.js';
import { CREATURES } from '/src/expedition/creatureData.js';
import { buildObject, disposeObject } from '/src/tanks/tankBuilder.js';
import { SKIN_SAMPLES, buildSkinSample } from '/src/decor/skinSample.js';
import { buildCreature } from '/src/expedition/creatureBuilder.js';

const RECV = 'http://localhost:5199/';
const send = (name, b64) => fetch(`${RECV}?name=${encodeURIComponent(name)}`, { method: 'POST', body: b64 });

export async function bakeThumbs({ onProgress = () => {}, onlyMissing = false } = {}) {
  const old = onlyMissing ? await loadThumbManifest() : null;
  const manifest = { d: {}, c: {}, s: {} };
  const baked = [];
  const jobs = [['d', ALL_DEFS, buildObject], ['c', CREATURES, buildCreature], ['s', SKIN_SAMPLES, buildSkinSample]];
  for (const [kind, defs, build] of jobs) {
    for (const def of defs) manifest[kind][def.id] = thumbKey(kind, def);
    const todo = defs.filter((def) => old?.[kind]?.[def.id] !== manifest[kind][def.id]);
    const shots = await generatePreviews(todo, build, { dispose: disposeObject, type: 'image/webp', quality: 0.82, transparent: kind === 'c', onProgress: (i, n) => onProgress(kind, i, n) });
    for (const def of todo) {
      await send(thumbFile(kind, def.id), shots.get(def.id).split(',')[1]);
      baked.push(thumbFile(kind, def.id));
    }
  }
  await send('manifest.json', btoa(JSON.stringify(manifest)));
  return { objects: Object.keys(manifest.d).length, creatures: Object.keys(manifest.c).length, baked };
}
