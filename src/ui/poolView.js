import { CREATURES, getCreature } from '../expedition/creatureData.js';
import { creatureGrid, qtyPanel, updateQty, creatureInfo } from './creatureGrid.js';
import { LOCALE, t } from '../i18n/i18n.js';

const num = (n) => Math.round(n).toLocaleString(LOCALE);

/**
 * イルカプールの展示の画面：在庫とプールの生き物を4列のブロックで並べる（左上に在庫、右上に「展示 n」）。
 * タップでその行の下にカード（数を選んで入れる・プールから戻す）。
 * pool: DolphinPool（creatures / capacity / used / room(id) / add / take）
 */
export class PoolView {
  constructor({ pool, expeditions, previews, toast }) {
    Object.assign(this, { pool, expeditions, previews, toast });
    this.sel = null;
    this.qty = 1;
  }

  html() {
    const p = this.pool;
    const ex = this.expeditions;
    // 在庫があるか、プールに入っている種（レア度の高い順）
    const list = CREATURES.filter((c) => ex.count(c.id) > 0 || p.creatures[c.id] > 0).sort((a, b) => b.rarity - a.rarity);
    if (this.sel && !list.some((c) => c.id === this.sel)) this.sel = null;
    const items = list.map((c) => ({ id: c.id, n: ex.count(c.id), shown: p.creatures[c.id] ?? 0 }));
    const grid = items.length ? creatureGrid(this.previews, items, { sel: this.sel, panel: this.sel ? this._panel(this.sel) : '' }) : `<p class="gs-empty">${t('在庫に生き物がいません。')}</p>`;
    return `<p class="gs-empty">${t('観客席のあるショープール。生き物をタップして、プールに入れたり戻したりします。')}</p>
      <h4 class="gs-sub">${t('収容 {0}/{1}枠', [num(p.used), num(p.capacity)])}</h4>${grid}`;
  }

  _panel(id) {
    const c = getCreature(id);
    const have = this.expeditions.count(id);
    const inPool = this.pool.creatures[id] ?? 0;
    const fit = Math.min(have, this.pool.room(id));
    const back = inPool ? `<div class="gs-btns pool-back"><button data-act="pool-out" data-id="${id}:1" data-repeat>${t('1匹戻す')}</button><button data-act="pool-out" data-id="${id}:${inPool}">${t('全部戻す（{0}匹）', [inPool])}</button></div>` : '';
    return qtyPanel({
      title: c.name, info: creatureInfo(id, t('在庫 {0} ・ プールに {1}', [have, inPool])), max: Math.max(1, fit), qty: this.qty,
      buttons: [{ act: 'pool-in', id: `${id}:{n}`, label: t('{n}匹 プールに入れる'), primary: true, disabled: fit < 1 }],
      after: back,
    });
  }

  /** 数のスライダー（再描画しない） */
  input(el) {
    if (el.dataset.field === 'cg-qty') this.qty = updateQty(el);
  }

  act(act, id) {
    if (act === 'cg-pick') {
      const cid = id.includes('|') ? id.split('|')[1] : id;
      this.sel = this.sel === cid ? null : cid;
      this.qty = 1;
      return true;
    }
    if (act === 'cg-qty') return (this.qty = +id), true;
    if (!act.startsWith('pool-')) return false;
    const [cid, k] = id.split(':');
    const n = Math.max(0, Number(k) || 0);
    if (act === 'pool-in') {
      const m = Math.min(n, this.expeditions.count(cid), this.pool.room(cid));
      if (m > 0 && this.expeditions.take(cid, m)) this.pool.add(cid, m);
      this.qty = 1;
    } else if (act === 'pool-out') {
      const room = Math.floor((this.expeditions.getCapacity() - this.expeditions.usedSlots) / (getCreature(cid)?.slots ?? 1));
      const m = Math.min(n, Math.max(0, room));
      if (m < n) this.toast(t('保持枠が足りないため、入る分だけ戻しました'), { error: m === 0 });
      const got = this.pool.take(cid, m);
      if (got) this.expeditions.give(cid, got);
    }
    return true;
  }
}
