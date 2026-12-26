/** 英語の訳（日本語の原文 → 英語）。領域ごとのファイルをまとめる。未訳は npm run i18n:check。日本語の画面では読み込まない（i18n.js） */
import buttons from './buttons.js';
import ui from './ui.js';
import account from './account.js';
import store from './store.js';
import guide from './guide.js';
import life from './life.js';
import game from './game.js';
import groups from './groups.js';
import build from './build.js';
import tanks from './tanks.js';
import screens from './screens.js';
import screens2 from './screens2.js';
import screens3 from './screens3.js';
import play from './play.js';
import data1 from './data1.js';
import data2 from './data2.js';
import furniture from './furniture.js';
import hosts from './hosts.js';
import seaweed from './seaweed.js';
import server from './server.js';
import minigames from './minigames.js';
import morphs from './morphs.js';
import notice from './notice.js';
import sp1 from './species1.js';
import sp2 from './species2.js';
import sp3 from './species3.js';
import batches from './batches/index.js';

/** 生き物（id → [名前, 図鑑の解説]）と採取地・合同調査（id → [名前, 説明]）。src/i18n/dataLocale.js が id で引く */
export const species = { ...sp1, ...sp2, ...sp3, ...batches };
export { places, joint } from './places.js';

export default { ...buttons, ...ui, ...account, ...store, ...guide, ...life, ...game, ...groups, ...build, ...tanks, ...screens, ...screens2, ...screens3, ...play, ...data1, ...data2, ...furniture, ...hosts, ...seaweed, ...server, ...minigames, ...morphs, ...notice };
