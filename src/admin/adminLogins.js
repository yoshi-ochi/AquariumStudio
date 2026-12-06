import { esc, num } from './adminUi.js';
import { loginChartHtml, PLATFORMS } from './loginChart.js';
import { VisitsPanel } from './adminVisits.js';

/**
 * アクセスタブ：上にページを開いた回数（adminVisits.js）、下にゲームに入った回数（supabase/login_log.sql の login_events を admin_login_stats で集計）。
 * 1回＝ログイン済みでゲームに入った起動1回（同じ人・同じ端末の種類で1分以内の重複は数えない）。
 * 一覧はメールアドレスを出さず、表示名とユーザー ID の先頭8文字だけ。読めるのは管理者だけ（RLS と RPC の is_admin）。
 */
const DAYS = 30;
const KIND = { signin: 'ログイン', resume: '起動' };
const plat = (p) => PLATFORMS.find(([id]) => id === p) ?? [p, p, 's3'];
const when = (s) => new Date(s).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit' });

export class LoginsTab {
  constructor(sb, rerender) {
    Object.assign(this, { sb, rerender });
    this.stats = null;
    this.error = '';
    this.visits = new VisitsPanel(sb, rerender);
  }

  async _load() {
    if (this._loading) return;
    this._loading = true;
    const res = await this.sb.rpc('admin_login_stats', { p_days: DAYS, p_recent: 50 });
    this._loading = false;
    if (res.error) this.error = `読み込めませんでした（supabase/login_log.sql を実行してください）：${res.error.message}`;
    else this.stats = res.data;
    this.rerender();
  }

  html() {
    return this.visits.html() + this._loginsHtml();
  }

  _loginsHtml() {
    if (!this.stats) {
      if (!this.error) this._load();
      return `<section class="ad-card"><h3>ログイン</h3><p class="ad-note">${esc(this.error || '読み込み中…')}</p>${this.error ? '<button data-act="lg-reload">再読み込み</button>' : ''}</section>`;
    }
    const s = this.stats;
    const total = (p) => s.totals.find((t) => t.platform === p) ?? { count: 0, users: 0, signin: 0 };
    const shown = PLATFORMS.filter(([p], i) => i < 2 || total(p).count);
    const tiles = shown.map(([p, label]) => {
      const t = total(p);
      return `<div class="lc-tile"><small>${label}のログイン</small><b>${num(t.count)}<span>回</span></b><small>${num(t.users)} 人・うちログイン操作 ${num(t.signin)} 回</small></div>`;
    }).join('');
    const users = Object.fromEntries((s.daily_users ?? []).map((r) => [r.day, r.users]));
    const sum30 = (s.daily ?? []).reduce((a, r) => a + r.count, 0);
    const since = s.since ? `${new Date(s.since).toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo' })} から記録` : 'まだ記録がありません';
    const rows = (s.recent ?? []).map((r) => {
      const [, label, cls] = plat(r.platform);
      return `<tr><td>${when(r.at)}</td><td><i class="xc-key lc-key ${cls}"></i> ${esc(label)}</td><td>${esc(KIND[r.kind] ?? r.kind)}</td><td>${esc(r.name ?? '（削除済み）')}</td><td><code>${esc(r.uid)}</code></td></tr>`;
    }).join('');
    return `<section class="ad-card"><h3>ログイン <small>${since}</small></h3>
        <p class="ad-note">ログイン済みでゲームに入った回数（起動・再読み込みごと。同じ人・同じ端末の種類で1分以内は1回）。「ログイン操作」はメール・Google・Apple でログインし直した回。日付は日本時間。</p>
        <div class="lc-tiles">${tiles}<div class="lc-tile"><small>ユニークユーザー（全期間）</small><b>${num(s.users)}<span>人</span></b><small>直近${DAYS}日 ${num(s.users_period)} 人</small></div></div>
        <div class="ad-acts"><button data-act="lg-reload">再読み込み</button></div></section>
      <section class="ad-card"><h3>日ごとの回数 <small>直近${DAYS}日・合計 ${num(sum30)} 回</small></h3>${loginChartHtml(s.daily ?? [], users, DAYS)}</section>
      <section class="ad-card"><h3>最近のログイン <small>新しい順・${(s.recent ?? []).length}件</small></h3>
        ${rows ? `<div class="ad-scroll"><table class="ad-table lc-recent"><thead><tr><th>日時</th><th>端末</th><th>種類</th><th>表示名</th><th>ユーザー ID</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="ad-note">まだ記録がありません。</p>'}</section>`;
  }

  bind(root) {
    root.onclick = (e) => {
      if (!e.target.closest('[data-act="lg-reload"]')) return;
      this.stats = null;
      this.error = '';
      this.visits.reset();
      this.rerender();
    };
  }
}
