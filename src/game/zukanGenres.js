import { CREATURES, getCreature } from '../expedition/creatureData.js';
import { CATEGORIES, categoryOf } from '../expedition/speciesCategories.js';

/**
 * 図鑑のジャンル（魚類・ウミウシ・クラゲ…）。分類はモデル確認ビューアと同じ（体形から決める）。
 * タブはジャンルの代表の生き物の灰色のシルエットで示す（名前は aria-label と見出しに出す）。
 */
const REP = { fish: 'カクレクマノミ', slug: 'サラサウミウシ', jelly: 'ミズクラゲ', cephalopod: 'マダコ', crustacean: 'イセエビ', mammal: 'バンドウイルカ', bird: 'コウテイペンギン', amphibian: 'オオサンショウウオ', reptile: 'アオウミガメ' };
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
    const rep = list.find((id) => getCreature(id).name === REP[g.key]) ?? list[0];
    return { key: g.key, name: g.name, ids: list, rep };
  }).filter((g) => g.ids.length);
}

/** ジャンルのタブ。dots：バッジ（成長できる・達成報酬）があるジャンルのキー */
export function genreTabs(genres, active, previews, dots) {
  const tabs = genres.map((g) => {
    // 代表の生き物の絵を形だけ使い、灰色のシルエットにする（選んでいるタブは青）
    const img = previews.get(`creature:${g.rep}`) ?? '';
    const sil = img ? `<i class="zk-sil" style="--img:url('${img}')"></i>` : `<b class="zk-sil-text">${esc(g.name.slice(0, 2))}</b>`;
    return `<button data-act="zk-genre" data-id="${g.key}" class="zk-genre ${g.key === active ? 'active' : ''}" role="tab" aria-selected="${g.key === active}" aria-label="${esc(g.name)}" title="${esc(g.name)}">${sil}${dots.has(g.key) ? '<i class="zk-dot" aria-label="お知らせあり"></i>' : ''}</button>`;
  }).join('');
  return `<div class="zk-genres" role="tablist">${tabs}</div>`;
}
