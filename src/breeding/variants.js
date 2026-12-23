import { tidyKinds, dropKinds } from './variantKinds.js';

/**
 * 水槽に展示している色違いの数。tank.userData.variants = { 種id: { 種類: 匹数 } }（展示数の内数。種類は variantKinds.js）
 * 在庫側は expeditions.variants。出し入れは「ふつうの個体から先に」動かす。
 */
export const tankVariants = (t, id) => ({ ...t.userData.variants?.[id] });

function save(t, id, v) {
  if (Object.keys(v).length) (t.userData.variants ??= {})[id] = v;
  else if (t.userData.variants) {
    delete t.userData.variants[id];
    if (!Object.keys(t.userData.variants).length) delete t.userData.variants;
  }
}

/** セーブや共有から読んだ色違いの数を、いる種だけにそろえる */
export const loadVariants = (variants, creatures) => Object.fromEntries(Object.entries(variants)
  .filter(([id]) => creatures[id] > 0).map(([id, v]) => [id, tidyKinds(id, v)]).filter(([, v]) => Object.keys(v).length));

/** 水槽に色違いを加える（展示数はすでに増えていること） */
export function addTankVariants(t, id, moved) {
  if (!moved) return;
  const v = tankVariants(t, id);
  for (const [k, n] of Object.entries(moved)) if (n > 0) v[k] = (v[k] ?? 0) + n;
  save(t, id, v);
}

/** 水槽から n 匹戻すとき、一緒に戻る色違い（ふつうの個体から先に戻す）。水槽側の記録も減らす */
export function takeTankVariants(t, id, n) {
  const v = tankVariants(t, id);
  const plain = (t.userData.creatures?.[id] ?? 0) - Object.values(v).reduce((s, k) => s + k, 0);
  const moved = dropKinds(v, n - plain);
  save(t, id, v);
  return moved;
}

/** 水槽から1匹だけ、指定の色違いを戻す。戻せたら true（展示数も1減らす） */
export function takeOneVariant(t, id, kind) {
  const v = tankVariants(t, id);
  if (!(v[kind] > 0) || !(t.userData.creatures?.[id] > 0)) return false;
  if (!--v[kind]) delete v[kind];
  save(t, id, v);
  t.userData.creatures[id]--;
  if (!t.userData.creatures[id]) delete t.userData.creatures[id];
  return true;
}

/** 水槽を撤去するとき：中の生き物を色違いごと在庫へ戻す */
export function returnTankToStock(t, expeditions) {
  for (const [id, n] of Object.entries(t.userData.creatures ?? {})) {
    expeditions.give(id, n);
    expeditions.addVariants(id, tankVariants(t, id));
  }
}

/** 描画用：その種の個体ごとの見た目（先頭から色違い、残りはふつう） */
export const variantList = (t, id) => Object.entries(tankVariants(t, id)).flatMap(([k, n]) => Array(n).fill(k));
