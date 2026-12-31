import { tabIb } from '../ui/iconBtn.js';
import { CREATURES, getCreature } from '../expedition/creatureData.js';
import { GROUPS, subOf, iconFile } from '../expedition/speciesGroups.js';
import { t } from '../i18n/i18n.js';

/**
 * 図鑑のジャンル：大分類（海の魚・ウミウシ…）と、その下の小分類（クマノミ・ハゼ…）の2段（speciesGroups.js）。
 * タブは代表の生き物のシルエット（専用の画像。tools/genre-icons/）だけで示す（名前は aria-label）。開いているジャンルは1つのキーで持つ（'sea'＝大分類の全部、'sea.reef'＝小分類）。
 */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const SUB_MIN = 9; // 小分類のタブを出す種の数（2行に収まる数なら分けない）
const topOf = (key) => key?.split('.')[0];

/** 出すジャンル（種が1つでもあるものだけ）。{ key, name, icon, ids, subs: [{ key, name, icon, ids }] } */
export function zukanGenres(visible) {
  const bySub = new Map();
  for (const c of CREATURES) {
    if (!visible(c)) continue;
    const k = subOf(c);
    if (!bySub.has(k)) bySub.set(k, []);
    bySub.get(k).push(c.id);
  }
  return GROUPS.map((g) => {
    const subs = g.subs.filter((s) => bySub.has(s.key)).map((s) => ({ ...s, ids: bySub.get(s.key) }));
    const own = new Set(subs.flatMap((s) => s.ids));
    const ids = CREATURES.filter((c) => own.has(c.id)).map((c) => c.id); // 並びは種のデータの順
    return { ...g, ids, subs: subs.length > 1 && ids.length >= SUB_MIN ? subs : [] };
  }).filter((g) => g.ids.length);
}

/** 開いているジャンル（大分類か小分類）。小分類がもう無ければ大分類、それも無ければ undefined */
export function findGenre(genres, key) {
  const top = genres.find((g) => g.key === topOf(key));
  return top?.subs.find((s) => s.key === key) ?? top;
}

/** その種の大分類のキー */
export const genreOf = (id) => {
  const c = getCreature(id);
  return c ? topOf(subOf(c)) : 'sea';
};

/** タブを押したあとのキー：開いている小分類をもう一度押すと、大分類の全部に戻る */
export const nextGenre = (cur, key) => (cur === key ? topOf(key) : key);

/** まとまりの中の並び：レア度の高い順（同じレア度は元の順） */
export const byRarity = (ids) => [...ids].sort((a, b) => (getCreature(b)?.rarity ?? 0) - (getCreature(a)?.rarity ?? 0));

/** 並べ方の切り替え（地域別・レア度別・育成、図鑑では色違いも）。1行に並べる。tag は data-id の頭に付ける文字（同じ画面に一覧が複数あるとき） */
export function modeTabs(mode, act = 'zk-mode', tag = '', color = false) {
  const tab = (id, ic, label) => `<button data-act="${act}" data-id="${tag}${id}" class="${mode === id ? 'active' : ''}">${tabIb(ic, label)}</button>`;
  return `<div class="sp-seg zk-mode${color ? ' four' : ''}">${tab('area', 'map', t('地域別'))}${tab('star', 'star', t('レア度別'))}${tab('grow', 'grow', t('育成'))}${color ? tab('color', 'palette', t('色違い')) : ''}</div>`;
}

/** 専用の画像の置き場所（管理者ツールは別の場所から読むので、base で差し替える） */
const BASE = `${import.meta.env.BASE_URL}thumbs/`;

function tab(g, on, { previews, dots, act, tag, base }) {
  // 画像は形だけ使い、CSS で単色に塗る（選んでいるタブは青）。専用の画像が無い小分類は先頭の種のサムネイル
  // 変数の中の url() は CSS ファイル（assets/）基準で解決されるため、アプリ版（base './'）の相対パスは絶対 URL にする
  const src = g.icon ? `${base}${iconFile(g.key)}` : previews.get(`creature:${g.ids[0]}`);
  const sil = src ? `<i class="zk-sil" style="--img:url('${new URL(src, document.baseURI).href}')"></i>` : '';
  const name = esc(g.name.replace(/[\u00AD\u200B]/g, ''));
  return `<button data-act="${act}" data-id="${tag}${g.key}" class="zk-genre ${on ? 'active' : ''}" role="tab" aria-selected="${on}" aria-label="${name}" title="${name}">${sil || `<span>${name}</span>`}${dots.has(g.key) ? `<i class="zk-dot" aria-label="${t('お知らせあり')}"></i>` : ''}</button>`;
}

/** 大分類のタブ。全部を1行に収める。dots：バッジ（成長できる・達成報酬）があるジャンルのキー */
export function genreTabs(genres, active, previews, dots, act = 'zk-genre', tag = '', base = BASE) {
  return `<div class="zk-genres" role="tablist" style="--n:${genres.length}">${genres.map((g) => tab(g, g.key === topOf(active), { previews, dots, act, tag, base })).join('')}</div>`;
}

/** 開いている大分類の小分類のタブ（4列）。どれも選んでいなければ大分類の全部。種が少なければ出さない */
export function subTabs(genres, active, previews, dots, act = 'zk-genre', tag = '', base = BASE) {
  const subs = genres.find((g) => g.key === topOf(active))?.subs ?? [];
  return subs.length ? `<div class="zk-subs" role="tablist">${subs.map((g) => tab(g, g.key === active, { previews, dots, act, tag, base })).join('')}</div>` : '';
}
