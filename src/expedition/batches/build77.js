/** 第77弾（頭足類）の組み立て（id → 関数）。書き方は build.js の先頭。形と数値の表は各ファイルの先頭 */
import { aoigai } from './aoigai.js';
import { mejirodako } from './mejirodako.js';
import { mimicoctopus } from './mimicoctopus.js';
import { murasakidako } from './murasakidako.js';

export default {
  mimicoctopus: (c) => mimicoctopus(c),
  mejirodako: (c) => mejirodako(c),
  aoigai: (c) => aoigai(c),
  murasakidako: (c) => ({ parts: murasakidako(c), mode: 0 }), // 膜の先ほど波打つ（泳法 magn）
};
