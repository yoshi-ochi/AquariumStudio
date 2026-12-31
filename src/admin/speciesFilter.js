import '../ui/iconBtn.css';
import './speciesGrid.css';
import { CREATURES } from '../expedition/creatureData.js';
import { zukanGenres, genreTabs, subTabs, findGenre, nextGenre, byRarity } from '../game/zukanGenres.js';
import { groupsOf } from '../ui/creatureBrowser.js';
import { tabIb } from '../ui/iconBtn.js';
import { allPools } from './adminState.js';
import { byKinds, countKinds } from './speciesColors.js';
import { THUMB } from './adminThumb.js';
import { esc } from './adminUi.js';

/**
 * 種の一覧の絞り込み（魚種・モデル一覧で共通）：検索と採取地、図鑑と同じジャンルの2段のタブと並べ方（地域別・レア度別・色違い）。
 * 図鑑の「育成」はプレイヤーの在庫とピースで並べるものなので、ここには無い。
 * view は { q, pool, genre, mode } を持つ画面。genre は zukanGenres.js のキーで、null は最初のジャンル。
 * 画面の中は、barHtml → .sp-top（tabsHtml）→ #sp-list（headHtml と groupsHtml）の順に置く。
 */
export const newFilter = () => ({ q: '', pool: '', genre: null, mode: 'area' });
const MODES = [['area', 'map', '地域別'], ['star', 'star', 'レア度別'], ['color', 'palette', '色違い']];
const plain = (s) => esc(s.replace(/[\u00AD\u200B]/g, '')); // ジャンル名に入っている折り返し用の見えない文字を除く
const previews = { get: (key) => `${THUMB}c_${key.slice('creature:'.length)}.webp` }; // 専用の画像が無い小分類のタブに使う
const NONE = new Set();

/** 検索と採取地で絞り込み、開いているジャンルとまとまりを返す。view は { q, pool, genre, mode } */
export function listSpecies(view) {
  const q = view.q.trim().toLowerCase();
  const pool = view.pool && allPools().find((p) => p.id === view.pool);
  const hit = new Set(CREATURES.filter((c) => (!q || [c.name, c.id, c.sci, c.aka].some((s) => s?.toLowerCase().includes(q))) && (!pool || pool.pool.includes(c.id))).map((c) => c.id));
  const genres = zukanGenres((c) => hit.has(c.id));
  // 開いているジャンルに検索で当たる種が無ければ、当たる種のある最初のジャンルを出す
  const genre = findGenre(genres, view.genre) ?? genres[0];
  const ids = byRarity(genre?.ids ?? []);
  if (view.mode === 'color') return { total: hit.size, genres, genre, ids, groups: ids.length ? [{ id: 'color', name: '色違い', color: true, ids: byKinds(ids) }] : [] };
  const groups = pool && view.mode === 'area' ? [{ id: pool.id, name: pool.name, ids }].filter((g) => g.ids.length) : groupsOf(ids, view.mode);
  return { total: hit.size, genres, genre, ids, groups };
}

/** 図鑑と同じタブ：上に固定する大分類と並べ方（シルエットとアイコン） */
export const tabsHtml = ({ genres, genre }, mode) => `${genreTabs(genres, genre?.key, previews, NONE, 'sp-genre', '', THUMB)}
  <div class="sp-seg">${MODES.map(([k, ic, name]) => `<button data-act="sp-mode" data-id="${k}" class="${mode === k ? 'active' : ''}">${tabIb(ic, name)}</button>`).join('')}</div>`;

/** 一覧と一緒に動く小分類のタブと、開いているジャンルの名前 */
export const headHtml = ({ total, genres, genre }) => `${subTabs(genres, genre?.key, previews, NONE, 'sp-genre', '', THUMB)}
  ${genre ? `<p class="ad-note sp-count"><b>${plain(genre.name)} ${genre.ids.length}種</b> ・ 全体 ${total}種</p>` : ''}`;

/** まとまりごとの一覧。cell(まとまり, 種id) がブロックの HTML を返す */
export const groupsHtml = (groups, cell) => groups.map((g) => `<h4>${esc(g.name)} <small>${g.ids.length}種${g.color ? ` ・ ${countKinds(g.ids)}点` : ''}</small></h4>
  <div class="am-grid sp-grid${g.color ? ' colors' : ''}">${g.ids.map((id) => cell(g, id)).join('')}</div>`).join('') || '<p class="ad-note">該当する種がありません。</p>';

/** 検索と採取地の欄。buttons は同じ行に並べるボタン */
export const barHtml = (view, buttons) => `<div class="ad-bar"><input id="ad-q" type="search" placeholder="和名・学名・id で検索" value="${esc(view.q)}">
  <select id="ad-pool" aria-label="採取地"><option value="">すべての採取地</option>${allPools().map((p) => `<option value="${p.id}" ${p.id === view.pool ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>${buttons}</div>`;

/** 絞り込みを変えて描き直す。一覧の途中にいたら、一覧の先頭へ戻す */
export function setFilter(view, set, rerender) {
  Object.assign(view, set);
  rerender();
  const list = document.getElementById('sp-list');
  list.scrollTop = 0; // 一覧の中でスクロールする画面（モデル一覧のスマホ幅）
  const top = list.getBoundingClientRect().top;
  const bar = document.querySelector('.sp-top').getBoundingClientRect().bottom;
  if (top < bar) window.scrollBy(0, top - bar);
}

export function bindFilter(root, view, rerender) {
  const set = (o) => setFilter(view, o, rerender);
  const q = root.querySelector('#ad-q');
  const search = () => {
    if (q.value === view.q) return;
    set({ q: q.value });
    const el = document.getElementById('ad-q');
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
  };
  // 日本語の変換中に描き直すと入力が途切れるので、確定してから絞り込む
  q.oninput = (e) => !e.isComposing && search();
  q.addEventListener('compositionend', search);
  root.querySelector('#ad-pool').onchange = (e) => set({ pool: e.target.value });
  const tabs = (e) => {
    const b = e.target.closest('[data-act="sp-mode"], [data-act="sp-genre"]');
    if (b) set(b.dataset.act === 'sp-mode' ? { mode: b.dataset.id } : { genre: nextGenre(view.genre, b.dataset.id) });
  };
  root.querySelector('.sp-top').addEventListener('click', tabs);
  root.querySelector('#sp-list').addEventListener('click', tabs); // 小分類は一覧と一緒に動く
}
