import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { contentPlugin } from './tools/content/vitePlugin.mjs';
import { buildInfo, marketingVersion } from './tools/ota/buildInfo.mjs';
import { pruneFonts } from './tools/ota/fonts.mjs';
import { manifestPlugin } from './tools/ota/manifest.mjs';

// 起動画面の右上に出す版。iPhone アプリの版（Xcode の MARKETING_VERSION）を Web版にも同じに出す（アプリでは端末の版に置き換える：src/app/liveUpdate.js）
const appVersion = marketingVersion();
const versionTag = { name: 'app-version', transformIndexHtml: (html) => html.replaceAll('%APP_VERSION%', appVersion) };

// 丸ゴシック（@fontsource）は woff2 だけ使う（対応する端末はすべて woff2 を読める。予備の woff を外してアプリの容量を減らす）
const woff2Only = (app) => ({
  name: 'woff2-only',
  enforce: 'pre',
  transform(code, id) {
    if (!id.includes('@fontsource') || !id.endsWith('.css')) return;
    const css = code.replace(/,\s*url\([^)]*\.woff\) format\('woff'\)/g, '');
    return app ? pruneFonts(css, id) : css; // アプリ：ミニゲームで使わない字のファイルも外す
  },
});

const page = (name) => fileURLToPath(new URL(`./${name}`, import.meta.url));
/** ミニゲーム（イベントのミニゲームのタブから全画面の枠で開く。ゲームごとに別ページ） */
const MINIGAMES = ['dolphin', 'toami', 'amiage', 'katsuo', 'rov'];
const minigamePages = Object.fromEntries(MINIGAMES.map((id) => [`mg_${id}`, page(`minigames/${id}.html`)]));

/** 開発サーバーが見張らない所：本体のフォルダの中のワークツリー（数十個分のファイルを見張ると、応答が止まる）と、git 管理外の素材 */
const SKIP_WATCH = ['.claude', 'reference', 'docs', 'store', 'dist', 'dist-app'].map((d) => page(d).replaceAll('\\', '/'));
const skipWatch = (file) => SKIP_WATCH.some((d) => `${file.replaceAll('\\', '/')}/`.startsWith(`${d}/`));

export default defineConfig(({ command, mode }) => {
  // iPhone アプリ（Capacitor）用：`npm run app:build`（--mode app）。アプリの中から相対パスで読み込み、dist-app に出す
  const app = mode === 'app';
  return {
    // アプリの Web の版（ライブアップデートの新旧の比較と表示。tools/ota/buildInfo.mjs）。Web版では null
    define: { __APP_BUILD__: JSON.stringify(app ? buildInfo() : null) },
    // GitHub Pages（https://yoshi-ochi.github.io/AquariumStudio/）で配信するため、本番ビルドはサブパスに置く
    base: app ? './' : command === 'build' ? '/AquariumStudio/' : '/',
    // 一部の環境（サンドボックス等）ではキャッシュへの書き込みが拒否されるため、
    // 依存の事前バンドルを行わない。three は ESM なのでそのまま読み込める。
    optimizeDeps: { noDiscovery: true, include: [] },
    // 配信コンテンツ（content/。アプリへ審査なしで生き物を届ける）を Web版のビルドに書き出し、開発サーバーでも返す。アプリの中には入れない
    plugins: app ? [woff2Only(true), versionTag, manifestPlugin()] : [woff2Only(false), versionTag, contentPlugin()],
    // PORT：デスクトップアプリが、既定のポートが使用中のときに割り当てる空きポート（複数のセッションで同時に開ける）
    server: { port: Number(process.env.PORT) || 5173, strictPort: true, watch: { ignored: [skipWatch] } },
    // ゲーム本体と、共有された水槽の閲覧ページ（share.html。ログインなしで1つの水槽を見る。アプリには入れない）
    build: {
      // 言語の訳を読み込むのに top-level await を使う（src/i18n/i18n.js）。iOS 15（Safari 15）以上
      target: ['es2022', 'chrome89', 'edge89', 'firefox89', 'safari15'],
      outDir: app ? 'dist-app' : 'dist',
      // 文字の分割ファイルは CSS に埋め込まない（CSS が重くなり、最初の表示が遅れる）。使う文字の分だけ後から読む
      assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined),
      rollupOptions: { input: app ? { main: page('index.html'), ...minigamePages } : { main: page('index.html'), share: page('share.html'), ...minigamePages } },
    },
  };
});
