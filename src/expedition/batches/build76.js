/** 第76弾（甲殻類B）の組み立て（id → 関数）。書き方は build.js の先頭。形と数値の表は各ファイルの先頭 */
import { POSE_MODE } from '../creaturePose.js';
import { goemonkoshioriebi } from './goemonkoshioriebi.js';
import { heikegani } from './heikegani.js';
import { okayadokari } from './okayadokari.js';
import { yashigani } from './yashigani.js';

const walk = (fn, mode = POSE_MODE.stilt) => (c, h) => ({ parts: fn(c, h), mode }); // stilt は前へ、scuttle は横へ歩く

export default {
  yashigani: walk(yashigani),
  okayadokari: walk(okayadokari),
  goemonkoshioriebi: walk(goemonkoshioriebi),
  heikegani: walk(heikegani, POSE_MODE.scuttle),
};
