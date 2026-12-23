/** 第78弾（クラゲなど）の組み立て（id → 関数）。書き方は build.js の先頭。形と数値の表は各ファイルの先頭 */
import { benikurage } from './benikurage.js';
import { habukurage } from './habukurage.js';
import { kitayuureikurage } from './kitayuureikurage.js';

export default {
  kitayuureikurage: (c) => kitayuureikurage(c),
  habukurage: (c) => habukurage(c),
  benikurage: (c) => benikurage(c),
};
