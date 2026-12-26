import { PACKS, STORE_IDS } from '../management/walletData.js';
import { esc, num, toast } from './adminUi.js';
import { loginChartHtml } from './loginChart.js';

/**
 * 売上タブ：App Store の課金の売上（日次の「売上とトレンド」レポート）を admin_sales_stats で集計して見せる（supabase/apple_sales.sql）。
 * 取り込みは1日2回の定期実行と「今すぐ取り込む」（Edge Function apple-sales）。前日までの分で、当日の購入は出ない。
 * 円は取り込んだ日の為替で換算した目安。Apple から振り込まれる額とは一致しない。
 */
const DAYS = 30;
const NAMES = {
  ...Object.fromEntries(PACKS.map((p) => [STORE_IDS[p.id], `ダイヤ ${num(p.dia)}`])),
  [STORE_IDS.pass30]: '館長パス（30日）',
  [STORE_IDS.team1]: '調査隊の解放（1隊目）',
  [STORE_IDS.team2]: '調査隊の解放（2隊目）',
  [STORE_IDS.bigwoodSet]: '大型流木セット',
  [STORE_IDS.slugStage]: 'ウミウシ館',
};
const regions = new Intl.DisplayNames(['ja'], { type: 'region' });
const countryName = (c) => {
  try {
    return regions.of(c);
  } catch {
    return c; // 国コードでない値
  }
};
const yen = (n) => `${n < 0 ? '−' : ''}¥${num(Math.abs(n))}`;
const day = (s) => new Date(`${s}T00:00:00+09:00`).toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo' });
const when = (s) => new Date(s).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit' });

export class SalesTab {
  constructor(sb, rerender) {
    Object.assign(this, { sb, rerender });
    this.stats = null;
    this.error = '';
    this.busy = false;
  }

  async _load() {
    if (this._loading) return;
    this._loading = true;
    const res = await this.sb.rpc('admin_sales_stats', { p_days: DAYS });
    this._loading = false;
    if (res.error) this.error = `読み込めませんでした（supabase/apple_sales.sql を実行してください）：${res.error.message}`;
    else Object.assign(this, { stats: res.data, error: '' });
    this.rerender();
  }

  html() {
    if (!this.stats) {
      if (!this.error) this._load();
      return `<section class="ad-card"><h3>売上</h3><p class="ad-note">${esc(this.error || '読み込み中…')}</p>${this.error ? '<button data-act="sl-reload">再読み込み</button>' : ''}</section>`;
    }
    const s = this.stats;
    const tiles = [['month', '今月'], ['period', `直近${DAYS}日`], ['all', '全期間']].map(([k, label]) => {
      const t = s.totals[k];
      return `<div class="lc-tile"><small>${label}の売上</small><b>${yen(t.sales)}</b><small>手取り ${yen(t.proceeds)}・${num(t.units)} 件${t.refunds ? `（返金 ${num(t.refunds)} 件を引いた数）` : ''}</small></div>`;
    }).join('');
    // 返金が売上を上回った日は棒を0にする（額は合計と表に入っている）
    const daily = s.daily.map((r) => ({ day: r.day, kind: 'sales', count: Math.max(0, r.sales) }));
    const table = (head, rows) => (rows.length
      ? `<div class="ad-scroll"><table class="ad-table lc-recent"><thead><tr><th>${head}</th><th>件数</th><th>売上</th><th>手取り</th></tr></thead><tbody>${rows.map(([name, r]) => `<tr><td>${name}</td><td>${num(r.units)}</td><td>${yen(r.sales)}</td><td>${yen(r.proceeds)}</td></tr>`).join('')}</tbody></table></div>`
      : '<p class="ad-note">まだ売上がありません。</p>');
    const range = s.since ? `${day(s.since)}〜${day(s.until)} の分` : 'まだ取り込んでいません';
    return `<section class="ad-card"><h3>売上 <small>${range}</small></h3>
        <p class="ad-note">App Store の課金（税込）。前日までの分で、毎日 2:10 と 8:10 に取り込む。日付は Apple の集計日（日本の購入は日本時間の日付）。円は取り込んだ日の為替で換算した目安で、実際の振込額とは一致しない。</p>
        <div class="lc-tiles">${tiles}</div>
        ${s.unconverted ? `<p class="ad-warn">為替が取れず、円にできていない行が ${num(s.unconverted)} 件あります（合計に入っていません。次の取り込みで換算します）。</p>` : ''}
        <p class="${s.sync && !s.sync.ok ? 'ad-warn' : 'ad-note'}">最後の取り込み：${s.sync ? `${esc(when(s.sync.at))}　${esc(s.sync.message)}` : 'まだありません'}</p>
        <div class="ad-acts"><button class="primary" data-act="sl-sync" ${this.busy ? 'disabled' : ''}>${this.busy ? '取り込み中…' : '今すぐ取り込む'}</button><button data-act="sl-reload">再読み込み</button></div></section>
      <section class="ad-card"><h3>日ごとの売上 <small>直近${DAYS}日・合計 ${yen(s.totals.period.sales)}</small></h3>${loginChartHtml(daily, null, DAYS, { series: [['sales', '売上（円）', 's1']], key: 'kind', label: '売上', unit: '円' })}</section>
      <section class="ad-card"><h3>商品別 <small>全期間</small></h3>${table('商品', s.products.map((r) => [esc(NAMES[r.sku] ?? r.sku), r]))}</section>
      <section class="ad-card"><h3>国・地域別 <small>全期間</small></h3>${table('国・地域', s.countries.map((r) => [esc(countryName(r.country)), r]))}
        <p class="ad-note">為替：<a href="https://www.exchangerate-api.com" target="_blank" rel="noopener">Rates By Exchange Rate API</a></p></section>`;
  }

  bind(root) {
    root.onclick = (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'sl-sync') this._sync();
      if (act === 'sl-reload') this._reload();
    };
  }

  _reload() {
    Object.assign(this, { stats: null, error: '' });
    this.rerender();
  }

  async _sync() {
    if (this.busy) return;
    this.busy = true;
    this.rerender();
    const res = await this.sb.functions.invoke('apple-sales', { body: {} });
    this.busy = false;
    if (res.error) toast(`取り込めませんでした（Edge Function apple-sales を配置してください）：${res.error.message}`, 'error');
    else toast(res.data.message, res.data.ok ? 'ok' : 'error');
    this._reload();
  }
}
