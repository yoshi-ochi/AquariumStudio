import { ANATOMY } from './creatureAnatomy.js';
import { SPECIES_METHODS } from './fishingData.js';
import { NOTES } from './creatureNotes.js';
import { PLANNED, NEW_PLACES, MIN_POOL, plannedPlaceIds } from './speciesRoster.js';
import { RELEASES } from './speciesReleases.js';
import { isWild, markExclusive } from './exclusive.js';
import { BATCH_READY } from './batches/life.js';
import { addListedMethods, applyTable, limitPools, recordRange } from './catchLimit.js';

/**
 * モデルが出来た予定種を本番の魚種に加え、新しい採取地を捕れる種がそろったものだけ公開する。
 * creatureData.js の読み込み時に1回だけ呼ぶ（管理者設定の反映より前）。
 */
export const isModeled = (p) => !!ANATOMY[p.id] || p.model === true || BATCH_READY.has(p.id);

export function releaseModeled({ creatures, places, hidden }) {
  for (const p of PLANNED) {
    if (!isModeled(p) || creatures.some((c) => c.id === p.id)) continue;
    const { methods, note, model, at, ...c } = p;
    creatures.push(c);
    if (methods?.length && !SPECIES_METHODS[p.id]) SPECIES_METHODS[p.id] = [...methods];
    if (note && !NOTES[p.id]) NOTES[p.id] = note;
  }
  for (const c of creatures) if (RELEASES[c.id]) c.released = RELEASES[c.id];

  for (const d of NEW_PLACES) if (!places.some((x) => x.id === d.id)) places.push(structuredClone(d));
  // 後から足した予定種は、項目の at に書いた採取地に加わる
  for (const p of PLANNED) {
    if (!isModeled(p)) continue;
    for (const id of p.at ?? []) {
      const d = places.find((x) => x.id === id);
      if (d && !d.pool.includes(p.id)) d.pool.push(p.id);
    }
  }
  markExclusive(creatures, places);
  recordRange(creatures, places, MIN_POOL);
  const alive = new Set(creatures.filter(isWild).map((c) => c.id)); // スタンプ限定種とガチャの種は採取地に入れない
  // 捕れる種と漁法は、上限の中で割り当てた表のとおりにする（catchLimit.js）
  applyTable(places, alive);
  addListedMethods(alive);
  limitPools(places, creatures);
  // 捕れる種が少ない採取地は地図に出さない（予定種のモデルがそろったら出る）
  for (let i = places.length - 1; i >= 0; i--) if (places[i].pool.length < MIN_POOL) hidden.push(...places.splice(i, 1));
}

/** 予定種の状況（開発用：tools/species-release.mjs が使う） */
export const plannedStatus = () => PLANNED.map((p) => ({ id: p.id, name: p.name, modeled: isModeled(p), released: RELEASES[p.id] ?? null, places: plannedPlaceIds(p) }));
