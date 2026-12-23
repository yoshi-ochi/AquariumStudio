/** 简体中文の訳。台湾の訳から作り（convert.js）、違う文は overrides.js、大陸で呼び名が違う生き物は names.js で差し替える */
import tw, { species as sp, places as pl, joint as jo } from '../zh-TW/index.js';
import over from './overrides.js';
import names from './names.js';
import { toCN } from './convert.js';

const map = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v, k)]));
const pair = ([name, text], id) => [names[id] ?? toCN(name), toCN(text)];

export const species = map(sp, pair);
export const places = map(pl, pair);
export const joint = map(jo, pair);
/** 管理者が繁体字で書いた文（お知らせ・ガチャの名前）を簡体字にする（i18n.js の adapt） */
export const adapt = toCN;
export default { ...map(tw, toCN), ...over };
