import { lang } from '../i18n/i18n.js';
/** App Store のアプリのページ（Apple ID 6840069551）。 */
export const APP_STORE_URL = 'https://apps.apple.com/jp/app/id6840069551';

/** どこから来たかの印（utm_source）を付けた App Store の URL */
export const appStoreUrl = (source) => `${APP_STORE_URL}?utm_source=${source}&utm_medium=web`;

/** iPhone・iPad の Web ブラウザで開いているか（アプリ版では false） */
export const isIOSWeb = () =>
  import.meta.env.MODE !== 'app' &&
  (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

/**
 * プライバシーポリシーの URL。アプリの中の相対リンク（capacitor://localhost/…）は
 * target="_blank" で Safari に渡されて開けないので、アプリでは公開版の URL を使う。
 */
const PAGES = { ja: '', ko: '-ko', 'zh-TW': '-zh', 'zh-HK': '-zh', 'zh-CN': '-zhcn', es: '-es', th: '-th' };
const page = (name) => `${import.meta.env.MODE === 'app' ? 'https://yoshi-ochi.github.io/AquariumStudio/' : import.meta.env.BASE_URL}${name}${PAGES[lang] ?? '-en'}.html`; // 版の無い言語は英語版
export const privacyUrl = () => page('privacy');
/** ベストショットの投稿の決まり（同意の本文） */
export const shotRulesUrl = () => page('shot-rules');
