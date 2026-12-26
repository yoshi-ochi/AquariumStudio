import { getCreature } from '../expedition/creatureData.js';

/** 生き物の id 一覧 → { id: 匹数 }（受け取った物の見せ方は rewardReveal.js の獲得アイテム一覧） */
export const countIds = (list) => list.reduce((o, id) => ((o[id] = (o[id] ?? 0) + 1), o), {});

/** 生き物の id 一覧 → 「カクレクマノミ×2、ナンヨウハギ×1」 */
export const catchLabel = (list) => Object.entries(countIds(list)).map(([id, n]) => `${getCreature(id).name}×${n}`).join('、');
