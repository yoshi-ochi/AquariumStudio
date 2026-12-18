import { t } from '../i18n/i18n.js';
/**
 * 配布コードで受け取る限定種（supabase/promo_codes.sql）。色違いは別の生物（creatureData.js の promo: true）として扱う。
 * 付与はサーバーだけ：コードを使うと entitlements に product が積まれ、端末は claim_promo_creatures で受け取った数だけ在庫に入れる。
 * 図鑑には載るが、図鑑・目標の発見数と採取地の達成には数えない（ガチャ・スタンプ限定種と同じ）。
 */
export const PROMO_COLORS = [
  { product: 'color_kakure_midnight', species: 'kakure_midnight', name: t('カクレクマノミ（ミッドナイト）') },
];

export const promoSpecies = (product) => PROMO_COLORS.find((p) => p.product === product)?.species ?? null;
