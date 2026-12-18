/**
 * Web版のページを開いた回数を数える（supabase/page_views.sql の log_page_view）。日ごとの合計だけを増やし、個人の記録は残さない。
 * 数えないもの：iPhone アプリ（Capacitor）・開発サーバー・同じタブでの再読み込み・ログインの戻り（外部ログインや確認メールのリンク）。
 * 来た元は URL の utm_source（なければ from）、なければ参照元のドメイン（www. を外す）。同じサイト内は internal、参照元なしは direct。
 */
const clean = (s) => String(s ?? '').toLowerCase().replace(/^www\./, '').replace(/[^a-z0-9._-]/g, '').slice(0, 63);

export function pageSource(loc = location, referrer = document.referrer) {
  const q = new URLSearchParams(loc.search);
  const tag = clean(q.get('utm_source') ?? q.get('from'));
  if (tag) return tag;
  if (!referrer) return 'direct';
  try {
    const host = new URL(referrer).host;
    return host === loc.host ? 'internal' : clean(host) || 'other';
  } catch {
    return 'other';
  }
}

/** page：'game'（本体）・'share'（共有された水槽）。失敗しても何もしない */
export function countPageView(page) {
  try {
    if (import.meta.env.DEV || window.Capacitor?.isNativePlatform?.()) return;
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    if (/access_token=|error_description=|[?&]code=/.test(location.hash + location.search)) return;
    const mark = `pv:${page}`;
    if (sessionStorage.getItem(mark)) return;
    sessionStorage.setItem(mark, '1');
    fetch(`${url}/rest/v1/rpc/log_page_view`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_page: page, p_source: pageSource() }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // 数えられなくてもページは動かす
  }
}
