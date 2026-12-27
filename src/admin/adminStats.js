import { CREATURES, DESTINATIONS } from '../expedition/creatureData.js';
import { AQUARIUMS } from '../stamps/aquariums.js';
import { auditConfig } from './adminState.js';
import { inFilter } from './commentData.js';
import { num } from './adminUi.js';

/**
 * 総合案内に出す件数。{ text, todo } の todo は、管理者の対応が要るもの（色を付ける）。
 * 1つが読めなくても（SQL 未実行など）ほかは出す。読めなかった画面は failed に入れ、件数の代わりに「—」を出す。
 */
const FRESH = 60000; // 総合案内に戻ったとき、これより古ければ読み直す
const todo = (n, label) => (n ? { text: `${label} ${num(n)}`, todo: true } : null);
const info = (text) => ({ text });

/** サーバーから読む件数：画面の id → 読む関数（supabase の結果を { error } か件数の表示にして返す） */
const REMOTE = {
  async modeling(sb) {
    const r = await sb.from('species_intake').select('id,name').eq('status', 'requested');
    if (r.error) throw r.error;
    const made = new Set(CREATURES.flatMap((c) => [c.id, c.name])); // モデルが出来た種は、モデル待ちの一覧にも出ない
    return todo(r.data.filter((x) => !made.has(x.id) && !made.has(x.name)).length, '制作依頼');
  },
  async models(sb) {
    return todo(await count(sb.from('model_redo').select('id', { count: 'exact', head: true })), '再生成待ち');
  },
  async sns(sb) {
    const [failed, draft] = await Promise.all(['failed', 'draft'].map((s) => count(sb.from('sns_posts').select('id', { count: 'exact', head: true }).eq('status', s))));
    return todo(failed, '失敗') ?? todo(draft, '承認待ち');
  },
  async comments(sb) {
    // 種類は本文からの推定も使うので、件数だけでは数えられない
    const r = await sb.from('sns_comments').select('kind,status,body,gone_at').eq('is_own', false).eq('status', 'open').limit(1000);
    if (r.error) throw r.error;
    return todo(r.data.filter((x) => inFilter(x, 'open')).length, '未対応');
  },
  async shots(sb) {
    const r = await sb.rpc('shot_admin_list', { p_filter: 'reported', p_offset: 0 });
    if (r.error) throw r.error;
    return todo(r.data.filter((x) => !x.cleared).length, '通報');
  },
  async logins(sb) {
    const r = await sb.rpc('admin_page_view_stats', { p_days: 1 });
    if (r.error) throw r.error;
    return info(`今日 ${num(r.data.totals.find((t) => t.page === 'game')?.today ?? 0)} 回`);
  },
  async sales(sb) {
    const r = await sb.rpc('admin_sales_stats', { p_days: 1 });
    if (r.error) throw r.error;
    const { sales } = r.data.totals.month;
    return info(`今月 ${sales < 0 ? '−' : ''}¥${num(Math.abs(sales))}`);
  },
  async news(sb) {
    const now = new Date().toISOString();
    const n = await count(sb.from('announcements').select('id', { count: 'exact', head: true }).lte('starts_at', now).or(`ends_at.is.null,ends_at.gt.${now}`));
    return n ? info(`掲載中 ${num(n)}`) : null;
  },
};

async function count(query) {
  const r = await query;
  if (r.error) throw r.error;
  return r.count ?? 0;
}

export class HomeStats {
  /** onLoad：読み終わったときに呼ぶ */
  constructor(sb, onLoad) {
    Object.assign(this, { sb, onLoad });
    this.remote = {};
    this.failed = new Set();
    this.at = 0;
    this.loading = false;
  }

  async load() {
    if (this.loading || Date.now() - this.at < FRESH) return;
    this.loading = true;
    const ids = Object.keys(REMOTE);
    const res = await Promise.allSettled(ids.map((id) => REMOTE[id](this.sb)));
    this.failed = new Set(ids.filter((_, i) => res[i].status === 'rejected'));
    this.remote = Object.fromEntries(ids.map((id, i) => [id, res[i].value]));
    this.at = Date.now();
    this.loading = false;
    this.onLoad();
  }

  /** 画面の id → { text, todo }（出す件数が無ければ undefined） */
  all() {
    const issues = auditConfig();
    const errors = issues.filter((x) => x.level === 'error').length;
    const out = {
      species: info(`${num(CREATURES.filter((c) => !c.retired).length)} 種`),
      places: info(`${num(DESTINATIONS.length)} か所`),
      stamps: info(`${num(AQUARIUMS.length)} 館`),
      audit: todo(errors, 'エラー') ?? (issues.length ? info(`注意 ${num(issues.length)}`) : info('問題なし')),
      ...this.remote,
    };
    for (const id of this.failed) out[id] = info('—');
    return out;
  }
}
