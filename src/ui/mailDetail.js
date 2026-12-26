import { getCreature, JOINT_PROJECTS } from '../expedition/creatureData.js';
import { gradeOf } from '../game/mailbox.js';
import { rewardOf, rewardText } from '../game/mailRewards.js';
import { coin as yen, coinText } from './currency.js';
import { LOCALE, t as tr } from '../i18n/i18n.js';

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
  return [tr('受け取った生き物'), known.length ? tr('{0}種 {1}匹', [known.length, known.reduce((s, [, n]) => s + n, 0)]) : tr('なし')];
}

/** 一覧で本文の代わりに出す1行の要約（null なら本文を出す） */
export function mailSummary(m) {
  const d = m.data;
  if (m.kind === 'daily') return tr('総合評価 {0} ・ 収入 {1} ・ 来館者 最大{2}人', [gradeOf(d), coinText(d.income), num(d.peak)]);
  if (m.kind === 'offline') return tr('受け取り {0}（来館者 {1}人）{2}', [coinText(d.net), num(d.visitors), m.done ? tr(' ・ 受け取り済み') : '']);
  if (['trip', 'allyrun', 'allyall'].includes(m.kind) && d.got) {
    // 受け取った物は獲得アイテム一覧で見せたので、ここは数だけ（削除した魚種は数えない）
    const known = Object.entries(d.got).filter(([id]) => getCreature(id));
    return known.length ? tr('{0}種 {1}匹', [known.length, known.reduce((s, [, n]) => s + n, 0)]) : tr('持ち帰れる生き物はいませんでした');
  }
  return null;
}

/** 開いたときの詳細。ctx = { ops } */
export function mailDetail(m, { ops }) {
  const d = m.data;
  const state = m.actionable ? (m.done ? tr('受け取り済み') : `<b>${tr('受け取り待ち')}</b>`) : null;
  if (m.kind === 'daily') {
    const sat = d.satN ? Math.round(d.satSum / d.satN) : null;
    return `<div class="ml-grade"><b>${gradeOf(d)}</b><small>${tr('総合評価')}</small></div>
      <h5 class="ml-h">${tr('評価')}</h5>${dl([[tr('お客さまの満足度（平均）'), sat == null ? '—' : `${sat}%`], [tr('来館者（最大）'), tr('{0}人', [num(d.peak)])], d.dia ? [tr('評価のダイヤ'), state ? tr('{0}ダイヤ', [d.dia]) : tr('{0}（届いたときに受け取り済み）', [d.dia])] : null, d.dia && state ? [tr('状態'), state] : null])}
      <h5 class="ml-h">${tr('まとめ')}</h5>${dl([[tr('入館料などの収入'), yen(d.income)], [tr('帰還した調査隊'), tr('{0}隊（{1}匹）', [d.trips, d.caught])], [tr('掃除した水槽'), tr('{0}基', [d.cleans])]])}`;
  }
  if (m.kind === 'offline') {
    return `${dl([[tr('来館者'), tr('{0}人', [num(d.visitors)])], [tr('入館料'), yen(d.income)], [tr('賃金'), `−${yen(d.wages)}`], [tr('受け取り'), `<b>${yen(d.net)}</b>`], [tr('状態'), m.done ? tr('受け取り済み') : `<b>${tr('受け取り待ち')}</b>`]])}${d.capped ? `<small>${tr('計算されるのは最大{0}時間までです。', [d.capped])}</small>` : ''}`;
  }
  if (m.kind === 'trip') return dl([[tr('採取地'), esc(d.dest ?? '—')], [tr('帰還'), stamp(m.at)], [tr('状態'), state], catchCount(d.got)]);
  if (m.kind === 'allyrun') {
    const p = JOINT_PROJECTS.find((x) => x.id === d.project);
    return dl([[tr('合同調査'), esc(p?.name ?? '—')], [tr('完了'), stamp(m.at)], [tr('状態'), state ?? tr('受け取り済み')], catchCount(d.got)]);
  }
  if (m.kind === 'allyall') {
    const by = JOINT_PROJECTS.filter((p) => d.by?.[p.id]).map((p) => [esc(p.name), tr('{0}回', [num(d.by[p.id])])]);
    return dl([...by, [tr('状態'), state], catchCount(d.got)]);
  }
  if (m.kind === 'discovery' && state) return dl([[tr('発見した生き物'), esc(getCreature(d.id)?.name ?? '—')], [tr('発見の報酬'), rewardText(rewardOf(m))], [tr('状態'), state]]);
  if (['breedResult', 'reward'].includes(m.kind) && state) return dl([[tr('報酬'), rewardText(rewardOf(m))], [tr('状態'), state]]);
  if (m.kind === 'discovery') {
    // 前の版で、発見したときに受け取った分
    return dl([[tr('発見した生き物'), esc(getCreature(d.id)?.name ?? '—')], [tr('発見の報酬'), tr('{0}{1}（受け取り済み）', [yen(d.yen), d.dia ? tr(' と {0}ダイヤ', [d.dia]) : ''])]]);
  }
  if (m.kind === 'feed') return dl([[tr('飼育員'), tr('{0}/{1}人', [ops.staff.keeper, ops.required.keeper])]]);
  if (m.kind === 'cleanAll') return dl([[tr('掃除が必要な水槽'), tr('{0}基', [d.n])]]);
  if (m.kind === 'news') return dl([[tr('差出人'), esc(d.from ?? tr('アクスタ運営'))], [tr('日付'), stamp(d.at ?? m.at)], d.gems ? [tr('プレゼント'), tr('{0}ダイヤ', [d.gems])] : null, d.gems && d.until ? [tr('受け取り期限'), stamp(d.until)] : null]);
  return '';
}
