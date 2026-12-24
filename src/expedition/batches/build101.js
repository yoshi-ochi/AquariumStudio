import * as dart from './dart101.js';
import * as glass from './glass101.js';
import * as horned from './horned101.js';
import * as tree from './tree101.js';

/** 第101弾（カエル）の組み立て（id → (c, helpers) => 部品）。書き方は build.js の先頭と docs/model/batch87-106.md */
export default { ...dart, ...glass, ...horned, ...tree };
