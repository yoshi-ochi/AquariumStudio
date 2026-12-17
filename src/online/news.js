import { t, lang } from '../i18n/i18n.js';
/**
 * 運営からのお知らせ（supabase/announcements.sql）をメールの「システム」タブへ届ける。
 * 起動時と、画面に戻ってきたとき（前に見てから30分以上）に、掲載期間中のものを読む。同じお知らせは1回だけ（mailbox.news に id を残す）。
 */
const EVERY_MS = 30 * 60 * 1000;
const LIMIT = 20;
const BASE = 'id, title, body, starts_at';

/** 読んだお知らせの行を、まだ届けていないものだけメールにする。届けた数を返す */
export function deliverNews(mailbox, rows) {
  let n = 0;
  // 古いものから届ける（新しいものが一覧の上に来る）
  for (const r of [...rows].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))) {
    if (!r?.id || mailbox.news.includes(r.id)) continue;
    mailbox.markNews(r.id);
    // 英語の画面では英語の欄（あれば）。届いたあとは、届いたときの言語のまま残る
    const en = lang !== 'ja' && r.title_en && r.body_en;
    mailbox.add({ kind: 'news', title: String(en ? r.title_en : r.title), body: String(en ? r.body_en : r.body), data: { from: t('アクスタ運営'), at: Date.parse(r.starts_at) || Date.now() } });
    n++;
  }
  return n;
}

/** お知らせを読む仕組みを始める（sb が無い・表がまだ無い環境では何もしない） */
export function startNews({ sb, mailbox, enabled = () => true }) {
  if (!sb) return { check: async () => 0 };
  let last = 0;
  let busy = false;
  const check = async (force = false) => {
    if (busy || !enabled() || (!force && Date.now() - last < EVERY_MS)) return 0;
    busy = true;
    last = Date.now();
    try {
      const read = (cols) => sb.from('announcements').select(cols).order('starts_at', { ascending: false }).limit(LIMIT);
      let { data, error } = await read(lang === 'ja' ? BASE : `${BASE}, title_en, body_en`);
      // 英語の欄がまだ無いデータベース（announcements.sql を実行し直す前）では、日本語だけ読む
      if (error && lang !== 'ja' && /title_en|body_en|column/i.test(error.message ?? '')) ({ data, error } = await read(BASE));
      if (error) throw error;
      return deliverNews(mailbox, data ?? []);
    } catch (err) {
      console.warn('お知らせを読めませんでした', err.message);
      return 0;
    } finally {
      busy = false;
    }
  };
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
  return { check };
}
