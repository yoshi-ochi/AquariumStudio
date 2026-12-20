import { getCreature } from '../expedition/creatureData.js';
import { PLANNED } from '../expedition/speciesRoster.js';
import { speciesName } from '../i18n/dataLocale.js';
import { AQUARIUMS } from '../stamps/aquariums.js';
import { StampBook, currentPosition } from '../stamps/stampBook.js';
import { creatureThumb } from './creatureThumb.js';
import { coin } from './currency.js';
import { gain } from './rewardReveal.js';
import { LOCALE, t } from '../i18n/i18n.js';

const nameOf = (id) => getCreature(id)?.name ?? speciesName(id, PLANNED.find((p) => p.id === id)?.name ?? id);
const km = (d) => (d < 10 ? d.toFixed(1) : Math.round(d).toLocaleString(LOCALE));

/**
 * 水族館スタンプの画面（地図の「スタンプ」から開く）。
 * 現地で「スタンプを押す」と位置情報で来館を判定し、その館の代表種を獲得アイテム一覧で見せる。
 */
export class StampView {
  constructor({ book, expeditions, economy, previews, toast, save, canStamp }) {
    Object.assign(this, { book, expeditions, economy, previews, toast, save, canStamp });
    this.busy = false;
  }

  html() {
    const b = this.book;
    const head = `<p class="gs-empty">${t('日本の水族館に実際に行き、館内でスタンプを押すと、その館の代表の生き物がもらえます。代表の生き物は館ごとに2種で、来館のたびに順番にもらえます（準備中の生き物は除く）。1種目は、その館のスタンプでしか手に入らない限定の生き物です。同じ館は1日1回です（ほかの館なら同じ日でも押せます）。')}<br>${t('スタンプ限定の生き物は図鑑の発見数・目標には数えません。')}<br>${t('このゲームは各水族館とは関係がなく、公式のスタンプラリーではありません。')}</p>
      <div class="stamp-top"><b>${t('スタンプ {0} / {1}館', [b.stampedCount, AQUARIUMS.length])}</b>
      <button data-act="stamp-check" class="primary" ${this.busy ? 'disabled' : ''}>${this.busy ? t('現在地を確認中…') : t('現在地でスタンプを押す')}</button></div>`;
    return head + `<div class="stamp-list">${AQUARIUMS.map((a) => this._card(a)).join('')}</div>`;
  }

  _card(a) {
    const n = this.book.visits(a.id);
    const next = StampBook.rewardOf(a, n + 1);
    const chips = a.species.map((id, i) => {
      const ready = !!getCreature(id);
      const state = !ready ? 'soon' : id === next ? 'next' : '';
      const thumb = ready ? creatureThumb(this.previews, id) : '';
      return `<span class="stamp-sp ${state}">${thumb}<small>${nameOf(id)}${ready ? '' : t('（準備中）')}${i ? '' : `<em class="lim">${t('限定')}</em>`}${state === 'next' ? `<em>${t('次')}</em>` : ''}</small></span>`;
    }).join('');
    const mark = n ? `<i class="stamp-mark on">${n > 1 ? t('{0}回', [n]) : t('来館')}</i>` : `<i class="stamp-mark">${t('未')}</i>`;
    const today = this.book.doneToday(a.id) ? `<small class="stamp-today">${t('今日は押しました')}</small>` : '';
    return `<div class="stamp-card ${n ? 'done' : ''}">${mark}<div class="gs-info"><b>${a.name}</b><small>${a.pref}${n ? t('・初来館 {0}', [this.book.state.v[a.id].first ?? '']) : ''}</small>${today}<div class="stamp-sps">${chips}</div></div></div>`;
  }

  act(act, _id, _b, rerender) {
    if (act !== 'stamp-check') return false;
    if (this.busy) return true;
    if (!this.canStamp()) {
      this.toast(t('ほかの水族館を訪問中はスタンプを押せません'), { error: true });
      return true;
    }
    this.busy = true;
    this._check().finally(() => {
      this.busy = false;
      rerender();
    });
    return true;
  }

  async _check() {
    let pos;
    try {
      pos = await currentPosition();
    } catch (err) {
      return this.toast(err.message, { error: true });
    }
    const seenBefore = this.expeditions.seenCount.bind(this.expeditions);
    const r = this.book.stamp(pos);
    if (!r.ok) {
      if (r.reason === 'today') return this.toast(t('{0}のスタンプは今日はもう押しました', [r.aquarium.name]));
      return this.toast(t('近くにスタンプのある水族館がありません（一番近いのは{0}、約{1}km）', [r.a.name, km(r.d)]), { error: true });
    }
    const isNew = r.creature && seenBefore(r.creature) === 1;
    this.toast(t('{0}のスタンプを押しました（{1}回目）', [r.aquarium.name, r.n]));
    if (r.creature) gain([{ kind: 'creature', id: r.creature, isNew }]);
    else {
      this.economy.earn(r.coin);
      gain([{ kind: 'coin', n: r.coin }]);
      this.toast(t('代表の生き物は準備中のため、{0}を受け取りました', [coin(r.coin)]));
    }
    this.save?.();
  }
}
