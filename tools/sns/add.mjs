/**
 * SNS予約の下書きを入れる（承認制の予約投稿。仕組みは docs/sns/auto-post.md）。
 *   npm run sns:add -- docs/sns/posts/reel-02.json          … 点検して、素材を sns-media に上げ、下書き（承認待ち）として入れる
 *   npm run sns:add -- docs/sns/posts/reel-02.json --check  … 点検だけ（何も送らない）
 *   npm run sns:add -- docs/sns/posts/overseas-01.json --days 3 … 今から3日以内の予定のうち、まだ入れていないものだけ入れる（素材の置き場が1GBまでのため）
 *   npm run sns:add -- --list                               … 予約の一覧（予定・承認・投稿済み）
 *
 * ここで入れた下書きは、ユーザーが管理者ツールの「SNS予約」で1件ずつ承認するまで投稿されない（この道具では承認できない）。
 * 同じファイルを入れ直すと、まだ投稿していない予約を上書きする（承認済みだったものは承認が外れる）。"posted": true の投稿は飛ばす。
 * .env.local に VITE_SUPABASE_URL と SUPABASE_SERVICE_ROLE_KEY が必要。
 *
 * ファイルの形：{ "posts": [ { "platform": "instagram", "kind": "reel", "at": "2026-12-01T19:00+09:00",
 *   "media": ["docs/sns/reel-02/reel-02.mp4"], "cover": "docs/sns/reel-02/cover.jpg", "caption": "…", "options": {} } ] }
 * "account"（ja / en / ko / zh-TW / zh-HK / zh-CN / es / th）で投稿先の Instagram を選ぶ。書かなければ日本語。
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
const daysAt = args.indexOf('--days');
const days = daysAt < 0 ? null : Number(args[daysAt + 1]);
if (days !== null && !(days > 0)) {
  console.error('--days には日数を付けてください（例 --days 3）');
  process.exit(1);
}
const file = args.find((a, i) => !a.startsWith('--') && (daysAt < 0 || i !== daysAt + 1));
// 素材の置き場の上限（MB）。Supabase の無料プランは全部で1GB。ほかの保存（共有の画像など）の分を空けておく
const STORAGE_MB = Number(process.env.SNS_STORAGE_MB ?? 900);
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
  const res = await client().from('sns_posts').select('scheduled_at,account,platform,kind,status,caption,error,permalink').order('scheduled_at');
  if (res.error) throw new Error(res.error.message);
  for (const r of res.data) {
    console.log(`${jst(r.scheduled_at)}  ${r.account.padEnd(5)} ${r.platform.padEnd(9)} ${r.kind.padEnd(8)} ${LABEL[r.status]}  ${r.caption.split('\n')[0].slice(0, 40)}${r.error ? `  ⚠ ${r.error}` : ''}${r.permalink ? `  ${r.permalink}` : ''}`);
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
/** 投稿済みの記録（入れ直さない）と、--days の範囲の外は飛ばす */
const skip = (p) => p.posted || (days !== null && !(new Date(p.at) > new Date() && new Date(p.at) <= new Date(Date.now() + days * 86400e3)));
const headOf = (p, i) => `#${i + 1} ${p.account ?? 'ja'} ${p.platform}/${p.kind} ${p.at ? jst(p.at) : ''}`;
posts.forEach((p, i) => {
  if (skip(p)) return;
  const { errors, warns } = checkPost(p, ROOT);
  const head = headOf(p, i);
  for (const w of warns) console.log(`  注意 ${head}：${w}`);
  for (const e of errors) console.log(`  ✗ ${head}：${e}`);
  if (errors.length) bad++;
});
if (bad || !posts.length) {
  console.error(posts.length ? `${bad}件に問題があります。直してから入れ直してください。` : 'posts が空です。');
  process.exit(1);
}
if (checkOnly) {
  console.log(`点検 OK（${posts.filter((p) => !skip(p)).length}件）。入れるときは --check を外す。`);
  process.exit(0);
}

const sb = client();
const bytesOf = (row) => (row.media ?? []).reduce((n, m) => n + (m.bytes ?? 0), 0);
const live = await sb.from('sns_posts').select('media').neq('status', 'posted');
if (live.error) throw new Error(live.error.message);
let used = live.data.reduce((n, r) => n + bytesOf(r), 0);
for (const [i, p] of posts.entries()) {
  if (skip(p)) continue;
  const key = `${name}#${i + 1}`;
  const head = headOf(p, i);
  const found = await sb.from('sns_posts').select('id,status,media,cover_path').eq('source_key', key).maybeSingle();
  if (found.error) throw new Error(`${head}：${found.error.message}`);
  const old = found.data;
  if (old && days !== null) {
    console.log(`  - ${head}：入っているので変えません（${LABEL[old.status]}）`);
    continue;
  }
  if (old && (old.status === 'processing' || old.status === 'posted')) {
    console.log(`  - ${head}：${LABEL[old.status]}なので変えません`);
    continue;
  }
  // 素材を上げる（予約ごとのフォルダ。投稿後に Function が消す）。置き場があふれる前に止める
  const size = [...(p.media ?? []), ...(p.cover ? [p.cover] : [])].reduce((n, rel) => n + fs.statSync(path.resolve(ROOT, rel)).size, 0);
  if (used + size > STORAGE_MB * 1048576) {
    console.error(`  ✗ ${head}：素材の置き場がいっぱいです（いま ${Math.round(used / 1048576)}MB、上限 ${STORAGE_MB}MB）。ここから先は入れていません。投稿が進んで空いてから、--days を付けて入れ直してください。`);
    process.exit(1);
  }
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
    source_key: key, account: p.account ?? 'ja', platform: p.platform, kind: p.kind, caption: p.caption ?? '', media, cover_path,
    options, scheduled_at: new Date(p.at).toISOString(), note: p.note ?? name,
  };
  const res = old
    ? await sb.from('sns_posts').update({ ...row, status: 'draft', error: null }).eq('id', old.id)
    : await sb.from('sns_posts').insert(row);
  if (res.error) throw new Error(`${head}：${res.error.message}`);
  if (old) {
    const stale = [...(old.media ?? []).map((m) => m.path), ...(old.cover_path ? [old.cover_path] : [])];
    if (stale.length) await sb.storage.from(BUCKET).remove(stale);
    used -= bytesOf(old);
  }
  used += size;
  console.log(`  ✓ ${head}：${old ? (old.status === 'approved' ? '上書き（承認は外れました）' : '上書き') : '下書きを入れました'}`);
}
console.log('承認は管理者ツールの「SNS予約」タブで、ユーザーが行います（承認したものだけが投稿されます）。');
