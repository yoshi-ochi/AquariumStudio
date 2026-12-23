import { CREATURES, getCreature } from '../expedition/creatureData.js';
import { CATEGORIES, categoryOf } from '../expedition/speciesCategories.js';
import { t } from '../i18n/i18n.js';

/**
 * 図鑑のジャンル（魚類・ウミウシ・クラゲ…）。分類はモデル確認ビューアと同じ（体形から決める）。
 * タブはジャンルの代表の生き物の灰色のシルエットで示す（名前は aria-label と見出しに出す）。
 */
const REP = { fish: 'kakure', slug: 'sarasaumiushi', jelly: 'mizukurage', cephalopod: 'madako', crustacean: 'iseebi', benthos: 'aohitode', coral: 'hatagoisoginchaku', mammal: 'bandou', bird: 'emperorpenguin', amphibian: 'oosanshouuo', reptile: 'aoumigame', other: 'satsumahaorimushi' };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const genreOf = (id) => {
  const c = getCreature(id);
  return c ? categoryOf(c) : 'fish';
};

/** 図鑑に出すジャンル（種が1つでもあるものだけ、CATEGORIES の順）。{ key, name, ids, rep } */
export function zukanGenres(visible) {
  const ids = CREATURES.filter(visible).map((c) => c.id);
  return CATEGORIES.filter((g) => g.key !== 'all').map((g) => {
    const list = ids.filter((id) => genreOf(id) === g.key);
    const rep = list.find((id) => id === REP[g.key]) ?? list[0];
    return { key: g.key, name: g.name, ids: list, rep };
  }).filter((g) => g.ids.length);
}

/** まとまりの中の並び：レア度の高い順（同じレア度は元の順） */
export const byRarity = (ids) => [...ids].sort((a, b) => (getCreature(b)?.rarity ?? 0) - (getCreature(a)?.rarity ?? 0));

/** 並べ方の切り替え（地域別・レア度別・育成、図鑑では色違いも）。1行に並べる。tag は data-id の頭に付ける文字（同じ画面に一覧が複数あるとき） */
export function modeTabs(mode, act = 'zk-mode', tag = '', color = false) {
  const tab = (id, label) => `<button data-act="${act}" data-id="${tag}${id}" class="${mode === id ? 'active' : ''}">${label}</button>`;
  return `<div class="sp-seg zk-mode${color ? ' four' : ''}">${tab('area', t('地域別'))}${tab('star', t('レア度別'))}${tab('grow', t('育成'))}${color ? tab('color', t('色違い')) : ''}</div>`;
}

/** ジャンルのタブ。dots：バッジ（成長できる・達成報酬）があるジャンルのキー。全部を1行に収める */
export function genreTabs(genres, active, previews, dots, act = 'zk-genre', tag = '') {
  const tabs = genres.map((g) => {
    // 代表の生き物の絵を形だけ使い、灰色のシルエットにする（選んでいるタブは青）
    // 変数の中の url() は CSS ファイル（assets/）基準で解決されるため、アプリ版（base './'）の相対パスは絶対 URL にする
    const src = previews.get(`creature:${g.rep}`);
    const img = src ? new URL(src, document.baseURI).href : '';
    const sil = img ? `<i class="zk-sil" style="--img:url('${img}')"></i>` : `<b class="zk-sil-text">${esc(g.name.slice(0, 2))}</b>`;
    return `<button data-act="${act}" data-id="${tag}${g.key}" class="zk-genre ${g.key === active ? 'active' : ''}" role="tab" aria-selected="${g.key === active}" aria-label="${esc(g.name)}" title="${esc(g.name)}">${sil}${dots.has(g.key) ? `<i class="zk-dot" aria-label="${t('お知らせあり')}"></i>` : ''}</button>`;
  }).join('');
  return `<div class="zk-genres" role="tablist" style="--n:${genres.length}">${tabs}</div>`;
}
