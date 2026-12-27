/**
 * アイコン案を書き出す（開発用）。ヘッドレスの Chrome で tools/icon-lab/ を開き、ゲームのモデルを描いて PNG にする。
 *   node tools/icon-lab/shoot.mjs serve                     … 開発サーバーと Chrome を起動したままにする（最初の読み込みに約1分。Ctrl+C か stop で終わる）
 *   node tools/icon-lab/shoot.mjs <出力フォルダ> [式 …]      … 描く。式は lab.js の window.lab の関数（省くと全案を1024pxで）
 *   node tools/icon-lab/shoot.mjs stop                      … serve を終わらせる
 * 採用した絵は icon('10_chinanago')。アイコンは透過なし（RGB）で置く。大きさごとに
 *   ffmpeg -i icon_10_chinanago.png -vf scale=192:192:flags=lanczos -pix_fmt rgb24 public/icon-192.png
 * （ios の AppIcon-512@2x.png は 1024、apple-touch-icon.png は 180、favicon.png は 48）。SNS の profile_icon_1024.png は icon('sns')、丸く切り抜いた見え方は round('round.png','sns')
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const [WEB, CDP, CTRL] = [5195, 9341, 5196];
const PAGE = `http://localhost:${WEB}/tools/icon-lab/index.html`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function serve() {
  process.env.VITE_SUPABASE_URL = '';
  process.env.VITE_SUPABASE_ANON_KEY = '';
  const { createServer } = await import('vite');
  const server = await createServer({ server: { port: WEB, strictPort: true, hmr: false }, logLevel: 'error' });
  await server.listen();
  const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'iconlab-'));
  const chrome = spawn(exe, ['--headless=new', `--remote-debugging-port=${CDP}`, `--user-data-dir=${tmp}`, '--no-first-run', '--ignore-gpu-blocklist', PAGE], { stdio: 'ignore' });
  const quit = async () => {
    chrome.kill();
    await sleep(800);
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* 使用中なら残す */ }
    process.exit(0);
  };
  http.createServer((q, r) => { r.end('ok'); if (q.url === '/stop') quit(); }).listen(CTRL, '127.0.0.1');
  process.on('SIGINT', quit);
  console.log('ready');
}

async function draw(out, jobs) {
  fs.mkdirSync(out, { recursive: true });
  let t;
  for (let i = 0; i < 60 && !t; i++) { // Chrome が立ち上がるまで待つ
    t = await fetch(`http://127.0.0.1:${CDP}/json/list`).then((r) => r.json()).then((l) => l.find((x) => x.type === 'page')).catch(() => null);
    if (!t) await sleep(500);
  }
  if (!t) throw new Error('Chrome につながらない（先に serve を動かす）');
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const wait = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) return wait.get(m.id)?.(m);
    if (m.method === 'Runtime.exceptionThrown') console.log('ERR', m.params.exceptionDetails.exception?.description?.slice(0, 600));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') console.log('LOG', m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 800));
  };
  const send = (method, params = {}) => new Promise((r) => { const k = ++id; wait.set(k, r); ws.send(JSON.stringify({ id: k, method, params })); });
  const ev = async (x) => {
    const m = await send('Runtime.evaluate', { expression: `(async()=>(${x}))()`, awaitPromise: true, returnByValue: true });
    if (m.result?.exceptionDetails) throw new Error(m.result.exceptionDetails.exception?.description ?? 'eval');
    return m.result?.result?.value;
  };
  await send('Runtime.enable');
  await ev('window.lab = null').catch(() => {});
  await send('Page.navigate', { url: PAGE }); // 直したファイルを読み直す
  for (let i = 0; i < 400 && !(await ev('!!window.lab').catch(() => false)); i++) await sleep(250);
  const list = jobs.length ? jobs : (await ev('Object.keys(lab.icons)')).map((k) => `icon('${k}')`);
  for (const j of list) {
    try {
      const r = await ev(`lab.${j}`);
      fs.writeFileSync(path.join(out, r.name), Buffer.from(r.url.split(',')[1], 'base64'));
      console.log(r.name);
    } catch (e) { process.exitCode = 1; console.log('NG', j, String(e.message).slice(0, 700)); }
  }
  ws.close();
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === 'serve') await serve();
else if (cmd === 'stop') await fetch(`http://127.0.0.1:${CTRL}/stop`);
else await draw(path.resolve(cmd), rest);
