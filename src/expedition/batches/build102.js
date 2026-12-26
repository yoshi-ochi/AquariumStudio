import ball from './ball102.js';
import boid from './boid102.js';
import colubrid from './colubrid102.js';

/** 第102弾（ヘビ）の組み立て（id → (c, helpers) => 部品）。書き方は build.js の先頭と docs/model/batch87-106.md */
export default { ...ball, ...colubrid, ...boid };
