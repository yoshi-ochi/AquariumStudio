import { CREATURES, getCreature } from '../expedition/creatureData.js';
import { PEN, PEN_N, sectionSize } from '../building/seaPen.js';
import { creatureGrid, qtyPanel, updateQty, creatureInfo } from './creatureGrid.js';
import { coin as yen } from './currency.js';
import { jobHtml, boostButton, timeNote } from '../building/builder.js';
import { PEN_UNLOCK_SECONDS, PEN_CELL_SECONDS } from '../management/buildTimes.js';
import { LOCALE, t } from '../i18n/i18n.js';

const num = (n) => Math.round(n).toLocaleString(LOCALE);
const HUES = [150, 40, 280, 340, 90, 20, 200, 120, 60, 310];

/**
 * 屋外生け簀の画面：解放、区画づくり（5m 格子の2点を選ぶ）、区画の形の変更・撤去、区画ごとの生き物の出し入れ。
 * 生き物は水槽・プール・保護区と同じ4列のブロック（creatureGrid）で選び、数を選んで入れる・戻す。
 */
export class SeaPenView {
  constructor({ pen, economy, expeditions, previews, toast, onLook, builder }) {
    Object.assign(this, { pen, economy, expeditions, previews, toast, onLook, builder });
    this.anchor = null; // 区画の1点目 [i, j]
    this.pending = null; // 作る（変える）前の長方形
    this.sel = null; // 選んでいる区画の id
    this.editing = null; // 形を変えている区画の id
    this.pick = null; // ブロックで選んでいる生き物
    this.qty = 1;
    this.confirmAll = false; // 「すべて撤去」の確認中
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
    if (this.editing && !this.pen.getSection(this.editing)) this.editing = null;
    if (this.sel && !this.pen.getSection(this.sel)) this.sel = null;
    const s = this.sel && !this.editing && this.pen.getSection(this.sel);
    const cellJob = this.builder.job('penCell');
    const hint = this.editing
      ? t('区画の新しい形を、対角になる2マスで選んでください（もとの区画と重なってかまいません。新しく網を張るマスの分だけ費用と時間がかかります）。')
      : t('空いているマスを2つタップすると、その2点を対角にした区画を作れます（1マス {0}m・費用 {1}/マス）。区画をタップすると生き物を出し入れできます。', [PEN.cell, yen(PEN.cellCost)]);
    return `<div class="gs-btns"><button data-act="pen-look" class="primary">${t('生け簀を見る')}</button></div>
      <p class="gs-empty">${hint}</p>
      ${cellJob ? `<div class="gs-row"><div class="gs-info"><b>${cellJob.label}</b>${jobHtml(cellJob)}</div>${boostButton(cellJob)}</div>` : ''}${this._grid()}${this._pending()}${s ? this._section(s) : this._layoutTools()}`;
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
        const on = s && (s.id === this.sel || s.id === this.editing);
        const cls = `${s ? 'sec' : ''}${on ? ' sel' : ''}${s && s.id === this.editing ? ' edit' : ''}${inPending ? ' pend' : ''}${anchor ? ' anchor' : ''}`;
        cells.push(`<button class="sp-cell ${cls}"${style} data-act="pen-cell" data-id="${i}:${j}" aria-label="${t('{0}列{1}行', [i + 1, j + 1])}"></button>`);
      }
    }
    return `<div class="sp-grid">${cells.join('')}</div>`;
  }

  _pending() {
    const cancel = `<button data-act="pen-cancel">${t('やめる')}</button>`;
    if (this.anchor && !this.pending) return `<p class="gs-empty">${t('もう1つのマスをタップしてください。')}${cancel}</p>`;
    if (!this.pending) return this.editing ? `<div class="gs-btns">${cancel}</div>` : '';
    const r = this.pending;
    const { w, d } = sectionSize(r);
    const cap = w * d * PEN.slotsPerM2;
    const cost = this.pen.buildCost(r, this.editing);
    const cells = this.pen.newCells(r, this.editing);
    const s = this.editing && this.pen.getSection(this.editing);
    const over = s ? Math.max(0, this.pen.used(s) - cap) : 0;
    const title = s ? t('区画を {0}m×{1}m に変更', [w, d]) : t('新しい区画 {0}m×{1}m', [w, d]);
    const label = s ? t('変える {0}{1}', [yen(cost), timeNote(cells * PEN_CELL_SECONDS)]) : t('作る {0}{1}', [yen(cost), timeNote(cells * PEN_CELL_SECONDS)]);
    const warn = over ? `<em class="gs-alert">${t('狭くすると生き物が入りきりません（{0}枠 多い）。先に生き物を戻してください', [num(over)])}</em>` : '';
    return `<div class="gs-row wrap"><div class="gs-info"><b>${title}</b><small>${t('収容枠 {0} ・ 水深 {1}m', [num(cap), PEN.depth])}</small>${warn}</div>
      <div class="gs-btns"><button data-act="pen-build" class="primary" ${!over && this.economy.canAfford(cost) ? '' : 'disabled'}>${label}</button>${cancel}</div></div>`;
  }

  /** 区画を選んでいないとき：区切りをまとめて片づける */
  _layoutTools() {
    if (this.editing || this.anchor || !this.pen.sections.length) return '';
    if (!this.confirmAll) return `<div class="gs-btns"><button data-act="pen-clear" class="danger">${t('区画をすべて撤去')}</button></div>`;
    return `<div class="gs-row wrap"><div class="gs-info"><b>${t('{0}区画をすべて撤去しますか？', [this.pen.sections.length])}</b><small>${t('中の生き物は在庫に戻ります。網の費用は戻りません。')}</small></div>
      <div class="gs-btns"><button data-act="pen-clear-ok" class="danger">${t('撤去する')}</button><button data-act="pen-clear-no">${t('やめる')}</button></div></div>`;
  }

  _section(s) {
    const { w, d } = sectionSize(s);
    const ex = this.expeditions;
    // 区画にいる種が先、そのあと在庫のレア度の高い順。左上に在庫、右下に「展示 n」
    const list = CREATURES.filter((c) => s.creatures[c.id] > 0 || ex.count(c.id) > 0)
      .sort((a, b) => (s.creatures[b.id] > 0) - (s.creatures[a.id] > 0) || b.rarity - a.rarity);
    if (this.pick && !list.some((c) => c.id === this.pick)) this.pick = null;
    const items = list.map((c) => ({ id: c.id, n: ex.count(c.id), shown: s.creatures[c.id] ?? 0 }));
    const grid = items.length
      ? creatureGrid(this.previews, items, { sel: this.pick, panel: this.pick ? this._pickPanel(s, this.pick) : '', shownLow: true })
      : `<p class="gs-empty">${t('在庫に生き物がいません。')}</p>`;
    return `<h4 class="gs-sub">${t('区画 {0}m×{1}m ・ 収容 {2}/{3}枠', [w, d, num(this.pen.used(s)), num(this.pen.capacity(s))])}</h4>
      <p class="gs-empty">${t('生き物をタップして、数を選んで入れたり戻したりします。')}</p>${grid}
      <div class="gs-btns sp-tools"><button data-act="pen-edit">${t('区画の形を変える')}</button><button data-act="pen-remove" class="danger">${t('区画を撤去（生き物は在庫へ）')}</button><button data-act="pen-close">${t('閉じる')}</button></div>`;
  }

  /** 入れられる匹数。この区画を狭める工事中なら、狭めたあとの広さで数える */
  _fit(s, id) {
    let room = this.pen.room(s, id);
    const job = this.builder.job('penCell');
    if (job?.data?.edit === s.id) {
      const { w, d } = sectionSize(job.data);
      room = Math.min(room, Math.max(0, Math.floor((w * d * PEN.slotsPerM2 - this.pen.used(s)) / (getCreature(id)?.slots ?? 1))));
    }
    return Math.min(this.expeditions.count(id), room);
  }

  /** ブロックをタップしたときのカード：数を選んで入れる・戻す */
  _pickPanel(s, id) {
    const have = this.expeditions.count(id);
    const inn = s.creatures[id] ?? 0;
    const fit = this._fit(s, id);
    const back = inn ? `<div class="gs-btns pool-back"><button data-act="pen-out" data-id="${id}:1" data-repeat>${t('1匹戻す')}</button><button data-act="pen-out" data-id="${id}:${inn}">${t('全部戻す（{0}匹）', [num(inn)])}</button></div>` : '';
    return qtyPanel({
      title: getCreature(id)?.name ?? id, info: creatureInfo(id, t('在庫 {0} ・ 展示 {1}', [num(have), num(inn)])), max: Math.max(1, fit), qty: this.qty,
      buttons: [{ act: 'pen-in', id: `${id}:{n}`, label: t('{n}匹 入れる'), primary: true, disabled: fit < 1 }],
      after: back,
    });
  }

  /** 数のスライダー（再描画しない） */
  input(el) {
    if (el.dataset.field === 'cg-qty') this.qty = updateQty(el);
  }

  act(act, id) {
    if (act === 'build-boost') {
      const [kind, jid] = id.split('|');
      this.builder.boost(kind, jid);
      return true;
    }
    if (act === 'cg-pick') {
      const cid = id.includes('|') ? id.split('|')[1] : id;
      [this.pick, this.qty] = [this.pick === cid ? null : cid, 1];
      return true;
    }
    if (act === 'cg-qty') return (this.qty = +id), true;
    if (!act.startsWith('pen-')) return false;
    const pen = this.pen;
    if (act !== 'pen-clear') this.confirmAll = false;
    if (act === 'pen-unlock') this.builder.orderPen();
    else if (act === 'pen-look') this.onLook();
    else if (act === 'pen-cancel') this.anchor = this.pending = this.editing = null;
    else if (act === 'pen-close') [this.sel, this.pick] = [null, null];
    else if (act === 'pen-cell') this._cell(id.split(':').map(Number));
    else if (act === 'pen-edit') [this.editing, this.anchor, this.pending, this.pick] = [this.sel, null, null, null];
    else if (act === 'pen-build') {
      if (this.pending) this.builder.orderPenCell(this.pending, this.editing);
      this.anchor = this.pending = this.editing = null;
    } else if (act === 'pen-in' || act === 'pen-out') {
      this._move(id, act === 'pen-in');
      this.qty = 1;
    } else if (act === 'pen-remove') {
      this._giveBack(pen.removeSection(this.sel));
      [this.sel, this.pick] = [null, null];
    } else if (act === 'pen-clear') this.confirmAll = true;
    else if (act === 'pen-clear-ok') {
      const n = pen.sections.length;
      this._giveBack(pen.removeAll());
      [this.sel, this.pick] = [null, null];
      this.toast(t('{0}区画を撤去しました', [n]));
    }
    return true;
  }

  _giveBack(back) {
    for (const [cid, n] of Object.entries(back)) this.expeditions.give(cid, n);
  }

  _cell([i, j]) {
    const s = this.pen.sectionAt(i, j);
    const editing = this.editing;
    if (!editing && s && !this.anchor) {
      if (this.sel !== s.id) [this.pick, this.qty] = [null, 1];
      this.sel = s.id;
      this.pending = null;
      return;
    }
    if (s && s.id !== editing) return this.toast(t('ほかの区画と重なっています'), { error: true });
    if (!this.anchor || this.pending) {
      this.anchor = [i, j];
      this.pending = null;
      if (!editing) this.sel = null;
      return;
    }
    const r = this.pen.rectOf(this.anchor, [i, j], editing);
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
      const m = Math.min(n, this._fit(s, id));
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
