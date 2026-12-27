// 承認済みの SNS 予約を投稿する（supabase/sns.sql の sns_posts）。毎分の sns_tick が、時刻が来た予約があるときだけ呼ぶ。
// mode: comments は、投稿に付いたコメントの取り込み（comments.ts。読むだけ）。
// 公開：npx supabase functions deploy sns-publish --no-verify-jwt（手順は docs/sns/auto-post.md）。
// 呼べるのは：定期実行（x-sns-secret が Secrets の SNS_CRON_SECRET と同じ）か、管理者ツールにログインした管理者。
//
// 守り：投稿するのは status = approved で approved_by がある行だけ。承認は DB のトリガーが管理者本人の操作に限っている。
// 1行ずつ approved → processing → posted と進め、途中で落ちても次の回に続きから（公開済みのコンテナは二重に公開しない）。
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import * as meta from './meta.ts';
import { syncComments } from './comments.ts';
import { getToken, refreshAll, type Token } from './tokens.ts';

const BUCKET = 'sns-media';
const URL_TTL = 6 * 3600; // Meta が素材を取りに来る期限つき URL の有効秒数
const MAX_ATTEMPTS = 40; // 処理待ちの確認回数の上限（約40分）
// 仕組み側の24時間の上限（Meta の上限：Instagram 100件・Threads 250件より十分に低く）
const CAP = {
  instagram: Number(Deno.env.get('SNS_DAILY_CAP_INSTAGRAM') ?? 5),
  threads: Number(Deno.env.get('SNS_DAILY_CAP_THREADS') ?? 10),
};
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const later = (sec: number) => new Date(Date.now() + sec * 1000).toISOString();
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 500);

type Row = {
  id: string; account: string; platform: meta.Platform; kind: string; caption: string; media: meta.Media[]; cover_path: string | null;
  options: Record<string, unknown>; status: string; approved_by: string | null; approved_at: string | null;
  progress: { container?: string; children?: string[] }; attempts: number;
};

async function allowed(sb: SupabaseClient, req: Request) {
  const secret = Deno.env.get('SNS_CRON_SECRET');
  if (secret && req.headers.get('x-sns-secret') === secret) return true;
  const jwt = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!jwt) return false;
  const { data } = await sb.auth.getUser(jwt);
  if (!data.user) return false;
  // 管理者かどうかは、ログインした本人の鍵で is_admin() を呼んで確かめる（admins 表は service_role に権限が無いことがあるため）
  const asUser = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  });
  const { data: admin } = await asUser.rpc('is_admin');
  return admin === true;
}

/** 鍵の入れ物の名前（SNS とアカウントの組） */
const slot = (p: meta.Platform, account: string) => `${p}:${account}`;
type Tokens = Map<string, Token | string>; // 使えないときは理由の文

const postedIn24h = async (sb: SupabaseClient, p: meta.Platform, account: string) =>
  (await sb.from('sns_posts').select('id', { count: 'exact', head: true }).eq('platform', p).eq('account', account).eq('status', 'posted').gte('posted_at', later(-86400))).count ?? 0;

async function fail(sb: SupabaseClient, row: Row, error: string) {
  await sb.from('sns_posts').update({ status: 'failed', error, next_check_at: null }).eq('id', row.id);
}

/** 承認済みで時刻が来た予約：上限を確かめ、processing に移してからコンテナを作る */
async function start(sb: SupabaseClient, row: Row, tokens: Tokens) {
  if (row.status !== 'approved' || !row.approved_by || !row.approved_at) return 'skip: 未承認';
  const t = tokens.get(slot(row.platform, row.account));
  if (!t || typeof t === 'string') return fail(sb, row, t || `${row.platform} の鍵がありません（Secrets を確認）`).then(() => 'fail: 鍵なし');

  // 上限：仕組み側の上限と Meta 側の残り。超えていたら1時間後にまた見る（承認はそのまま）
  let wait = (await postedIn24h(sb, row.platform, row.account)) >= CAP[row.platform] ? `24時間の上限（${CAP[row.platform]}件）待ち` : '';
  if (!wait) {
    try {
      const q = await meta.quota(row.platform, t.access_token, t.account_id);
      if (q.used >= q.total) wait = `Meta の24時間の上限（${q.total}件）待ち`;
    } catch {
      // 上限の確認に失敗しても投稿は止めない（Meta 側でも弾かれる）
    }
  }
  if (wait) {
    await sb.from('sns_posts').update({ next_check_at: later(3600), error: wait }).eq('id', row.id).eq('status', 'approved');
    return `wait: ${wait}`;
  }

  // 取り合い防止：approved のままの行だけを processing にできたら続ける
  const claim = await sb.from('sns_posts').update({ status: 'processing', next_check_at: later(120), attempts: 0, error: null })
    .eq('id', row.id).eq('status', 'approved').select('id');
  if (claim.error || !claim.data?.length) return `skip: ${claim.error?.message ?? '他の回が処理中'}`;

  try {
    const paths = [...row.media.map((m) => m.path), ...(row.cover_path ? [row.cover_path] : [])];
    const signed = paths.length ? await sb.storage.from(BUCKET).createSignedUrls(paths, URL_TTL) : { data: [], error: null };
    if (signed.error) throw new Error(`素材の URL を作れませんでした：${signed.error.message}`);
    const urlOf = (p: string) => {
      const u = signed.data?.find((s) => s.path === p)?.signedUrl;
      if (!u) throw new Error(`素材が見つかりません：${p}`);
      return u;
    };
    const post: meta.Post = {
      platform: row.platform, kind: row.kind, caption: row.caption, options: row.options ?? {},
      media: row.media.map((m) => ({ ...m, url: urlOf(m.path) })),
      cover_url: row.cover_path ? urlOf(row.cover_path) : undefined,
    };
    const progress = await meta.createContainers(post, t.access_token, t.account_id);
    // Threads は公開まで約30秒待つのが推奨。Instagram の動画も処理に時間がかかる
    await sb.from('sns_posts').update({ progress, next_check_at: later(30) }).eq('id', row.id);
    return 'started';
  } catch (e) {
    await fail(sb, row, msg(e));
    return `fail: ${msg(e)}`;
  }
}

/** 処理中の予約：コンテナの処理が終わっていれば公開し、投稿済みにして素材を消す */
async function step(sb: SupabaseClient, row: Row, tokens: Tokens) {
  const now = new Date().toISOString();
  const lease = await sb.from('sns_posts').update({ next_check_at: later(120), attempts: row.attempts + 1 })
    .eq('id', row.id).eq('status', 'processing').or(`next_check_at.is.null,next_check_at.lte.${now}`).select('id');
  if (lease.error || !lease.data?.length) return 'skip';
  const t = tokens.get(slot(row.platform, row.account));
  if (!t || typeof t === 'string') return fail(sb, row, t || '鍵がありません').then(() => 'fail');
  if (row.attempts + 1 > MAX_ATTEMPTS) return fail(sb, row, 'Meta 側の処理が終わりませんでした（時間切れ）').then(() => 'fail');

  const p = { ...row.progress };
  try {
    if (!p.container && p.children?.length) {
      const st = await Promise.all(p.children.map((c) => meta.status(row.platform, t.access_token, c)));
      const bad = st.find((s) => s.status === 'ERROR' || s.status === 'EXPIRED');
      if (bad) return fail(sb, row, `素材の処理に失敗：${bad.status} ${bad.message ?? ''}`).then(() => 'fail');
      if (!st.every((s) => s.status === 'FINISHED')) {
        await sb.from('sns_posts').update({ next_check_at: later(60) }).eq('id', row.id);
        return 'waiting children';
      }
      const post = { platform: row.platform, kind: row.kind, caption: row.caption, media: row.media, options: row.options ?? {} };
      p.container = await meta.createParent(post, t.access_token, t.account_id, p.children);
      await sb.from('sns_posts').update({ progress: p, next_check_at: later(30) }).eq('id', row.id);
      return 'parent created';
    }
    if (!p.container) return fail(sb, row, 'コンテナがありません').then(() => 'fail');

    const st = await meta.status(row.platform, t.access_token, p.container);
    if (st.status === 'IN_PROGRESS') {
      await sb.from('sns_posts').update({ next_check_at: later(60) }).eq('id', row.id);
      return 'in progress';
    }
    if (st.status === 'ERROR' || st.status === 'EXPIRED') return fail(sb, row, `${st.status} ${st.message ?? ''}`).then(() => 'fail');

    // FINISHED なら公開する。PUBLISHED は前の回で公開済み（記録だけ残す。二重に公開しない）
    const id = st.status === 'PUBLISHED' ? null : await meta.publish(row.platform, t.access_token, t.account_id, p.container);
    const link = id ? await meta.permalink(row.platform, t.access_token, id) : null;
    await sb.from('sns_posts').update({ status: 'posted', result_id: id, permalink: link, posted_at: new Date().toISOString(), next_check_at: null, error: null }).eq('id', row.id);
    const paths = [...row.media.map((m) => m.path), ...(row.cover_path ? [row.cover_path] : [])];
    if (paths.length) await sb.storage.from(BUCKET).remove(paths);
    return 'posted';
  } catch (e) {
    // 通信の失敗などは2分後にやり直す（公開が通っていれば次の回に PUBLISHED として記録される）
    await sb.from('sns_posts').update({ next_check_at: later(120), error: msg(e) }).eq('id', row.id);
    return `retry: ${msg(e)}`;
  }
}

async function runPublish(sb: SupabaseClient) {
  const now = new Date().toISOString();
  const tokens: Tokens = new Map();
  const tokenOf = async ({ platform: p, account }: Row) => {
    const k = slot(p, account);
    if (!tokens.has(k)) tokens.set(k, await getToken(sb, p, account).then((t) => t ?? '', msg));
  };
  const out: string[] = [];
  const due = await sb.from('sns_posts').select('*').eq('status', 'approved').lte('scheduled_at', now)
    .or(`next_check_at.is.null,next_check_at.lte.${now}`).order('scheduled_at').limit(3);
  for (const row of (due.data ?? []) as Row[]) {
    await tokenOf(row);
    out.push(`${row.id} ${await start(sb, row, tokens)}`);
  }
  const proc = await sb.from('sns_posts').select('*').eq('status', 'processing')
    .or(`next_check_at.is.null,next_check_at.lte.${now}`).order('scheduled_at').limit(5);
  for (const row of (proc.data ?? []) as Row[]) {
    await tokenOf(row);
    out.push(`${row.id} ${await step(sb, row, tokens)}`);
  }
  return out;
}

async function statusOf(sb: SupabaseClient, p: meta.Platform, account: string) {
  try {
    const t = await getToken(sb, p, account);
    if (!t) return { connected: false };
    const q = await meta.quota(p, t.access_token, t.account_id).catch((e) => ({ error: msg(e) }));
    return { connected: true, username: t.username, expires_at: t.expires_at, quota: q, cap: CAP[p], posted24h: await postedIn24h(sb, p, account) };
  } catch (e) {
    return { connected: false, error: msg(e) };
  }
}

/** 管理者ツールの「鍵の状態」：鍵そのものは返さない。accounts は日本語以外で、ユーザー名が入っているもの（Instagram） */
async function runStatus(sb: SupabaseClient) {
  const { data } = await sb.from('sns_accounts').select('key').neq('key', 'ja').not('username', 'is', null).order('sort');
  const keys = (data ?? []).map((a) => a.key as string);
  const [instagram, threads, ...rest] = await Promise.all([
    statusOf(sb, 'instagram', 'ja'), statusOf(sb, 'threads', 'ja'), ...keys.map((k) => statusOf(sb, 'instagram', k)),
  ]);
  return { instagram, threads, accounts: Object.fromEntries(keys.map((k, i) => [k, rest[i]])) };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  if (!(await allowed(sb, req))) return json({ error: 'unauthorized' }, 401);
  const { mode } = await req.json().catch(() => ({ mode: 'publish' }));
  try {
    if (mode === 'refresh') return json({ ok: true, refresh: await refreshAll(sb) });
    if (mode === 'status') return json({ ok: true, status: await runStatus(sb) });
    if (mode === 'comments') return json({ ok: true, comments: await syncComments(sb, () => getToken(sb, 'instagram')) });
    return json({ ok: true, publish: await runPublish(sb) });
  } catch (e) {
    return json({ error: msg(e) }, 500);
  }
});
