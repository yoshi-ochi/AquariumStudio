/** 第92弾（クラゲB（ヒドロクラゲ・箱クラゲ・クシクラゲ・管クラゲなど））の組み立て（id → (c, helpers) => 部品）。書き方は build.js の先頭と docs/model/batch87-106.md */
import { kabutokurage, urikurage } from './cteno92.js';
import { fuusenkurage, choukurage } from './cteno92b.js';
import { dofleinkurage, kamikurage } from './hydro92.js';
import { karakasakurage, giyamankurage, kaginotekurage } from './hydro92b.js';
import { andonkurage, hikurage } from './box92.js';
import { akachouchin, daioukurage } from './deep92.js';
import { katsuonokanmuri, bouzunira } from './siphon92.js';

export default {
  kabutokurage,
  urikurage,
  fuusenkurage,
  choukurage,
  dofleinkurage,
  kamikurage,
  karakasakurage,
  giyamankurage,
  kaginotekurage,
  akachouchin,
  andonkurage,
  hikurage,
  katsuonokanmuri,
  bouzunira,
  daioukurage,
};
