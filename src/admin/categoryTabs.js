import { CATEGORIES } from '../expedition/speciesCategories.js';
import { esc } from './adminUi.js';

/**
 * 分類（魚類・ウミウシ・クラゲ…）のタブ。モデル確認ビューアーと同じ定義（speciesCategories.js）を使う。
 * keys は、ほかの絞り込みを通った種の分類キーの配列（数の表示に使う。分類の決まらない仮登録は null）。cur はいま選んでいるキー。
 */
export function categoryTabsHtml(keys, cur) {
  const n = (k) => (k === 'all' ? keys.length : keys.filter((x) => x === k).length);
  const tab = (c) => `<button data-cat="${c.key}" role="tab" aria-selected="${c.key === cur}" class="${c.key === cur ? 'active' : ''}" ${!n(c.key) && c.key !== cur ? 'disabled' : ''}>${esc(c.name)}<small>${n(c.key)}</small></button>`;
  return `<div class="ad-chips ad-cats" role="tablist">${CATEGORIES.map(tab).join('')}</div>`;
}

/** その分類のタブに出すか */
export const inCategory = (key, cur) => cur === 'all' || key === cur;

/** タブを押したら pick(分類のキー) を呼ぶ */
export function bindCategoryTabs(root, pick) {
  root.querySelector('.ad-cats')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]');
    if (b && !b.disabled) pick(b.dataset.cat);
  });
}
