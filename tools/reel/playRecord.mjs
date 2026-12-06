/**
 * 操作紹介の動画の素材を録る：はじめての水族館のチュートリアル（地図→出港→受け取り→展示→水槽内レイアウト）を
 * 実際のゲーム画面で自動操作し、画面をコマ（JPEG）と時刻で保存する。編集は playEdit.py。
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
/** 押す場所に丸を出してからタップする（見ている人に、どこを押したかが分かるように） */
async function tap(x, y, hold = 450) {
  await page.evaluate(([px, py]) => {
    const d = document.createElement('div');
    d.style.cssText = `position:fixed;left:${px - 26}px;top:${py - 26}px;width:52px;height:52px;border-radius:50%;background:rgba(255,216,74,.55);border:3px solid #fff;z-index:2147483647;pointer-events:none;transition:transform .5s,opacity .5s`;
    document.body.append(d);
    setTimeout(() => {
      d.style.transform = 'scale(1.6)';
      d.style.opacity = '0';
    }, 380);
    setTimeout(() => d.remove(), 950);
  }, [x, y]);
  await wait(hold);
  await page.touchscreen.tap(x, y);
}
const center = (sel) => page.evaluate((q) => {
  const e = [...document.querySelectorAll(q)].find((x) => x.offsetParent);
  if (!e) return null;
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
/** 案内が手順 n になるまで待ってから、指のマークの所（か「次へ」）を押す */
async function step(n, read = 1400) {
  for (let i = 0; i < 200; i++) {
    const g = await guide();
    if (g.n === n && (g.ring || g.next)) {
      mark(`t${n}`);
      await wait(read); // 説明を読む間
      if (g.next) await tapSel('#guide button[data-gd="next"]');
      else await tap(...(await guide()).ring);
      return;
    }
    await wait(300);
  }
  throw new Error(`手順 ${n} が出ない`);
}

// ---- 台本 ----
// 獲得アイテム（ログインボーナス）が出たら閉じて、チュートリアルの最初の案内を待つ
for (let i = 0; i < 80 && (await guide()).n !== 1; i++) {
  if (await page.evaluate(() => !!document.querySelector('.rw-box')?.offsetParent)) await page.touchscreen.tap(270, 860);
  await wait(500);
}
await wait(1200);

// 1本目：調査（採取）と受け取り
await step(1, 600);
await step(2); // 地図を開く
await step(3, 1800); // 採取地のピン
await step(4, 2200); // 出港
mark('fishing1');
await untilText('スキップ', 8000);
await wait(9000); // 漁の様子を見せる
await tapText('スキップ');
await wait(800);
await tapText('閉じる');
mark('waiting');
for (let i = 0; i < 200 && !(await guide()).ring; i++) await wait(300); // 調査隊の帰りを待つ（約20秒）
mark('back');
await wait(1500);
await tap(...(await guide()).ring); // 受け取る
await untilText('そのまま受け取る', 8000);
mark('claim');
await wait(1500);
await tapText('そのまま受け取る');
mark('fishing2');
await untilText('スキップ', 8000);
await wait(4000);
await tapText('スキップ');
await untilText('閉じる', 8000);
mark('result');
await wait(1800);
await tapText('閉じる');
await wait(1200);
mark('reward');
await wait(2600); // 獲得アイテム一覧
await tap(270, 860, 200);
await wait(900);
if (await page.evaluate(() => !!document.querySelector('.rw-box')?.offsetParent)) await page.touchscreen.tap(270, 860);
for (const n of [6, 7, 8, 9, 10, 11, 12]) await step(n); // 館内へ戻る → アイテム → 生物 → 展示 → 閉じる
await step(13, 1800); // 水槽をタップ
mark('tankview');
await wait(1500);

// 2本目：水槽の中のレイアウト
await step(14, 2200);
await step(15, 1800); // 水槽内レイアウトを編集
for (let i = 0; i < 100 && (await guide()).n !== 16; i++) await wait(300);
mark('interior');
await wait(2500);
// カタログから選んで、水槽の中（砂の上）をタップして置く。置いた物は選択されて詳細がカタログに重なるので、何もない所をタップして外す
const place = async (id, x, y) => {
  await tapSel(`button[data-id="${id}"]`);
  await wait(450);
  await tap(x, y);
  await wait(1000);
  await page.touchscreen.tap(30, 430);
  await wait(450);
};
const items = () => page.evaluate(() => [...document.querySelectorAll('button[data-id]')].filter((b) => b.offsetParent && b.getBoundingClientRect().top > 600).map((b) => b.dataset.id));
// 60cm水槽なので石は小さいもの（10cm）を寄せて置く
await place('rock10', 150, 550);
await place('rock10', 205, 575);
await place('rock10', 380, 545);
await place('rock10_dark', 430, 580);
mark('seaweed');
await tapText('海藻');
await wait(900);
const weeds = await items();
console.log('海藻:', weeds.join(','));
const spots = [[95, 520], [290, 520], [470, 525], [300, 590]];
for (let i = 0; i < spots.length; i++) await place(weeds[[0, 1, 0, 3][i]], ...spots[i]);
mark('placed');
await wait(2500);
await tapSel('#btn-done');
mark('done');
await wait(4000);
// 案内を終えて編集の画面を閉じ、出来た水槽を見せる
await tapSel('#guide button[data-gd="stop"]');
await wait(1200);
await tapSel('#game-sheet [data-act="close"]');
mark('view');
await wait(7000);
mark('end');

await cdp.send('Page.stopScreencast');
fs.writeFileSync(`${OUT}/times.json`, JSON.stringify(times));
fs.writeFileSync(`${OUT}/marks.json`, JSON.stringify(marks, null, 1));
await page.screenshot({ path: `${OUT}/last.jpg`, type: 'jpeg', quality: 80, scale: 'css' });
console.log(`コマ ${times.length}・${last.toFixed(1)}秒`);
await browser.close();
