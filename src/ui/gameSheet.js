import { ib, tabIb, capIb } from './iconBtn.js';
import { PLACEABLE_TANKS as TANK_DEFS } from '../tanks/tankData.js';
import { icon } from './icons.js';
import { coin as yen } from './currency.js';
import { fmtLeft } from '../management/buildTimes.js';
import { updateBadgeHint } from './badgeHint.js';
import { hasParts, patchHtml } from './sheetPatch.js';
import { scrollToTabs } from './creatureBrowser.js';
import { t, LOCALE } from '../i18n/i18n.js';

const TAB_ACT = /^(tab|[a-z]+-tab|zk-mode|zk-genre)$/;
const FIND_ACT = /^cg-(mode|genre)$/; // 生き物を選ぶ一覧のタブ（creatureBrowser.js）
/** アイテムのタブ：所持品（生き物以外）・生物・ショップ（水槽の購入と建造、ダイヤで買う物） */
const TABS = [['stock', 'items', t('所持品')], ['creatures', 'fish', t('生物')], ['diashop', 'shop', t('ショップ')]];
/** ショップの中のタブ */
const SHOP_TABS = [['tank', 'tankFish', t('水槽')], ['dia', 'gem', t('ダイヤ')], ['items', 'ticket', t('アイテム')], ['work', 'hammer', t('工事')]];

/** 今後追加する機能の案内 */
export const FEATURES = {
  event: ['event', t('イベント開催'), t('館内イベントを開いて、来館者を増やします。')],
};

/** 下部バーから開くシート：アイテム（所持品・生物・水槽・ショップ）と各機能の案内 */
export class GameSheet {
  constructor({ el, economy, inventory, expeditions, ops, panels, creatureView, stockView, previews, toast, onPlace }) {
    Object.assign(this, { el, economy, inventory, expeditions, panels, creatureView, stockView, previews, toast, onPlace });
    this.view = null;
    this._beat = 0;
    el.addEventListener('click', (e) => {
      if (e.target.matches('canvas[data-draw]')) return this.panels[this.view]?.view.draw?.(e) && this.render();
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      if (TAB_ACT.test(b.dataset.act)) this._top = true; // タブの切り替え（アイテム・メール・図鑑・イベント・水槽）
      if (FIND_ACT.test(b.dataset.act)) this._find = true;
      this._act(b.dataset.act, b.dataset.id, b);
    });
    // 色・数値の入力は再描画せずに各画面へ渡す
    el.addEventListener('input', (e) => (this.panels[this.view]?.view ?? (this.view === 'creatures' ? this.creatureView : null))?.input?.(e.target));
    // 在庫などの変更は、続けて何件あっても1回の描き直しにまとめる（まとめて受け取ると1件ごとに change が来る）
    const changed = () => this._later();
    inventory.addEventListener('change', changed);
    expeditions.addEventListener('change', changed);
    ops.addEventListener('change', changed);
    stockView?.items?.addEventListener('change', changed); // カードの数
    setInterval(() => this._tick(), 1000);
  }

  get _level() {
    return this.economy.stage.level;
  }

  openItems(tab = 'stock') {
    this._top = true;
    this.view = tab;
    this._focusTitle ||= this.el.hidden; // 閉じていたシートを開いたときだけ見出しへフォーカス
    this.el.hidden = false;
    this.render();
  }

  get isItems() {
    return TABS.some(([id]) => id === this.view);
  }

  /** panels のキー（expedition / clean / staff / shop）を開く */
  openPanel(id) {
    if (this.view !== id) this._top = true; // 別の画面を開いたら先頭から表示する
    this.view = id;
    this._focusTitle ||= this.el.hidden; // 閉じていたシートを開いたときだけ見出しへフォーカス
    this.el.hidden = false;
    this.render();
  }

  /**
   * アイテムのショップを開く。tab はショップの中のタブ（'tank' | 'dia' | 'items' | 'work'）。
   * ダイヤが足りないとき（short は足りない数）や上部のダイヤからは「ダイヤ」の、ダイヤを買う所を開く
   */
  openStore(short = 0, tab = 'dia') {
    if (short > 0) this.toast(t('ダイヤが{0}足りません', [short.toLocaleString(LOCALE)]), { error: true });
    this.shopTab = tab;
    this.openItems('diashop');
    const list = this.el.querySelector('.gs-list');
    const packs = this.el.querySelector('#st-packs');
    if (list && packs) list.scrollTop += packs.getBoundingClientRect().top - list.getBoundingClientRect().top - 8;
  }

  openFeature(id) {
    this._top = true;
    this.view = `feature:${id}`;
    this._focusTitle ||= this.el.hidden; // 閉じていたシートを開いたときだけ見出しへフォーカス
    this.el.hidden = false;
    this.render();
  }

  close() {
    this.view = null;
    this.el.hidden = true;
    document.body.classList.remove('sheet-full');
  }

  /** いまの処理が終わったところで1回だけ描き直す（その前に render() が呼ばれていれば何もしない） */
  _later() {
    if (!this.view) return;
    this._dirty = true;
    if (this._queued) return;
    this._queued = true;
    queueMicrotask(() => {
      this._queued = false;
      if (this._dirty) this.render();
    });
  }

  render() {
    this._dirty = false;
    if (!this.view) return; // 操作の結果シートが閉じた（別館の建設で階を移るなど）
    // 水槽のシート以外は、地図と同じく画面全体を切り替えて表示する
    const full = this.view !== 'tank';
    this.el.classList.toggle('gs-full', full);
    document.body.classList.toggle('sheet-full', full);
    // 同じ画面の更新（毎秒の再描画・ボタン操作）はスクロール位置を保つ。画面やタブを切り替えたときは先頭へ
    const scroll = this._top ? 0 : this.el.querySelector('.gs-list')?.scrollTop ?? 0;
    const opened = this._focusTitle;
    this._focusTitle = false;
    this._top = false;
    const find = this._find;
    this._find = false;
    this._render();
    if (opened) this.el.querySelector('#gs-title')?.focus({ preventScroll: true }); // 読み上げで開いた画面が分かるように
    const list = this.el.querySelector('.gs-list');
    if (list && find) scrollToTabs(list, scroll);
    else if (list) list.scrollTop = scroll;
    updateBadgeHint(this.el); // 一覧の外にあるバッジの方向に「！」
  }

  _render() {
    const head = (title) => `<div class="gs-head"><h3 id="gs-title" tabindex="-1">${title}</h3><button data-act="close" class="gs-close" aria-label="${t('閉じる')}">${ib('close', t('閉じる'))}</button></div>`;
    if (this.view.startsWith('feature:')) {
      const [ic, title, text] = FEATURES[this.view.slice(8)];
      this.el.innerHTML = `${head(title)}<div class="gs-soon">${icon(ic, 40)}<p>${text}</p><b>${t('準備中')}</b></div>`;
      this._frame = null;
      return;
    }
    const panel = this.panels[this.view];
    if (panel) {
      this._fill(head(panel.title), panel.view.html());
      panel.view.afterRender?.(this.el);
      return;
    }
    const tabs = TABS.map(([id, ic, label]) => `<button data-act="tab" data-id="${id}" class="${this.view === id ? 'active' : ''}">${tabIb(ic, label)}</button>`).join('');
    this._fill(`${head(t('アイテム'))}<div class="gs-tabs">${tabs}</div>`, this[`_${this.view}`]());
  }

  /**
   * 見出し・タブ（frame）と一覧（body）を入れる。一覧に部品（sheetPatch.js の part）があり、
   * 見出し・タブが前と同じなら、一覧の変わった部品だけ差し替える（生き物のマスを全部は作り直さない）
   */
  _fill(frame, body) {
    const parts = hasParts(body);
    const list = parts && this._frame === frame ? this.el.querySelector(':scope > .gs-list') : null;
    this._frame = frame;
    if (list) return patchHtml(list, body);
    this.el.innerHTML = `${frame}<div class="gs-list">${parts ? '' : body}</div>`;
    if (parts) patchHtml(this.el.querySelector(':scope > .gs-list'), body);
  }

  /** 水槽の商品カード（2〜3列の格子に並べる） */
  _row(def, info, button, locked = false) {
    return `<div class="gs-card ${locked ? 'locked' : ''}"><img src="${this.previews.get(def.id) ?? ''}" alt=""><b>${def.name}</b><small>${info}</small>${button}</div>`;
  }

  _cards(html) {
    return html ? `<div class="gs-cards">${html}</div>` : '';
  }

  _creatures() {
    return this.creatureView.html();
  }

  _stock() {
    return this.stockView.html(); // 水槽・カード・内装を4列のブロックで
  }

  /** ショップ：水槽・ダイヤ・アイテム・工事 のタブ（タブは一覧の上に固定） */
  _diashop() {
    const tab = SHOP_TABS.some(([id]) => id === this.shopTab) ? this.shopTab : 'tank';
    const tabs = SHOP_TABS.map(([id, ic, label]) => `<button data-act="st-tab" data-id="${id}" class="${tab === id ? 'active' : ''}">${tabIb(ic, label)}</button>`).join('');
    const body = tab === 'tank' ? this._supplier() : this.panels.store.view.section(tab);
    return `<div class="gs-tabs st-tabs">${tabs}</div>${body}`;
  }

  _supplier() {
    return `<button data-act="open-build" class="primary tv-wide bd-open">${capIb('tankNew', t('水槽を建造する（形・サイズを自由に）'))}</button><p class="gs-empty">${t('買った水槽はすぐ届きます。')}</p>` + this._available((d) => this._row(d, yen(d.price), `<button data-act="buy" data-id="${d.id}" class="primary" ${this.economy.canAfford(d.price) ? '' : 'disabled'}>${ib('cart', t('購入'))}</button>`));
  }

  /** 買える水槽（特注で建造した水槽は出さない。同じ物はレイアウトのコピーで増やせる） */
  _available(row) {
    return this._cards(TANK_DEFS.filter((d) => !d.id.startsWith('cx_')).map((d) => (d.requiredStage > this._level ? this._row(d, `${icon('lock', 12)} ${t('ステージ{0}で解放', [d.requiredStage])}`, '', true) : row(d))).join(''));
  }

  _tick() {
    if (!this.view) return;
    let finished = false;
    this.el.querySelectorAll('[data-until]').forEach((s) => {
      const left = Math.ceil((+s.dataset.until - Date.now()) / 1000);
      if (left <= 0) finished = true;
      s.textContent = fmtLeft(Math.max(0, left));
    });
    if (finished) this.render(); // 帰還・完成を表示に反映
    else if (this.panels[this.view]?.live && ++this._beat % 3 === 0) this.render(); // 満足度などを更新
  }

  _act(act, id, b) {
    const def = TANK_DEFS.find((d) => d.id === id);
    if (act === 'close') return this.close();
    if (act === 'open-build') return this.openPanel('build');
    if (act === 'build-back') return this.openStore(0, 'tank');
    if (act === 'go-store') return this.openStore(+id);
    if (act === 'st-tab') {
      this.shopTab = id;
      return this.render();
    }
    if (act === 'tab') {
      this.view = id;
      this.creatureView.picking = null;
      return this.render();
    }
    // 開いている画面へ渡す（アイテムのタブはそれぞれの画面へ）
    const target = this.panels[this.view]?.view ?? { stock: this.stockView, diashop: this.panels.store.view }[this.view] ?? this.creatureView;
    if (target.act(act, id, b, () => this.view && this.render())) return this.render();
    if (act === 'place') {
      this.close();
      return this.onPlace(id);
    }
    if (act === 'buy' && this.economy.spend(def.price)) {
      this.inventory.add(id);
      this.toast(t('{0} を購入しました', [def.name]));
    }
  }
}
