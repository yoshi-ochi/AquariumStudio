/**
 * App Store 用のスクリーンショットを撮る（開発用）。
 * 使い方：dev-offline（localhost:5174）を起動してから
 *   node tools/appstore/shots.mjs [iphone|ipad|iap|all] [--en]
 *   --en：英語の画面（?lang=en）と英語の見出しで、store/appstore/en/ に出す（App Store の English (U.S.) 用）
 * ヘッドレスの Chrome を端末の解像度で開き、見本の水族館（tools/showcase）を組み立てて撮る。
 * 出力：store/appstore/{iphone,ipad,iap}/*.jpg（ストア用は上に見出しを付けた合成画像）
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHOTS, IAP_SHOTS, frameHtml } from './shotScenes.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const EN = process.argv.includes('--en');
const OUT = path.join(ROOT, EN ? 'store/appstore/en' : 'store/appstore');
const URL_APP = `http://localhost:5174/${EN ? '?lang=en' : ''}`;
/** 表示名の差し替え（「ゲスト」ではなく見本の名前） */
const NAMES = EN ? [['Guest', 'Director'], ['G', 'D']] : [['ゲスト', '館長'], ['ゲ', '館']];
const CLOSE = EN ? 'Close' : '閉じる';
const PORT = 9333;
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));

/** 端末：論理サイズ × 倍率 ＝ Apple の寸法（iPhone は必須の「Dynamic Island 搭載・中型」1206×2622・iPad 13インチ 2064×2752） */
const DEVICES = {
  iphone: { w: 402, h: 874, dpr: 3 },
  ipad: { w: 1032, h: 1376, dpr: 2 },
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
  let id = 0;
  const wait = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && wait.has(m.id)) {
      const { r, j } = wait.get(m.id);
      wait.delete(m.id);
      m.error ? j(new Error(m.error.message)) : r(m.result);
    }
  };
  const send = (method, params = {}) => new Promise((r, j) => { const k = ++id; wait.set(k, { r, j }); ws.send(JSON.stringify({ id: k, method, params })); });
  const evalJs = async (expr) => {
    const res = await send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description ?? res.exceptionDetails.text);
    return res.result.value;
  };
  return { send, evalJs, close: () => ws.close() };
}

async function newPage() {
  const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  return cdp(t.webSocketDebuggerUrl);
}

async function shot(page, file, quality = 92) {
  const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality, captureBeyondViewport: false });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(data, 'base64'));
  return data;
}

/** 見出し付きの1枚に合成して保存（同じ Chrome で HTML を描いて撮る） */
async function compose(raw, scene, dev, file) {
  const page = await newPage();
  await page.send('Emulation.setDeviceMetricsOverride', { width: dev.w, height: dev.h, deviceScaleFactor: dev.dpr, mobile: false });
  const frameId = (await page.send('Page.getFrameTree')).frameTree.frame.id;
  await page.send('Page.setDocumentContent', { frameId, html: frameHtml(scene, raw, dev, EN) });
  await page.evalJs('await document.fonts.ready; const i = document.querySelector("img"); if (!i.complete) await new Promise((r) => (i.onload = r)); return 1;');
  await sleep(300);
  await shot(page, file);
  page.close();
}

async function prepare(page, dev) {
  await page.send('Page.enable');
  await page.send('Emulation.setDeviceMetricsOverride', { width: dev.w, height: dev.h, deviceScaleFactor: dev.dpr, mobile: true });
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.send('Page.navigate', { url: URL_APP });
  for (let i = 0; i < 120; i++) {
    await sleep(1000);
    if (await page.evalJs('return !!window.__app').catch(() => false)) break;
  }
  await sleep(2000);
  // 見本の水族館・図鑑を全部発見・報酬の表示を閉じる・目標カードを隠す・描画を端末の倍率に
  await page.evalJs(`
    const { buildShowcase } = await import('/tools/showcase/buildShowcase.js');
    await buildShowcase(window.__app);
    const { CREATURES } = await import('/src/expedition/creatureData.js');
    for (const c of CREATURES) { try { window.__app.expeditions.discover(c.id); } catch (e) {} }
    const st = document.createElement('style');
    st.textContent = '#goal-card,#hud-save,.gd-card,.gd-ring,.gd-finger,.gd-dim{display:none!important}';
    document.head.appendChild(st);
    // 表示名は「ゲスト」ではなく見本の名前にする
    const rename = () => {
      for (const el of document.querySelectorAll('#hud *, #hud-avatar')) {
        if (el.children.length) continue;
        for (const [a, b] of ${JSON.stringify(NAMES)}) if (el.textContent === a) { el.textContent = b; break; }
      }
    };
    rename();
    new MutationObserver(rename).observe(document.body, { subtree: true, childList: true, characterData: true }); // 描き直すたびに、画面に出る前に直す
    window.__app.sceneMgr.renderer.setPixelRatio(${dev.dpr});
    window.dispatchEvent(new Event('resize'));
    return 1;`);
  await dismiss(page);
}

/** 出ているダイアログを閉じる。獲得アイテム一覧は遅れて出るので、出し終わるまで待って閉じる。ほかは1つにつき3回まで押す（閉じないシートで止まらない） */
async function dismiss(page) {
  await page.evalJs(`
    const { rewardBusy } = await import('/src/ui/rewardReveal.js');
    const tried = new Map();
    for (let i = 0; i < 60; i++) {
      const reveal = document.getElementById('reward-reveal');
      const r = reveal ?? [...document.querySelectorAll('[role=dialog]')].find((d) => d.id !== 'offline-report' && !d.classList.contains('gd-card') && (tried.get(d) ?? 0) < 3 && getComputedStyle(d).display !== 'none');
      if (!r && !rewardBusy()) break;
      if (!r) { await new Promise((ok) => setTimeout(ok, 400)); continue; }
      tried.set(r, (tried.get(r) ?? 0) + 1);
      const close = r === reveal ? r : [...r.querySelectorAll('button')].find((b) => b.textContent.trim() === '${CLOSE}' || b.getAttribute('aria-label') === '${CLOSE}');
      (close ?? r).click();
      await new Promise((ok) => setTimeout(ok, 400));
    }
    return 1;`);
}

async function run(kind) {
  const dev = DEVICES[kind === 'iap' ? 'iphone' : kind];
  const page = await newPage();
  await prepare(page, dev);
  const list = kind === 'iap' ? IAP_SHOTS : SHOTS;
  for (const [i, scene] of list.entries()) {
    await dismiss(page);
    await page.evalJs(scene.setup);
    await sleep(scene.wait ?? 2500);
    // 場面の準備のあいだに獲得アイテム一覧が出ていたら閉じる。残っていたら使えない画像なので止める
    const covered = await page.evalJs(`
      const { rewardBusy } = await import('/src/ui/rewardReveal.js');
      for (let i = 0; i < 20 && rewardBusy(); i++) { document.getElementById('reward-reveal')?.click(); await new Promise((ok) => setTimeout(ok, 500)); }
      await new Promise((ok) => setTimeout(ok, 1500));
      return rewardBusy();`);
    if (covered) throw new Error(`${kind} ${scene.id}: 獲得アイテム一覧が閉じません`);
    const name = `${String(i + 1).padStart(2, '0')}_${scene.id}`;
    const raw = await shot(page, path.join(OUT, 'raw', kind, `${name}.jpg`), 95);
    if (kind === 'iap') fs.copyFileSync(path.join(OUT, 'raw', kind, `${name}.jpg`), path.join(OUT, kind, `${name}.jpg`));
    else await compose(raw, scene, dev, path.join(OUT, kind, `${name}.jpg`));
    console.log(kind, name);
  }
  page.close();
}

const want = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'all';
fs.mkdirSync(path.join(OUT, 'iap'), { recursive: true });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'aqshots-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
try {
  for (let i = 0; i < 30; i++) {
    await sleep(500);
    if (await fetch(`http://127.0.0.1:${PORT}/json/version`).then(() => true, () => false)) break;
  }
  for (const k of want === 'all' ? ['iphone', 'ipad', 'iap'] : [want]) await run(k);
} finally {
  chrome.kill();
}
