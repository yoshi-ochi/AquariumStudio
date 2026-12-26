import { CREATURES, getCreature } from '../expedition/creatureData.js';
import { dishPrice } from './creatureView.js';
import { qtyPanel, creatureInfo } from './creatureGrid.js';
import { CreatureBrowser } from './creatureBrowser.js';
import { coin as yen, coinText } from './currency.js';
import { t } from '../i18n/i18n.js';

/**
 * 食堂の画面：在庫の生き物を料理として提供して売上にする（店舗運営の［食堂］のタブ。館内の食堂をタップしても開く）。
 * 生き物はほかの画面と同じく図鑑の分類で選び、皿数を選んで出す（同じレア度の中は値段の高い順）
 */
export class DinerView {
  constructor({ expeditions, economy, previews, isOpen, toast }) {
    Object.assign(this, { expeditions, economy, previews, isOpen, toast });
    this.list = new CreatureBrowser({ previews, expeditions });
  }

  html() {
    if (!this.isOpen()) return `<p class="gs-empty">${t('館内エリアで食堂を開くと、料理を提供できます。')}</p>`;
    const ex = this.expeditions;
    const ids = CREATURES.filter((c) => ex.count(c.id) > 0).map((c) => c.id);
    const grid = this.list.html(ids, { count: (id) => ex.count(id), rank: (id) => dishPrice(getCreature(id)), panel: (id) => this._panel(id) }) || `<p class="gs-empty">${t('在庫に生き物がいません。')}</p>`;
    return `<p class="gs-empty">${t('提供口から、在庫の生き物を料理として出します。提供した生き物は在庫から減ります。')}</p>${grid}`;
  }

  _panel(id) {
    const c = getCreature(id);
    const have = this.expeditions.count(id);
    return qtyPanel({
      title: c.name, info: creatureInfo(id, t('在庫 {0} ・ 1皿 {1}', [have, yen(dishPrice(c))])), max: Math.max(1, have), qty: this.list.qty,
      buttons: [{ act: 'diner-serve', id: `${id}:{n}`, icon: 'dish', val: '{n} ・ {yen}', label: t('{n}皿 提供 {yen}'), unit: dishPrice(c), primary: true, disabled: have < 1 }],
    });
  }

  /** 数のスライダー（再描画しない） */
  input(el) {
    this.list.input(el);
  }

  act(act, id) {
    if (this.list.act(act, id)) return true;
    if (act !== 'diner-serve') return false;
    const [cid, k] = id.split(':');
    const c = getCreature(cid);
    const n = Math.min(Number(k) || 1, this.expeditions.count(cid));
    this.list.qty = 1;
    if (!c || n <= 0 || !this.isOpen() || !this.expeditions.take(cid, n)) return true;
    this.economy.earn(dishPrice(c) * n);
    this.toast(t('{0}を{1}匹、食堂で提供しました（+{2}）', [c.name, n, coinText(dishPrice(c) * n)]));
    return true;
  }
}
