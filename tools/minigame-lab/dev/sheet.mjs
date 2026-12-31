/** 画像の一覧：node dev/sheet.mjs out.png id1 id2 …（id は thumbs の拡張子なしの名前） */
import { serve } from './server.mjs';
import { launch, sleep } from './cdp.mjs';
const [out, ...ids] = process.argv.slice(2);
const srv = await serve(0, '127.0.0.1');
const b = await launch();
const cols = 8, w = 150, h = 118;
const p = await b.page({ width: cols * w, height: Math.ceil(ids.length / cols) * h, mobile: false });
await p.goto(`http://127.0.0.1:${srv.address().port}/dev/blank.html`);
await p.until('document.body');
await p.evaluate(`document.body.style='margin:0;background:#7fb4c8;display:flex;flex-wrap:wrap;font:12px sans-serif';document.body.innerHTML=${JSON.stringify(ids)}.map(i=>'<div style="width:${w}px;height:${h}px;text-align:center"><img src="/thumbs/'+i+'.webp" style="width:130px;height:96px;object-fit:contain;display:block;margin:auto">'+i.replace(/^c_/,'')+'</div>').join('')`);
await sleep(1200);
await p.shot(out);
console.log(p.errors.join('\n'));
await b.close();
srv.close();
