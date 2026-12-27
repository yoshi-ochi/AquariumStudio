/** data/sprites.js（画像の余白を除いた範囲）と data/species.js（種の一覧）を作る：node dev/make-data.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './server.mjs';
import { launch } from './cdp.mjs';
import { CREATURES } from '../../../src/expedition/creatureData.js';
import { groupInfo } from '../../../src/expedition/speciesGroups.js';

const LAB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const thumbs = path.resolve(LAB, '../../public/thumbs');
const ids = fs.readdirSync(thumbs).filter((f) => /^c_.*\.webp$/.test(f)).map((f) => f.slice(2, -5));
const srv = await serve(0, '127.0.0.1');
const b = await launch();
const p = await b.page();
await p.goto(`http://127.0.0.1:${srv.address().port}/dev/blank.html`);
await p.until('document.body');
const box = {};
for (let i = 0; i < ids.length; i += 100) Object.assign(box, await p.evaluate(`(async()=>{const list=${JSON.stringify(ids.slice(i, i + 100))},ms=await Promise.all(list.map(async id=>{const m=new Image();m.src='/thumbs/c_'+id+'.webp';await m.decode();return m}));const out={},c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});
for(const [n,id] of list.entries()){const m=ms[n];const w=c.width=m.width,h=c.height=m.height;x.drawImage(m,0,0);const d=x.getImageData(0,0,w,h).data;let a=w,b=h,e=0,f=0;
for(let y=0;y<h;y++)for(let q=0;q<w;q++)if(d[(y*w+q)*4+3]>24){if(q<a)a=q;if(q>e)e=q;if(y<b)b=y;if(y>f)f=y}out[id]=[a,b,e-a+1,f-b+1]}return out})()`));
await b.close();
srv.close();
fs.writeFileSync(path.join(LAB, 'data/sprites.js'), `// 自動生成（dev/make-data.mjs）。画像の余白を除いた範囲 [x, y, w, h]\nexport const SPRITES = {\n${Object.entries(box).map(([k, v]) => `${/^[a-z_]\w*$/i.test(k) ? k : `'${k}'`}:[${v}]`).join(',\n')}\n};\n`);
const rows = CREATURES.filter((c) => !c.retired && box[c.id]).map((c) => `${JSON.stringify([c.id, c.name, c.len, c.rarity, groupInfo(c).key])}`);
fs.writeFileSync(path.join(LAB, 'data/species.js'), `// 自動生成（dev/make-data.mjs）。[id, 和名, 全長m, レア度, 分類]\nexport const SPECIES = [\n${rows.join(',\n')}\n].map(([id, name, len, rarity, group]) => ({ id, name, len, rarity, group }));\nexport const nameOf = Object.fromEntries(SPECIES.map((s) => [s.id, s.name]));\n`);
console.log(ids.length, rows.length, p.errors.filter((e) => !e.includes('favicon')).join('\n'));
