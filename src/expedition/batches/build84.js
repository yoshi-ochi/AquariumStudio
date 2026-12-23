import { aodaishou, habu, higemizuhebi, mamushi, yamakagashi, yasurihebi } from './snakes84a.js';
import { amimenishiki, ballpython, emeraldboa, garagarahebi, kingcobra, muchihebi } from './snakes84b.js';
import { caimantokage, erimakitokage, hokaketokage, kanahebi, komodo, nihontokage } from './lizards84a.js';
import { armadillotokage, hederaoyamori, jacksonchameleon } from './lizards84b.js';
import { kobitocaiman, malaygavial } from './crocs84.js';
import { hakogame, houshagame, nagakubigame, ooatamagame, pancakegame, terrapin, yamagame } from './turtles84.js';

/** 第84弾（爬虫類30種）の組み立て（id → 関数）。書き方は build.js の先頭。種の数値と出典は docs/model/batches/84.md */
export default {
  aodaishou,
  yamakagashi,
  mamushi,
  habu,
  higemizuhebi,
  yasurihebi: (c) => ({ parts: yasurihebi(c), mode: 0 }), // 体をくねらせて泳ぐ
  amimenishiki,
  ballpython,
  emeraldboa,
  muchihebi,
  kingcobra,
  garagarahebi,
  yamagame,
  hakogame,
  houshagame,
  pancakegame,
  nagakubigame,
  ooatamagame,
  terrapin,
  nihontokage,
  kanahebi,
  komodo,
  caimantokage,
  hokaketokage,
  erimakitokage,
  jacksonchameleon,
  armadillotokage,
  hederaoyamori,
  kobitocaiman,
  malaygavial,
};
