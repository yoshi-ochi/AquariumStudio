/** 英語の訳（日本語の原文 → 英語）。領域ごとのファイルをまとめる。未訳は npm run i18n:check */
import ui from './ui.js';
import account from './account.js';
import store from './store.js';
import guide from './guide.js';

export default { ...ui, ...account, ...store, ...guide };
