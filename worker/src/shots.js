/**
 * 今日のベストショット（docs/best-shot.md）の動画・画像の受け取りと配信。記録は Supabase（supabase/shots*.sql）、中身は R2（env.SHOTS）。
 *   POST   /shots            投稿。Authorization: Bearer <本人の鍵>、x-shot-meta: JSON { scope, kind, level, pose, agree, thumb }、
 *                            本文 = 小さい静止画（thumb バイト）＋ 動画か写真
 *   DELETE /shots/<id>       自分の投稿を消す（管理者はだれの投稿でも）
 *   DELETE /shots            自分の投稿を全部消す（アカウント削除の前）
 *   GET    /s/<id>.mp4|.jpg  動画・写真、/s/<id>_s.jpg 小さい静止画。Cloudflare のキャッシュに1日置く
 * 投稿してよいかは、本人の鍵で Supabase の関数を呼んで確かめる。管理用の鍵は持たない。
 */
const MAX = { video: 2_000_000, photo: 500_000, thumb: 60_000 }; // src/shot/shotPath.js と同じ
const TYPE = { mp4: 'video/mp4', jpg: 'image/jpeg' };
const UUID = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const MEDIA = new RegExp(`^/s/(${UUID}(?:_s\\.jpg|\\.mp4|\\.jpg))$`);
const ONE = new RegExp(`^/shots/(${UUID})$`);
const DAY = 86400;

const CORS = { 'access-control-allow-origin': '*' }; // 鍵は Cookie でなくヘッダーで受けるので、どこからでも呼べてよい
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const BUSY = '混み合っています。少し待ってからお試しください';

/** 利用者に見せてよい失敗 */
class Refused extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** 本人の鍵で Supabase の関数を呼ぶ */
async function rpc(env, auth, name, args) {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: auth, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const body = await res.json().catch(() => null);
  if (res.ok) return body;
  if (res.status === 401) throw new Refused(401, 'ログインが必要です');
  if (body?.code === 'P0001') throw new Refused(400, body.message); // 関数が断った理由（raise exception）
  console.error(name, res.status, body?.code, body?.message);
  throw new Error(name);
}

const isJpeg = (b) => b.length > 100 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff && b[b.length - 2] === 0xff && b[b.length - 1] === 0xd9;
const isMp4 = (b) => b.length > 100 && b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70; // ftyp

/** 送られてきた物を調べて { meta, thumb, main } に分ける。Supabase に聞く前に、形と大きさで断る */
async function readPost(req) {
  const bad = () => new Refused(400, '投稿の内容が正しくありません');
  let meta;
  try {
    meta = JSON.parse(req.headers.get('x-shot-meta') ?? '');
  } catch {
    throw bad();
  }
  const cut = meta?.thumb;
  const size = Number(req.headers.get('content-length'));
  if (!['video', 'photo'].includes(meta?.kind) || !Number.isInteger(cut) || cut <= 0 || cut > MAX.thumb) throw bad();
  if (!size) throw new Refused(411, '投稿の内容が正しくありません');
  if (size > cut + MAX[meta.kind]) throw new Refused(413, '動画が大きすぎます');
  const all = new Uint8Array(await req.arrayBuffer());
  const thumb = all.subarray(0, cut);
  const main = all.subarray(cut);
  if (main.length > MAX[meta.kind]) throw new Refused(413, '動画が大きすぎます');
  if (!isJpeg(thumb) || !(meta.kind === 'video' ? isMp4(main) : isJpeg(main))) throw bad();
  return { meta, thumb, main };
}

/** 断るときも、送られてきた本文を読み切る（途中で返事をすると接続が切れ、断った理由がアプリに届かない）。大きすぎる物は読まない */
async function drain(req) {
  if (req.body && !req.bodyUsed && Number(req.headers.get('content-length')) <= 3_000_000) await req.arrayBuffer().catch(() => {});
}

const keysOf = (id) => [`s/${id}.mp4`, `s/${id}.jpg`, `s/${id}_s.jpg`];

async function post(req, env, ctx, auth) {
  const { meta, thumb, main } = await readPost(req);
  const id = await rpc(env, auth, 'shot_begin', { p_scope: meta.scope, p_kind: meta.kind, p_level: meta.level, p_pose: meta.pose, p_agree: meta.agree === true });
  const ext = meta.kind === 'video' ? 'mp4' : 'jpg';
  try {
    await Promise.all([
      env.SHOTS.put(`s/${id}.${ext}`, main, { httpMetadata: { contentType: TYPE[ext] } }),
      env.SHOTS.put(`s/${id}_s.jpg`, thumb, { httpMetadata: { contentType: TYPE.jpg } }),
    ]);
    // 返事が届かなかっただけのことがあるので、1度だけ呼び直す（同じ番号なら何度呼んでもよい）
    await rpc(env, auth, 'shot_publish', { p_id: id }).catch((err) => {
      if (err instanceof Refused) throw err;
      return rpc(env, auth, 'shot_publish', { p_id: id });
    });
  } catch (err) {
    // 断られたとき（公開していないと分かるとき）だけ片付ける。はっきりしないときは残し、使われなければ夜の片付け（purge）で消える
    if (err instanceof Refused) ctx.waitUntil(env.SHOTS.delete(keysOf(id)));
    throw err;
  }
  return json(200, { id });
}

async function remove(env, ctx, auth, origin, id) {
  if (!id) {
    const ids = await rpc(env, auth, 'shot_delete_all', {});
    if (ids.length) await env.SHOTS.delete(ids.flatMap(keysOf));
    return json(200, { deleted: ids.length });
  }
  if (!(await rpc(env, auth, 'shot_delete', { p_id: id }))) {
    // 自分の投稿でなければ、管理者としての削除（管理者でなければ断られる）
    if (!(await rpc(env, auth, 'shot_admin_set', { p_id: id, p_action: 'delete' }))) throw new Refused(404, '投稿が見つかりません');
  }
  await env.SHOTS.delete(keysOf(id));
  // 近くのキャッシュだけでもすぐ消す（ほかの地域では最長1日残る）
  ctx.waitUntil(Promise.all(keysOf(id).map((k) => caches.default.delete(`${origin}/${k}`))));
  return json(200, { deleted: 1 });
}

/** 夜の片付け（wrangler.toml の crons）：R2 にある番号を Supabase に聞き、もう要らない動画と画像を消す。聞けなかったときは何も消さない */
export async function purge(env) {
  let cursor;
  let n = 0;
  do {
    const page = await env.SHOTS.list({ prefix: 's/', cursor, limit: 1000 });
    const keys = page.objects.map((o) => o.key);
    const idOf = (k) => k.slice(2, 38);
    if (keys.length) {
      const dead = new Set(await rpc(env, `Bearer ${env.SUPABASE_ANON_KEY}`, 'shot_dead', { p_ids: [...new Set(keys.map(idOf))] }));
      const old = keys.filter((k) => dead.has(idOf(k)));
      if (old.length) await env.SHOTS.delete(old);
      n += old.length;
    }
    cursor = page.truncated ? page.cursor : null;
  } while (cursor);
  console.log('purge', n);
  return n;
}

/** Range: bytes=… を [始まり, 終わり] に。指定なし・複数の範囲は null（全体を返す）、範囲の外は false */
export function parseRange(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec((header ?? '').trim());
  if (!m || (!m[1] && !m[2])) return null;
  const from = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const to = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return from < size && from <= to ? [from, to] : false;
}

/** 動画・画像を返す。iPhone は動画を一部分ずつ読むので、全体をキャッシュに置き、ここで切り出して 206 で返す */
async function media(req, env, ctx, origin, name) {
  const cache = caches.default;
  const key = `${origin}/s/${name}`;
  let full = await cache.match(key);
  if (!full) {
    const obj = await env.SHOTS.get(`s/${name}`);
    if (!obj) return new Response('not found', { status: 404, headers: { ...CORS, 'cache-control': 'public, max-age=60' } });
    full = new Response(await obj.arrayBuffer(), {
      headers: {
        ...CORS, 'content-type': TYPE[name.slice(-3)], 'content-length': String(obj.size), 'accept-ranges': 'bytes', etag: obj.httpEtag,
        'cache-control': `public, max-age=${DAY}`, 'x-content-type-options': 'nosniff',
      },
    });
    ctx.waitUntil(cache.put(key, full.clone()));
  }
  const head = req.method === 'HEAD';
  const header = req.headers.get('range');
  if (!header) return head ? new Response(null, { headers: full.headers }) : full;
  const body = await full.arrayBuffer();
  const range = parseRange(header, body.byteLength);
  const headers = new Headers(full.headers);
  if (range === false) {
    headers.set('content-range', `bytes */${body.byteLength}`);
    headers.delete('content-length');
    return new Response(null, { status: 416, headers });
  }
  if (!range) return new Response(head ? null : body, { headers });
  const [from, to] = range;
  headers.set('content-range', `bytes ${from}-${to}/${body.byteLength}`);
  headers.set('content-length', String(to - from + 1));
  return new Response(head ? null : body.slice(from, to + 1), { status: 206, headers });
}

/** ベストショットの URL なら返事を、そうでなければ null を返す */
export async function shots(req, env, ctx, url) {
  const m = MEDIA.exec(url.pathname);
  if (m) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(405, { error: 'method' });
    return media(req, env, ctx, url.origin, m[1]);
  }
  const id = ONE.exec(url.pathname)?.[1];
  if (!id && url.pathname !== '/shots') return null;
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { ...CORS, 'access-control-allow-methods': 'POST, DELETE', 'access-control-allow-headers': 'authorization, content-type, x-shot-meta', 'access-control-max-age': String(DAY) } });
  }
  try {
    const auth = req.headers.get('authorization') ?? '';
    if (!/^Bearer \S+$/.test(auth)) throw new Refused(401, 'ログインが必要です');
    if (req.method === 'POST' && !id) return await post(req, env, ctx, auth);
    if (req.method === 'DELETE') return await remove(env, ctx, auth, url.origin, id);
    return json(405, { error: 'method' });
  } catch (err) {
    await drain(req);
    if (err instanceof Refused) return json(err.status, { error: err.message });
    console.error('shots', err?.message);
    return json(503, { error: BUSY });
  }
}
