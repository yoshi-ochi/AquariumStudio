/** 第87弾（貝）の組み立て（id → (c, helpers) => 部品）。書き方は build.js の先頭と docs/model/batch87-106.md */
import { hizaragai } from './awabi87.js';
import { hamaguri, asari } from './clam87.js';
import { pinkugai, kumogai, magakigai } from './conch87.js';
import { magaki, murasakiigai } from './kaki87.js';
import { oojakogai, hirejako } from './shako87.js';
import { yakougai } from './turban87.js';

const ALL = { kumogai, yakougai, pinkugai, magakigai, hizaragai, oojakogai, hirejako, hamaguri, asari, magaki, murasakiigai };
export default Object.fromEntries(Object.entries(ALL).map(([id, make]) => [id, (c) => make(c)]));
