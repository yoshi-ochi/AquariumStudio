import { t } from '../i18n/i18n.js';

const TABS = [['store', t('売店')], ['diner', t('食堂')]];

/** 店舗運営：売店（商品の仕入れと値段）と食堂（在庫の生き物の提供）を、上のタブで切り替える */
export class ShopTabs {
  /** views：{ store, diner }（それぞれの画面） */
  constructor(views) {
    this.views = views;
    this.tab = 'store';
  }

  get view() {
    return this.views[this.tab];
  }

  html() {
    const tabs = TABS.map(([id, label]) => `<button data-act="ops-tab" data-id="${id}" class="${this.tab === id ? 'active' : ''}">${label}</button>`).join('');
    return `<div class="gs-tabs">${tabs}</div>${this.view.html()}`;
  }

  input(el) {
    this.view.input?.(el);
  }

  act(act, id) {
    if (act !== 'ops-tab') return this.view.act(act, id);
    this.tab = id;
    return true;
  }
}
