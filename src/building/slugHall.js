import { t } from '../i18n/i18n.js';
/**
 * ウミウシ館（データのみ）：売店の北隣に建つ、ウミウシだけを展示する約20m四方の棟。
 * 1F は課金（¥480・権利 slugStage）で解放し、2F から上はコインで建て増す。
 * 1F・2F は本館の 1F・2F と同じ階（同じ格子に並べて同時に表示）。3F 以上はウミウシ館だけの階で、階番号は SLUG_BASE + 階数-1。
 */
const SHARED_FLOORS = 2; // blueprint.js の FLOOR_COUNT と同じ（読み込みの循環を避けて直接書く）
export const SLUG_BASE = 30;
export const SLUG_MAX = 5;
/** 解放の権利（サーバーの entitlements.product。App Store の商品は walletData.js の STORE_IDS） */
export const SLUG_STAGE = { id: 'slugStage', yen: 480 };
/** ウミウシ館の i 番目（0 = 1F）の階のフロア番号 */
export const slugFloor = (i) => (i < SHARED_FLOORS ? i : SLUG_BASE + i);
export const SLUG_FLOORS = Array.from({ length: SLUG_MAX }, (_, i) => slugFloor(i));
/** ウミウシ館だけの階（3F 以上） */
export const isSlugFloor = (floor) => floor >= SLUG_BASE + SHARED_FLOORS && floor < SLUG_BASE + SLUG_MAX;
/** 2F から上の建て増しの費用 */
const COSTS = [0, 800000, 2000000, 5000000, 12000000];
/** 建て増しの工事の時間（時間）。1F は課金で即時 */
export const SLUG_HOURS = [0, 2, 6, 12, 24];

/** エリアの定義（blueprint.js の ZONE_META に入る）。annex なので解放するまで館内エリアの一覧に出さない */
export function slugZones(HALL) {
  return SLUG_FLOORS.map((floor, i) => ({
    id: `slug${i + 1}`, name: t('ウミウシ館{0}F', [i + 1]), floor, type: HALL, stage: 1, cost: COSTS[i],
    requires: i === 0 ? null : `slug${i}`, color: '#b87ab0', annex: true, slug: true, theme: 'slug',
    paid: i === 0 ? SLUG_STAGE.id : undefined,
    text: i === 0 ? t('ウミウシだけを展示する専用の棟。ウミウシだけの水槽は集客+25%') : t('ウミウシ館に{0}階を建て増す', [i + 1]),
  }));
}

/** 間取りごとの区画：売店の北隣（売店と同じ列、22マス四方）。L は建物の左端の列、N は北へ広げた行数 */
export const slugRect = (L, N) => [L - 44, 6 + N, L - 23, 27 + N];
