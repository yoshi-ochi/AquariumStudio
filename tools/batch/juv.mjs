/**
 * 幼体モデル（src/breeding/juvenile/）の検査と一覧画像（開発用）。
 *   node tools/batch/juv.mjs madai chouchouuo …  … id を並べる（空なら全種）　--group=perch … data/perch.js の種だけ
 *   --check 画像を作らず、面の数・NaN・大きさだけ調べる　--adult 成魚も横に並べる　--cols=6 --w=300 --view=side,front,top,diag --out=ファイル
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ROOT, openVite, dropCache } from './ids.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const has = (k) => args.includes(`--${k}`);
const MAX = 2999; // 三角形の上限（3,000 未満）
const s = await openVite({ host: '127.0.0.1', port: 5400 + (process.pid % 400), strictPort: false });
let code = 0;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'juv-sheet-'));
let chrome;
try {
  const { JUVENILE } = await s.ssrLoadModule('/src/breeding/juvenile/data/index.js');
  let ids = args.filter((a) => !a.startsWith('--'));
  if (opt('group')) ids = Object.keys(Object.values(await s.ssrLoadModule(`/src/breeding/juvenile/data/${opt('group')}.js`))[0]);
  if (!ids.length) ids = Object.keys(JUVENILE);
  const ref = has('ref'); // 成魚だけを並べて見る
  const { buildJuvenile } = await s.ssrLoadModule('/src/breeding/juvenile/index.js');
  const { getCreature: live } = await s.ssrLoadModule('/src/expedition/creatureData.js');
  const { PLANNED } = await s.ssrLoadModule('/src/expedition/speciesRoster.js');
  const getCreature = (id) => live(id) ?? PLANNED.find((c) => c.id === id); // 公開前の種も見られるように
  const tris = [];
  for (const id of ref ? [] : ids) {
    const ng = [];
    try {
      const def = getCreature(id);
      if (!def) throw new Error('種のデータに無い');
      let n = 0;
      let nan = 0;
      const box = [9, 9, 9, -9, -9, -9];
      buildJuvenile(id, def).traverse(({ geometry: g }) => {
        if (!g) return;
        n += g.attributes.position.count / 3;
        const p = g.attributes.position.array;
        for (let i = 0; i < p.length; i++) { box[i % 3] = Math.min(box[i % 3], p[i]); box[3 + (i % 3)] = Math.max(box[3 + (i % 3)], p[i]); }
        for (const a of Object.values(g.attributes)) for (const v of a.array) if (!Number.isFinite(v)) nan++;
      });
      const size = [0, 1, 2].map((i) => box[i + 3] - box[i]);
      tris.push(n);
      if (n > MAX) ng.push(`面 ${n}`);
      if (nan) ng.push(`NaN ${nan}`);
      if (Math.max(...size) > 1.9 || Math.max(...size) < 0.6) ng.push('大きさ');
      if (!(JUVENILE[id].len > 0) || JUVENILE[id].len > def.len) ng.push(`幼体の全長 ${JUVENILE[id].len}（成体 ${def.len}）`);
      if (ng.length) console.log(`✗ ${id} ${def.name}：${ng.join('・')}　箱 ${size.map((v) => v.toFixed(2)).join('×')}`);
    } catch (e) { ng.push('x'); console.log(`✗ ${id}：${e.stack.split('\n').slice(0, 3).join(' ')}`); }
    if (ng.length) code = 1;
  }
  tris.sort((a, b) => a - b);
  console.log(`${ids.length} 種　三角形 最小 ${tris[0]}・中央 ${tris[tris.length >> 1]}・最大 ${tris.at(-1)}`);
  if (!has('check')) {
    const out = path.resolve(opt('out', path.join(ROOT, 'reference/juv', `${opt('group', ids.length === Object.keys(JUVENILE).length ? 'all' : 'pick')}.jpg`)));
    let done;
    const shot = new Promise((ok, ng) => (done = { ok, ng }));
    s.middlewares.use('/__sheet', (req, res) => {
      if (req.method === 'POST') {
        const buf = [];
        req.on('data', (d) => buf.push(d));
        req.on('end', () => { res.end('ok'); const b = Buffer.concat(buf).toString(); if (req.url.startsWith('/save')) done.ok(Buffer.from(b, 'base64')); else done.ng(new Error(b)); });
        return;
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(`<!doctype html><meta charset="utf-8"><script>window.JOB=${JSON.stringify({ ids, ref, adult: has('adult') || ref, cols: +opt('cols', 6), w: +opt('w', 300), views: opt('view', 'side,diag').split(','), bg: opt('bg', '#2f6d86') })}</script><script type="module" src="/tools/batch/juvPage.js"></script>`);
    });
    await s.listen();
    const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && fs.existsSync(p));
    const timer = setTimeout(() => done.ng(new Error('60秒たっても撮れなかった')), 60000);
    chrome = spawn(CHROME, ['--headless=new', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--enable-unsafe-swiftshader', `http://127.0.0.1:${s.httpServer.address().port}/__sheet/`], { stdio: 'ignore' });
    const jpg = await shot;
    clearTimeout(timer);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, jpg);
    console.log(out);
  }
} catch (e) {
  console.error(`失敗：${e.message}`);
  code = 1;
} finally {
  if (chrome) {
    const closed = new Promise((ok) => chrome.once('exit', ok));
    chrome.kill();
    await Promise.race([closed, new Promise((ok) => setTimeout(ok, 3000))]);
  }
  await s.close();
  dropCache();
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* 一時フォルダなので残ってもよい */ }
}
process.exit(code);
