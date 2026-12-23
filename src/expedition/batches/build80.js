/** 第80弾（貝など）の組み立て（id → 関数）。書き方は build.js の先頭。形と数値の表は各ファイルの先頭 */
import { anboina } from './anboina.js';
import { honegai } from './honegai.js';
import { horagai } from './horagai.js';
import { ibarakanzashi } from './ibarakanzashi.js';
import { kairoudouketsu } from './kairoudouketsu.js';
import { scalyfoot } from './scalyfoot.js';

export default {
  horagai: (c) => horagai(c),
  honegai: (c) => honegai(c),
  anboina: (c) => anboina(c),
  scalyfoot: (c) => scalyfoot(c),
  kairoudouketsu: (c) => kairoudouketsu(c),
  ibarakanzashi: (c) => ibarakanzashi(c),
};
