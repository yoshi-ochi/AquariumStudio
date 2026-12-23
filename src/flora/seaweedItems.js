import GREEN from './seaweedGreen.js';
import BROWN from './seaweedBrown.js';
import RED from './seaweedRed.js';
import IRIDESCENT from './seaweedIridescent.js';

/**
 * 追加の海藻（緑藻・褐藻・紅藻・構造色の種）。カタログの定義（tankData.js）と、生き物オブジェの設定（floraSpecs.js）を
 * 同じ表（seaweedGreen.js など）から作る。
 */
const ROWS = [...GREEN, ...BROWN, ...RED, ...IRIDESCENT];

/** カタログの定義。大きさは置いたときの高さと間隔から */
export const SEAWEED_EXTRA = ROWS.map(([id, name, text, price, [a, b], gap]) => ({
  id,
  name,
  text,
  price,
  appeal: Math.round(price / 300) / 10,
  size: { w: gap * 2, h: a + (b - a) * 0.3, d: gap * 2 },
}));

/** floraSpecs.js の weed に渡す値 */
export const SEAWEED_ROWS = ROWS.map(([id, , , , size, gap, form, params, opts]) => ({
  id,
  unit: (S, lv, r) => (params.iri ? form(S, r, params).sheen(S, { base: params.c, ...params.iri }) : form(S, r, params)),
  size,
  gap,
  opts: { max: 150, ...opts }, // 1株の面が多いので、群生の上限は控えめ
}));
