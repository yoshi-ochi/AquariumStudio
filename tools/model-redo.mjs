/**
 * 管理者ツールの「モデル一覧」で再生成待ちにした種を、この PC で読む（開発用）。
 *   npm run model:redo                     … 再生成待ちの一覧（和名・id・分類・使う Skill・メモ・いまのファイル）
 *   npm run model:redo -- --done <id> ...  … 作り直した種を再生成待ちから外す（id は複数可）
 * 管理者だけが読める表なので、.env.local に SUPABASE_SERVICE_ROLE_KEY が必要（species:pull と同じ）。
 * 表がなければ supabase/model_redo.sql を SQL Editor で実行する。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = Object.fromEntries(
  ['.env', '.env.local']
    .map((f) => path.join(ROOT, f))
    .filter((f) => fs.existsSync(f))
    .flatMap((f) => fs.readFileSync(f, 'utf8').split(/\r?\n/))
    .map((l) => l.match(/^\s*([\w]+)\s*=\s*(.*?)\s*$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2].replace(/^['"]|['"]$/g, '')]),
);
const url = process.env.VITE_SUPABASE_URL ?? env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('.env.local に VITE_SUPABASE_URL と SUPABASE_SERVICE_ROLE_KEY を設定してください。');
  process.exit(1);
}
const sb = createClient(url, key, { auth: { persistSession: false } });

const args = process.argv.slice(2);
const di = args.indexOf('--done');
if (di >= 0) {
  const ids = args.slice(di + 1).filter((a) => !a.startsWith('--'));
  if (!ids.length) {
    console.error('--done のあとに種の id を書いてください。');
    process.exit(1);
  }
  const r = await sb.from('model_redo').delete().in('id', ids).select('id');
  if (r.error) (console.error(`外せませんでした：${r.error.message}`), process.exit(1));
  console.log(`再生成待ちから外しました：${r.data.map((x) => x.id).join('・') || '（該当なし）'}`);
  process.exit(0);
}

const res = await sb.from('model_redo').select('*').order('requested_at');
if (res.error) (console.error(`読み込めませんでした：${res.error.message}（表が無ければ supabase/model_redo.sql を実行）`), process.exit(1));
if (!res.data.length) (console.log('再生成待ちはありません。'), process.exit(0));

const { getCreature } = await import('../src/expedition/creatureData.js');
const { categoryOf, categoryName } = await import('../src/expedition/speciesCategories.js');
const SKILL = { fish: 'fish-model', slug: 'slug-model' };
const grep = (id) => {
  const hits = [];
  const walk = (d) => {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) walk(p);
      else if (/creature(Soft|Anatomy)[A-Za-z0-9]*\.js$/.test(f.name) && fs.readFileSync(p, 'utf8').includes(`'${id}'`)) hits.push(path.relative(ROOT, p).replaceAll('\\', '/'));
    }
  };
  walk(path.join(ROOT, 'src', 'expedition'));
  return hits;
};
console.log(`再生成待ち ${res.data.length}種（作り直したら npm run model:redo -- --done <id>）`);
for (const r of res.data) {
  const c = getCreature(r.id);
  const cat = c ? categoryOf(c) : null;
  console.log(`■ ${r.name}（${r.id}）${c ? `${categoryName(cat)}・体形 ${c.form ?? '-'}${c.kind ? `・kind ${c.kind}` : ''}・Skill ${SKILL[cat] ?? 'creature-model'}` : '・ゲームに見つかりません'}`);
  if (r.memo) console.log(`  メモ：${r.memo}`);
  const files = grep(r.id);
  if (files.length) console.log(`  いまのファイル：${files.join(' / ')}`);
}
