/** 英語の訳（日本語の原文 → 英語）。領域ごとのファイルをまとめる。未訳は npm run i18n:check */
import ui from './ui.js';
import account from './account.js';
import store from './store.js';
import guide from './guide.js';
import life from './life.js';
import game from './game.js';
import build from './build.js';
import tanks from './tanks.js';
import screens from './screens.js';
import screens2 from './screens2.js';
import screens3 from './screens3.js';
import play from './play.js';

export default { ...ui, ...account, ...store, ...guide, ...life, ...game, ...build, ...tanks, ...screens, ...screens2, ...screens3, ...play };
