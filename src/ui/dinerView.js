import { CREATURES } from '../expedition/creatureData.js';
import { dishPrice } from './creatureView.js';
import { creatureThumb } from './creatureThumb.js';
import { coin as yen } from './currency.js';
import { t } from '../i18n/i18n.js';


/** 食堂の画面：在庫の生き物を料理として提供して売上にする（食堂をタップで開く） */
export class DinerView {
  constructor({ expeditions, economy, previews, isOpen }) {
    Object.assign(this, { expeditions, economy, previews, isOpen });
  }

  html() {
    if (!this.isOpen()) return `<p class="gs-empty">${t('館内エリアで食堂を開くと、料理を提供できます。')}</p>`;
    const rows = CREATURES.filter((c) => this.expeditions.count(c.id) > 0).map((c) => {
      const n = this.expeditions.count(c.id);
      return `<div class="gs-row wrap">${creatureThumb(this.previews, c.id)}<div class="gs-info"><b>${c.name}</b><small>${t('在庫 {0} ・ 1皿 {1}', [n, yen(dishPrice(c))])}</small></div>
        <div class="gs-btns"><button data-act="diner-serve" data-id="${c.id}:1" data-repeat>${t('1皿提供')}</button><button data-act="diner-serve" data-id="${c.id}:${n}" class="primary">${t('{0}皿 {1}', [n, yen(dishPrice(c) * n)])}</button></div></div>`;
    }).join('');
    return `<p class="gs-empty">${t('提供口から、在庫の生き物を料理として出します。提供した生き物は在庫から減ります。')}</p>${rows || `<p class="gs-empty">${t('在庫に生き物がいません。')}</p>`}`;
  }

  act(act, id) {
    if (act !== 'diner-serve') return false;
    const [cid, k] = id.split(':');
    const c = CREATURES.find((x) => x.id === cid);
    const n = Math.min(Number(k) || 1, this.expeditions.count(cid));
    if (!c || n <= 0 || !this.isOpen() || !this.expeditions.take(cid, n)) return true;
    this.economy.earn(dishPrice(c) * n);
    return true;
  }
}
