import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { referenceImages } from '../reference-images.mjs';
import { referenceDir } from '../species-lib.mjs';

/**
 * モデルエディター（開発用。本番には出さない）。
 *   起動: npm run editor → http://localhost:5186/?id=<種のid>
 *   保存先は src/expedition/edited/<id>.json（ゲームがそのまま読む）。上書きの前の版は reference/fish/_edit/<id>/（git 管理外）に残す。
 */
const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const EDITED = path.join(ROOT, 'src', 'expedition', 'edited');

const store = () => ({
  name: 'model-store',
  configureServer(server) {
    server.middlewares.use('/edited', (req, res) => {
      const id = new URL(req.url, 'http://localhost').searchParams.get('id') ?? '';
      const file = path.join(EDITED, `${id}.json`);
      const done = (code, body) => {
        res.statusCode = code;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(typeof body === 'string' ? body : JSON.stringify(body));
      };
      if (!/^[a-z0-9]+$/.test(id) || !fs.existsSync(file)) return done(404, { error: 'この種は登録されていません（src/expedition/edited/index.js）' });
      if (req.method === 'GET') return done(200, fs.readFileSync(file, 'utf8'));
      if (req.method !== 'POST' || !/^application\/json/.test(req.headers['content-type'] ?? '')) return done(405, { error: '受け付けない形です' });
      const chunks = [];
      let size = 0;
      req.on('data', (c) => { size += c.length; if (size < 8e6) chunks.push(c); });
      req.on('end', () => {
        try {
          const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          if (data !== null && (data.v !== 1 || data.id !== id || !data.parts?.length)) throw new Error('中身がモデルのデータではありません');
          const old = fs.readFileSync(file, 'utf8');
          const ref = referenceDir();
          if (ref && old.trim() !== 'null') {
            const dir = path.join(ref, '_edit', id);
            fs.mkdirSync(dir, { recursive: true });
            fs.writeFileSync(path.join(dir, `${new Date().toISOString().replace(/[:.]/g, '-')}.json`), old);
          }
          fs.writeFileSync(file, `${JSON.stringify(data)}\n`);
          done(200, { ok: true, bytes: fs.statSync(file).size });
        } catch (e) {
          done(400, { error: String(e.message ?? e) });
        }
      });
    });
  },
});

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  envDir: ROOT,
  base: './',
  plugins: [store(), referenceImages()],
  // ファイルを書き込むので、この PC の中だけで開く（host は付けない）。保存したファイルの変化では読み直さない
  server: { port: Number(process.env.PORT) || 5186, strictPort: true, fs: { allow: [ROOT] }, watch: { ignored: ['**/src/expedition/edited/*.json'] } },
  optimizeDeps: { noDiscovery: true, include: [] },
});
