/** ヘッドレス Chrome を CDP で動かす小さな道具（依存なし。Node 22 以上の WebSocket を使う） */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mglab-'));
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--mute-audio', '--disable-extensions', '--disable-background-networking', '--renderer-process-limit=2', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
  const pf = path.join(dir, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !(fs.existsSync(pf) && fs.readFileSync(pf, 'utf8').includes('\n')); i++) await sleep(100);
  const [port, wsPath] = fs.readFileSync(pf, 'utf8').split('\n');
  const ws = new WebSocket(`ws://127.0.0.1:${port}${wsPath}`);
  await new Promise((ok, ng) => { ws.onopen = ok; ws.onerror = ng; });
  let seq = 0;
  const wait = new Map();
  const listeners = new Set();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w.ng(new Error(m.error.message)) : w.ok(m.result); } else for (const f of listeners) f(m);
  };
  const send = (method, params = {}, sessionId) => new Promise((ok, ng) => { const id = ++seq; wait.set(id, { ok, ng }); ws.send(JSON.stringify({ id, method, params, sessionId })); });

  async function page({ width = 390, height = 760, scale = 1, mobile = true } = {}) {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true });
    const errors = [];
    const on = (m) => {
      if (m.sessionId !== s) return;
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
      if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) errors.push(`${m.params.response.status} ${m.params.response.url}`);
    };
    listeners.add(on);
    for (const d of ['Runtime', 'Page', 'Network']) await send(`${d}.enable`, {}, s);
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile }, s);
    const evaluate = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, s);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    };
    return {
      errors, evaluate,
      goto: async (url) => { await send('Page.navigate', { url }, s); },
      until: async (expr, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await evaluate(expr).catch(() => false)) return true; await sleep(60); } throw new Error(`timeout: ${expr} ${errors.join(' | ')}`); },
      shot: async (file) => { const r = await send('Page.captureScreenshot', { format: 'png' }, s); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(r.data, 'base64')); },
      mouse: (type, x, y) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 }, s),
      close: async () => { listeners.delete(on); await send('Target.closeTarget', { targetId }); },
    };
  }
  return { page, close: async () => { await send('Browser.close').catch(() => {}); await sleep(400); proc.kill(); await sleep(300); try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* 使用中なら OS の掃除に任せる */ } } };
}
export { sleep };
