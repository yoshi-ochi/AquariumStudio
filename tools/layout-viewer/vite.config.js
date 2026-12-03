import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

/**
 * 間取りの確認ビューア（開発用。本番には出さない）。
 *   起動: npm run layouts → http://localhost:5183/?layout=spiral&view=exterior
 *   ゲームの src/ をそのまま読み込み、4つの間取りの外観と各階（間取りのマス目つき）を切り替えて見る。
 */
const ROOT = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  envDir: ROOT,
  base: './',
  // ゲームの開発サーバーと同時に動かすので、前もって束ねた依存の置き場を分ける（同じ所だと Windows で書き込みがぶつかる）
  cacheDir: fileURLToPath(new URL('../../node_modules/.vite-layouts', import.meta.url)),
  // PORT：既定のポートが使用中のときにデスクトップアプリが割り当てる空きポート
  server: { port: Number(process.env.PORT) || 5183, strictPort: true, fs: { allow: [ROOT] } },
});
