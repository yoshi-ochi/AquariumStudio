import { getCreature, JOINT_PROJECTS } from '../expedition/creatureData.js';
import { gradeOf } from '../game/mailbox.js';
import { coin as yen, coinText } from './currency.js';
import { LOCALE } from '../i18n/i18n.js';

/** メールの一覧の要約と、開いたときの詳細（表示だけ。受け取りなどの処理は mailView.js） */

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (n) => Math.floor(n).toLocaleString(LOCALE);
const stamp = (t) => {
  const d = new Date(t);
  return `${d.getMonth() + 1}/${d.getDate()} ${d.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' })}`;
};
const dl = (rows) => `<dl class="ml-dl">${rows.filter(Boolean).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;

/** 受け取った生き物の数（中身は獲得アイテム一覧で見せたので、メールには数だけ。削除した種は数えない） */
function catchCount(got) {
  if (!got) return null;
  const known = Object.entries(got).filter(([id]) => getCreature(id));
  return ['受け取った生き物', known.length ? `${known.length}種 ${known.reduce((s, [, n]) => s + n, 0)}匹` : 'なし'];
}

/** 一覧で本文の代わりに出す1行の要約（null なら本文を出す） */
export function mailSummary(m) {
  const d = m.data;
  if (m.kind === 'daily') return `総合評価 ${gradeOf(d)} ・ 収入 ${coinText(d.income)} ・ 来館者 最大${num(d.peak)}人`;
  if (m.kind === 'offline') return `受け取り ${coinText(d.net)}（来館者 ${num(d.visitors)}人）${m.done ? ' ・ 受け取り済み' : ''}`;
  if ((m.kind === 'trip' || m.kind === 'allyrun') && d.got) {
    // 受け取った物は獲得アイテム一覧で見せたので、ここは数だけ（削除した魚種は数えない）
    const known = Object.entries(d.got).filter(([id]) => getCreature(id));
    return known.length ? `${known.length}種 ${known.reduce((s, [, n]) => s + n, 0)}匹` : '持ち帰れる生き物はいませんでした';
  }
  return null;
}

/** 開いたときの詳細。ctx = { ops } */
export function mailDetail(m, { ops }) {
  const d = m.data;
  const state = m.actionable ? (m.done ? '受け取り済み' : '<b>受け取り待ち</b>') : null;
  if (m.kind === 'daily') {
    const sat = d.satN ? Math.round(d.satSum / d.satN) : null;
    return `<div class="ml-grade"><b>${gradeOf(d)}</b><small>総合評価</small></div>
      <h5 class="ml-h">評価</h5>${dl([['お客さまの満足度（平均）', sat == null ? '—' : `${sat}%`], ['来館者（最大）', `${num(d.peak)}人`], d.dia ? ['評価のダイヤ', `${d.dia}（届いたときに受け取り済み）`] : null])}
      <h5 class="ml-h">まとめ</h5>${dl([['入館料などの収入', yen(d.income)], ['帰還した調査隊', `${d.trips}隊（${d.caught}匹）`], ['掃除した水槽', `${d.cleans}基`]])}`;
  }
  if (m.kind === 'offline') {
    return `${dl([['来館者', `${num(d.visitors)}人`], ['入館料', yen(d.income)], ['賃金', `−${yen(d.wages)}`], ['受け取り', `<b>${yen(d.net)}</b>`], ['状態', m.done ? '受け取り済み' : '<b>受け取り待ち</b>']])}${d.capped ? `<small>計算されるのは最大${d.capped}時間までです。</small>` : ''}`;
  }
  if (m.kind === 'trip') return dl([['採取地', esc(d.dest ?? '—')], ['帰還', stamp(m.at)], ['状態', state], catchCount(d.got)]);
  if (m.kind === 'allyrun') {
    const p = JOINT_PROJECTS.find((x) => x.id === d.project);
    return dl([['合同調査', esc(p?.name ?? '—')], ['完了', stamp(m.at)], ['状態', state ?? '受け取り済み'], catchCount(d.got)]);
  }
  if (m.kind === 'discovery') {
    return dl([['発見した生き物', esc(getCreature(d.id)?.name ?? '—')], ['発見の報酬', `${yen(d.yen)}${d.dia ? ` と ${d.dia}ダイヤ` : ''}（受け取り済み）`]]);
  }
  if (m.kind === 'feed') return dl([['飼育員', `${ops.staff.keeper}/${ops.required.keeper}人`]]);
  if (m.kind === 'cleanAll') return dl([['掃除が必要な水槽', `${d.n}基`]]);
  if (m.kind === 'news') return dl([['差出人', esc(d.from ?? 'アクスタ運営')], ['日付', stamp(d.at ?? m.at)]]);
  return '';
}
