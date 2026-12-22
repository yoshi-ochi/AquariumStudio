import { creatureGrid, qtyPanel, updateQty, creatureInfo } from './creatureGrid.js';
import { tankLabel } from '../tanks/tankLabel.js';
import { isDry } from '../tanks/waterLevel.js';
import { addTankVariants, takeTankVariants } from '../breeding/variants.js';
import { CREATURES, DESTINATIONS, JOINT_PROJECTS, RARITY_LIST, RARITY_NAME, getCreature } from '../expedition/creatureData.js';
import { tankCapacity, usedCapacity, syncLife } from '../expedition/tankLife.js';
import { slugHallBlock } from '../expedition/slugMode.js';
import { needsWater } from '../expedition/waterNeed.js';
import { coinText } from './currency.js';
import { shownCount, shownCounts } from './growPanel.js';
import { zukanGenres, genreTabs, genreOf, modeTabs, byRarity } from '../game/zukanGenres.js';
import { t as tr } from '../i18n/i18n.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** 食堂（カフェ）で料理として出したときの売上（1匹）。レア度で値段が上がる */
const DISH_RARITY = { 1: 1, 2: 1.6, 3: 3, 4: 4 };
export const dishPrice = (c) => Math.round(((150 + Math.min(c.len, 3.5) * 2500) * DISH_RARITY[c.rarity]) / 10) * 10;

/**
 * アイテムの「生物」タブ：持っている生き物（在庫と展示中を合わせた数）。
 * 図鑑と同じく、ジャンルのタブと 地域別・レア度別・育成 の並べ替え。まとまりの中はレア度の高い順。
 * タップでその行の下に操作カード（展示・放流・食堂、展示中の水槽から戻す）。
 */
export class CreatureView {
  constructor({ manager, expeditions, previews, toast, onChanged, economy, hasCafe }) {
    Object.assign(this, { manager, expeditions, previews, toast, onChanged, economy, hasCafe });
    this.picking = null;
    this.sel = null; // 選んでいる生き物
    this.selGroup = null; // 選んだまとまり（同じ種が複数の地域にあるとき、タップした所にカードを出す）
    this.qty = 1; // 選んでいる数
    this.genre = null;
    this.mode = 'area';
  }

  get _tanks() {
    return [...this.manager.objects.values()].filter((o) => o.userData.clip);
  }

  html() {
    return this.picking ? this._picker() : this._list();
  }

  /** 並べ方ごとのまとまり（選んだジャンルの、持っている種だけ） */
  _groups(owned) {
    if (this.mode === 'star') {
      return [...RARITY_LIST].reverse().map((r) => ({ id: `r${r}`, name: tr('レア度 {0}', [RARITY_NAME[r]]), ids: owned.filter((id) => getCreature(id).rarity === r) })).filter((g) => g.ids.length);
    }
    if (this.mode === 'grow') {
      const ex = this.expeditions;
      return [{ id: 'grow', name: tr('育成'), ids: [...owned].sort((a, b) => getCreature(b).rarity - getCreature(a).rarity || ex.pieces(b) - ex.pieces(a)) }];
    }
    const has = new Set(owned);
    const joint = [...new Set(JOINT_PROJECTS.flatMap((p) => p.pool))];
    const gacha = CREATURES.filter((c) => c.gacha && !c.visit).map((c) => c.id);
    const visit = CREATURES.filter((c) => c.visit).map((c) => c.id);
    const promo = CREATURES.filter((c) => c.promo).map((c) => c.id);
    const groups = [...DESTINATIONS.map((d) => ({ id: d.id, name: d.name, ids: d.pool })), { id: 'joint', name: tr('合同調査'), ids: joint }, { id: 'gacha', name: tr('生き物ガチャ'), ids: gacha }, { id: 'visit', name: tr('水族館スタンプ'), ids: visit }, { id: 'promo', name: tr('プレゼント'), ids: promo }];
    const placed = new Set(groups.flatMap((g) => g.ids));
    groups.push({ id: 'other', name: tr('そのほか'), ids: owned.filter((id) => !placed.has(id)) });
    return groups.map((g) => ({ ...g, ids: byRarity(g.ids.filter((id) => has.has(id))) })).filter((g) => g.ids.length);
  }

  _list() {
    const ex = this.expeditions;
    const shown = shownCounts(this.manager); // 展示中の数は1回で数える
    const total = (id) => ex.count(id) + shown(id); // 持っている数：在庫＋展示中
    const ownedAll = CREATURES.filter((c) => total(c.id) > 0).map((c) => c.id);
    if (this.sel && !total(this.sel)) this.sel = null;
    if (!ownedAll.length) return `<p class="gs-empty">${tr('生物を持っていません。採取遠征で捕まえましょう。')}</p>`;
    const set = new Set(ownedAll);
    const genres = zukanGenres((c) => set.has(c.id));
    if (!genres.some((g) => g.key === this.genre)) this.genre = genres[0]?.key;
    const owned = ownedAll.filter((id) => genreOf(id) === this.genre);
    const groups = this._groups(owned);
    // カードは、選んだまとまり（無ければ最初に出てくる所）に1つだけ
    const home = groups.find((g) => g.id === this.selGroup && g.ids.includes(this.sel)) ?? groups.find((g) => g.ids.includes(this.sel));
    const panel = this.sel ? this._panel(this.sel) : '';
    const tabs = `<div class="gs-sticky">${genreTabs(genres, this.genre, this.previews, new Set(), 'cg-genre')}${modeTabs(this.mode, 'cg-mode')}</div>`;
    const sections = groups.map((g) => {
      const items = g.ids.map((id) => ({ id, n: total(id), pieces: ex.pieces(id) }));
      return `<h4 class="gs-sub">${tr('{0} {1}種', [g.name, g.ids.length])}</h4>${creatureGrid(this.previews, items, { sel: g === home ? this.sel : null, panel, group: g.id })}`;
    });
    return `${tabs}${sections.join('')}`;
  }

  /** 選んだ生き物の操作カード：在庫から展示・放流・食堂、展示中の水槽から戻す */
  _panel(id) {
    const c = getCreature(id);
    const n = this.expeditions.count(id);
    const shown = this._tanks.filter((t) => t.userData.creatures?.[id]);
    const back = shown.map((t) => `<div class="gs-row cv-shown"><div class="gs-info"><b>${esc(tankLabel(this.manager, t))}</b><small>${tr('展示 {0}匹', [t.userData.creatures[id]])}</small></div><button data-act="unshow" data-id="${t.userData.uid}:${id}" data-repeat>${tr('1匹戻す')}</button></div>`).join('');
    const cafe = this.hasCafe();
    return qtyPanel({
      title: c.name, info: creatureInfo(c.id, tr('在庫 {0} ・ 展示中 {1}', [n, shownCount(this.manager, id)])), max: Math.max(1, n), qty: this.qty,
      buttons: [
        { act: 'pick', id: `${c.id}:{n}`, label: tr('{n}匹 水槽に展示'), primary: true, disabled: !n },
        { act: 'release', id: `${c.id}:{n}`, label: tr('{n}匹 放流'), disabled: !n },
        { act: 'dish', id: `${c.id}:{n}`, label: tr('{n}匹 食堂で提供 {yen}'), unit: dishPrice(c), disabled: !cafe || !n },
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
      return `<div class="gs-row"><div class="gs-info"><b>${esc(tankLabel(this.manager, t))}</b><small>${tr('収容枠 {0}/{1}{2}', [used, cap, used + c.slots * q > cap ? ` ${tr('・')} <em class="gs-alert">${tr('超過すると幸福度が下がります')}</em>` : ''])}${dry ? ` ${tr('・')} <em class="gs-alert">${tr('水なし')}</em>` : ''}</small></div><button data-act="show" data-id="${t.userData.uid}" class="primary" ${dry ? 'disabled' : ''}>${tr('ここに展示')}</button></div>`;
    });
    return `<button data-act="pick-back">${tr('← 戻る')}</button><p class="gs-empty">${tr('{0}を{1}匹（{2}枠）展示する水槽を選んでください。', [c.name, q, c.slots * q])}</p>${rows.join('') || `<p class="gs-empty">${tr('水槽がありません。')}</p>`}`;
  }

  /** 数のスライダー（再描画しない） */
  input(el) {
    if (el.dataset.field === 'cg-qty') this.qty = updateQty(el);
  }

  act(act, id) {
    if (act === 'cg-pick') {
      const [group, cid] = id.includes('|') ? id.split('|') : [null, id];
      const same = this.sel === cid && this.selGroup === group;
      this.sel = same ? null : cid;
      this.selGroup = group;
      this.qty = 1;
    } else if (act === 'cg-genre') {
      this.genre = id;
      this.sel = null;
    } else if (act === 'cg-mode') {
      this.mode = ['star', 'grow'].includes(id) ? id : 'area';
      this.sel = null;
    } else if (act === 'cg-qty') this.qty = +id;
    else if (act === 'pick') {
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
    addTankVariants(tank, id, this.expeditions.lastVariants); // ふつうの個体が足りなければアルビノなども一緒に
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
    for (const k of ['albino', 'morph']) if (moved[k]) this.expeditions.addVariant(id, k, moved[k]);
    this.onChanged();
  }
}

