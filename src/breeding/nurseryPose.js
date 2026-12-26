import { getCreature } from '../expedition/creatureData.js';
import { behaviorOf } from '../expedition/behaviorData.js';
import { categoryOf } from '../expedition/speciesCategories.js';
import { needsWater } from '../expedition/waterNeed.js';

/** 水の中で育つ爬虫類・陸にも上がる種（ほかの四つ足・アザラシ・ひなは、水を抜いた水槽で育てる） */
const WET = new Set(['seakrait', 'ooanaconda', 'ishigame', 'kamitsukigame']);
/** 親と違って泳いで暮らす、両生類の幼生と、魚の透明な仔魚 */
const LARVA = new Set(['tadpole', 'newt', 'larva']);
const DRIFT = new Set(['jelly', 'dumbo']);
const BOTTOM = new Set(['star', 'urchin', 'cucumber', 'snail', 'tubeworm', 'sponge', 'crab', 'isopod', 'horseshoe', 'froglet']);
const REST = new Set(['rest', 'walk', 'burrow', 'crevice', 'cling']);

/** 繁殖水槽の中での子どもの居方。S：幼体のデータ（juvenile/data/ の1行） */
export function nurseryPose(id, S) {
  const plan = S?.plan ?? 'fish';
  const { mode } = behaviorOf(getCreature(id));
  if (LARVA.has(plan) || S?.float) return 'swim'; // float：親は底にいるが、この時期は水中を漂う仔魚
  if (plan === 'chick' || !needsWater(id)) return 'dry';
  if (mode === 'raft') return 'top';
  if (DRIFT.has(plan)) return 'drift';
  if (plan === 'derive' && ['herp', 'seal', 'wade'].includes(mode)) return WET.has(id) ? (id === 'seakrait' ? 'swim' : 'floor') : 'dry';
  if (BOTTOM.has(plan) || REST.has(mode)) return 'floor';
  return 'swim';
}

/** 育成カプセルの中での、親の居方 */
export function parentPose(id) {
  const c = getCreature(id);
  const { mode } = behaviorOf(c);
  const kind = categoryOf(c);
  if (kind === 'bird' || !needsWater(id)) return 'dry';
  if (mode === 'raft') return 'top';
  if (['herp', 'seal', 'wade'].includes(mode)) return id === 'seakrait' ? 'swim' : WET.has(id) || kind === 'amphibian' ? 'floor' : 'dry';
  if (REST.has(mode)) return 'floor';
  return kind === 'jelly' || mode === 'pulse' ? 'drift' : 'swim';
}
