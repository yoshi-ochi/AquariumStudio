import { akameamagaeru } from './akameamagaeru.js';
import { horaimori } from './horaimori.js';
import { komorigaeru } from './komorigaeru.js';
import { mizuootokage } from './mizuootokage.js';
import { nihonamagaeru } from './nihonamagaeru.js';
import { ooanaconda } from './ooanaconda.js';
import { seguroumihebi } from './seguroumihebi.js';

/** 第74弾（トカゲ・ヘビ・両生類）の組み立て（id → 関数）。書き方は build.js の先頭 */
export default {
  mizuootokage,
  seguroumihebi: (c) => ({ parts: seguroumihebi(c), mode: 0 }), // 体をくねらせて泳ぐ
  ooanaconda,
  nihonamagaeru,
  akameamagaeru,
  komorigaeru,
  horaimori,
};
