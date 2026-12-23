/** 第78弾（クラゲなど）の組み立て（id → 関数）。書き方は build.js の先頭。形と数値の表は各ファイルの先頭 */
import { benikurage } from './benikurage.js';
import { habukurage } from './habukurage.js';
import { hikariboya } from './hikariboya.js';
import { kitayuureikurage } from './kitayuureikurage.js';
import { obikurage } from './obikurage.js';

export default {
  kitayuureikurage: (c) => kitayuureikurage(c), // mode 2（拍動）
  habukurage: (c) => habukurage(c),
  benikurage: (c) => benikurage(c),
  obikurage: (c) => obikurage(c), // mode 0：帯に波を流す（泳法 ang）
  hikariboya: (c) => hikariboya(c), // mode 0：かたい筒のまま進む（泳法 mola）
};
