import { nishikiryugu, kosodeumiushi, toumonryugu } from './poly106.js';
import { MINO106 } from './mino106.js';
import { pacificaomino } from './glauc106.js';
import { ooarimo, arimoumiushi, kanranumiushi } from './sap106.js';
import { sashakoyanagi } from './sasha106.js';
import { aosujitsubame } from './head106.js';
import { beniyakata, yuriyagai } from './shell106.js';

/** 第106弾（ウミウシB）の組み立て（id → (c, helpers) => 部品）。書き方は build.js の先頭と docs/model/batch87-106.md */
export default {
  nishikiryugu: () => nishikiryugu(),
  kosodeumiushi: () => kosodeumiushi(),
  toumonryugu: () => toumonryugu(),
  aosujitsubame: () => aosujitsubame(),
  beniyakata: () => beniyakata(),
  yuriyagai: () => yuriyagai(),
  pacificaomino: () => pacificaomino(),
  ...MINO106,
  sashakoyanagi: () => sashakoyanagi(),
  ooarimo: () => ooarimo(),
  arimoumiushi: () => arimoumiushi(),
  kanranumiushi: () => kanranumiushi(),
};
