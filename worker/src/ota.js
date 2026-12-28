/**
 * iPhone アプリの差分のライブアップデート：GET /ota/<版>?href=<ファイル>
 * GitHub Pages の ota/files/<版>/ に置いたファイルを1つずつ中継する（プラグインがこの形の URL で取りに来る。Pages は ?href= を読めない）。
 * 文字のファイルは圧縮済み（.gz）のまま渡し、X-Checksum に圧縮前の SHA-256 を付ける（端末が確かめる）。何も記録しない。
 */
const MANIFEST = 'capawesome-live-update-manifest.json';
const lists = new Map(); // 版 → Map(href → 一覧の項目)。同じ Worker が動いている間だけ使い回す

const CORS = { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'x-checksum' };
const none = (status) => new Response('not found', { status, headers: { ...CORS, 'cache-control': 'no-store' } });
const pages = (env, id, file) => fetch(`${env.APP_URL}ota/files/${id}/${file.split('/').map(encodeURIComponent).join('/')}`, { cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 86400, '300-599': 0 } } });

async function listOf(env, id) {
  if (!lists.has(id)) {
    const res = await pages(env, id, `${MANIFEST}.gz`);
    if (!res.ok) return null;
    const items = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json();
    if (lists.size > 3) lists.clear();
    lists.set(id, new Map(items.map((i) => [i.href, i])));
  }
  return lists.get(id);
}

export async function ota(req, env, url) {
  const id = url.pathname.match(/^\/ota\/(w\d+-[0-9a-z]+)$/)?.[1];
  if (!id) return null;
  if (req.method !== 'GET') return none(405);
  const href = url.searchParams.get('href') ?? '';
  const item = href === MANIFEST ? { gz: 1 } : (await listOf(env, id))?.get(href);
  if (!item) return none(404);
  const src = await pages(env, id, item.gz ? `${href}.gz` : href);
  if (!src.ok) return none(src.status === 404 ? 404 : 502);
  const headers = { ...CORS, 'content-type': /\.(js|json|css|html)$/.test(href) ? 'text/plain; charset=utf-8' : 'application/octet-stream', 'cache-control': 'public, max-age=86400, no-transform' };
  if (item.checksum) headers['x-checksum'] = item.checksum;
  if (item.gz) headers['content-encoding'] = 'gzip';
  return new Response(src.body, { headers, ...(item.gz ? { encodeBody: 'manual' } : {}) });
}
