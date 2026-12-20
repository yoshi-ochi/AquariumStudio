import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { referenceImages } from '../reference-images.mjs';

/**
 * 生成モデルの確認ビューア（開発用。本番には出さない）。
 *   起動: npm run viewer → http://localhost:5182/?id=<種のid>
 *   ゲームの src/ をそのまま読み込み、参考画像（reference/fish、git 管理外）を横に並べる。
 */
const ROOT = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  envDir: ROOT,
  base: './',
  plugins: [referenceImages()],
  // 参考画像を出すので、この PC の中だけで開く（host は付けない）
  // PORT：既定のポートが使用中のときにデスクトップアプリが割り当てる空きポート
  server: { port: Number(process.env.PORT) || 5182, strictPort: true, fs: { allow: [ROOT] } },
  optimizeDeps: { noDiscovery: true, include: [] },
});
