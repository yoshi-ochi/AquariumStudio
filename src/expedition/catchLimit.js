import { CATCH } from './catchTable.js';
import { METHODS, SPECIES_METHODS } from './fishingData.js';
import { isWild } from './exclusive.js';
import { isSlugCatch } from './speciesCategories.js';

/**
 * 採取地ごとの漁法と、漁法ごとに捕れる種の上限（2026-12-24 ユーザーの決定）。通常の隊とウミウシモードの隊で、それぞれこの数まで。
 * どの採取地の何の漁法で何が捕れるかは catchTable.js（npm run catch:plan が作る表）で決まる。
 * 種のデータの at・methods は「分布する所」と「獲れる漁法」で、表を作る元になる（そのまま全部は載らない）。
 * 表にまだ無い種（追加したばかりの種・管理者や配信で足した種）は、上限に空きのある漁法に載る。空きが無ければ、その採取地では捕れない。
 */
export const MAX_METHODS = 5;
export const MAX_CATCH = 10;

/** 採取地 → { 漁法: [種の id] } */
export const TABLE = Object.fromEntries(Object.entries(CATCH).map(([place, m]) => [place, Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.split(' ')]))]));
/** 表に載っている種 → 漁法 */
const LISTED = new Map();
for (const m of Object.values(TABLE)) for (const [k, ids] of Object.entries(m)) for (const id of ids) LISTED.set(id, (LISTED.get(id) ?? new Set()).add(k));
export const isListed = (id) => LISTED.has(id);

/** その採取地で、種の一覧 ids（通常かウミウシのどちらか）を漁法に分ける：[{ id: 漁法, catches: [種の id] }] */
export function allot(placeId, ids) {
  const pool = new Set(ids);
  const out = new Map();
  const placed = new Set();
  for (const [k, list] of Object.entries(TABLE[placeId] ?? {})) {
    const catches = list.filter((id) => pool.has(id) && SPECIES_METHODS[id]?.includes(k)).slice(0, MAX_CATCH);
    if (!catches.length || out.size >= MAX_METHODS) continue;
    out.set(k, catches);
    for (const id of catches) placed.add(id);
  }
  for (const id of pool) {
    if (placed.has(id)) continue;
    for (const k of SPECIES_METHODS[id] ?? []) {
      const list = out.get(k);
      if (list ? list.length < MAX_CATCH : out.size < MAX_METHODS) list ? list.push(id) : out.set(k, [id]);
    }
  }
  return METHODS.filter((m) => out.has(m.id)).map((m) => ({ id: m.id, catches: out.get(m.id) }));
}

/** 表の漁法を、種の漁法（SPECIES_METHODS）に足す。モデルのある種がそろったあとに1回だけ呼ぶ */
export function addListedMethods(ids) {
  for (const id of ids) if (LISTED.has(id)) SPECIES_METHODS[id] = [...new Set([...(SPECIES_METHODS[id] ?? []), ...LISTED.get(id)])];
}

/** 採取地で捕る種 c に、分布する採取地（c.range）を記録する。捕れる採取地を絞っても、水温・深海・川の判定が変わらないようにする。記録があれば変えない */
export function recordRange(creatures, places, min) {
  const open = [...places.filter((d) => d.pool.length >= min), ...places.filter((d) => d.pool.length < min)];
  for (const c of creatures.filter(isWild)) {
    const at = c.range ? [] : open.filter((d) => d.pool.includes(c.id)).map((d) => d.id);
    if (at.length) Object.defineProperty(c, 'range', { value: at, writable: true, configurable: true }); // 列挙しない：種のデータの中身から決める配信サムネイルの版（thumbCache.js）を変えないため
  }
}

/** 表のとおりに採取地の種を入れ替える（表に無い種は、分布する採取地に残す） */
export function applyTable(places, alive) {
  for (const d of places) {
    const listed = Object.values(TABLE[d.id] ?? {}).flat();
    d.pool = [...new Set([...listed, ...d.pool.filter((id) => !LISTED.has(id))])].filter((id) => alive.has(id));
  }
}

/** 上限に収まらず、どの漁法でも捕れない種を採取地から外す */
export function limitPools(places, creatures) {
  const slugs = new Set(creatures.filter(isSlugCatch).map((c) => c.id));
  for (const d of places) {
    const keep = new Set([false, true].flatMap((s) => allot(d.id, d.pool.filter((id) => slugs.has(id) === s)).flatMap((m) => m.catches)));
    d.pool = d.pool.filter((id) => keep.has(id));
  }
}
