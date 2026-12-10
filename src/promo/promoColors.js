/**
 * 配布コードで受け取る色違い（supabase/promo_codes.sql）。付与はサーバーだけで、ここは持っているカラーを覚えて見た目に使う。
 * 在庫の生き物は増やさないので、図鑑・目標の発見数と採取地の達成には数えない。
 * 持っている種を展示している水槽では、その種の1匹目がこのカラーで泳ぐ。
 */
export const PROMO_COLORS = [
  { product: 'color_kakure_midnight', species: 'kakure', variant: 'midnight', name: 'カクレクマノミ（ミッドナイト）' },
];

let owned = new Set();
const listeners = new Set();

/** サーバーの entitlements の行（product）から持っているカラーを決める */
export function setPromoColors(products) {
  const next = new Set(PROMO_COLORS.filter((p) => products.includes(p.product)).map((p) => p.product));
  const same = next.size === owned.size && [...next].every((p) => owned.has(p));
  owned = next;
  if (!same) listeners.forEach((f) => f());
}

export const onPromoColors = (f) => listeners.add(f);
export const ownedPromoColors = () => PROMO_COLORS.filter((p) => owned.has(p.product));

/** その種の色違い（持っていなければ null） */
export const promoVariant = (species) => PROMO_COLORS.find((p) => p.species === species && owned.has(p.product))?.variant ?? null;
