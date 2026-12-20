import { getDef } from '../tanks/tankData.js';
import { skinKey, objKey } from './decorData.js';

/** 館内で使っている内装の数 { key: 数 }。objects：置いた物の一覧、lights：天井照明の設定 */
export function countDecorUse(objects, lights = []) {
  const used = {};
  const add = (key) => (used[key] = (used[key] ?? 0) + 1);
  for (const o of objects) {
    const { defId, skin } = o.userData;
    add(objKey(defId));
    if (skin) add(skinKey(getDef(defId).skin, skin));
  }
  for (const l of lights) if (l.fixture) add(skinKey('light', l.fixture));
  return used;
}
