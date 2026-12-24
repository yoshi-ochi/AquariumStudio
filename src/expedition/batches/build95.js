/** 第95弾（金魚の品種30）の組み立て（id → 関数）。書き方は build.js の先頭。体形と色の表は goldfishLong.js・goldfishRound.js・goldfishEgg.js */
import { goldfish } from './goldfish.js';
import { EGG } from './goldfishEgg.js';
import { LONG } from './goldfishLong.js';
import { ROUND } from './goldfishRound.js';

export default Object.fromEntries(Object.entries({ ...LONG, ...ROUND, ...EGG }).map(([id, s]) => [id, () => goldfish(s)]));
