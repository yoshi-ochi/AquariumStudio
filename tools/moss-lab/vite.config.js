import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

/**
 * 苔の殻（シェルテクスチャ）の試作ページ（開発用。本番には出さない）。
 *   起動: npm run moss-lab → http://localhost:5183/
 *   ゲームの src/（岩の形・水槽の壁でのクリップ）をそのまま読み込む。
 */
const ROOT = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  envDir: ROOT,
  base: './',
  // PORT：既定のポートが使用中のときにデスクトップアプリが割り当てる空きポート
  server: { port: Number(process.env.PORT) || 5183, strictPort: true, fs: { allow: [ROOT] } },
  optimizeDeps: { noDiscovery: true, include: [] },
});
