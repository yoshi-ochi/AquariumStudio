import { ib, tabIb, capIb } from './iconBtn.js';
import { creatureThumb } from './creatureThumb.js';
import { creatureGrid, qtyPanel, updateQty, creatureInfo } from './creatureGrid.js';
import { CreatureBrowser } from './creatureBrowser.js';
import { CREATURES, getCreature } from '../expedition/creatureData.js';
import { MAX_PIECES } from '../expedition/growth.js';
import { tankCapacity, usedCapacity, syncLife } from '../expedition/tankLife.js';
import { WATER, ensureCare, feedCost, hasLife, isHungry, predatorConflict, tankHealth, waterMismatch, nextFeedIn, crowdFactor, FEED_INTERVAL } from '../expedition/husbandry.js';
import { tankLabel, defaultTankLabel, cleanTankName } from '../tanks/tankLabel.js';
import { isDry } from '../tanks/waterLevel.js';
import { slugHallBlock } from '../expedition/slugMode.js';
import { needsWater, waterNeed } from '../expedition/waterNeed.js';
import { coin as yen } from './currency.js';
import { tankVariants, addTankVariants, takeTankVariants, takeOneVariant } from '../breeding/variants.js';
import { kindName, kindTexts } from '../breeding/variantKinds.js';
import { modeOf } from '../breeding/breedData.js';
import { fmtLeft } from '../management/buildTimes.js';
import { t as tr } from '../i18n/i18n.js';

/** 在庫・展示の色違いの数の表示と、1匹ずつ出し入れするボタン */
const variantText = (v, id) => kindTexts(id, v).map((s) => tr(' ・ {0}', [s])).join('');
const variantButtons = (v, id, act, suffix, ic) => Object.keys(v).map((k) => ({ act, icon: ic, val: kindName(id, k), id: `${id}:${k}`, label: `${kindName(id, k)}${suffix}` }));
/** ボタンの id（`種id:種類`）を分ける。種類にも「:」が入る（real:black など） */
const splitKind = (key) => [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];

/** 水への依存の説明（水の中の種には出さない） */
const NEED_TEXT = { land: tr('陸の生き物：水を抜いた水槽でも暮らせます'), shore: tr('水辺の生き物：水と陸の両方を使います') };
const needNote = (id) => (NEED_TEXT[waterNeed(id)] ? `<small>${NEED_TEXT[waterNeed(id)]}</small>` : '');
/** この水槽に入れられない理由（入れられるなら空） */
const noWater = (tank, id) => (isDry(tank) && needsWater(id) ? tr('{0} は水が必要です。水位を上げてください', [getCreature(id).name]) : '');

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const span = (s) => (s >= 3600 ? tr('{0}時間{1}分', [Math.floor(s / 3600), Math.floor((s % 3600) / 60)]) : tr('{0}分', [Math.max(1, Math.ceil(s / 60))]));

/**
 * 水槽の編集シート（ホームで水槽をタップしたときと、館内レイアウト編集で水槽を選んだときの共通の画面）。
 *   管理：名前・展示生物の追加と削除・エサやり・水温・掃除
 *   見た目：バックスクリーン・フレーム・底砂・底の光・水槽ライト（HTML と操作は TankCustomizer と共通）
 *   どちらのタブからも水槽内レイアウトの編集へ進める。
 * エサと掃除の処理は既存の CareView / CleanView に任せる。
 */
export class TankView {
  constructor({ manager, expeditions, economy, previews, toast, careView, cleanView, onInterior, onGrow, onChanged, lookHtml, onShare }) {
    Object.assign(this, { manager, expeditions, economy, previews, toast, careView, cleanView, onInterior, onGrow, onChanged, lookHtml, onShare });
    this.tab = 'manage';
    this.tank = null;
    this.adding = false;
    this.sel = null; // 展示生物の一覧で選んでいる生き物
    this.qty = 1;
    this.list = new CreatureBrowser({ previews, expeditions }); // 生物の追加の一覧
  }

  get title() {
    return this.tank ? tankLabel(this.manager, this.tank) : tr('水槽');
  }

  open(tank, tab = 'manage') {
    this.tank = tank;
    this.tab = tab;
    this.adding = false;
    this.sel = null;
  }

  _img(id) {
    return creatureThumb(this.previews, id);
  }

  html() {
    const t = this.tank;
    if (!t || !this.manager.objects.has(t.userData.uid)) return `<p class="gs-empty">${tr('水槽がありません。')}</p>`;
    if (this.adding) return this._picker(t);
    const tab = (id, ic, label) => `<button data-act="tv-tab" data-id="${id}" class="${this.tab === id ? 'active' : ''}">${tabIb(ic, label)}</button>`;
    const body = this.tab === 'look' ? `<div class="tv-look">${this.lookHtml(t)}</div>` : this._main(t);
    return `<div class="seg tv-tabs">${tab('manage', 'tankFish', tr('生物・飼育'))}${tab('look', 'palette', tr('見た目'))}</div>${body}
      <div class="gs-btns tv-foot"><button data-act="tank-interior">${capIb('tankIn', tr('水槽内レイアウトを編集'))}</button>${this.onShare ? `<button data-act="tank-share">${capIb('share', tr('この水槽を共有'))}</button>` : ''}</div>`;
  }

  _main(t) {
    const def = this.manager.defOf(t);
    const uid = t.userData.uid;
    const used = usedCapacity(t);
    const cap = tankCapacity(def);
    const name = `<div class="tv-name"><input id="tv-name" value="${esc(t.userData.name ?? '')}" maxlength="20" placeholder="${esc(defaultTankLabel(this.manager, t))}" aria-label="${tr('水槽の名前')}"><button data-act="tank-rename" class="primary">${ib('check', tr('名前を付ける'))}</button></div>
      <small class="tv-def">${esc(def.name)}</small>`;
    // 展示中の生き物：4列のアイコン。選ぶと数を選んでバックヤードへ戻せる
    const list = Object.entries(t.userData.creatures ?? {}).filter(([id]) => getCreature(id));
    if (this.sel && !t.userData.creatures?.[this.sel]) this.sel = null;
    const shown = [];
    if (list.length) {
      const n = this.sel ? t.userData.creatures[this.sel] : 0;
      const panel = this.sel
        ? qtyPanel({ title: getCreature(this.sel).name, info: creatureInfo(this.sel, tr('展示中 {0}{1}', [n, variantText(tankVariants(t, this.sel), this.sel)])), max: n, qty: this.qty, buttons: [{ act: 'tank-unshow', id: `${this.sel}:{n}`, icon: 'out', label: tr('{n}匹 バックヤードへ戻す'), primary: true }, ...variantButtons(tankVariants(t, this.sel), this.sel, 'tank-unshow-v', tr('を1匹戻す'), 'out'), { act: 'tank-grow', id: this.sel, label: tr('育てる（{0}/{1}ピース）', [this.expeditions.pieces(this.sel), MAX_PIECES]) }] })
        : '';
      shown.push(creatureGrid(this.previews, list.map(([id, k]) => ({ id, n: k, pieces: this.expeditions.pieces(id) })), { sel: this.sel, panel }));
    }
    const over = used > cap ? `<em class="gs-alert">${tr('収容枠の目安を超えています。過密で幸福度が下がります')}</em>` : '';
    const life = `<h4 class="gs-sub">${tr('展示生物（収容枠 {0}/{1}）', [used, cap])}</h4>${over}
      ${shown.join('') || `<p class="gs-empty">${tr('展示している生物はいません。')}</p>`}
      <button data-act="tank-add" class="primary tv-wide">${ib('fishAdd', tr('生物を追加'))}</button>`;
    return `${name}${this._birth(uid)}${life}${this._care(t, uid)}<h4 class="gs-sub">${tr('掃除')}</h4>${this.cleanView._row(t, Date.now())}`;
  }

  /** 自然な産卵・妊娠の様子（breeding/tankBirth.js） */
  _birth(uid) {
    const w = this.births?.of(uid);
    if (!w) return '';
    const c = getCreature(w.id).name;
    const [text, sub] = w.born
      ? [tr('{0}の赤ちゃんが生まれています', [c]), tr('回収すると、繁殖施設で保育の段階から育てられます。')]
      : [modeOf(w.id) === 'live' ? tr('{0}が妊娠しています', [c]) : tr('{0}が卵を守っています', [c]), tr('生まれるまで {0}', [`<span data-until="${w.at}">${fmtLeft((w.at - Date.now()) / 1000)}</span>`])];
    return `<div class="gs-row">${creatureThumb(this.previews, w.id)}<div class="gs-info"><b>${text}</b><small>${sub}</small></div>${w.born ? `<button data-act="tank-fry" class="primary">${ib('baby', tr('稚魚を回収'))}</button>` : ''}</div>`;
  }

  _care(t, uid) {
    if (!hasLife(t)) return '';
    const now = Date.now();
    const care = ensureCare(t, now);
    const cost = feedCost(t);
    const notes = [];
    if (isHungry(t, now)) notes.push(tr('お腹をすかせています'));
    if (waterMismatch(t) > 0) notes.push(isDry(t) ? tr('気温が合わない生物がいます') : tr('水温が合わない生物がいます'));
    if (predatorConflict(t)) notes.push(tr('捕食者と小さな生物が同居しています'));
    if (crowdFactor(t) < 1) notes.push(tr('過密でストレスを感じています'));
    const next = nextFeedIn(t, now);
    const seg = Object.entries(WATER).map(([k, w]) => `<button data-act="care-water" data-id="${uid}:${k}" class="${care.water === k ? 'active' : ''}">${w.label}</button>`).join('');
    return `<h4 class="gs-sub">${tr('飼育（幸福度 {0}%）', [Math.round(tankHealth(t, now) * 100)])}</h4>
      <div class="gs-row wrap"><div class="gs-info">${notes.length ? `<em class="gs-alert">${notes.join('、')}</em>` : `<small>${tr('次のエサまで {0}', [span(next)])}</small>`}</div>
      <div class="gs-btns"><div class="sp-seg">${seg}</div><button data-act="care-feed" data-id="${uid}" class="primary" ${this.economy.canAfford(cost) ? '' : 'disabled'}>${ib('feed', tr('エサやり'), yen(cost))}</button></div></div>`;
  }

  _picker(t) {
    const dry = isDry(t);
    const free = tankCapacity(this.manager.defOf(t)) - usedCapacity(t);
    // この水槽で展示中の種は、在庫が無くても並べて「展示 n」を出す（展示中の種を先に）
    const shown = t.userData.creatures ?? {};
    // ウミウシ館の水槽にはウミウシだけ（slugMode.js）
    // 水を抜いた水槽には、水の要らない陸の種だけ（waterNeed.js）
    const have = CREATURES.filter((c) => (this.expeditions.count(c.id) > 0 || shown[c.id] > 0) && !slugHallBlock(t, c.id));
    const can = have.filter((c) => shown[c.id] > 0 || !noWater(t, c.id));
    const none = have.length ? tr('水を抜いた水槽に入れられる、陸の生き物を持っていません。ほかの生き物は「見た目」タブで水位を上げると入れられます。') : tr('生物を持っていません。採取遠征で捕まえましょう。');
    const dryNote = dry && can.length ? `<p class="gs-empty">${tr('水を抜いてあるので、陸の生き物だけを出しています。')}</p>` : '';
    // 図鑑と同じジャンルのタブと並べ方。開いたときは、展示中の種のジャンルから
    const grid = this.list.html(can.map((c) => c.id), { count: (id) => this.expeditions.count(id), shown: (id) => shown[id] ?? 0, panel: (id) => this._pickPanel(id, shown[id] ?? 0, free) })
      || `<p class="gs-empty">${none}</p>`;
    return `<button data-act="tank-add-back">${ib('back', tr('戻る'))}</button><p class="gs-empty">${tr('空き枠 {0}（目安）。アイコンをタップして、展示する数を選んでください。', [free])}</p>${dryNote}${grid}`;
  }

  /** 追加の一覧でタップした種のカード：数を選んで展示する（shown はこの水槽で展示中の数、free は空き枠） */
  _pickPanel(id, shown, free) {
    const c = getCreature(id);
    const have = this.expeditions.count(id);
    if (!have) return qtyPanel({ title: c.name, sub: needNote(id), info: creatureInfo(id, tr('この水槽で {0}匹 展示中 ・ 在庫なし', [shown])), max: 0, qty: 0, buttons: [] });
    const fit = Math.max(0, Math.floor(free / c.slots));
    return qtyPanel({
      title: c.name, sub: needNote(id), info: creatureInfo(id, tr('{0}所持 {1}{2} ・ {3}', [shown ? tr('展示中 {0} ・ ', [shown]) : '', have, variantText(this.expeditions.variantsOf(id), id), fit > 0 ? tr('空き枠に収まるのは {0}匹まで', [fit]) : tr('空き枠なし（過密になります）')])), max: have, qty: this.list.qty,
      buttons: [{ act: 'tank-show', id: `${id}:{n}`, icon: 'put', label: tr('{n}匹 展示する'), primary: true }, ...variantButtons(this.expeditions.variantsOf(id), id, 'tank-show-v', tr('を1匹展示する'), 'put')],
    });
  }

  /** 数のスライダー（再描画しない） */
  input(el) {
    if (this.adding) this.list.input(el);
    else if (el.dataset.field === 'cg-qty') this.qty = updateQty(el);
  }

  act(act, id, b) {
    const t = this.tank;
    if (!t) return false;
    if (act.startsWith('care-')) return this.careView.act(act, id);
    if (act.startsWith('clean-')) return this.cleanView.act(act, String(t.userData.uid));
    if (act === 'tank-fry') {
      this.onFry?.(t.userData.uid);
      return false;
    }
    if (this.adding && this.list.act(act, id)) return true;
    if (act === 'tank-rename') {
      const name = cleanTankName(b?.closest('.gs-list')?.querySelector('#tv-name')?.value);
      if (name) t.userData.name = name;
      else delete t.userData.name;
      this.toast(name ? tr('「{0}」と名付けました', [name]) : tr('名前を外しました'));
      this.onChanged();
    } else if (act === 'tv-tab') {
      this.tab = id;
      this.adding = false;
    } else if (act === 'cg-pick') {
      this.sel = this.sel === id ? null : id;
      this.qty = 1;
    } else if (act === 'cg-qty') this.qty = +id;
    else if (act === 'tank-add') {
      this.adding = true;
      this.list.reset(); // 展示中の種のジャンルから
      this.sel = null;
    } else if (act === 'tank-add-back') {
      this.adding = false;
      this.sel = null;
    }
    else if (act === 'tank-show') this._show(t, id);
    else if (act === 'tank-unshow') this._unshow(t, id);
    else if (act === 'tank-show-v') this._showVariant(t, id);
    else if (act === 'tank-unshow-v') this._unshowVariant(t, id);
    else if (act === 'tank-interior') this.onInterior(t);
    else if (act === 'tank-share') this.onShare?.(t);
    else if (act === 'tank-grow') this.onGrow?.(id);
    else return false;
    return true;
  }

  _show(t, key) {
    const [id, want] = key.split(':');
    const c = getCreature(id);
    const n = Math.min(Number(want) || 1, this.expeditions.count(id));
    if (!c) return;
    const no = noWater(t, id) || slugHallBlock(t, id);
    if (no) return this.toast(no, { error: true });
    if ( n <= 0 || !this.expeditions.take(id, n)) return;
    const list = (t.userData.creatures ??= {});
    list[id] = (list[id] ?? 0) + n;
    addTankVariants(t, id, this.expeditions.lastVariants); // ふつうの個体が足りなければ色違いも一緒に
    syncLife(t);
    this.toast(tr('{0} を{1}匹展示しました', [c.name, n]));
    this.onChanged();
  }

  /** 色違いを1匹展示する */
  _showVariant(t, key) {
    const [id, kind] = splitKind(key);
    const c = getCreature(id);
    if (!c) return;
    const no = noWater(t, id) || slugHallBlock(t, id);
    if (no) return this.toast(no, { error: true });
    if (!this.expeditions.takeVariant(id, kind)) return;
    const list = (t.userData.creatures ??= {});
    list[id] = (list[id] ?? 0) + 1;
    addTankVariants(t, id, { [kind]: 1 });
    syncLife(t);
    this.toast(tr('{0}（{1}）を展示しました', [c.name, kindName(id, kind)]));
    this.onChanged();
  }

  /** 色違いを1匹バックヤードへ戻す */
  _unshowVariant(t, key) {
    const [id, kind] = splitKind(key);
    if (this.expeditions.usedSlots + getCreature(id).slots > this.expeditions.getCapacity()) return this.toast(tr('バックヤードの保持枠がいっぱいです'), { error: true });
    if (!takeOneVariant(t, id, kind)) return;
    syncLife(t);
    this.expeditions.give(id);
    this.expeditions.addVariant(id, kind, 1);
    this.onChanged();
  }

  _unshow(t, key) {
    const [id, want] = key.split(':');
    const have = t.userData.creatures?.[id] ?? 0;
    const room = Math.floor((this.expeditions.getCapacity() - this.expeditions.usedSlots) / getCreature(id).slots);
    const n = Math.min(have, Number(want) || 1, room);
    if (n <= 0) return this.toast(tr('バックヤードの保持枠がいっぱいです。放流か食堂で空けられます'), { error: true });
    const moved = takeTankVariants(t, id, n);
    t.userData.creatures[id] -= n;
    if (!t.userData.creatures[id]) delete t.userData.creatures[id];
    syncLife(t);
    this.expeditions.give(id, n);
    this.expeditions.addVariants(id, moved);
    if (n < Math.min(have, Number(want) || 1)) this.toast(tr('保持枠が足りないため{0}匹だけ戻しました', [n]));
    this.onChanged();
  }
}
