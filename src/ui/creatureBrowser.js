import { CREATURES, DESTINATIONS, JOINT_PROJECTS, RARITY_LIST, RARITY_NAME, getCreature } from '../expedition/creatureData.js';
import { zukanGenres, genreTabs, subTabs, findGenre, nextGenre, modeTabs } from '../game/zukanGenres.js';
import { creatureGrid, updateQty } from './creatureGrid.js';
import { t } from '../i18n/i18n.js';

/** 並べ方ごとのまとまり（図鑑と同じ 地域別・レア度別・育成）。ids は並べ終えた種の id。同じ種が複数の地域に出ることがある */
export function groupsOf(ids, mode) {
  if (mode === 'star') {
    return [...RARITY_LIST].reverse().map((r) => ({ id: `r${r}`, name: t('レア度 {0}', [RARITY_NAME[r]]), ids: ids.filter((id) => getCreature(id).rarity === r) })).filter((g) => g.ids.length);
  }
  if (mode === 'grow') return [{ id: 'grow', name: t('育成'), ids }];
  const only = (test) => CREATURES.filter(test).map((c) => c.id);
  const groups = [
    ...DESTINATIONS.map((d) => ({ id: d.id, name: d.name, ids: d.pool })),
    { id: 'joint', name: t('合同調査'), ids: JOINT_PROJECTS.flatMap((p) => p.pool) },
    { id: 'gacha', name: t('生き物ガチャ'), ids: only((c) => c.gacha && !c.visit) },
    { id: 'visit', name: t('水族館スタンプ'), ids: only((c) => c.visit) },
    { id: 'promo', name: t('プレゼント'), ids: only((c) => c.promo) },
  ].map((g) => ({ ...g, ids: new Set(g.ids) }));
  const other = { id: 'other', name: t('そのほか'), ids: new Set(ids.filter((id) => !groups.some((g) => g.ids.has(id)))) };
  return [...groups, other].map((g) => ({ ...g, ids: ids.filter((id) => g.ids.has(id)) })).filter((g) => g.ids.length);
}

/**
 * 生き物を選ぶ一覧（アイテムの生物・水槽・プール・保護区・生け簀・食堂・繁殖で共通）。
 * 図鑑と同じジャンルのタブと並べ方で分け、選んでいる種（sel）・数（qty）・開いているタブを持つ。
 * まとまりの中は、入っている種（shown）→ レア度の高い順（育成はそのあとピースの多い順）。
 */
export class CreatureBrowser {
  constructor({ previews, expeditions, act = 'cg' }) {
    Object.assign(this, { previews, expeditions, prefix: act });
    this.mode = 'area';
    this.reset();
  }

  /** 開き直したとき：選択を外し、ジャンルは入っている種のいる所から（並べ方は前のまま） */
  reset() {
    this.genre = null;
    this.clear();
  }

  clear() {
    [this.sel, this.group, this.qty] = [null, null, 1];
  }

  /** タブ（tabs は上に固定する大分類と並べ方、subs は一覧と一緒に動く小分類）と、選んだジャンルのまとまり。tag はタブの data-id の頭に付ける文字（同じ画面に一覧が複数あるとき） */
  view(ids, { shown = () => 0, rank = () => 0, tag = '' } = {}) {
    const set = new Set(ids);
    const genres = zukanGenres((c) => set.has(c.id));
    const genre = findGenre(genres, this.genre) ?? genres.find((g) => g.ids.some((id) => shown(id) > 0)) ?? genres[0];
    this.genre = genre?.key ?? null;
    const pieces = this.mode === 'grow' ? (id) => this.expeditions.pieces(id) : () => 0;
    const rarity = (id) => getCreature(id).rarity;
    const list = [...(genre?.ids ?? [])].sort((a, b) => (shown(b) > 0) - (shown(a) > 0) || rarity(b) - rarity(a) || pieces(b) - pieces(a) || rank(b) - rank(a));
    const tabs = genres.length ? `${genreTabs(genres, this.genre, this.previews, new Set(), `${this.prefix}-genre`, tag)}${modeTabs(this.mode, `${this.prefix}-mode`, tag)}` : '';
    const subs = subTabs(genres, this.genre, this.previews, new Set(), `${this.prefix}-genre`, tag);
    return { genre, tabs, subs, groups: groupsOf(list, this.mode) };
  }

  /**
   * 4列のブロックの一覧。count(id) は左上の数、shown(id) は「展示 n」の数、panel(id) は選んだ種の下に出すカード。
   * head はジャンルの名前と種の数を出すか。grid は creatureGrid の指定（shownLabel・shownLow）
   */
  html(ids, { count, shown = () => 0, rank, panel, head = true, grid = {} }) {
    const { genre, tabs, subs, groups } = this.view(ids, { shown, rank });
    if (!genre) return '';
    if (this.sel && !genre.ids.includes(this.sel)) this.clear();
    // カードは、タップしたまとまり（無ければ最初に出てくる所）に1つだけ
    const home = groups.find((g) => g.id === this.group && g.ids.includes(this.sel)) ?? groups.find((g) => g.ids.includes(this.sel));
    const card = this.sel ? panel(this.sel) : '';
    const sections = groups.map((g) => {
      const items = g.ids.map((id) => ({ id, n: count(id), pieces: this.expeditions.pieces(id), shown: shown(id) }));
      return `<h4 class="gs-sub">${t('{0} {1}種', [g.name, g.ids.length])}</h4>${creatureGrid(this.previews, items, { ...grid, sel: g === home ? this.sel : null, panel: card, group: g.id })}`;
    });
    const title = head ? `<p class="gs-empty zk-head"><b>${t('{0} {1}種', [genre.name, genre.ids.length])}</b></p>` : '';
    return `<div class="gs-sticky">${tabs}</div>${subs}${title}${sections.join('')}`;
  }

  /** 数のスライダー（再描画しない） */
  input(el) {
    if (el.dataset.field === 'cg-qty') this.qty = updateQty(el);
  }

  act(act, id) {
    if (act === `${this.prefix}-genre`) {
      this.genre = nextGenre(this.genre, id);
      this.clear();
    } else if (act === `${this.prefix}-mode`) {
      this.mode = ['star', 'grow'].includes(id) ? id : 'area';
      this.clear();
    } else if (act === 'cg-pick') {
      const [group, cid] = id.includes('|') ? id.split('|') : [null, id];
      const same = this.sel === cid && this.group === group;
      [this.sel, this.group, this.qty] = [same ? null : cid, group, 1];
    } else if (act === 'cg-qty') this.qty = +id;
    else return false;
    return true;
  }
}

/**
 * 一覧のタブを切り替えたあとのスクロール位置：タブより上（案内・生け簀の図など）は飛ばさず、
 * タブが上に貼り付いていたときは一覧の先頭がタブのすぐ下に来る所へ。before は切り替える前の位置
 */
export function scrollToTabs(list, before) {
  list.scrollTop = 0;
  const bar = list.querySelector('.gs-sticky');
  const top = bar ? bar.getBoundingClientRect().top - list.getBoundingClientRect().top : 0;
  list.scrollTop = Math.min(before, Math.max(0, top));
}
