/**
 * 漁法の PR リールの素材を録る：実際のゲーム画面で、遠征（地図 → 採取地 → 漁法をえらぶ → 出港）と、成果の受け取りを自動操作する。
 * 漁の様子そのものは gearReel.js が全面で撮るので、ここではすぐ飛ばす。録り方（コマと時刻）は playRecord.mjs と同じで、編集は gearEdit.py。
 * はじめての水族館（案内は止める）で録る。はじめての遠征は20秒で帰る。
 *
 * 準備：npm install --no-save playwright-core、ログインなしの開発サーバー（dev-offline 5174。ほかは PLAY_URL で指定）。
 * 使い方：node tools/reel/gearRecord.mjs <出力フォルダ> [採取地 id] [漁法 id]   （既定は sanriku bouke）
 * 出力：<出力フォルダ>/f_00000.jpg…、times.json（各コマの秒）、marks.json（場面の名前と秒）
 */
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const [OUT, DEST = 'sanriku', METHOD = 'bouke'] = process.argv.slice(2);
if (!OUT) throw new Error('出力フォルダを指定してください');
fs.mkdirSync(OUT, { recursive: true });
const URL = process.env.PLAY_URL ?? 'http://localhost:5174/';

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
// 1080×1920 の画面に 540 幅のページを2倍で映す（playRecord.mjs と同じ）。タップの座標は 540 幅
const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'ja-JP' });
await ctx.addInitScript(() => {
  Object.defineProperty(window, 'devicePixelRatio', { get: () => 2 });
  const fix = () => document.querySelector('meta[name=viewport]')?.setAttribute('content', 'width=540, initial-scale=2, maximum-scale=2, user-scalable=no');
  new MutationObserver(fix).observe(document, { childList: true, subtree: true });
});
const page = await ctx.newPage();
await page.goto(URL);
await page.waitForTimeout(9000);

const cdp = await ctx.newCDPSession(page);
const times = [];
const marks = [];
let t0 = null;
let last = 0;
cdp.on('Page.screencastFrame', (f) => {
  t0 ??= f.metadata.timestamp;
  last = f.metadata.timestamp - t0;
  fs.writeFileSync(`${OUT}/f_${String(times.length).padStart(5, '0')}.jpg`, Buffer.from(f.data, 'base64'));
  times.push(last);
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1 });
const mark = (name) => {
  const t = t0 == null ? 0 : Date.now() / 1000 - t0;
  marks.push([name, +t.toFixed(2)]);
  console.log(name, t.toFixed(1));
};

const wait = (ms) => page.waitForTimeout(ms);
const tap = async (x, y, hold = 250) => {
  await wait(hold);
  await page.touchscreen.tap(x, y);
};
const center = (sel) => page.evaluate((q) => {
  const e = [...document.querySelectorAll(q)].find((x) => x.offsetParent);
  if (!e) return null;
  let r = e.getBoundingClientRect();
  // 画面の外にあるときだけ送る（送った位置は描き直しで戻ることがあるので、見えているボタンは動かさない）
  if (r.top < 0 || r.bottom > innerHeight) {
    e.scrollIntoView({ block: 'center' });
    r = e.getBoundingClientRect();
  }
  return [r.left + r.width / 2, r.top + r.height / 2];
}, sel);
const byText = (text) => page.evaluate((s) => {
  const e = [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.trim() === s);
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
}, text);
const tapSel = async (sel) => {
  if (!(await center(sel))) return false;
  await wait(400);
  await tap(...(await center(sel)), 0); // 位置を取り直して、すぐ押す
  return true;
};
const tapText = async (text) => {
  const c = await byText(text);
  if (c) await tap(...c);
  return !!c;
};
const until = async (fn, ms = 60000) => {
  for (let i = 0; i < ms / 300; i++) {
    if (await fn()) return true;
    await wait(300);
  }
  return false;
};
const must = (ok, what) => {
  if (!ok) throw new Error(`操作できませんでした：${what}`);
};

try {
  // 獲得アイテム（ログインボーナス）を閉じ、チュートリアルの案内は止める
  const guideOn = () => page.evaluate(() => /1\/18/.test(document.querySelector('#guide .gd-card')?.innerText ?? ''));
  for (let i = 0; i < 80 && !(await guideOn()); i++) {
    if (await page.evaluate(() => !!document.querySelector('.rw-box')?.offsetParent)) await page.touchscreen.tap(270, 860);
    await wait(500);
  }
  await page.evaluate(() => document.querySelector('#guide button[data-gd="stop"]')?.click());
  await wait(2500);

  // 遠征：地図 → 採取地 → 漁法 → 出港
  mark('hall');
  await wait(1200);
  must(await tapSel('#nav-map'), '地図');
  mark('map');
  await wait(2600);
  const pin = await page.evaluate((id) => {
    const map = window.__app.mapPage.map;
    const p = map.pins.find((x) => x.id === id);
    if (!p) return null;
    const s = map._screen(p.lat, p.lon);
    const r = map.canvas.getBoundingClientRect();
    return [r.left + s.x, r.top + s.y];
  }, DEST);
  must(pin, `地図のピン ${DEST}`);
  // ピンはマウスで押す：タッチだと、開いたシートのボタン（漁の様子を見る）まで同じタップで押されてしまう
  await wait(250);
  await page.mouse.click(...pin);
  mark('dest');
  await wait(2400);
  must(await tapSel(`button[data-act="method"][data-id="${METHOD}"]`), `漁法 ${METHOD}`);
  mark('method');
  await wait(2600);
  must(await tapSel('button[data-act="depart"]'), '出港');
  mark('depart');
  must(await until(() => byText('スキップ'), 8000), '漁の様子');
  await wait(3000); // 漁の様子の入り（つなぎ用）
  mark('fishingSkip');
  await tapText('スキップ');

  // 帰還 → 受け取る → 結果
  must(await until(() => center('button[data-act="claim"]'), 40000), '帰還');
  mark('back');
  await wait(1800);
  await tapSel('button[data-act="claim"]');
  must(await until(() => byText('そのまま受け取る'), 6000), '成果');
  mark('claim');
  await wait(2800);
  await tapText('そのまま受け取る');
  must(await until(() => byText('スキップ'), 8000), '採取の様子');
  await wait(600);
  await tapText('スキップ');
  mark('result');
  await wait(3200);
  await tapText('閉じる');
  mark('gain');
  await wait(4000);
  mark('end');
} finally {
  await cdp.send('Page.stopScreencast').catch(() => {});
  fs.writeFileSync(`${OUT}/times.json`, JSON.stringify(times));
  fs.writeFileSync(`${OUT}/marks.json`, JSON.stringify(marks, null, 1));
  await page.screenshot({ path: `${OUT}/last.jpg`, type: 'jpeg', quality: 80, scale: 'css' }).catch(() => {});
  console.log(`コマ ${times.length}・${last.toFixed(1)}秒`);
  await browser.close();
}
