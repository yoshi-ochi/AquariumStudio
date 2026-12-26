import { isWild, markExclusive } from '../expedition/exclusive.js';
import { CREATURES, DESTINATIONS, HIDDEN_PLACES, RETIRED_PLACES, getCreature, recomputeDerived } from '../expedition/creatureData.js';
import { ANATOMY } from '../expedition/creatureAnatomy.js';
import { SPECIES_METHODS } from '../expedition/fishingData.js';
import { NOTES } from '../expedition/creatureNotes.js';
import { ID_BEH } from '../expedition/behaviorData.js';
import { FORMS } from '../expedition/creatureForms.js';
import { MIN_POOL } from '../expedition/speciesRoster.js';
import { limitPools, recordRange } from '../expedition/catchLimit.js';
import { refreshBase } from '../expedition/creatureConfig.js';

/**
 * 配信で届いた生き物（tools/content/contentPack.mjs の species/<id>.json）を、組み込みのデータに加える。
 * 管理者設定の反映（loadCreatureConfig）より前に呼ぶ。
 */

// このアプリが組み立てられる体形（組み込みの種が使っている形と、FORMS の形）
let knownForms = null;
const formsOfApp = () => (knownForms ??= new Set([...Object.keys(FORMS), ...CREATURES.map((c) => c.form)]));
const findPlace = (id) => DESTINATIONS.find((d) => d.id === id) ?? HIDDEN_PLACES.find((d) => d.id === id);

/** 1種を加える。加えられない（もう居る・形を作れない・中身が壊れている）ときは false */
export function addSpecies(entry, placeDefs = new Map()) {
  const { def, anatomy, lite, methods, note, beh, at } = entry ?? {};
  if (!def?.id || typeof def.name !== 'string' || !anatomy || typeof anatomy !== 'object' || getCreature(def.id) || !formsOfApp().has(def.form)) return false;
  ANATOMY[def.id] = anatomy;
  if (lite) ANATOMY[`${def.id}__lite`] = lite;
  CREATURES.push({ ...def, remote: true });
  if (Array.isArray(methods) && methods.length && !SPECIES_METHODS[def.id]) SPECIES_METHODS[def.id] = [...methods];
  if (note && !NOTES[def.id]) NOTES[def.id] = note;
  if (beh && !ID_BEH[def.id]) ID_BEH[def.id] = beh;
  for (const id of Array.isArray(at) ? at : []) {
    let place = findPlace(id);
    // まだアプリに無い採取地は、捕れる種がそろうまで隠しておく
    if (!place && placeDefs.has(id) && !RETIRED_PLACES.some((d) => d.id === id)) HIDDEN_PLACES.push((place = { ...placeDefs.get(id), pool: [], remote: true }));
    if (place && !place.pool.includes(def.id)) place.pool.push(def.id);
  }
  return true;
}

/** 加え終わったら呼ぶ：捕れる種がそろった採取地を地図に出し、派生値と管理者設定の土台を作り直す */
export function finishSpecies() {
  markExclusive(CREATURES, [...DESTINATIONS, ...HIDDEN_PLACES]);
  recordRange(CREATURES, [...DESTINATIONS, ...HIDDEN_PLACES], MIN_POOL);
  const alive = new Set(CREATURES.filter(isWild).map((c) => c.id));
  for (const d of [...DESTINATIONS, ...HIDDEN_PLACES]) d.pool = d.pool.filter((id) => alive.has(id));
  limitPools([...DESTINATIONS, ...HIDDEN_PLACES], CREATURES); // 漁法5つ・1漁法10種まで
  for (let i = HIDDEN_PLACES.length - 1; i >= 0; i--) if (HIDDEN_PLACES[i].pool.length >= MIN_POOL) DESTINATIONS.push(...HIDDEN_PLACES.splice(i, 1));
  recomputeDerived();
  refreshBase();
}

/** 開発用：古いアプリを再現するため、指定した種を組み込みのデータから外す（remoteContent.js の aq-content-test） */
export function forgetSpecies(ids) {
  const set = new Set(ids);
  for (let i = CREATURES.length - 1; i >= 0; i--) if (set.has(CREATURES[i].id)) CREATURES.splice(i, 1);
  for (const id of set) {
    delete ANATOMY[id];
    delete ANATOMY[`${id}__lite`];
  }
  for (const d of [...DESTINATIONS, ...HIDDEN_PLACES]) d.pool = d.pool.filter((id) => !set.has(id));
  for (let i = DESTINATIONS.length - 1; i >= 0; i--) if (DESTINATIONS[i].pool.length < MIN_POOL) HIDDEN_PLACES.push(...DESTINATIONS.splice(i, 1));
  knownForms = null;
  refreshBase();
}
