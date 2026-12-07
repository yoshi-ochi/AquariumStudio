/**
 * プレー画面の動画の素材を録る：実際のゲーム画面（はじめての水族館。案内は止める）を自動操作し、画面をコマ（JPEG）と時刻で保存する。
 * 流れ：地図 → 採取地 → 出港 → 漁の様子 →（演出 playStage.js）飼育員が魚を運び入れて水槽へ →（演出 playLayout.js）飼育員が手で石と海藻を入れる。
 * 編集は playEdit.py。
 *
 * 準備：npm install --no-save playwright-core（ブラウザは入っている Chrome を使う）、
 *       ログインなしの開発サーバー（.claude/launch.json の dev-offline、ポート 5174）を起動。
 * 使い方：node tools/reel/playRecord.mjs <出力フォルダ>
 * 出力：<出力フォルダ>/f_00000.jpg…、times.json（各コマの秒）、marks.json（場面の名前と秒）
 */
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const OUT = process.argv[2];
if (!OUT) throw new Error('出力フォルダを指定してください');
fs.mkdirSync(OUT, { recursive: true });
const URL = process.env.PLAY_URL ?? 'http://localhost:5174/';

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
// 録画は CSS の大きさでしか届かないので、1080×1920 の画面に 540 幅のページを2倍で映す（文字も3Dも 1080 幅で録れる）。タップの座標は 540 幅のまま
const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'ja-JP' });
await ctx.addInitScript(() => {
  Object.defineProperty(window, 'devicePixelRatio', { get: () => 2 });
  const fix = () => document.querySelector('meta[name=viewport]')?.setAttribute('content', 'width=540, initial-scale=2, maximum-scale=2, user-scalable=no');
  new MutationObserver(fix).observe(document, { childList: true, subtree: true });
});
const page = await ctx.newPage();
await page.goto(URL);
await page.waitForTimeout(9000);

// ---- 録画（画面が変わるたびに1コマ届く。時刻を一緒に残して、あとで30コマ/秒にならす） ----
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
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 });
// 場面の時刻は今の時刻で取る（画面が止まっている間はコマが届かないので、最後のコマの時刻では早くなる）
const mark = (name) => {
  const t = t0 == null ? 0 : Date.now() / 1000 - t0;
  marks.push([name, +t.toFixed(2)]);
  console.log(name, t.toFixed(1));
};

// ---- 操作の道具 ----
const wait = (ms) => page.waitForTimeout(ms);
const tap = async (x, y, hold = 250) => {
  await wait(hold);
  await page.touchscreen.tap(x, y);
};
const center = (sel) => page.evaluate((q) => {
  const e = [...document.querySelectorAll(q)].find((x) => x.offsetParent);
  if (!e) return null;
  e.scrollIntoView({ block: 'center' }); // シートの下に隠れているボタンも押せるように
  const r = e.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
}, sel);
const byText = (text) => page.evaluate((s) => {
  const e = [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.trim() === s);
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
}, text);
const tapSel = async (sel) => {
  const c = await center(sel);
  if (c) await tap(...c);
  return !!c;
};
const tapText = async (text) => {
  const c = await byText(text);
  if (c) await tap(...c);
  return !!c;
};
const untilText = async (text, ms = 60000) => {
  for (let i = 0; i < ms / 300; i++) {
    if (await byText(text)) return true;
    await wait(300);
  }
  return false;
};
/** チュートリアルの案内：いまの手順の番号と、指のマークの位置 */
const guide = () => page.evaluate(() => {
  const card = document.querySelector('#guide .gd-card');
  const n = Number(/(\d+)\/18/.exec(card?.innerText ?? '')?.[1] ?? 0);
  const r = document.querySelector('#guide .gd-ring');
  const q = r && !r.hidden ? r.getBoundingClientRect() : null;
  return { n, ring: q && q.width > 0 ? [q.left + q.width / 2, q.top + q.height / 2] : null, next: !!card?.querySelector('button[data-gd="next"]') };
});
// ---- 台本 ----
const stage = (fn, arg) => page.evaluate(async ([f, a]) => (await import('/tools/reel/playStage.js'))[f](a), [fn, arg]);
const layout = (fn, arg) => page.evaluate(async ([f, a]) => (await import('/tools/reel/playLayout.js'))[f](a), [fn, arg]);
// 獲得アイテム（ログインボーナス）を閉じ、チュートリアルの案内は止める（案内なしのプレー画面を録る）
for (let i = 0; i < 80 && (await guide()).n !== 1; i++) {
  if (await page.evaluate(() => !!document.querySelector('.rw-box')?.offsetParent)) await page.touchscreen.tap(270, 860);
  await wait(500);
}
await page.evaluate(() => document.querySelector('#guide button[data-gd="stop"]')?.click());
await wait(2500);

// 1本目：地図 → 採取地 → 出港 → 漁の様子
mark('hall');
await wait(1500);
await tapSel('#nav-map');
mark('map');
await wait(2600);
await tap(333, 493); // 相模湾のピン
mark('dest');
await wait(2600);
await tapSel('button[data-act="depart"]');
mark('fishing');
await untilText('スキップ', 8000);
await wait(13000); // 漁の様子
mark('fishingEnd');
await tapText('スキップ');
await wait(700);
await tapText('閉じる');
await wait(600);
await tapSel('#game-sheet [data-act="close"]');
await wait(500);
await tapSel('#nav-map'); // 館内へ戻る
await wait(1500);
// 飼育員が魚を運び入れて、水槽へ（ここからは画面の文字やボタンを隠す）
await layout('cleanScreen');
mark('carry');
await stage('carryIn', { id: 'masaba', n: 4, seconds: 11 });
mark('swim');
await stage('hold', 5);
mark('swimEnd');

// 2本目：飼育員が手で石と海藻を入れる（演出 playLayout.js。操作画面は映さない）
mark('layout');
await layout('layoutShow', { step: 2.5, finale: 5 });
mark('end');

await cdp.send('Page.stopScreencast');
fs.writeFileSync(`${OUT}/times.json`, JSON.stringify(times));
fs.writeFileSync(`${OUT}/marks.json`, JSON.stringify(marks, null, 1));
await page.screenshot({ path: `${OUT}/last.jpg`, type: 'jpeg', quality: 80, scale: 'css' });
console.log(`コマ ${times.length}・${last.toFixed(1)}秒`);
await browser.close();
