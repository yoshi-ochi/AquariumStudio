/**
 * 実画面で撮る：node dev/shot.mjs <出力先フォルダ> <id>[:秒[:腕]] …   例 a01:12:0.7
 * 秒を 0 にすると説明の画面、end を付けると結果の画面。--card で一覧用の shots/<id>.jpg に書き出す
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './server.mjs';
import { launch, sleep } from './cdp.mjs';
const args = process.argv.slice(2), card = args.includes('--card'), small = args.includes('--small');
const [out, ...jobs] = args.filter((a) => !a.startsWith('--'));
const LAB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srv = await serve(0, '127.0.0.1'), b = await launch();
const base = `http://127.0.0.1:${srv.address().port}/`;
let code = 0;
try {
const p = await b.page({ width: small ? 375 : 390, height: small ? 600 : 780, scale: 1 });
await p.goto(base); await p.until('globalThis.__lab', 40000);
const tiles = [];
for (const j of jobs) {
  const [id, sec = '10', skill = '0.7'] = j.split(':');
  p.errors.length = 0;
  await p.evaluate(`location.hash=''`); await p.until(`__lab.mode==='off'`);
  await p.evaluate(`location.hash='${id}'`); await p.until(`__lab.mode==='title'`);
  let r = {};
  if (sec !== '0') { await p.evaluate(`__lab.start(${id.charCodeAt(2) * 131 + 7})`); r = await p.evaluate(`__lab.auto(${parseFloat(sec) || 300},${skill})`); if (sec === 'end') await p.evaluate('__lab.end()'); }
  await sleep(250);
  const f = path.join(out, `${id}-${sec}.png`);
  await p.shot(f); tiles.push(f);
  if (card) { const url = await p.evaluate(`(()=>{const s=document.querySelector('#cv'),k=document.createElement('canvas');k.width=348;k.height=520;const w=s.width,h=Math.min(s.height,w*520/348);k.getContext('2d').drawImage(s,0,(s.height-h)*0.45,w,h,0,0,348,520);return k.toDataURL('image/jpeg',0.82)})()`); fs.mkdirSync(path.join(LAB, 'shots'), { recursive: true }); fs.writeFileSync(path.join(LAB, `shots/${id}.jpg`), Buffer.from(url.split(',')[1], 'base64')); }
  console.log(`${Math.round(performance.now())}ms`, j, JSON.stringify(r), p.errors.filter((e) => !/favicon|shots\//.test(e)).join(' | '));
}
// 並べて1枚にする（見比べる用）
const q = await b.page({ width: 330 * Math.min(4, tiles.length), height: Math.round(330 * (small ? 1.6 : 2)) * Math.ceil(tiles.length / 4), mobile: false });
await q.goto(`${base}dev/blank.html`); await q.until('document.body');
await q.evaluate(`document.body.style='margin:0;display:flex;flex-wrap:wrap';document.body.innerHTML=${JSON.stringify(tiles.map((f) => `<img style="width:330px" src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}">`).join(''))}`);
await sleep(400); await q.shot(path.join(out, 'sheet.png'));
} catch (e) { console.error(e.message); code = 1; } finally { await b.close(); srv.close(); }
process.exit(code);
