/**
 * SNS予約の下書きを入れる（承認制の予約投稿。仕組みは docs/sns/auto-post.md）。
 *   npm run sns:add -- docs/sns/posts/reel-02.json          … 点検して、素材を sns-media に上げ、下書き（承認待ち）として入れる
 *   npm run sns:add -- docs/sns/posts/reel-02.json --check  … 点検だけ（何も送らない）
 *   npm run sns:add -- --list                               … 予約の一覧（予定・承認・投稿済み）
 *
 * ここで入れた下書きは、ユーザーが管理者ツールの「SNS予約」で1件ずつ承認するまで投稿されない（この道具では承認できない）。
 * 同じファイルを入れ直すと、まだ投稿していない予約を上書きする（承認済みだったものは承認が外れる）。"posted": true の投稿は飛ばす。
 * .env.local に VITE_SUPABASE_URL と SUPABASE_SERVICE_ROLE_KEY が必要。
 *
 * ファイルの形：{ "posts": [ { "platform": "instagram", "kind": "reel", "at": "2026-12-01T19:00+09:00",
 *   "media": ["docs/sns/reel-02/reel-02.mp4"], "cover": "docs/sns/reel-02/cover.jpg", "caption": "…", "options": {} } ] }
 */
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { checkPost, typeOf, mimeOf } from './check.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BUCKET = 'sns-media';
const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
const checkOnly = args.includes('--check');
const jst = (s) => new Date(s).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit' });

function client() {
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
  return createClient(url, key, { auth: { persistSession: false } });
}

const LABEL = { draft: '承認待ち', approved: '承認済み', processing: '投稿中', posted: '投稿済み', failed: '失敗', canceled: '取り消し' };

if (args.includes('--list')) {
  const res = await client().from('sns_posts').select('scheduled_at,platform,kind,status,caption,error,permalink').order('scheduled_at');
  if (res.error) throw new Error(res.error.message);
  for (const r of res.data) {
    console.log(`${jst(r.scheduled_at)}  ${r.platform.padEnd(9)} ${r.kind.padEnd(8)} ${LABEL[r.status]}  ${r.caption.split('\n')[0].slice(0, 40)}${r.error ? `  ⚠ ${r.error}` : ''}${r.permalink ? `  ${r.permalink}` : ''}`);
  }
  if (!res.data.length) console.log('予約はありません。');
  process.exit(0);
}

if (!file) {
  console.error('使い方：npm run sns:add -- docs/sns/posts/<名前>.json [--check]  ／  npm run sns:add -- --list');
  process.exit(1);
}
const name = path.basename(file, '.json');
const { posts = [] } = JSON.parse(fs.readFileSync(path.resolve(ROOT, file), 'utf8'));
let bad = 0;
posts.forEach((p, i) => {
  if (p.posted) return; // 投稿済みの記録（入れ直さない）
  const { errors, warns } = checkPost(p, ROOT);
  const head = `#${i + 1} ${p.platform}/${p.kind} ${p.at ? jst(p.at) : ''}`;
  for (const w of warns) console.log(`  注意 ${head}：${w}`);
  for (const e of errors) console.log(`  ✗ ${head}：${e}`);
  if (errors.length) bad++;
});
if (bad || !posts.length) {
  console.error(posts.length ? `${bad}件に問題があります。直してから入れ直してください。` : 'posts が空です。');
  process.exit(1);
}
if (checkOnly) {
  console.log(`点検 OK（${posts.length}件）。入れるときは --check を外す。`);
  process.exit(0);
}

const sb = client();
for (const [i, p] of posts.entries()) {
  if (p.posted) continue;
  const key = `${name}#${i + 1}`;
  const head = `#${i + 1} ${p.platform}/${p.kind} ${jst(p.at)}`;
  const old = (await sb.from('sns_posts').select('id,status,media,cover_path').eq('source_key', key).maybeSingle()).data;
  if (old && (old.status === 'processing' || old.status === 'posted')) {
    console.log(`  - ${head}：${LABEL[old.status]}なので変えません`);
    continue;
  }
  // 素材を上げる（予約ごとのフォルダ。投稿後に Function が消す）
  const dir = randomUUID();
  const up = async (rel) => {
    const local = path.resolve(ROOT, rel);
    const dest = `${dir}/${path.basename(local)}`;
    const res = await sb.storage.from(BUCKET).upload(dest, fs.readFileSync(local), { contentType: mimeOf(local), upsert: true });
    if (res.error) throw new Error(`素材を上げられませんでした（${rel}）：${res.error.message}`);
    return { path: dest, type: typeOf(local), bytes: fs.statSync(local).size };
  };
  const media = [];
  for (const rel of p.media ?? []) media.push(await up(rel));
  const cover_path = p.cover ? (await up(p.cover)).path : null;
  // 返信：reply_to（<ファイル名>#<番号>）を、投稿済みの予約の ID に置き換える
  const options = { ...(p.options ?? {}) };
  if (options.reply_to) {
    const to = (await sb.from('sns_posts').select('status,result_id,platform').eq('source_key', options.reply_to).maybeSingle()).data;
    if (!to?.result_id || to.status !== 'posted' || to.platform !== 'threads') throw new Error(`${head}：返信先（${options.reply_to}）がまだ投稿されていません`);
    options.reply_to_id = to.result_id;
  }
  const row = {
    source_key: key, platform: p.platform, kind: p.kind, caption: p.caption ?? '', media, cover_path,
    options, scheduled_at: new Date(p.at).toISOString(), note: p.note ?? name,
  };
  const res = old
    ? await sb.from('sns_posts').update({ ...row, status: 'draft', error: null }).eq('id', old.id)
    : await sb.from('sns_posts').insert(row);
  if (res.error) throw new Error(`${head}：${res.error.message}`);
  if (old) {
    const stale = [...(old.media ?? []).map((m) => m.path), ...(old.cover_path ? [old.cover_path] : [])];
    if (stale.length) await sb.storage.from(BUCKET).remove(stale);
  }
  console.log(`  ✓ ${head}：${old ? (old.status === 'approved' ? '上書き（承認は外れました）' : '上書き') : '下書きを入れました'}`);
}
console.log('承認は管理者ツールの「SNS予約」タブで、ユーザーが1件ずつ行います（承認したものだけが投稿されます）。');
