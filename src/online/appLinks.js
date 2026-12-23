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
const PAGES = { ja: 'privacy.html', ko: 'privacy-ko.html', 'zh-TW': 'privacy-zh.html', 'zh-HK': 'privacy-zh.html', 'zh-CN': 'privacy-zhcn.html', es: 'privacy-es.html', th: 'privacy-th.html' };
const PRIVACY = () => PAGES[lang] ?? 'privacy-en.html'; // 版の無い言語は英語版
export const privacyUrl = () => (import.meta.env.MODE === 'app' ? `https://yoshi-ochi.github.io/AquariumStudio/${PRIVACY()}` : `${import.meta.env.BASE_URL}${PRIVACY()}`);
