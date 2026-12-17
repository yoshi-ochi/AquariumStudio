import { CREATURES, getCreature } from '../expedition/creatureData.js';
import { creatureThumb } from '../ui/creatureThumb.js';
import { creatureGrid, qtyPanel, updateQty, creatureInfo } from '../ui/creatureGrid.js';
import { coin } from '../ui/currency.js';
import { jobHtml, boostButton, timeNote } from '../building/builder.js';
import { PARCELS, getParcel, RESERVE_LEVEL, PARCEL_BUILD_SECONDS, MAX_BONUS, canProtect } from './reserveData.js';
import { LOCALE } from '../i18n/i18n.js';

const num = (n) => Math.round(n).toLocaleString(LOCALE);
const pct = (x) => `${Math.round(x * 100)}%`;

/**
 * 環境保護区の画面：収支と効果・区画の地図・選んだ区画の生き物の出し入れ。
 * フィールドのある区画（reserveData.js の field）は、整備が済んでいればカードをタップするとフィールドに入る（onEnter）。
 * フィールドの中の「生き物を追加」も、この画面の区画の一覧（parcelHtml）と操作（act）を使う
 */
export class ReserveView {
  constructor({ reserve, expeditions, economy, previews, builder, toast, onEnter }) {
    Object.assign(this, { reserve, expeditions, economy, previews, builder, toast, onEnter });
    this.sel = null; // 選んでいる区画
    this.pick = null; // 区画の一覧で選んでいる生き物
    this.qty = 1;
  }

  html() {
    const r = this.reserve;
    const level = this.economy.stage.level;
    if (!r.available) return `<p class="gs-empty">水族館レベル${RESERVE_LEVEL}「${'環境保護区をもつ水族館'}」に昇格すると、自前の環境保護区を作れます（現在 Lv${level}）。区画ごとに海域・陸域を整備し、クジラや大型の生き物を保護します。</p>`;
    const s = r.stats();
    const sum = `<div class="st-sum"><div class="st-head"><b>環境保護区</b><small>区画 ${r.openParcels.length}/${PARCELS.length}</small></div>
      <small>維持費 毎時 ${coin(s.upkeep)} ・ エコツアー収入 毎時 ${coin(s.eco)}</small>
      <small><b>差し引き 毎時 ${s.net >= 0 ? '−' : '＋'}${coin(Math.abs(s.net))}</b></small>
      <small>保護の貢献度 ${num(s.contribution)} ・ 水族館の来館者 +${pct(s.bonus)}（最大 +${pct(MAX_BONUS)}）</small>
      ${r.state.unpaid ? '<em class="gs-alert">維持費が払えていません。コインが足りない間は来館者が増えません</em>' : ''}</div>`;
    const cell = (p) => {
      const open = r.isOpen(p.id);
      const job = this.builder.job('reserve', p.id);
      const ids = Object.keys(r.creaturesOf(p.id));
      const icons = ids.slice(0, 3).map((id) => creatureThumb(this.previews, id)).join('');
      return `<button class="rv-cell ${p.kind} ${open ? 'open' : ''} ${this.sel === p.id ? 'sel' : ''}" data-act="rv-pick" data-id="${p.id}"><b>${p.name}</b><span class="rv-icons">${icons}</span><small>${job ? '工事中' : open ? `${num(r.count(p.id))}匹${p.field ? ' ・ 入る' : ''}` : '未整備'}</small></button>`;
    };
    const row = (kind) => PARCELS.filter((p) => p.kind === kind).map(cell).join('');
    const map = `<div class="rv-map"><div class="rv-sea">${row('sea')}</div><div class="rv-land">${row('land')}</div></div>`;
    return `${sum}<p class="gs-empty">上の8区画が海域、下の4区画が陸域です。区画をタップして整備します。入り江・サンゴ礁の海・海藻の森・外洋は、整備が済むとタップで中に入れます（泳いで見て回り、中で生き物を追加します）。</p>${map}${this.sel ? this._parcel(getParcel(this.sel)) : ''}`;
  }

  /** フィールドの中で出す一覧：その区画の生き物と、在庫から入れられる生き物 */
  parcelHtml(id) {
    if (this.sel !== id) [this.pick, this.qty] = [null, 1];
    this.sel = id;
    return this._parcel(getParcel(id), true);
  }

  _parcel(p, inField = false) {
    const r = this.reserve;
    const job = this.builder.job('reserve', p.id);
    const head = inField ? '' : `<h4 class="gs-sub">${p.name}（${p.kind === 'sea' ? '海域' : '陸域'}）</h4><p class="gs-empty">${p.text} ・ 維持費 毎時 ${coin(p.upkeep)}</p>`;
    if (job) return `${head}<div class="gs-row"><div class="gs-info"><b>整備中</b>${jobHtml(job)}</div>${boostButton(job)}</div>`;
    if (!r.isOpen(p.id)) {
      return `${head}<button data-act="rv-open" data-id="${p.id}" class="primary tv-wide" ${this.economy.canAfford(p.cost) ? '' : 'disabled'}>整備する ${coin(p.cost)}${timeNote(PARCEL_BUILD_SECONDS)}</button>`;
    }
    // 在庫にいて保護できる種と、区画にいる種を4列のブロックで（区画にいる種が先、そのあとレア度の高い順）。左上に在庫、右上に「保護 n」
    const ex = this.expeditions;
    const inside = r.creaturesOf(p.id);
    const list = CREATURES.filter((c) => inside[c.id] > 0 || (ex.count(c.id) > 0 && canProtect(p, c.id)))
      .sort((a, b) => (inside[b.id] > 0) - (inside[a.id] > 0) || b.rarity - a.rarity);
    if (this.pick && !list.some((c) => c.id === this.pick)) this.pick = null;
    const items = list.map((c) => ({ id: c.id, n: ex.count(c.id), shown: inside[c.id] ?? 0 }));
    const grid = items.length
      ? creatureGrid(this.previews, items, { sel: this.pick, panel: this.pick ? this._pickPanel(p, this.pick) : '', shownLabel: '保護', shownLow: true })
      : '<p class="gs-empty">この区画で保護できる生き物が在庫にいません。</p>';
    const hint = p.kind === 'sea' ? '海の生き物を保護できます（川・湖の生き物は大型のものだけ）。数に上限はありません' : '陸や水辺で暮らす生き物と、産卵に上陸するウミガメを保護できます';
    const body = `<p class="gs-empty">${hint}。アルビノなどは入れません。生き物をタップして、数を選んで入れたり戻したりします。</p>${grid}`;
    return inField ? body : `${head}<h4 class="gs-sub">保護している生き物（${num(r.count(p.id))}匹）</h4>${body}`;
  }

  /** ブロックをタップしたときのカード：数を選んで保護する・戻す */
  _pickPanel(p, id) {
    const ex = this.expeditions;
    const have = ex.count(id);
    const fit = have - ex.variantTotal(id);
    const inn = this.reserve.creaturesOf(p.id)[id] ?? 0;
    const ok = canProtect(p, id);
    const back = inn ? `<div class="gs-btns rv-back"><button data-act="rv-out" data-id="${id}:1" data-repeat>1匹戻す</button><button data-act="rv-out" data-id="${id}:${inn}">全部戻す（${num(inn)}匹）</button></div>` : '';
    return qtyPanel({
      title: getCreature(id)?.name ?? id, info: creatureInfo(id, `在庫 ${num(have)} ・ 保護 ${num(inn)}`), max: Math.max(1, fit), qty: this.qty,
      buttons: [{ act: 'rv-in', id: `${id}:{n}`, label: '{n}匹 保護する', primary: true, disabled: fit < 1 || !ok }],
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
      [this.pick, this.qty] = [this.pick === cid ? null : cid, 1];
      return true;
    }
    if (act === 'cg-qty') return (this.qty = +id), true;
    if (act === 'rv-pick') {
      // フィールドのある区画は、整備が済んでいれば中に入る
      if (getParcel(id)?.field && this.reserve.isOpen(id) && this.onEnter) return this.onEnter(id), true;
      this.sel = this.sel === id ? null : id;
      [this.pick, this.qty] = [null, 1];
    }
    else if (act === 'rv-open') this.builder.orderReserve(id);
    else if (act === 'build-boost') {
      const [kind, jid] = id.split('|');
      this.builder.boost(kind, jid);
    } else if (act === 'rv-in' || act === 'rv-out') {
      this._move(id, act === 'rv-in');
      this.qty = 1;
    }
    else return false;
    return true;
  }

  /** 在庫と区画のあいだで動かす（アルビノなどは動かさない） */
  _move(key, into) {
    const p = this.sel && getParcel(this.sel);
    if (!p) return;
    const [id, k] = key.split(':');
    const n = Math.max(0, Number(k) || 0);
    const ex = this.expeditions;
    const r = this.reserve;
    if (into) {
      const m = Math.min(n, ex.count(id) - ex.variantTotal(id));
      if (m > 0 && canProtect(p, id) && ex.take(id, m)) r.add(p.id, id, m);
    } else {
      const room = Math.floor((ex.getCapacity() - ex.usedSlots) / (getCreature(id)?.slots ?? 1));
      const m = Math.min(n, Math.max(0, room));
      if (m < n) this.toast('保持枠が足りないため、入る分だけ戻しました', { error: m === 0 });
      const got = r.take(p.id, id, m);
      if (got) ex.give(id, got);
    }
  }
}
