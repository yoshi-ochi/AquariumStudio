/** 第79弾（棘皮動物）の組み立て（id → 関数）。書き方は build.js の先頭。形と数値の表は各ファイルの先頭 */
import { aohitode } from './aohitode.js';
import { gangaze } from './gangaze.js';
import { manamako } from './manamako.js';
import { manjuuhitode } from './manjuuhitode.js';
import { onihitode } from './onihitode.js';
import { senjunamako } from './senjunamako.js';

export default {
  aohitode: (c) => aohitode(c),
  onihitode: (c) => onihitode(c),
  manjuuhitode: (c) => manjuuhitode(c),
  gangaze: (c) => gangaze(c),
  manamako: (c) => manamako(c),
  senjunamako: (c) => senjunamako(c),
};
