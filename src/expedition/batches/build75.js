/** 第75弾（甲殻類A）の組み立て（id → 関数）。書き方は build.js の先頭。形と数値の表は各ファイルの先頭 */
import { POSE_MODE } from '../creaturePose.js';
import { americanlobster } from './americanlobster.js';
import { americazarigani } from './americazarigani.js';
import { daiougusoku } from './daiougusoku.js';
import { isoginchakuebi } from './isoginchakuebi.js';
import { nishikiteppouebi } from './nishikiteppouebi.js';

const walk = (fn) => (c, h) => ({ parts: fn(c, h), mode: POSE_MODE.stilt }); // 脚を交互に踏み出して前へ歩く

export default {
  daiougusoku: walk(daiougusoku),
  americazarigani: walk(americazarigani),
  americanlobster: walk(americanlobster),
  nishikiteppouebi: walk(nishikiteppouebi),
  isoginchakuebi: walk(isoginchakuebi),
};
