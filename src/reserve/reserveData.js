// 環境保護区の定義（データと計算だけ）。全体の設計は docs/monetization.md（段階6）
import { getCreature, getDestination, CREATURES, DESTINATIONS } from '../expedition/creatureData.js';
import { waterOf } from '../expedition/fishingData.js';
import { t } from '../i18n/i18n.js';

/** 水族館レベル6（環境保護区をもつ水族館）で解放 */
export const RESERVE_LEVEL = 6;
/** 区画の整備にかかる時間（建築の工事として進む） */
export const PARCEL_BUILD_SECONDS = 24 * 3600;

/**
 * 区画。kind: sea＝海域（クジラ・サメ・エイ・ウミガメなど大型の海の生き物）、land＝陸域（陸と水辺の動物・ウミガメの産卵浜）。
 * cost は整備費（コイン）、upkeep は毎時の維持費（コイン）。海域は4列×2段、陸域は4区画を地図の下に並べる。
 * field: true の区画は、中に入って見て回れるフィールド（50m 四方。景色は fieldData.js）がある（今は全区画）
 */
export const PARCELS = [
  { id: 'bay', kind: 'sea', name: t('入り江'), text: t('波の静かな浅い湾。イルカの子育てに向く'), cost: 100_000_000, upkeep: 3_000_000, field: true },
  { id: 'reef', kind: 'sea', name: t('サンゴ礁の海'), text: t('ウミガメやマンタが集まる暖かい海'), cost: 150_000_000, upkeep: 3_500_000, field: true },
  { id: 'kelp', kind: 'sea', name: t('海藻の森'), text: t('海藻が茂る冷たい沿岸'), cost: 180_000_000, upkeep: 3_500_000, field: true },
  { id: 'offshore', kind: 'sea', name: t('外洋'), text: t('大型の回遊魚やサメが行き交う深く広い海'), cost: 250_000_000, upkeep: 4_500_000, field: true },
  { id: 'seamount', kind: 'sea', name: t('海山'), text: t('深海から立ち上がる海の山。プランクトンが湧く'), cost: 320_000_000, upkeep: 5_000_000, field: true },
  { id: 'whale', kind: 'sea', name: t('クジラの回廊'), text: t('クジラ類が回遊する広大な海域'), cost: 450_000_000, upkeep: 6_000_000, field: true },
  { id: 'icefloe', kind: 'sea', name: t('流氷の海'), text: t('冬に流氷が寄る極寒の海'), cost: 550_000_000, upkeep: 6_500_000, field: true },
  { id: 'trench', kind: 'sea', name: t('海溝の縁'), text: t('深い海溝に面した、巨大な生き物の通り道'), cost: 700_000_000, upkeep: 8_000_000, field: true },
  { id: 'beach', kind: 'land', name: t('産卵の浜'), text: t('ウミガメが上陸して卵を産む砂浜'), cost: 80_000_000, upkeep: 2_000_000, field: true },
  { id: 'mangrove', kind: 'land', name: t('マングローブ'), text: t('海と川が混じる林。水辺の生き物が暮らす'), cost: 160_000_000, upkeep: 2_800_000, field: true },
  { id: 'wetland', kind: 'land', name: t('湿原'), text: t('水鳥や両生類が集まる広い湿地'), cost: 240_000_000, upkeep: 3_500_000, field: true },
  { id: 'cliff', kind: 'land', name: t('海鳥の断崖'), text: t('海鳥が巣を作る切り立った海岸'), cost: 360_000_000, upkeep: 4_500_000, field: true },
];
export const getParcel = (id) => PARCELS.find((p) => p.id === id);

/**
 * 区画に入れる数に上限は無い。世話代・エコツアー収入・貢献度は、1種の収容枠の合計がこの数までは匹数に比例し、
 * 超えた分はゆるやかにしか増えない（careFactor）。イワシ1万匹の群れも、世話代が1万倍にはならない
 */
export const CARE_BASE = 200;
/** 1種の収容枠の合計 slots に掛ける割合（CARE_BASE までは 1、超えると √ で逓減） */
export const careFactor = (slots) => (slots <= CARE_BASE ? 1 : Math.sqrt(CARE_BASE / slots));
/** 保護している生き物の毎時の世話代（収容枠1つあたり） */
export const ANIMAL_UPKEEP_PER_SLOT = 50_000;
/** エコツアーの毎時の収入（集客力1あたり）。維持費の一部を取り戻せる */
export const ECO_PER_APPEAL = 5_000; // 区画をいっぱいにしても維持費の半分ほどにとどまる（保護区は持ち出しになる）
/** 保護の貢献度：集客力の合計の1/10。5ポイントごとに水族館の来館者+1%（最大+60%） */
export const CONTRIBUTION_PER_PCT = 5;
export const MAX_BONUS = 0.6;
/** 初めて保護した種ごとのダイヤ */
export const FIRST_PROTECT_DIA = { 1: 30, 2: 60, 3: 100, 4: 200 };

const SEA_FORMS = new Set(['whale', 'shark', 'hammer', 'ray', 'turtle', 'mola']);
const LAND_FORMS = new Set(['turtle', 'amphibian', 'reptile', 'bird']);

/** 川・湖だけで捕れる種（海域には、体長1.5m以上か大型の体形のものだけ入る） */
// 分布で決める（捕れる採取地は上限で絞るので使わない。catchLimit.js）
const inWater = (c, sea) => (c.range ?? DESTINATIONS.filter((d) => d.pool.includes(c.id)).map((d) => d.id)).some((id) => (waterOf(getDestination(id)) === 'sea') === sea);
const FRESH = new Set(CREATURES.filter((c) => inWater(c, false) && !inWater(c, true)).map((c) => c.id));

/** 初めて保護した種のダイヤ。数の上限を無くす前から保護できた種（大型の海の生き物と、陸域の生き物）だけに出す（配るダイヤの総量を変えない） */
export const firstProtectDia = (c) => (c && (c.len >= 1.5 || SEA_FORMS.has(c.form) || LAND_FORMS.has(c.form) || c.habitat === 'land' || c.habitat === 'shore') ? (FIRST_PROTECT_DIA[c.rarity] ?? 0) : 0);

/** その区画で保護できる生き物か（海域は海の生き物すべてと大型の生き物、陸域は陸・水辺の生き物とウミガメ） */
export function canProtect(parcel, id) {
  const c = getCreature(id);
  if (!c) return false;
  if (parcel.kind === 'land') return LAND_FORMS.has(c.form) || c.habitat === 'land' || c.habitat === 'shore';
  if (c.habitat === 'land' || c.form === 'bird') return false;
  if (c.len >= 1.5 || SEA_FORMS.has(c.form)) return true; // 大型は川の生き物でも入る（上限を無くす前からの決まり）
  return !FRESH.has(id) && c.form !== 'amphibian' && c.form !== 'reptile';
}
