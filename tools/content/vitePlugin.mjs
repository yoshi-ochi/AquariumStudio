import { buildContentPack } from './contentPack.mjs';

/** 配信コンテンツを Web版のビルド（dist/content/）に書き出し、開発サーバーでは /content/ で返す（tools/content/contentPack.mjs） */
export function contentPlugin() {
  let cache = null;
  // 開発中は index.json を読まれるたびに作り直す（モデルを編集したらすぐ反映）。ソースの変更を読むため、モジュールのキャッシュを避けて子プロセスで作る
  const rebuild = async () => {
    const { execFileSync } = await import('node:child_process');
    const src = `const { buildContentPack } = await import(${JSON.stringify(new URL('./contentPack.mjs', import.meta.url).href)}); const { files } = await buildContentPack(); process.stdout.write(JSON.stringify([...files]))`;
    cache = new Map(JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', src], { maxBuffer: 64 << 20 }).toString()));
  };
  return {
    name: 'aq-content',
    async generateBundle() {
      const { files, skipped } = await buildContentPack();
      if (skipped.length) this.warn(`配信できない形のデータ（関数などを含む）：${skipped.join(', ')}`);
      for (const [fileName, source] of files) this.emitFile({ type: 'asset', fileName, source });
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const m = req.url?.match(/^\/(?:AquariumStudio\/)?(content\/[\w/.-]+\.json)/);
        if (!m) return next();
        try {
          if (!cache || m[1] === 'content/index.json') await rebuild();
          const out = cache.get(m[1]);
          if (!out) return next();
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.end(out);
        } catch (err) {
          next(err);
        }
      });
    },
  };
}
