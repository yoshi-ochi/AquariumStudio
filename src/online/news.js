import { t, lang, family, pickText, adapt } from '../i18n/i18n.js';
import { serverError } from '../i18n/serverText.js';
/**
 * 運営からのお知らせ（supabase/announcements.sql）をメールの「システム」タブへ届ける。
 * 起動時と、画面に戻ってきたとき（前に見てから30分以上）に、掲載期間中のものを読む。同じお知らせは1回だけ（mailbox.news に id を残す）。
 * ダイヤ付き（gems）は「受け取る」が付く。受け取りはサーバー（claim_announcement_gems）で1人1回。
 */
const EVERY_MS = 30 * 60 * 1000;
const LIMIT = 20;
const BASE = 'id, title, body, starts_at';
const GIFT = 'gems, ends_at';

/** 読んだお知らせの行を、まだ届けていないものだけメールにする。届けた数を返す */
export function deliverNews(mailbox, rows) {
  let n = 0;
  // 古いものから届ける（新しいものが一覧の上に来る）
  for (const r of [...rows].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))) {
    const gems = r?.gems > 0 ? r.gems : 0;
    // ダイヤ付きは別の印で覚える（受け取りに未対応の版で先に届いても、更新後にもう一度届く）
    const mark = gems ? `g:${r.id}` : r?.id;
    if (!r?.id || mailbox.news.includes(mark)) continue;
    mailbox.markNews(mark);
    // 画面の言語の欄（英語は title_en、ほかは i18n）→ 英語 → 日本語。届いたあとは、届いたときの言語のまま残る
    const col = (k) => {
      const own = r.i18n?.[family];
      return { en: r.title_en && r.body_en ? r[`${k}_en`] : '', ...(family !== 'en' && own?.title && own.body && { [family]: adapt(own[k]) }) };
    };
    mailbox.add({ kind: 'news', title: String(pickText(r.title, col('title'))), body: String(pickText(r.body, col('body'))), actionable: !!gems, data: { from: t('アクスタ運営'), at: Date.parse(r.starts_at) || Date.now(), ...(gems && { gems, newsId: r.id, until: Date.parse(r.ends_at) || null }) } });
    n++;
  }
  return n;
}

/** お知らせを読む仕組みを始める（sb が無い・表がまだ無い環境では何もしない） */
export function startNews({ sb, mailbox, enabled = () => true, onGift }) {
  /** メールの添付ダイヤを受け取って閉じる（read: false なら既読にしない） */
  let claiming = false;
  const claim = async (mail, { read = true } = {}) => {
    if (claiming || mail.done) return;
    claiming = true;
    try {
      let n = mail.data.gems; // 開発中（Supabase なし）はメールの数をそのまま渡す
      if (sb) {
        const { data, error } = await sb.rpc('claim_announcement_gems', { p_id: mail.data.newsId });
        if (error) throw serverError(error.message);
        n = data;
      } else if (!import.meta.env.DEV) return;
      mailbox.finish(mail.id, n > 0 ? t('受け取りました') : t('受け取り済みです'), { read });
      if (n > 0) onGift?.(n);
    } finally {
      claiming = false;
    }
  };
  if (!sb) return { check: async () => 0, claim };
  let last = 0;
  let busy = false;
  const check = async (force = false) => {
    if (busy || !enabled() || (!force && Date.now() - last < EVERY_MS)) return 0;
    busy = true;
    last = Date.now();
    try {
      const read = (cols) => sb.from('announcements').select(cols).order('starts_at', { ascending: false }).limit(LIMIT);
      // 欄がまだ無いデータベース（announcements.sql を実行し直す前）では、少ない欄で読み直す
      const en = lang === 'ja' ? BASE : `${BASE}, title_en, body_en`;
      const own = lang === 'ja' || family === 'en' ? en : `${en}, i18n`;
      let data, error;
      for (const cols of new Set([`${own}, ${GIFT}`, `${en}, ${GIFT}`, en, BASE])) {
        ({ data, error } = await read(cols));
        if (!error || !/column|gems|i18n|title_en|body_en/i.test(error.message ?? '')) break;
      }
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
  return { check, claim };
}
