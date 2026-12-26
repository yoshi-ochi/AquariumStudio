import { ib } from '../ui/iconBtn.js';
import { part } from '../ui/sheetPatch.js';
import { getItem } from '../management/walletData.js';
import { dia } from '../ui/currency.js';
import { LOCALE, t } from '../i18n/i18n.js';
import { addDays, jstToday } from './shotFeed.js';
import { cell, dayText, esc, heart, nameOf, num, thumb } from './shotCell.js';

/** 報酬の表（supabase/shots_rank.sql の shot_reward と同じ）：[順位, 日間, 週間, 月間] */
const REWARDS = [
  [t('1位'), 300, 1000, 3000, 'boost1h'],
  [t('2〜3位'), 150, 500, 1500, 'boost5m'],
  [t('4〜10位'), 80, 250, 800],
  [t('11〜20位'), 40, 120, 400],
  [t('参加'), 15, 0, 0],
];
const KINDS = [['day', t('日間')], ['week', t('週間')], ['month', t('月間')]];
/** さかのぼって見られる日数（順位の記録は100日で消える） */
const BACK = 92;

/** 期間の表示：12/27・12/21〜12/27・2026年12月 */
function spanText(kind, start, end) {
  if (kind === 'month') return new Date(`${start}T00:00:00Z`).toLocaleDateString(LOCALE, { timeZone: 'UTC', year: 'numeric', month: 'long' });
  return kind === 'week' ? t('{0}〜{1}', [dayText(start), dayText(end)]) : dayText(start);
}

/** 「ランキング」：日間・週間・月間の20位まで、報酬の表、3位までのアーカイブ */
export class ShotRankView {
  constructor({ feed }) {
    this.feed = feed;
    this.kind = 'day';
    this.start = null; // 見ている期間の中の日（null は今の期間）
    this.archive = false;
  }

  load(opts) {
    return this.archive ? this.feed.loadArchive(this.kind, opts) : this.feed.loadBoard(this.kind, this.start, opts);
  }

  _row(r, me) {
    const p = r.shot && this.feed.post(r.shot);
    const cls = `rk-row sf-rank${r.user_id === me ? ' me' : ''}`;
    const inner = `<b>${num(r.pos)}</b>${p ? thumb(p) : '<span class="sf-pic none"></span>'}<span>${nameOf(r)}</span><em>${heart(true)}${num(r.points)}</em>`;
    return part(p ? `<button class="${cls}" data-act="sf-open" data-id="${p.id}">${inner}</button>` : `<div class="${cls}">${inner}</div>`);
  }

  _note(d) {
    const how = { day: t('その日の投稿1本に集まったいいねの数です。'), week: t('1週間の投稿のうち、上位3本のいいねの合計です。'), month: t('1か月の投稿のうち、上位10本のいいねの合計です。') }[this.kind];
    const when = d.final ? t('順位は確定しました。') : t('集計中です。{0}の0時5分ごろに確定します。', [dayText(addDays(d.end, 2))]);
    return `${how}${when}`;
  }

  _board() {
    const box = this.feed.board(this.kind, this.start);
    const d = box.data;
    if (!d) return box.error ? this._error(box) : `<p class="gs-empty">${t('読み込み中…')}</p>`;
    const today = jstToday();
    const nav = `<div class="sf-period"><button data-act="sf-prev" aria-label="${t('前の期間')}" ${addDays(d.start, BACK) < today ? 'disabled' : ''}>${ib('prevDay', t('前の期間'))}</button><b>${spanText(this.kind, d.start, d.end)}</b><button data-act="sf-next" aria-label="${t('次の期間')}" ${d.end >= today ? 'disabled' : ''}>${ib('nextDay', t('次の期間'))}</button></div>`;
    const me = d.me ? t('あなた：{0}位（いいね {1}）', [num(d.me.pos), num(d.me.points)]) : t('ワールドに投稿して、いいねを1つ以上もらうと順位に入ります。');
    const rows = d.rows.length ? `<div class="sf-ranks">${d.rows.map((r) => this._row(r, this.feed.uid)).join('')}</div>` : `<p class="gs-empty">${t('まだ順位がありません。')}</p>`;
    return `${nav}<p class="gs-empty">${this._note(d)}</p><p class="mg-me">${me}</p>${rows}${box.error ? this._error(box) : ''}`;
  }

  _error(box) {
    return `<p class="gs-empty">${esc(box.error)}</p><button data-act="sf-again">${ib('reload', t('再読み込み'))}</button>`;
  }

  _archive() {
    const box = this.feed.archive(this.kind);
    const groups = box.groups.map((g) => {
      const cells = g.rows.map((r) => {
        const badge = `<i class="sf-pos">${t('{0}位', [num(r.pos)])}</i>`;
        const p = r.shot && this.feed.post(r.shot);
        return part(p ? cell(p, badge) : `<div class="sf-cell"><span class="sf-pic none"></span>${badge}<b>${nameOf(r)}</b><small>${heart(true)}${num(r.points)}</small></div>`);
      }).join('');
      return `<h4 class="gs-sub">${spanText(this.kind, g.start, g.end)}</h4><div class="sf-grid">${cells}</div>`;
    }).join('');
    let foot = '';
    if (box.error) foot = this._error(box);
    else if (box.loading) foot = `<p class="gs-empty">${t('読み込み中…')}</p>`;
    else if (box.more) foot = `<button data-act="sf-older">${ib('moreList', t('続きを読み込む'))}</button>`;
    else if (!box.groups.length && box.at) foot = `<p class="gs-empty">${t('まだ順位が確定した期間がありません。')}</p>`;
    return `<p class="gs-empty">${t('3位までの投稿を、順位の確定から30日残しています。いいねは押せますが、順位は変わりません。')}</p>${groups}${part(`<div class="sf-foot">${foot}</div>`)}`;
  }

  _rewards() {
    const cellOf = (n, item) => (n ? `${dia(n)}${item ? `<br>${getItem(item).name}` : ''}` : '—');
    const rows = REWARDS.map(([label, d, w, m, item]) => `<tr><th>${label}</th><td>${cellOf(d, item)}</td><td>${cellOf(w)}</td><td>${cellOf(m)}</td></tr>`).join('');
    return `<h4 class="gs-sub">${t('報酬')}</h4><table class="mg-table sf-rewards"><tr><th></th>${KINDS.map(([, k]) => `<td>${k}</td>`).join('')}</tr>${rows}</table>
      <p class="gs-empty">${t('日間・週間・月間は重ねてもらえます。「参加」は、その日に投稿して20位までに入らなかった人の分です。確定から30日以内にこのタブを開くと受け取れます。')}</p>`;
  }

  html() {
    const kinds = KINDS.map(([id, label]) => `<button data-act="sf-kind" data-id="${id}" class="${this.kind === id ? 'active' : ''}">${label}</button>`).join('');
    const bar = `<div class="sf-bar"><div class="sp-seg">${kinds}</div><button data-act="sf-archive">${this.archive ? ib('back', t('順位に戻る')) : ib('archive', t('アーカイブ'))}</button></div>`;
    return bar + (this.archive ? this._archive() : this._board() + this._rewards());
  }

  act(act, id) {
    const d = this.feed.board(this.kind, this.start).data;
    if (act === 'sf-kind') {
      this.kind = id;
      this.start = null;
    } else if (act === 'sf-archive') this.archive = !this.archive;
    else if (act === 'sf-prev' && d) this.start = addDays(d.start, -1);
    else if (act === 'sf-next' && d) this.start = addDays(d.end, 1);
    else if (act === 'sf-again') return this.load({ force: true }), true;
    else if (act === 'sf-older') return this.load({ next: true }), true;
    else return false;
    this.load();
    return true;
  }
}
