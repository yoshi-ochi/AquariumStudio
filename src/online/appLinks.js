/**
 * アプリ版へのリンク。App Store に公開したら、アプリのページの URL を入れる
 * （例：https://apps.apple.com/jp/app/id1234567890）。空の間は「準備中」と出す。
 */
export const APP_STORE_URL = '';

/**
 * プライバシーポリシーの URL。アプリの中の相対リンク（capacitor://localhost/…）は
 * target="_blank" で Safari に渡されて開けないので、アプリでは公開版の URL を使う。
 */
export const privacyUrl = () => (import.meta.env.MODE === 'app' ? 'https://yoshi-ochi.github.io/AquariumStudio/privacy.html' : `${import.meta.env.BASE_URL}privacy.html`);
