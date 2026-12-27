import { esc, num } from './adminUi.js';
import { loginChartHtml } from './loginChart.js';

/**
 * アクセスタブの上半分：Web版のページを開いた回数（supabase/page_views.sql の page_views を admin_page_view_stats で集計）。
 * 日ごとの合計しか無いので、人数は分からない。ログインの前に閉じた人も数える。アプリ版は数えない。
 */
const DAYS = 30;
export const PAGES = [
  ['game', '本体', 's1'],
  ['share', '共有した水槽', 's3'],
];
const SOURCE = { direct: '直接（ブックマーク・アプリ内ブラウザなど）', internal: 'サイト内', other: 'その他' };

export class VisitsPanel {
  constructor(sb, rerender) {
    Object.assign(this, { sb, rerender });
    this.reset();
  }

  reset() {
    this.stats = null;
    this.error = '';
  }

  async _load() {
    if (this._loading) return;
    this._loading = true;
    const res = await this.sb.rpc('admin_page_view_stats', { p_days: DAYS });
    this._loading = false;
    if (res.error) this.error = `読み込めませんでした（supabase/page_views.sql を実行してください）：${res.error.message}`;
    else this.stats = res.data;
    this.rerender();
  }

  html() {
    if (!this.stats) {
      if (!this.error) this._load();
      return `<section class="ad-card"><h3>ページを開いた回数</h3><p class="ad-note">${esc(this.error || '読み込み中…')}</p></section>`;
    }
    const s = this.stats;
    const total = (p) => s.totals.find((t) => t.page === p) ?? {};
    const tiles = PAGES.map(([p, label]) => {
      const t = total(p);
      return `<div class="lc-tile"><small>${label}（直近${DAYS}日）</small><b>${num(t.period ?? 0)}<span>回</span></b><small>今日 ${num(t.today ?? 0)} 回・全期間 ${num(t.count ?? 0)} 回</small></div>`;
    }).join('');
    const since = s.since ? `${new Date(`${s.since}T00:00:00+09:00`).toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo' })} から記録` : 'まだ記録がありません';
    const sum = (s.daily ?? []).reduce((a, r) => a + r.count, 0);
    const rows = (s.sources ?? []).map((r) => `<tr><td>${esc(SOURCE[r.source] ?? r.source)}</td><td>${num(r.game ?? 0)}</td><td>${num(r.share ?? 0)}</td><td>${num(r.count)}</td></tr>`).join('');
    return `<section class="ad-card"><h3>ページを開いた回数 <small>${since}</small></h3>
        <p class="ad-note">Web版の URL を開いた回数（ログインの前に閉じた人も数える。同じタブの再読み込み・ログインの戻り・アプリ版は数えない）。日ごとの合計だけで人数は分からない。誰でも送れる数なので目安。</p>
        <div class="lc-tiles">${tiles}</div>
        <h4>日ごとの回数 <small>直近${DAYS}日・合計 ${num(sum)} 回</small></h4>${loginChartHtml(s.daily ?? [], null, DAYS, { series: PAGES, key: 'page', label: 'ページを開いた回数' })}
        <h4>来た元 <small>直近${DAYS}日の上位20。URL に ?utm_source=instagram などを付けると、その名前で数える</small></h4>
        ${rows ? `<table class="ad-table lc-recent"><thead><tr><th>来た元</th><th>本体</th><th>共有した水槽</th><th>合計</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="ad-note">まだ記録がありません。</p>'}</section>`;
  }
}
