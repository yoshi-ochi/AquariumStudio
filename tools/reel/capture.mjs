/**
 * リールのコマを、画面を出さない Chrome で撮る（プレビューのペインが隠れていても間引かれない）。
 *   node tools/reel/capture.mjs newyear01.js <出力フォルダ>                 … 全コマ（<出力>/f/f_0000.jpg〜）
 *   node tools/reel/capture.mjs newyear01.js <出力フォルダ> --still 3,7,11   … 確認用の静止画（<出力>/st/）
 *   node tools/reel/capture.mjs newyear01.js <出力フォルダ> --cover 24       … 表紙の元のコマ（<出力>/cover/raw.jpg）
 *   --from 240 で、そのコマから続きを撮る。5分コマが来なければ終了コード 2 で止まる（生き物が初めて映るコマは、シェーダーの組み立てで1〜3分かかることがある）
 *   --bare を付けると、字幕・紹介の文・カードを描かない（海外版の元。tools/sns/overseasReel.mjs）
 * 開発サーバー（オフライン）とコマの受け取り（5297番）はこの中で立てて、終わると閉じる。
 * 準備：playwright-core（PW_CORE で index.mjs の場所を渡せる）と Chrome。
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'vite';

process.env.VITE_SUPABASE_URL = '';
process.env.VITE_SUPABASE_ANON_KEY = '';
const [mod, OUT, ...rest] = process.argv.slice(2);
const opt = (name) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : null);
const PORT = Number(process.env.REEL_PORT ?? 5195);
const root = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = await import(process.env.PW_CORE ? pathToFileURL(process.env.PW_CORE).href : 'playwright-core');

let last = Date.now();
const recv = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method !== 'POST') return res.end();
  const file = path.join(OUT, path.normalize(new URL(req.url, 'http://x').searchParams.get('name')).replace(/^([.][.][\\/])+/, ''));
  let body = '';
  req.setEncoding('latin1');
  req.on('data', (d) => (body += d)).on('end', () => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(body, 'base64'));
    last = Date.now();
    res.end('ok');
  });
}).listen(5297);
const vite = await createServer({ root, configFile: path.join(root, 'vite.config.js'), server: { port: PORT, strictPort: true, hmr: false, watch: { ignored: ['**'] }, fs: { strict: false } }, logLevel: 'error' });
await vite.listen();
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--disable-background-timer-throttling'] });
let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 600, height: 1000 } });
  page.setDefaultTimeout(0);
  page.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log('[page]', m.text().slice(0, 500)));
  page.on('pageerror', (e) => console.log('[page]', e.stack?.slice(0, 800)));
  await page.goto(`http://localhost:${PORT}/privacy.html`);
  const t0 = Date.now();
  const guard = setInterval(() => {
    if (Date.now() - last < 300e3) return;
    clearInterval(guard);
    console.log('固まったので止めます');
    browser.close().finally(() => process.exit(2));
    setTimeout(() => process.exit(2), 5000);
  }, 2000);
  const n = await page.evaluate(async ([m, stills, cover, bare, from]) => {
    globalThis.REEL_BARE = bare;
    const { createReel } = await import(m);
    if (cover != null) return (await createReel({ cover: true })).still(Number(cover), 'cover/raw.jpg', []);
    const reel = await createReel();
    if (!stills) return reel.capture('f/', from);
    for (const t of stills.split(',')) await reel.still(Number(t), `st/${t.padStart(5, '0')}.jpg`);
    return stills;
  }, [`/tools/reel/${path.basename(mod)}`, opt('--still'), opt('--cover'), rest.includes('--bare'), Number(opt('--from') ?? 0)]);
  clearInterval(guard);
  console.log('done', n, `${((Date.now() - t0) / 1000).toFixed(0)}秒`);
} catch (e) {
  console.log('ERR', e.message.slice(0, 1500));
  code = 1;
}
await browser.close();
await vite.close();
recv.close();
process.exit(code);
