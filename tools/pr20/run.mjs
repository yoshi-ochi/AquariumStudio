/**
 * PR 動画の撮影を動かす（開発用）：開発サーバー（オフライン）と受け取りサーバーを立て、ヘッドレスの Chrome で studio.html を開く。
 * 使い方：node tools/pr20/run.mjs <出力フォルダ>
 *   立てたままにして、POST http://localhost:<PORT+2>/<命令>/<作品 id>（本文はオプションの JSON）で1本ずつ動かす。/quit で終わる
 *   命令：probe（コマを並べた確認用の1枚）・still（1コマ）・rec（本撮影。音なしの MP4）・eval（{ code }）
 * 準備：playwright-core（PW_CORE で場所を指定できる）。ポートは PR_PORT（既定 5190）から3つ
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'vite';

process.env.VITE_SUPABASE_URL = '';
process.env.VITE_SUPABASE_ANON_KEY = '';
const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const PORT = Number(process.env.PR_PORT ?? 5190);
const root = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = await import(process.env.PW_CORE ? pathToFileURL(process.env.PW_CORE).href : 'playwright-core');

const MUX = '/@pr20/mp4-muxer.mjs';
const muxFile = path.join(path.dirname(createRequire(import.meta.url).resolve('mp4-muxer')), 'mp4-muxer.mjs');
const muxer = { name: 'pr20-muxer', resolveId: (id) => (id === MUX ? id : null), load: (id) => (id === MUX ? fs.readFileSync(muxFile, 'utf8') : null) };
const vite = await createServer({ root, configFile: path.join(root, 'vite.config.js'), plugins: [muxer], server: { port: PORT, strictPort: true, hmr: false, watch: { ignored: ['**'] }, fs: { strict: false } }, logLevel: 'error' });
await vite.listen();
const recv = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  if (req.method !== 'POST') return res.end();
  req.pipe(fs.createWriteStream(path.join(OUT, path.basename(decodeURIComponent(req.url))))).on('finish', () => res.end('ok'));
}).listen(PORT + 1);

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--disable-background-timer-throttling'] });
const page = await browser.newPage({ viewport: { width: 600, height: 1000 } });
const log = [];
page.on('console', (m) => ((m.type() === 'error' && !/404/.test(m.text())) || m.text().startsWith('[pr]')) && log.push(m.text().slice(0, 600)));
page.on('pageerror', (e) => log.push(e.stack?.slice(0, 900)));
page.setDefaultTimeout(0);
const open = async (school) => {
  await page.goto(`http://localhost:${PORT}/tools/pr20/studio.html?school=${school}&recv=http://localhost:${PORT + 1}`);
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 });
};

/** 館内の回：ゲーム本体のページを開き、仮想の時計と撮影ページの道具をその中に読み込む */
const openGame = async () => {
  await page.goto(`http://localhost:${PORT}/?recv=http://localhost:${PORT + 1}`);
  await page.waitForFunction(() => window.__app?.frame && window.__app.cameraCtl, null, { timeout: 90000 });
  await page.addScriptTag({ url: '/tools/pr20/clock.js' });
  await page.evaluate(() => import('/tools/pr20/studio.js'));
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 });
};

/** 1つの命令（1本分）を動かす。保護区の回（id の頭が f）は、群れの計算を1コマずつ進める（school=main） */
async function run(cmd, id, opt) {
  log.length = 0;
  vite.moduleGraph.invalidateAll(); // ファイルの監視はしない（重い）。命令ごとに読み直す
  let r;
  try {
    await open(opt.school ?? 'off');
    if (opt.hall) await openGame();
    if (cmd !== 'eval' && (await page.evaluate((i) => !!PR.find(i)?.field, id))) await open('main');
    if (cmd !== 'eval' && (await page.evaluate((i) => !!PR.find(i)?.hall, id))) await openGame();
    r = JSON.stringify(await page.evaluate(([c, i, o]) => (c === 'eval' ? (0, eval)(o.code) : c === 'still' ? PR.still(i, o.t, o.name ?? `still-${i}`, o.bare) : c === 'rec' ? PR.record(i, o) : PR.probe(i, o)), [cmd, id, opt]));
  } catch (e) {
    r = `ERR ${e.message?.slice(0, 1200)}`;
  }
  return [id, r, ...log.slice(0, 6)].join('\n');
}

let queue = Promise.resolve();
http.createServer((req, res) => {
  const [, cmd, id = ''] = decodeURIComponent(req.url).split('/');
  let body = '';
  req.on('data', (d) => (body += d)).on('end', () => {
    if (cmd === 'quit') {
      res.end('bye');
      return void browser.close().then(() => vite.close()).then(() => process.exit(0));
    }
    if (cmd === 'prog') return void page.evaluate(() => window.prog ?? null).then((p) => res.end(`${p}\n`), () => res.end('-\n'));
    queue = queue.then(async () => res.end(`${await run(cmd, id, JSON.parse(body || '{}'))}\n`));
  });
}).listen(PORT + 2);
console.log('ready', PORT + 2);
