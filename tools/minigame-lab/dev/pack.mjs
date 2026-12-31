/** 公開用のひとまとめを作る：node dev/pack.mjs <出力先>。使っている画像だけを写す。出力の最後に、公開に渡すファイルの一覧を files.json に書く */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAMES } from '../catalog.js';
const LAB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), THUMBS = path.resolve(LAB, '../../public/thumbs'), out = path.resolve(process.argv[2]);
fs.mkdirSync(out, { recursive: true });
const ids = new Set(['jinbei', 'kakure', 'nanyouhagi', 'aoumigame']);
for (const g of GAMES.filter((x) => !x.wip)) for (const id of (await g.load()).default.sprites) ids.add(id);
const files = [], put = (from, as) => { const to = path.join(out, as); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); files.push({ as, path: to.replaceAll('\\', '/') }); };
for (const f of ['index.html', 'lab.css', 'lab.js', 'catalog.js']) put(path.join(LAB, f), f);
for (const d of ['kit', 'data', 'app', 'solo', 'shots']) if (fs.existsSync(path.join(LAB, d))) for (const f of fs.readdirSync(path.join(LAB, d))) put(path.join(LAB, d, f), `${d}/${f}`);
const packed = {}; for (const id of ids) packed[id] = fs.readFileSync(path.join(THUMBS, `c_${id}.webp`)).toString('base64');
fs.writeFileSync(path.join(out, 'thumbs.json'), JSON.stringify(packed)); files.push({ as: 'thumbs.json', path: path.join(out, 'thumbs.json').replaceAll('\\', '/') });
fs.writeFileSync(path.join(out, 'data/pack.js'), "export const PACK = fetch(new URL('../thumbs.json', import.meta.url)).then((r) => r.json());\n");
fs.writeFileSync(path.join(out, '..', 'files.json'), JSON.stringify(files));
console.log(files.length, 'ファイル', Math.round(files.reduce((a, f) => a + fs.statSync(f.path).size, 0) / 1024), 'KB');
