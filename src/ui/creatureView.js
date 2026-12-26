import { ib } from './iconBtn.js';
import { qtyPanel, creatureInfo } from './creatureGrid.js';
import { CreatureBrowser } from './creatureBrowser.js';
import { tankLabel } from '../tanks/tankLabel.js';
import { isDry } from '../tanks/waterLevel.js';
import { addTankVariants, takeTankVariants } from '../breeding/variants.js';
import { CREATURES, getCreature } from '../expedition/creatureData.js';
import { tankCapacity, usedCapacity, syncLife } from '../expedition/tankLife.js';
import { slugHallBlock } from '../expedition/slugMode.js';
import { needsWater } from '../expedition/waterNeed.js';
import { coinText } from './currency.js';
import { shownCount, shownCounts } from './growPanel.js';
import { t as tr } from '../i18n/i18n.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** 食堂（カフェ）で料理として出したときの売上（1匹）。レア度で値段が上がる */
const DISH_RARITY = { 1: 1, 2: 1.6, 3: 3, 4: 4 };
export const dishPrice = (c) => Math.round(((150 + Math.min(c.len, 3.5) * 2500) * DISH_RARITY[c.rarity]) / 10) * 10;

/**
 * アイテムの「生物」タブ：持っている生き物（在庫と展示中を合わせた数）。
 * 図鑑と同じく、ジャンルのタブと 地域別・レア度別・育成 の並べ替え。まとまりの中はレア度の高い順（creatureBrowser.js）。
 * タップでその行の下に操作カード（展示・放流・食堂、展示中の水槽から戻す）。
 */
export class CreatureView {
  constructor({ manager, expeditions, previews, toast, onChanged, economy, hasCafe }) {
    Object.assign(this, { manager, expeditions, previews, toast, onChanged, economy, hasCafe });
    this.picking = null;
    this.list = new CreatureBrowser({ previews, expeditions });
  }

  get _tanks() {
    return [...this.manager.objects.values()].filter((o) => o.userData.clip);
  }

  html() {
    return this.picking ? this._picker() : this._list();
  }

  _list() {
    const ex = this.expeditions;
    const shown = shownCounts(this.manager); // 展示中の数は1回で数える
    const total = (id) => ex.count(id) + shown(id); // 持っている数：在庫＋展示中
    const owned = CREATURES.filter((c) => total(c.id) > 0).map((c) => c.id);
    return this.list.html(owned, { count: total, panel: (id) => this._panel(id), head: false }) || `<p class="gs-empty">${tr('生物を持っていません。採取遠征で捕まえましょう。')}</p>`;
  }

  /** 選んだ生き物の操作カード：在庫から展示・放流・食堂、展示中の水槽から戻す */
  _panel(id) {
    const c = getCreature(id);
    const n = this.expeditions.count(id);
    const shown = this._tanks.filter((t) => t.userData.creatures?.[id]);
    const back = shown.map((t) => `<div class="gs-row cv-shown"><div class="gs-info"><b>${esc(tankLabel(this.manager, t))}</b><small>${tr('展示 {0}匹', [t.userData.creatures[id]])}</small></div><button data-act="unshow" data-id="${t.userData.uid}:${id}" data-repeat>${ib('out', tr('1匹戻す'), 1)}</button></div>`).join('');
    const cafe = this.hasCafe();
    return qtyPanel({
      title: c.name, info: creatureInfo(c.id, tr('在庫 {0} ・ 展示中 {1}', [n, shownCount(this.manager, id)])), max: Math.max(1, n), qty: this.list.qty,
      buttons: [
        { act: 'pick', id: `${c.id}:{n}`, icon: 'put', label: tr('{n}匹 水槽に展示'), primary: true, disabled: !n },
        { act: 'release', id: `${c.id}:{n}`, icon: 'release', label: tr('{n}匹 放流'), disabled: !n },
        { act: 'dish', id: `${c.id}:{n}`, icon: 'dish', val: '{n} ・ {yen}', label: tr('{n}匹 食堂で提供 {yen}'), unit: dishPrice(c), disabled: !cafe || !n },
      ],
      after: back,
    });
  }

  _picker() {
    const c = getCreature(this.picking);
    const q = Math.min(this.pickQty ?? 1, this.expeditions.count(c.id));
    const rows = this._tanks.map((t) => {
      const def = this.manager.defOf(t);
      const used = usedCapacity(t);
      const cap = tankCapacity(def);
      const dry = isDry(t) && needsWater(c.id);
      return `<div class="gs-row"><div class="gs-info"><b>${esc(tankLabel(this.manager, t))}</b><small>${tr('収容枠 {0}/{1}{2}', [used, cap, used + c.slots * q > cap ? ` ${tr('・')} <em class="gs-alert">${tr('超過すると幸福度が下がります')}</em>` : ''])}${dry ? ` ${tr('・')} <em class="gs-alert">${tr('水なし')}</em>` : ''}</small></div><button data-act="show" data-id="${t.userData.uid}" class="primary" ${dry ? 'disabled' : ''}>${ib('put', tr('ここに展示'))}</button></div>`;
    });
    return `<button data-act="pick-back">${ib('back', tr('戻る'))}</button><p class="gs-empty">${tr('{0}を{1}匹（{2}枠）展示する水槽を選んでください。', [c.name, q, c.slots * q])}</p>${rows.join('') || `<p class="gs-empty">${tr('水槽がありません。')}</p>`}`;
  }

  /** 数のスライダー（再描画しない） */
  input(el) {
    this.list.input(el);
  }

  act(act, id) {
    if (this.list.act(act, id)) return true;
    if (act === 'pick') {
      const [cid, n] = id.split(':');
      this.picking = cid;
      this.pickQty = Math.max(1, Number(n) || 1);
    } else if (act === 'pick-back') this.picking = null;
    else if (act === 'show') this._show(+id);
    else if (act === 'unshow') this._unshow(id);
    else if (act === 'release' || act === 'dish') this._letGo(act, id);
    else return false;
    return true;
  }

  /** 放流する / 食堂で料理として出す */
  _letGo(act, key) {
    const [id, want] = key.split(':');
    const c = getCreature(id);
    const n = Math.min(Number(want) || 1, this.expeditions.count(id));
    if (!c || n <= 0) return;
    if (act === 'dish' && !this.hasCafe()) return this.toast(tr('カフェを設置すると食堂で提供できます'), { error: true });
    this.expeditions.take(id, n);
    if (act === 'dish') {
      this.economy.earn(dishPrice(c) * n);
      this.toast(tr('{0}を{1}匹、食堂で提供しました（+{2}）', [c.name, n, coinText(dishPrice(c) * n)]));
    } else this.toast(tr('{0}を{1}匹、海へ放流しました', [c.name, n]));
    this.onChanged();
  }

  _show(uid) {
    const tank = this.manager.objects.get(uid);
    const id = this.picking;
    const c = getCreature(id);
    if (!tank) return;
    if (isDry(tank) && needsWater(id)) return this.toast(tr('{0} は水が必要です。水位を上げてください', [c.name]), { error: true });
    if (slugHallBlock(tank, id)) return this.toast(slugHallBlock(tank, id), { error: true });
    const n = Math.min(this.pickQty ?? 1, this.expeditions.count(id));
    if (n <= 0 || !this.expeditions.take(id, n)) return;
    this.picking = null; // 展示したら一覧へ戻る
    const list = (tank.userData.creatures ??= {});
    list[id] = (list[id] ?? 0) + n;
    addTankVariants(tank, id, this.expeditions.lastVariants); // ふつうの個体が足りなければ色違いも一緒に
    syncLife(tank);
    this.toast(tr('{0} を{1}匹 {2} に展示しました', [c.name, n, tankLabel(this.manager, tank)]));
    this.onChanged();
  }

  _unshow(key) {
    const [uid, id] = key.split(':');
    const tank = this.manager.objects.get(+uid);
    if (!tank?.userData.creatures?.[id]) return;
    if (this.expeditions.usedSlots + getCreature(id).slots > this.expeditions.getCapacity()) return this.toast(tr('保持枠がいっぱいです'), { error: true });
    const moved = takeTankVariants(tank, id, 1);
    tank.userData.creatures[id]--;
    if (!tank.userData.creatures[id]) delete tank.userData.creatures[id];
    syncLife(tank);
    this.expeditions.give(id);
    this.expeditions.addVariants(id, moved);
    this.onChanged();
  }
}

