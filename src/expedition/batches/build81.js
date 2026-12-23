import * as dart from './dart81.js';
import * as glass from './glass81.js';
import * as horned from './horned81.js';
import * as round from './round81.js';
import * as tree from './tree81.js';

/** 第81弾（カエル）の組み立て（id → (c, helpers) => 部品）。書き方は build.js の先頭と docs/model/batch81-94.md */
export default { ...dart, ...glass, ...horned, ...round, ...tree };
