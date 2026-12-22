import { getCreature } from './creatureData.js';

/**
 * 水への依存（種ごと）。
 *   water 水の中で暮らす　shore 水と陸の両方を使う（水が要る）　land 陸で暮らす（水が無くてよい）
 * 生き物ガチャの種は、データの habitat（gachaSpecies.js）で決まる。ほかの種は、下の一覧に無ければ water。
 * 水を抜いた水槽（水位 0%）に入れられるのは land だけ。
 */
const SHORE = new Set([
  // 海獣（アザラシ・アシカの仲間、ラッコ、カワウソ、ホッキョクグマ）
  'gomafuazarashi', 'wamonazarashi', 'baikalazarashi', 'zenigata', 'elephantseal', 'leopardseal', 'seiuchi', 'todo', 'ashika', 'ottosei', 'galasealion', 'minamiottosei', 'otaria', 'rakko', 'kotsumekawauso', 'hokkyokuguma',
  // 鳥・爬虫類（ペンギンは kind で決める）
  'galapenguin', 'ishigame', 'suppon', 'marineiguana',
  // 干潟
  'mutsugorou', 'tobihaze', 'shiomaneki',
]);

export function waterNeed(id) {
  const c = getCreature(id);
  return c?.habitat ?? (c?.kind === 'penguin' || SHORE.has(id) ? 'shore' : 'water');
}

/** 水が要るか（陸で暮らす種だけ false） */
export const needsWater = (id) => waterNeed(id) !== 'land';

/** 水槽にいる種のうち、当てはまるもの（id の一覧） */
const living = (tank, test) => Object.entries(tank.userData.creatures ?? {}).filter(([id, n]) => n > 0 && getCreature(id) && test(id)).map(([id]) => id);
export const waterSpecies = (tank) => living(tank, needsWater);
export const landSpecies = (tank) => living(tank, (id) => !needsWater(id));
