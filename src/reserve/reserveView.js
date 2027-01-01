import { confirmAttr } from '../ui/confirmClick.js';
import { ib } from '../ui/iconBtn.js';
import { CREATURES, getCreature } from '../expedition/creatureData.js';
import { creatureThumb } from '../ui/creatureThumb.js';
import { qtyPanel, creatureInfo } from '../ui/creatureGrid.js';
import { CreatureBrowser } from '../ui/creatureBrowser.js';
import { coin } from '../ui/currency.js';
import { jobHtml, boostButton, timeNote } from '../building/builder.js';
import { PARCELS, getParcel, RESERVE_LEVEL, PARCEL_BUILD_SECONDS, MAX_BONUS } from './reserveData.js';
import { canProtect, fitText } from './parcelFit.js';
import { LOCALE, t } from '../i18n/i18n.js';

const num = (n) => Math.round(n).toLocaleString(LOCALE);
const KIND = { sea: t('海域'), fresh: t('淡水域'), land: t('陸域') };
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
    this.list = new CreatureBrowser({ previews, expeditions });
  }

  html() {
    const r = this.reserve;
    const level = this.economy.stage.level;
    if (!r.available) return `<p class="gs-empty">${t('水族館レベル{0}「{1}」に昇格すると、自前の環境保護区を作れます（現在 Lv{2}）。区画ごとに海域・陸域を整備し、クジラや大型の生き物を保護します。', [RESERVE_LEVEL, t('環境保護区をもつ水族館'), level])}</p>`;
    const s = r.stats();
    const sum = `<div class="st-sum"><div class="st-head"><b>${t('環境保護区')}</b><small>${t('区画 {0}/{1}', [r.openParcels.length, PARCELS.length])}</small></div>
      <small>${t('維持費 毎時 {0} ・ エコツアー収入 毎時 {1}', [coin(s.upkeep), coin(s.eco)])}</small>
      <small><b>${t('差し引き 毎時 {0}{1}', [s.net >= 0 ? '−' : '＋', coin(Math.abs(s.net))])}</b></small>
      <small>${t('保護の貢献度 {0} ・ 水族館の来館者 +{1}（最大 +{2}）', [num(s.contribution), pct(s.bonus), pct(MAX_BONUS)])}</small>
      ${r.state.unpaid ? `<em class="gs-alert">${t('維持費が払えていません。コインが足りない間は来館者が増えません')}</em>` : ''}</div>`;
    const cell = (p) => {
      const open = r.isOpen(p.id);
      const job = this.builder.job('reserve', p.id);
      const ids = Object.keys(r.creaturesOf(p.id));
      const icons = ids.slice(0, 3).map((id) => creatureThumb(this.previews, id)).join('');
      return `<button class="rv-cell ${p.kind} ${open ? 'open' : ''} ${this.sel === p.id ? 'sel' : ''}" data-act="rv-pick" data-id="${p.id}"><b>${p.name}</b><span class="rv-icons">${icons}</span><small>${job ? t('工事中') : open ? t('{0}匹{1}', [num(r.count(p.id)), p.field ? t(' ・ 入る') : '']) : t('未整備')}</small></button>`;
    };
    const row = (kind) => PARCELS.filter((p) => p.kind === kind).map(cell).join('');
    const map = `<div class="rv-map"><div class="rv-sea">${row('sea')}</div><div class="rv-fresh">${row('fresh')}</div><div class="rv-land">${row('land')}</div></div>`;
    return `${sum}<p class="gs-empty">${t('上から海域・淡水域・陸域です。区画をタップして整備します。整備が済んだ区画はタップで中に入れます（泳いで見て回り、中で生き物を追加します）。')}</p>${map}${this.sel ? this._parcel(getParcel(this.sel)) : ''}`;
  }

  /** フィールドの中で出す一覧：その区画の生き物と、在庫から入れられる生き物 */
  parcelHtml(id) {
    if (this.sel !== id) this.list.reset(); // 入った区画にいる種のジャンルから
    this.sel = id;
    return this._parcel(getParcel(id), true);
  }

  _parcel(p, inField = false) {
    const r = this.reserve;
    const job = this.builder.job('reserve', p.id);
    const head = inField ? '' : `<h4 class="gs-sub">${p.name}（${KIND[p.kind]}）</h4><p class="gs-empty">${t('{0} ・ 維持費 毎時 {1}', [p.text, coin(p.upkeep)])}</p>`;
    if (job) return `${head}<div class="gs-row"><div class="gs-info"><b>${t('整備中')}</b>${jobHtml(job)}</div>${boostButton(job)}</div>`;
    if (!r.isOpen(p.id)) {
      return `${head}<button data-act="rv-open" data-id="${p.id}" class="primary tv-wide" ${this.economy.canAfford(p.cost) ? '' : 'disabled'}>${ib('hammer', t('整備する'), `${coin(p.cost)}${timeNote(PARCEL_BUILD_SECONDS)}`)}</button>`;
    }
    // 在庫にいてこの区画に合う種（parcelFit.js）と、区画にいる種。左上に在庫、右下に「保護 n」
    const ex = this.expeditions;
    const inside = r.creaturesOf(p.id);
    const ids = CREATURES.filter((c) => inside[c.id] > 0 || (ex.count(c.id) > 0 && canProtect(p, c.id))).map((c) => c.id);
    const grid = this.list.html(ids, { count: (id) => ex.count(id), shown: (id) => inside[id] ?? 0, panel: (id) => this._pickPanel(p, id), grid: { shownLabel: t('保護'), shownLow: true } })
      || `<p class="gs-empty">${t('この区画で保護できる生き物が在庫にいません。')}</p>`;
    const body = `<p class="gs-empty">${fitText(p)}${t('数に上限はありません。アルビノなどの色違いは入れません。生き物をタップして、数を選んで入れたり戻したりします。')}</p>${grid}`;
    return inField ? body : `${head}<h4 class="gs-sub">${t('保護している生き物（{0}匹）', [num(r.count(p.id))])}</h4>${body}`;
  }

  /** ブロックをタップしたときのカード：数を選んで保護する・戻す */
  _pickPanel(p, id) {
    const ex = this.expeditions;
    const have = ex.count(id);
    const fit = have - ex.variantTotal(id);
    const inn = this.reserve.creaturesOf(p.id)[id] ?? 0;
    const back = inn ? `<div class="gs-btns rv-back"><button data-act="rv-out" data-id="${id}:1" data-repeat>${ib('out', t('1匹戻す'), 1)}</button><button data-act="rv-out" data-id="${id}:${inn}" ${confirmAttr({ title: t('全部戻す'), text: t('{0}を{1}匹、在庫に戻します。', [getCreature(id).name, num(inn)]), ok: t('全部戻す'), danger: false })}>${ib('outAll', t('全部戻す（{0}匹）', [num(inn)]), num(inn))}</button></div>` : '';
    return qtyPanel({
      title: getCreature(id)?.name ?? id, info: creatureInfo(id, t('在庫 {0} ・ 保護 {1}', [num(have), num(inn)])), max: Math.max(1, fit), qty: this.list.qty,
      buttons: [{ act: 'rv-in', id: `${id}:{n}`, icon: 'put', label: t('{n}匹 保護する'), primary: true, disabled: fit < 1 || !canProtect(p, id) }],
      after: back,
    });
  }

  /** 数のスライダー（再描画しない） */
  input(el) {
    this.list.input(el);
  }

  act(act, id) {
    if (this.list.act(act, id)) return true;
    if (act === 'rv-pick') {
      // フィールドのある区画は、整備が済んでいれば中に入る
      if (getParcel(id)?.field && this.reserve.isOpen(id) && this.onEnter) return this.onEnter(id), true;
      this.sel = this.sel === id ? null : id;
      this.list.reset();
    }
    else if (act === 'rv-open') this.builder.orderReserve(id);
    else if (act === 'build-boost') {
      const [kind, jid] = id.split('|');
      this.builder.boost(kind, jid);
    } else if (act === 'rv-in' || act === 'rv-out') {
      this._move(id, act === 'rv-in');
      this.list.qty = 1;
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
      if (m < n) this.toast(t('保持枠が足りないため、入る分だけ戻しました'), { error: m === 0 });
      const got = r.take(p.id, id, m);
      if (got) ex.give(id, got);
    }
  }
}
