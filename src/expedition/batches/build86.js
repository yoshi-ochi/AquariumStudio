import { nishikiryugu, kosodeumiushi, toumonryugu } from './poly86.js';
import { MINO86 } from './mino86.js';
import { pacificaomino } from './glauc86.js';
import { ooarimo, arimoumiushi, kanranumiushi } from './sap86.js';
import { sashakoyanagi } from './sasha86.js';
import { aosujitsubame } from './head86.js';
import { beniyakata, yuriyagai } from './shell86.js';

/** 第86弾（ウミウシB）の組み立て（id → (c, helpers) => 部品）。書き方は build.js の先頭と docs/model/batch81-94.md */
export default {
  nishikiryugu: () => nishikiryugu(),
  kosodeumiushi: () => kosodeumiushi(),
  toumonryugu: () => toumonryugu(),
  aosujitsubame: () => aosujitsubame(),
  beniyakata: () => beniyakata(),
  yuriyagai: () => yuriyagai(),
  pacificaomino: () => pacificaomino(),
  ...MINO86,
  sashakoyanagi: () => sashakoyanagi(),
  ooarimo: () => ooarimo(),
  arimoumiushi: () => arimoumiushi(),
  kanranumiushi: () => kanranumiushi(),
};
