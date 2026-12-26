/** 第88弾（底生生物）の組み立て（id → (c, helpers) => 部品）。書き方は build.js の先頭と docs/model/batch87-106.md */
import { muchikaramatsu } from './whip88.js';
import { isobana, akasango, umiuchiwa } from './fan88.js';
import { togeumiera } from './soft88.js';
import { umeboshiisoginchaku, murasakihanaginchaku } from './polyp88.js';
import { mizugamekaimen, maboya } from './solo88.js';

export default {
  muchikaramatsu, isobana, akasango, umiuchiwa,
  togeumiera,
  umeboshiisoginchaku, murasakihanaginchaku,
  mizugamekaimen, maboya,
};
