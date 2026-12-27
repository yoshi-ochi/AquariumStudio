import { icon } from '../ui/icons.js';
import { CARDS, GROUPS, PAGES, HOME, groupOf, linkTo } from './adminPages.js';
import { HomeStats } from './adminStats.js';
import { esc } from './adminUi.js';

/** 総合案内（入口のダッシュボード）：上に写真カード、下に分類ごとの画面の一覧。件数は adminStats.js */
const GO = '<svg class="hm-go" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M8.5 7H17v8.5"/></svg>';
const stat = (s) => (s ? `<span class="hm-stat${s.todo ? ' todo' : ''}">${esc(s.text)}</span>` : '');
const today = () => new Date().toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo', month: 'long', day: 'numeric', weekday: 'short' });

export class HomeView {
  constructor(sb, rerender) {
    this.stats = new HomeStats(sb, rerender);
  }

  html() {
    this.stats.load();
    const s = this.stats.all();
    const cards = CARDS.map(({ id, img, text, go }) => `<a class="hm-card" href="${linkTo(id)}">
      <span class="hm-pic"><img src="${img}" alt="" width="720" height="400"><i class="hm-ico">${icon(PAGES[id].icon, 20)}</i></span>
      <span class="hm-body"><b>${PAGES[id].name}</b><span class="hm-text">${text}</span>${stat(s[id])}<span class="hm-link">${go}${GO}</span></span></a>`).join('');
    const groups = GROUPS.map((g) => `<section class="hm-group"><h2>${icon(g.icon, 20)}${g.name}</h2><ul>
      ${g.pages.map((id) => `<li><a href="${linkTo(id)}">${icon(PAGES[id].icon, 18)}<span>${PAGES[id].name}</span>${stat(s[id])}${GO}</a></li>`).join('')}</ul></section>`).join('');
    return `<div class="hm"><div class="hm-hero"><div><p class="hm-eyebrow">アクスタ<i>/</i>管理者ツール</p><h1>AquariumStudio</h1></div>
        <p class="hm-meta">${today()}<i>/</i><a href="../" target="_blank" rel="noopener">ゲームを開く</a></p></div>
      <nav class="hm-cards" aria-label="よく使う画面">${cards}</nav>
      <nav class="hm-groups" aria-label="すべての画面">${groups}</nav></div>`;
  }

  bind() {}
}

/** 上の帯の現在地と、同じ分類の画面の切り替え */
export function navHtml(tab) {
  if (tab === HOME) return { here: `${icon('layout', 18)}総合案内`, tabs: '' };
  const g = groupOf(tab);
  return {
    here: `<a href="${linkTo(HOME)}">${icon('layout', 18)}<span>総合案内</span></a><i>/</i><b>${PAGES[tab].name}</b>`,
    tabs: g.pages.map((id) => `<a href="${linkTo(id)}" class="${id === tab ? 'active' : ''}"${id === tab ? ' aria-current="page"' : ''}>${icon(PAGES[id].icon, 16)}${PAGES[id].name}</a>`).join(''),
  };
}
