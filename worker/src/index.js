import { ota } from './ota.js';
import { purge, shots } from './shots.js';

/**
 * 水槽の共有 URL（Cloudflare Workers）。https://<worker>/t/<id>
 *   - LINE・インスタ・X などがリンクの絵を取りに来たら、水槽ごとの題名と画像（og:image）を書いた HTML を返す
 *   - 人が開いたら、GitHub Pages の閲覧ページ（share.html?id=<id>）へそのまま移す
 *   - /i/<id>.jpg は共有の画像（Supabase の公開ストレージ）を中継してキャッシュする
 * /shots と /s/… は今日のベストショット（shots.js）。/ota/… は iPhone アプリの差分の更新（ota.js）。
 * 共有のデータは Supabase（supabase/share.sql の get_shared_meta）。環境変数は wrangler.toml。
 */
const BOT = /bot|crawler|spider|facebookexternalhit|facebot|line|twitter|slack|discord|whatsapp|telegram|skype|embedly|preview|pinterest|instagram|kakaotalk|mastodon/i;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function meta(env, id) {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/get_shared_meta`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ share_id: id }),
    cf: { cacheTtl: 60, cacheEverything: true },
  });
  if (!res.ok) return null;
  const rows = await res.json();
  return rows?.[0] ?? null;
}

/** リンクの絵に添える文。共有した人の言語（URL の ?l=。無ければ日本語） */
const TEXT = {
  ja: { html: 'ja', tank: '水槽', by: (n) => `（${n} さんの水族館）`, site: 'Aquarium Studio（アクスタ）', desc: 'Aquarium Studio（アクスタ）で作った水槽です。タップすると、泳ぐ生き物を指で回して見られます。', none: 'この共有は見つかりません。', open: '水槽を開く' },
  en: { html: 'en', tank: 'Tank', by: (n) => ` (${n}'s aquarium)`, site: 'Aquarium Studio', desc: 'A tank built in Aquarium Studio. Tap to spin it around and watch the creatures swim.', none: 'This shared tank was not found.', open: 'Open the tank' },
  zh: { html: 'zh-Hant', tank: '魚缸', by: (n) => `（${n}的水族館）`, site: 'Aquarium Studio', desc: '用 Aquarium Studio 打造的魚缸。點按即可用手指旋轉觀賞游動的生物。', none: '找不到這個分享內容。', open: '打開魚缸' },
  zhcn: { html: 'zh-Hans', tank: '鱼缸', by: (n) => `（${n}的水族馆）`, site: 'Aquarium Studio', desc: '用 Aquarium Studio 打造的鱼缸。点按即可用手指旋转观赏游动的生物。', none: '找不到这个分享内容。', open: '打开鱼缸' },
  es: { html: 'es', tank: 'Pecera', by: (n) => ` (acuario de ${n})`, site: 'Aquarium Studio', desc: 'Una pecera creada en Aquarium Studio. Tócala para girarla y ver nadar a las criaturas.', none: 'No se encontró esta pecera compartida.', open: 'Abrir la pecera' },
  th: { html: 'th', tank: 'ตู้ปลา', by: (n) => ` (พิพิธภัณฑ์สัตว์น้ำของ ${n})`, site: 'Aquarium Studio', desc: 'ตู้ปลาที่สร้างใน Aquarium Studio แตะเพื่อหมุนดูสัตว์น้ำที่กำลังว่าย', none: 'ไม่พบตู้ปลาที่แชร์นี้', open: 'เปิดตู้ปลา' },
  ko: { html: 'ko', tank: '수조', by: (n) => ` (${n} 님의 수족관)`, site: 'Aquarium Studio', desc: 'Aquarium Studio에서 만든 수조예요. 누르면 헤엄치는 생물을 손가락으로 돌려 볼 수 있어요.', none: '공유된 수조를 찾을 수 없어요.', open: '수조 열기' },
};

function page({ id, m, origin, env, l }) {
  const x = TEXT[l] ?? TEXT.ja;
  const viewer = `${env.VIEWER_URL}?id=${id}`;
  const title = m ? `${m.title || x.tank}${m.owner_name ? x.by(m.owner_name) : ''} | Aquarium Studio` : x.site;
  const desc = m ? x.desc : x.none;
  const img = m?.img ? `${origin}/i/${id}.jpg?v=${Date.parse(m.updated_at) || 0}` : env.DEFAULT_IMAGE;
  return `<!doctype html><html lang="${x.html}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Aquarium Studio">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(`${origin}/t/${id}`)}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0;url=${esc(viewer)}">
</head><body><p><a href="${esc(viewer)}">${x.open}</a></p><script>location.replace(${JSON.stringify(viewer)})</script></body></html>`;
}

export default {
  async scheduled(event, env) {
    await purge(env);
  },
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const shot = await shots(req, env, ctx, url);
    if (shot) return shot;
    const file = await ota(req, env, url);
    if (file) return file;
    const t = url.pathname.match(/^\/t\/([A-Za-z0-9]{10})\/?$/);
    if (t) {
      const id = t[1];
      // 人はそのまま閲覧ページへ（リンクの絵を取りに来たものにだけ HTML を作る）
      if (!BOT.test(req.headers.get('user-agent') ?? '')) return Response.redirect(`${env.VIEWER_URL}?id=${id}`, 302);
      const m = await meta(env, id);
      return new Response(page({ id, m, origin: url.origin, env, l: url.searchParams.get('l') }), { status: m ? 200 : 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' } });
    }
    const i = url.pathname.match(/^\/i\/([A-Za-z0-9]{10})\.jpg$/);
    if (i) {
      const cache = caches.default;
      const hit = await cache.match(req);
      if (hit) return hit;
      const m = await meta(env, i[1]);
      if (!m?.img) return Response.redirect(env.DEFAULT_IMAGE, 302);
      const src = await fetch(`${env.SUPABASE_URL}/storage/v1/object/public/share-img/${m.img}`);
      if (!src.ok) return Response.redirect(env.DEFAULT_IMAGE, 302);
      const res = new Response(src.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400' } });
      ctx.waitUntil(cache.put(req, res.clone()));
      return res;
    }
    return Response.redirect(env.APP_URL, 302);
  },
};
