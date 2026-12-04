import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';

/**
 * 大型流木の生成ツール比較ページ（開発用。本番には出さない）。
 *   起動: npm run driftwood-lab → http://localhost:5185/
 *   試しの依存（ez-tree）はこのフォルダの package.json にだけ入れる（cd tools/driftwood-lab && npm install --legacy-peer-deps）。
 *   three はゲーム本体と同じもの（ルートの node_modules）を使う。
 */
const ROOT = fileURLToPath(new URL('../..', import.meta.url));
// worktree ではルートに node_modules が無く、上の階の node_modules の three を使うので、その場所も許可する
const THREE_DIR = dirname(dirname(createRequire(ROOT + 'package.json').resolve('three')));

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  envDir: ROOT,
  base: './',
  resolve: { dedupe: ['three'] },
  // 依存の事前まとめをしない（node_modules/.vite へ書き込めない環境があるため。moss-lab と同じ）
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { port: Number(process.env.PORT) || 5185, strictPort: true, fs: { allow: [ROOT, THREE_DIR] } },
});
