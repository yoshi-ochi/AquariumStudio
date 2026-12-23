/** 第87弾（貝）の組み立て（id → (c, helpers) => 部品）。書き方は build.js の先頭と docs/model/batch81-94.md */
import { kuroawabi, hizaragai } from './awabi87.js';
import { hotategai, hamaguri, asari } from './clam87.js';
import { pinkugai, kumogai, suijigai, magakigai } from './conch87.js';
import { hoshidakara, umiusagi } from './cowrie87.js';
import { magaki, murasakiigai, ukonhanegai, shoujougai } from './kaki87.js';
import { oojakogai, hirejako } from './shako87.js';
import { sazae, yakougai, okinaebisu } from './turban87.js';

const ALL = { sazae, kuroawabi, hoshidakara, umiusagi, kumogai, suijigai, yakougai, okinaebisu, pinkugai, magakigai, hizaragai, hotategai, oojakogai, hirejako, hamaguri, asari, magaki, murasakiigai, ukonhanegai, shoujougai };
export default Object.fromEntries(Object.entries(ALL).map(([id, make]) => [id, (c) => make(c)]));
