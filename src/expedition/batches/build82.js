import ball from './ball82.js';
import boid from './boid82.js';
import colubrid from './colubrid82.js';

/** 第82弾（ヘビ）の組み立て（id → (c, helpers) => 部品）。書き方は build.js の先頭と docs/model/batch81-94.md */
export default { ...ball, ...colubrid, ...boid };
