/** 第94弾（話題の生き物B）の組み立て（id → (c, helpers) => 部品）。書き方は build.js の先頭と docs/model/batch87-106.md */
import { POSE_MODE } from '../creaturePose.js';
import { akategani } from './akategani.js';
import { fluffycrab } from './fluffycrab.js';
import { gaikotsupanda } from './gaikotsupanda.js';
import { glacialglasssquid } from './glacialglasssquid.js';
import { glassoctopus } from './glassoctopus.js';
import { hippasteria, himehitode } from './hitode94.js';
import { populi } from './populi94.js';
import { strawberryfeather } from './strawberry94.js';
import { vaderi } from './vaderi.js';

const walk = (fn, mode = POSE_MODE.stilt) => (c, h) => ({ parts: fn(c, h), mode }); // stilt は前へ、scuttle は横へ歩く

export default {
  hippasteria: (c) => hippasteria(c),
  himehitode: (c) => himehitode(c),
  strawberryfeather: (c) => strawberryfeather(c),
  vaderi: walk(vaderi),
  fluffycrab: walk(fluffycrab),
  akategani: walk(akategani, POSE_MODE.scuttle),
  glassoctopus: (c) => glassoctopus(c),
  glacialglasssquid: (c) => ({ parts: glacialglasssquid(c), mode: 0 }), // ひれを波打たせる（泳法 ceph）
  gaikotsupanda: (c) => gaikotsupanda(c),
  populi: (c) => populi(c),
};
