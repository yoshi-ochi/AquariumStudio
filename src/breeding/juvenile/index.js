import { getCreature } from '../../expedition/creatureData.js';
import { ANATOMY } from '../../expedition/creatureAnatomy.js';
import { buildCreature } from '../../expedition/creatureBuilder.js';
import { JUVENILE } from './data/index.js';
import { PLANS } from './plans.js';

/**
 * 幼体（赤ちゃん）のモデル。種ごとの値は data/、形の作り方は plans.js。
 * 保育の段階の表示に使う（育成カプセルの画像 juvenileShots.js・繁殖水槽の中 nurseryTanks.js）。重いので juvenileShots.js の juveniles() が import() で読む。
 *   hasJuvenile(id) … モデルがあるか（ウミウシと、同時的雌雄同体の種には無い）
 *   buildJuvenile(id) … 成魚の buildCreature と同じ形の Group（len は幼体の大きさ。userData.uni.uTime を進めると動く）
 *   juvenileInfo(id) … { len: 幼体の全長（m）, stage: 幼体の呼び名 }
 */
export const hasJuvenile = (id) => !!JUVENILE[id];
/** 種ごとの値（data/ の1行） */
export const juvenileData = (id) => JUVENILE[id];
export const juvenileIds = () => Object.keys(JUVENILE);
export const juvenileInfo = (id) => (JUVENILE[id] ? { len: JUVENILE[id].len, stage: JUVENILE[id].stage ?? '' } : null);

export function buildJuvenile(id, def = getCreature(id)) {
  const S = JUVENILE[id];
  if (!S || !def) return null;
  const make = () => PLANS[S.plan ?? 'fish'](S.like ? getCreature(S.like) : def, S, ANATOMY[S.like ?? id]);
  return buildCreature({ ...def, id: `${id}__juv`, base: undefined, look: undefined, kind: undefined, len: S.len, make });
}
