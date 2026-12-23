/** 繁體中文（香港）の訳。台湾の訳から作り（convert.js）、違う文だけ overrides.js で差し替える */
import tw, { species as sp, places as pl, joint as jo } from '../zh-TW/index.js';
import over from './overrides.js';
import { toHK } from './convert.js';

const map = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));
/** [名前, 説明]（生き物は3番目に香港名があれば使う） */
const pair = ([name, text, hk]) => [hk ?? name, toHK(text)];

export const species = map(sp, pair);
export const places = map(pl, pair);
export const joint = map(jo, pair);
export default { ...map(tw, toHK), ...over };
