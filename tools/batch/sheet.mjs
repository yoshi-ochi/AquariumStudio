/**
 * 弾のモデルを「横・上・正面・斜め」で1枚に並べた画像を作る（開発用。ゲームの描画をそのまま使う）。
 *   node tools/batch/sheet.mjs 75                 → reference/batch/75.jpg（git 管理外）
 *   node tools/batch/sheet.mjs yashigani zuwaigani → 並べて比べる（既存の種も可）
 *   --fly=0.3,0.2,0 鳥を飛ぶ形で撮る（肩の角度,手首の角度,翼をたたむ割合）
 *   --w=640 1こまの幅（既定 420）　--t=0.4 動きの時刻　--bg=%230f3d55 背景　--out=ファイル
 * 自分で空いているポートに Vite を立て、画面なしの Chrome で撮り、終わったら自分が起動したものだけを閉じる。
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ROOT, idsOf, openVite, dropCache, takeTurn } from './ids.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const names = args.filter((a) => !a.startsWith('--'));
const ids = await idsOf(names);
const out = path.resolve(opt('out', path.join(ROOT, 'reference/batch', `${(names.join('_') || 'all').slice(0, 60)}.jpg`)));
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && fs.existsSync(p));
if (!CHROME) throw new Error('Chrome が見つからない（環境変数 CHROME に場所を入れる）');

await takeTurn('sheet');
const s = await openVite({ host: '127.0.0.1', port: 5400 + (process.pid % 400), strictPort: false });
let done;
const result = new Promise((ok, ng) => (done = { ok, ng }));
s.middlewares.use('/__sheet', (req, res) => {
  if (req.method === 'POST') {
    const buf = [];
    req.on('data', (d) => buf.push(d));
    req.on('end', () => {
      res.end('ok');
      const body = Buffer.concat(buf).toString();
      if (req.url.startsWith('/save')) done.ok(Buffer.from(body, 'base64'));
      else done.ng(new Error(body));
    });
    return;
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end('<!doctype html><meta charset="utf-8"><script type="module" src="/tools/batch/page.js"></script>');
});
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'batch-sheet-'));
let chrome;
const timer = setTimeout(() => done.ng(new Error('60秒たっても撮れなかった')), 60000);
try {
  await s.listen();
  const { port } = s.httpServer.address();
  const q = new URLSearchParams({ ids: ids.join(','), w: opt('w', '420'), t: opt('t', '0.4'), fly: opt('fly', ''), bg: decodeURIComponent(opt('bg', '#0f3d55')) });
  chrome = spawn(CHROME, ['--headless=new', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--enable-unsafe-swiftshader', `http://127.0.0.1:${port}/__sheet/?${q}`], { stdio: 'ignore' });
  const jpg = await result;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, jpg);
  console.log(`${ids.length} 種 → ${out}`);
} catch (e) {
  console.error(`失敗：${e.message}`);
  process.exitCode = 1;
} finally {
  clearTimeout(timer);
  if (chrome) {
    const closed = new Promise((ok) => chrome.once('exit', ok));
    chrome.kill();
    await Promise.race([closed, new Promise((ok) => setTimeout(ok, 3000))]);
  }
  await s.close();
  dropCache();
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* 一時フォルダなので残ってもよい */ }
}
process.exit();
