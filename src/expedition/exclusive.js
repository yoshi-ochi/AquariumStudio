import { limitedIds } from '../stamps/aquariums.js';
import { categoryOf } from './speciesCategories.js';

/**
 * 採取地では捕れない種の印を、決まりから付け直す（種ごとのデータには書かない）。
 *   visit … 水族館スタンプ限定（src/stamps/aquariums.js に置いた種）
 *   gacha: 'mammal' … 海獣ガチャ（スタンプ限定でない哺乳類のすべて）
 *   home … 印が付く前にいた採取地。水温と深海の判定に使う（husbandry.js・breedData.js）
 * 採取地から外す前に呼ぶ。配信の種（remote）の visit は、その種の印を保つ。
 */
export function markExclusive(creatures, places) {
  const limited = limitedIds();
  for (const c of creatures) {
    if (limited.has(c.id)) c.visit = true;
    else if (!c.remote) delete c.visit;
    if (isMammal(c) && !c.visit && !c.promo) c.gacha = 'mammal';
    else if (c.gacha === 'mammal') delete c.gacha;
    if (!isWild(c)) c.home = places.find((d) => d.pool.includes(c.id))?.id ?? c.home;
  }
}

export const isMammal = (c) => categoryOf(c) === 'mammal';

/** 採取地・合同調査で捕れる種か */
export const isWild = (c) => !c.retired && !c.visit && !c.gacha && !c.promo;
