/** 配信サムネイルの置き場所。開発中は手元の public/thumbs/、公開版は同じサイトの thumbs/ */
const LOCAL = '../../public/thumbs/';
export const THUMB = import.meta.env.DEV ? new URL(LOCAL, import.meta.url).href : /github\.io$/.test(location.hostname) ? '../thumbs/' : 'https://yoshi-ochi.github.io/AquariumStudio/thumbs/';
