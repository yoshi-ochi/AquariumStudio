import { tabIb } from './iconBtn.js';
import { GROUP_LABELS, groupOf } from '../tanks/tankData.js';
import { coin as yen } from './currency.js';
import { icon } from './icons.js';
import { t as tr } from '../i18n/i18n.js';
import { hostNote } from './hostCards.js';


/** 分類のタブのアイコン（ui/iconsAct.js） */
const GROUP_ICONS = {
  tank: 'tankFish', structure: 'stairs', rock: 'rock', coral: 'coral', soft: 'anemone', seaweed: 'seaweed', decor: 'driftwood', land: 'floe',
  hostSponge: 'sponge', hostAnimal: 'hydroid', hostPlant: 'algae',
  decorHall: 'frame', decorLobby: 'sofa', decorShow: 'showcase', decorFun: 'gift', decorBack: 'box', decorArea: 'flag', decorPlant: 'pot', decorWall: 'wall',
};

/**
 * 編集シートのタブ + カタログカード。
 * extraTabs（例：部屋）を選ぶと onTab(id) を呼び、カードの代わりに別パネルを出す。
 */
export class Catalog {
  constructor({ tabsEl, cardsEl, previews, economy, onSelect, onTab, priceLabel, isOwned = () => true, onUnlock }) {
    Object.assign(this, { tabsEl, cardsEl, previews, economy, onSelect, onTab, priceLabel, isOwned, onUnlock });
    this.defs = [];
    this.extraTabs = [];
    this.activeTab = null;
    this.activeId = null;

    tabsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-tab]');
      if (btn) this.selectTab(btn.dataset.tab);
    });
    cardsEl.addEventListener('click', (e) => {
      const card = e.target.closest('.card');
      if (!card || card.disabled) return;
      const def = this.defs.find((d) => d.id === card.dataset.id);
      if (def?.unlock === 'dia' && !this.isOwned(def)) return this.onUnlock?.(def); // ダイヤで解放してから置ける
      this.onSelect(card.dataset.id);
    });
    economy.addEventListener('change', () => this._refreshLocks());
  }

  setDefs(defs, extraTabs = []) {
    this.defs = defs;
    this.extraTabs = extraTabs;
    this.groups = [...new Set(this._shown(defs).map(groupOf))];
    this.activeId = null;
    this.selectTab(this.groups[0]);
  }

  selectTab(id) {
    this.activeTab = id;
    const extra = this.extraTabs.find((t) => t.id === id);
    this.tabsEl.innerHTML = [
      ...this.groups.map((g) => [g, GROUP_ICONS[g] ?? 'box', GROUP_LABELS[g]]),
      ...this.extraTabs.map((t) => [t.id, t.icon, t.label]),
    ]
      .map(([tid, ic, label]) => `<button data-tab="${tid}" class="${tid === id ? 'active' : ''}">${tabIb(ic, label)}</button>`)
      .join('');
    this.tabsEl.querySelector('.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); // 名前が出て広がったタブを見切れさせない
    this.cardsEl.hidden = !!extra;
    if (!extra) this._renderCards();
    this.cardsEl.scrollLeft = 0; // タブを替えたら先頭のカードから
    this.onTab?.(id, !!extra);
  }

  /** 内装ガチャで出ていない物は並べない */
  _shown(defs) {
    return defs.filter((d) => d.unlock !== 'gacha' || this.isOwned(d));
  }

  /** 価格・在庫の表示を更新（ガチャで内装が増えたらタブも作り直す） */
  refresh() {
    const groups = [...new Set(this._shown(this.defs).map(groupOf))];
    if (groups.join() !== (this.groups ?? []).join()) {
      this.groups = groups;
      if (this.activeTab && !this.extraTabs.some((t) => t.id === this.activeTab)) return this.selectTab(groups.includes(this.activeTab) ? this.activeTab : groups[0]);
    }
    if (!this.activeTab || this.cardsEl.hidden) return;
    const x = this.cardsEl.scrollLeft; // 数が変わっただけなので、見ていた所のまま
    this._renderCards();
    this.cardsEl.scrollLeft = x;
  }

  setActive(defId) {
    this.activeId = defId;
    this.cardsEl.querySelectorAll('.card').forEach((c) => c.classList.toggle('active', c.dataset.id === defId));
  }

  _renderCards() {
    this.cardsEl.innerHTML = '';
    for (const def of this._shown(this.defs).filter((d) => groupOf(d) === this.activeTab)) {
      const card = document.createElement('button');
      card.className = 'card';
      card.dataset.id = def.id;
      const img = document.createElement('img');
      img.alt = def.name;
      img.src = this.previews.get(def.id) ?? '';
      card.append(img);
      card.insertAdjacentHTML('beforeend', `<span class="name${def.slugs ? ' long' : ''}">${def.name}</span>${hostNote(def)}<span class="price">${this.priceLabel?.(def) ?? yen(def.price)}</span>`);
      this.cardsEl.append(card);
    }
    this._refreshLocks();
    this.setActive(this.activeId);
  }

  _refreshLocks() {
    const level = this.economy.stage.level;
    this.cardsEl.querySelectorAll('.card').forEach((card) => {
      const def = this.defs.find((d) => d.id === card.dataset.id);
      const locked = def.requiredStage > level;
      card.classList.toggle('locked', locked);
      card.disabled = locked;
      const dia = def.unlock === 'dia' && !this.isOwned(def); // ダイヤで解放する物（押すと解放の確認）
      card.classList.toggle('dia-locked', dia);
      let badge = card.querySelector('.lock');
      const text = locked ? `${icon('lock', 11)} ${tr('ステージ{0}', [def.requiredStage])}` : dia ? tr('{0}{1}で解放', [icon('gem', 12), def.diaPrice]) : '';
      if (text && !badge) {
        badge = document.createElement('span');
        badge.className = 'lock';
        card.append(badge);
      }
      if (text) badge.innerHTML = text; // 中身は固定の文字と数値だけ（ダイヤは塗りのアイコン）
      else badge?.remove();
    });
  }
}
