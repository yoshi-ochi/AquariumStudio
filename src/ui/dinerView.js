import { CREATURES, getCreature } from '../expedition/creatureData.js';
import { dishPrice } from './creatureView.js';
import { creatureGrid, qtyPanel, updateQty, creatureInfo } from './creatureGrid.js';
import { coin as yen, coinText } from './currency.js';
import { t } from '../i18n/i18n.js';

/**
 * 食堂の画面：在庫の生き物を料理として提供して売上にする（店舗運営の［食堂］のタブ。館内の食堂をタップしても開く）。
 * 生き物はほかの画面と同じ4列のブロックで選び、皿数を選んで出す
 */
export class DinerView {
  constructor({ expeditions, economy, previews, isOpen, toast }) {
    Object.assign(this, { expeditions, economy, previews, isOpen, toast });
    this.sel = null;
    this.qty = 1;
  }

  html() {
    if (!this.isOpen()) return `<p class="gs-empty">${t('館内エリアで食堂を開くと、料理を提供できます。')}</p>`;
    const ex = this.expeditions;
    const list = CREATURES.filter((c) => ex.count(c.id) > 0).sort((a, b) => dishPrice(b) - dishPrice(a));
    if (this.sel && !list.some((c) => c.id === this.sel)) this.sel = null;
    const items = list.map((c) => ({ id: c.id, n: ex.count(c.id) }));
    const grid = items.length ? creatureGrid(this.previews, items, { sel: this.sel, panel: this.sel ? this._panel(this.sel) : '' }) : `<p class="gs-empty">${t('在庫に生き物がいません。')}</p>`;
    return `<p class="gs-empty">${t('提供口から、在庫の生き物を料理として出します。提供した生き物は在庫から減ります。')}</p>${grid}`;
  }

  _panel(id) {
    const c = getCreature(id);
    const have = this.expeditions.count(id);
    return qtyPanel({
      title: c.name, info: creatureInfo(id, t('在庫 {0} ・ 1皿 {1}', [have, yen(dishPrice(c))])), max: Math.max(1, have), qty: this.qty,
      buttons: [{ act: 'diner-serve', id: `${id}:{n}`, label: t('{n}皿 提供 {yen}'), unit: dishPrice(c), primary: true, disabled: have < 1 }],
    });
  }

  /** 数のスライダー（再描画しない） */
  input(el) {
    if (el.dataset.field === 'cg-qty') this.qty = updateQty(el);
  }

  act(act, id) {
    if (act === 'cg-pick') {
      const cid = id.includes('|') ? id.split('|')[1] : id;
      [this.sel, this.qty] = [this.sel === cid ? null : cid, 1];
      return true;
    }
    if (act === 'cg-qty') return (this.qty = +id), true;
    if (act !== 'diner-serve') return false;
    const [cid, k] = id.split(':');
    const c = getCreature(cid);
    const n = Math.min(Number(k) || 1, this.expeditions.count(cid));
    this.qty = 1;
    if (!c || n <= 0 || !this.isOpen() || !this.expeditions.take(cid, n)) return true;
    this.economy.earn(dishPrice(c) * n);
    this.toast(t('{0}を{1}匹、食堂で提供しました（+{2}）', [c.name, n, coinText(dishPrice(c) * n)]));
    return true;
  }
}
