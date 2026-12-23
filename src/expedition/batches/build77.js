/** 第77弾（頭足類）の組み立て（id → 関数）。書き方は build.js の先頭。形と数値の表は各ファイルの先頭 */
import { aoigai } from './aoigai.js';
import { mejirodako } from './mejirodako.js';
import { mimicoctopus } from './mimicoctopus.js';

export default {
  mimicoctopus: (c) => mimicoctopus(c),
  mejirodako: (c) => mejirodako(c),
  aoigai: (c) => aoigai(c),
};
