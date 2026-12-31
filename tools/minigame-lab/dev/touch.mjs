/** 指の動きを本物の入力として送り、開く→はじめる→遊ぶ→閉じるが通るかを見る：node dev/touch.mjs [--root=フォルダ] [--small] [id …] */
import path from 'node:path';
import { serve } from './server.mjs';
import { launch, sleep } from './cdp.mjs';
import { GAMES } from '../catalog.js';
const args = process.argv.slice(2), ids = args.filter((a) => !a.startsWith('--')), root = args.find((a) => a.startsWith('--root='))?.slice(7), small = args.includes('--small');
const srv = await serve(0, '127.0.0.1', root ? path.resolve(root) : undefined), b = await launch();
let bad = 0;
try {
  const W = small ? 360 : 390, H = small ? 600 : 780, p = await b.page({ width: W, height: H });
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.until('globalThis.__lab', 40000);
  const wide = await p.evaluate('document.documentElement.scrollWidth-innerWidth'); if (wide > 0) { console.log('横にはみ出す', wide); bad++; }
  const click = async (sel) => { const r = await p.evaluate(`(()=>{const r=document.querySelector('${sel}').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`); await p.mouse('mousePressed', ...r); await p.mouse('mouseReleased', ...r); };
  for (const g of GAMES.filter((x) => !x.wip && (!ids.length || ids.includes(x.id)))) {
    p.errors.length = 0;
    await p.evaluate(`location.hash='${g.id}'`); await p.until(`__lab.mode==='title'`); await sleep(60);
    const over = await p.evaluate(`(()=>{const e=document.querySelector('#title'),r=e.getBoundingClientRect(),b=document.querySelector('#t-start').getBoundingClientRect();return b.bottom>innerHeight||r.top<0||e.scrollHeight>e.clientHeight+1})()`);
    await click('#t-start'); await p.until(`__lab.mode==='run'`, 3000).catch(() => {});
    for (let i = 0; i < 5; i++) { const x = 60 + (i * 83) % 270, y = H * (0.35 + 0.13 * (i % 5)); await p.mouse('mousePressed', x, y); for (let k = 1; k <= 5; k++) { await p.mouse('mouseMoved', x + k * 12 * (i % 2 ? 1 : -1), y - k * 8); await sleep(12); } await p.mouse('mouseReleased', x, y); await sleep(50); }
    const r = await p.evaluate(`({mode:__lab.mode,t:+__lab.stage.t.toFixed(1),touched:__lab.stage.touched,score:__lab.stage.score,ptr:!!__lab.stage.ptr,over:__lab.stage.over})`);
    const err = p.errors.filter((e) => !/favicon/.test(e)), ok = r.touched && r.t > 0.2 && (!r.ptr || r.over) && !err.length && !over;
    if (!ok) bad++;
    console.log(ok ? 'ok ' : 'NG ', g.id, JSON.stringify(r), over ? '説明がはみ出す' : '', err.join(' | '));
    await click('#p-close'); await p.until(`__lab.mode==='off'`, 3000);
  }
} catch (e) { console.error(e.message); bad++; } finally { await b.close(); srv.close(); }
process.exit(bad ? 1 : 0);
