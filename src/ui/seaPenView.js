import { CREATURES, getCreature } from '../expedition/creatureData.js';
import { PEN, PEN_N, sectionSize, sectionCells } from '../building/seaPen.js';
import { creatureThumb } from './creatureThumb.js';
import { coin as yen } from './currency.js';
import { jobHtml, boostButton, timeNote } from '../building/builder.js';
import { PEN_UNLOCK_SECONDS, PEN_CELL_SECONDS } from '../management/buildTimes.js';
import { LOCALE, t } from '../i18n/i18n.js';

const num = (n) => Math.round(n).toLocaleString(LOCALE);
const HUES = [150, 40, 280, 340, 90, 20, 200, 120, 60, 310];

/**
 * 屋外生け簀の画面：解放、区画づくり（5m 格子の2点を選ぶ）、区画ごとの生き物の出し入れ。
 */
export class SeaPenView {
  constructor({ pen, economy, expeditions, previews, toast, onLook, builder }) {
    Object.assign(this, { pen, economy, expeditions, previews, toast, onLook, builder });
    this.anchor = null; // 区画の1点目 [i, j]
    this.pending = null; // 作る前の長方形
    this.sel = null; // 選んでいる区画の id
  }

  html() {
    const level = this.economy.stage.level;
    const penJob = this.builder.job('pen', 'pen');
    if (penJob) return `<div class="gs-row"><div class="gs-info"><b>${t('屋外生け簀')}</b>${jobHtml(penJob)}</div>${boostButton(penJob)}</div>`;
    if (!this.pen.unlocked) {
      const ok = this.pen.canUnlock(level) && this.economy.canAfford(PEN.unlockCost);
      return `<p class="gs-empty">${t('本館の右手の海に、{0}m×{1}m の生け簀を作ります。{2}m 単位で自由に区切り、区画ごとに大型の生き物を展示できます。', [PEN.size, PEN.size, PEN.cell])}</p>
        ${level < PEN.unlockLevel ? `<p class="gs-empty">${t('水族館レベル{0}で解放できます（現在 Lv{1}）', [PEN.unlockLevel, level])}</p>` : ''}
        <button data-act="pen-unlock" class="primary tv-wide" ${ok ? '' : 'disabled'}>${t('生け簀を作る {0}{1}', [yen(PEN.unlockCost), timeNote(PEN_UNLOCK_SECONDS)])}</button>`;
    }
    const s = this.sel && this.pen.getSection(this.sel);
    const cellJob = this.builder.job('penCell');
    return `<div class="gs-btns"><button data-act="pen-look" class="primary">${t('生け簀を見る')}</button></div>
      <p class="gs-empty">${t('空いているマスを2つタップすると、その2点を対角にした区画を作れます（1マス {0}m・費用 {1}/マス）。区画をタップすると生き物を出し入れできます。', [PEN.cell, yen(PEN.cellCost)])}</p>
      ${cellJob ? `<div class="gs-row"><div class="gs-info"><b>${t('区画の工事')}</b>${jobHtml(cellJob)}</div>${boostButton(cellJob)}</div>` : ''}${this._grid()}${this._pending()}${s ? this._section(s) : ''}`;
  }

  _grid() {
    const index = new Map(this.pen.sections.map((s, k) => [s.id, k]));
    const cells = [];
    for (let j = 0; j < PEN_N; j++) {
      for (let i = 0; i < PEN_N; i++) {
        const s = this.pen.sectionAt(i, j);
        const p = this.pending;
        const inPending = p && i >= p.x0 && i <= p.x1 && j >= p.z0 && j <= p.z1;
        const anchor = this.anchor && this.anchor[0] === i && this.anchor[1] === j;
        const style = s ? ` style="--h:${HUES[index.get(s.id) % HUES.length]}"` : '';
        const cls = `${s ? 'sec' : ''}${s && s.id === this.sel ? ' sel' : ''}${inPending ? ' pend' : ''}${anchor ? ' anchor' : ''}`;
        cells.push(`<button class="sp-cell ${cls}"${style} data-act="pen-cell" data-id="${i}:${j}" aria-label="${t('{0}列{1}行', [i + 1, j + 1])}"></button>`);
      }
    }
    return `<div class="sp-grid">${cells.join('')}</div>`;
  }

  _pending() {
    if (this.anchor && !this.pending) return `<p class="gs-empty">${t('もう1つのマスをタップしてください。')}<button data-act="pen-cancel">${t('やめる')}</button></p>`;
    if (!this.pending) return '';
    const { w, d } = sectionSize(this.pending);
    const cost = this.pen.buildCost(this.pending);
    return `<div class="gs-row wrap"><div class="gs-info"><b>${t('新しい区画 {0}m×{1}m', [w, d])}</b><small>${t('収容枠 {0} ・ 水深 {1}m', [num(w * d * PEN.slotsPerM2), PEN.depth])}</small></div>
      <div class="gs-btns"><button data-act="pen-build" class="primary" ${this.economy.canAfford(cost) ? '' : 'disabled'}>${t('作る {0}{1}', [yen(cost), timeNote(sectionCells(this.pending) * PEN_CELL_SECONDS)])}</button><button data-act="pen-cancel">${t('やめる')}</button></div></div>`;
  }

  _section(s) {
    const { w, d } = sectionSize(s);
    const used = this.pen.used(s);
    const cap = this.pen.capacity(s);
    const inside = Object.entries(s.creatures).map(([id, n]) => `<div class="gs-row wrap">${creatureThumb(this.previews, id)}<div class="gs-info"><b>${getCreature(id)?.name ?? id} ×${n}</b></div>
      <div class="gs-btns"><button data-act="pen-out" data-id="${id}:1">${t('1匹戻す')}</button><button data-act="pen-out" data-id="${id}:${n}">${t('全部戻す')}</button></div></div>`).join('');
    const owned = CREATURES.filter((c) => this.expeditions.count(c.id) > 0).map((c) => {
      const fit = Math.min(this.expeditions.count(c.id), this.pen.room(s, c.id));
      return `<div class="gs-row wrap">${creatureThumb(this.previews, c.id)}<div class="gs-info"><b>${c.name}</b><small>${t('在庫 {0} ・ 1匹 {1}枠', [this.expeditions.count(c.id), c.slots])}</small></div>
        <div class="gs-btns"><button data-act="pen-in" data-id="${c.id}:1" data-repeat ${fit >= 1 ? '' : 'disabled'}>${t('1匹入れる')}</button><button data-act="pen-in" data-id="${c.id}:${fit}" class="primary" ${fit >= 1 ? '' : 'disabled'}>${t('{0}匹入れる', [fit])}</button></div></div>`;
    }).join('');
    return `<h4 class="gs-sub">${t('区画 {0}m×{1}m ・ 収容 {2}/{3}枠', [w, d, num(used), num(cap)])}</h4>
      ${inside || `<p class="gs-empty">${t('まだ生き物がいません。')}</p>`}
      <h4 class="gs-sub">${t('在庫から入れる')}</h4>${owned || `<p class="gs-empty">${t('在庫に生き物がいません。')}</p>`}
      <div class="gs-btns"><button data-act="pen-remove" class="danger">${t('区画を撤去（生き物は在庫へ）')}</button><button data-act="pen-close">${t('閉じる')}</button></div>`;
  }

  act(act, id) {
    if (act === 'build-boost') {
      const [kind, jid] = id.split('|');
      this.builder.boost(kind, jid);
      return true;
    }
    if (!act.startsWith('pen-')) return false;
    const pen = this.pen;
    if (act === 'pen-unlock') {
      this.builder.orderPen();
    } else if (act === 'pen-look') this.onLook();
    else if (act === 'pen-cancel') this.anchor = this.pending = null;
    else if (act === 'pen-close') this.sel = null;
    else if (act === 'pen-cell') this._cell(id.split(':').map(Number));
    else if (act === 'pen-build') {
      if (this.pending) this.builder.orderPenCell(this.pending);
      this.anchor = this.pending = null;
    } else if (act === 'pen-in') this._move(id, true);
    else if (act === 'pen-out') this._move(id, false);
    else if (act === 'pen-remove') {
      const back = pen.removeSection(this.sel);
      for (const [cid, n] of Object.entries(back)) this.expeditions.give(cid, n);
      this.sel = null;
    }
    return true;
  }

  _cell([i, j]) {
    const s = this.pen.sectionAt(i, j);
    if (s && !this.anchor) {
      this.sel = s.id;
      this.pending = null;
      return;
    }
    if (s) return this.toast(t('ほかの区画と重なっています'), { error: true });
    if (!this.anchor || this.pending) {
      this.anchor = [i, j];
      this.pending = null;
      this.sel = null;
      return;
    }
    const r = this.pen.rectOf(this.anchor, [i, j]);
    if (!r) {
      this.anchor = null;
      return this.toast(t('ほかの区画と重なっています'), { error: true });
    }
    this.pending = r;
  }

  /** 在庫と区画のあいだで生き物を動かす */
  _move(key, into) {
    const s = this.pen.getSection(this.sel);
    if (!s) return;
    const [id, k] = key.split(':');
    const n = Math.max(0, Number(k) || 0);
    if (into) {
      const m = Math.min(n, this.expeditions.count(id), this.pen.room(s, id));
      if (m > 0 && this.expeditions.take(id, m)) this.pen.addCreature(s, id, m);
    } else {
      const room = Math.floor((this.expeditions.getCapacity() - this.expeditions.usedSlots) / (getCreature(id)?.slots ?? 1));
      const m = Math.min(n, Math.max(0, room));
      if (m < n) this.toast(t('保持枠が足りないため、入る分だけ戻しました'), { error: m === 0 });
      const got = this.pen.takeCreature(s, id, m);
      if (got) this.expeditions.give(id, got);
    }
  }
}
