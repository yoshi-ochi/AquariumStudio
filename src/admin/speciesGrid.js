import { SEASONS, RARITY_NAME, getCreature } from '../expedition/creatureData.js';
import { SPECIES_METHODS, getMethod } from '../expedition/fishingData.js';
import { NOTES } from '../expedition/creatureNotes.js';
import { WATER, zoneOf } from '../expedition/husbandry.js';
import { creatureInfo } from '../ui/creatureGrid.js';
import { zukanMap } from '../ui/zukanMap.js';
import { allPools } from './adminState.js';
import { colorRow, colorCell, watchShots } from './speciesColors.js';
import { groupsHtml } from './speciesFilter.js';
import { THUMB } from './adminThumb.js';
import { esc } from './adminUi.js';

/**
 * 魚種タブの一覧：図鑑と同じ分け方（speciesFilter.js）でブロックを並べ、
 * タップした種のすぐ下に詳細のカードを出す。詳細の並びも図鑑と同じ（和名 → 学名 → レア度 → 全長・水温 → 解説 → 採取できる場所 → 色違い）。
 */
const size = (len) => (len >= 1 ? `${len}m` : `${Math.round(len * 1000) / 10}cm`);
const img = (id) => `<img src="${THUMB}c_${esc(id)}.webp" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`;

const flags = (c) => `${c.added ? '<i>追加</i>' : ''}${c.retired ? '<i>削除済</i>' : ''}`;

/** まとまりごとのブロック。sel の種は group のまとまり（無ければ最初に出てくる所）に1つだけ詳細を開く */
export function speciesList(groups, { sel, group }) {
  const home = groups.find((g) => g.id === group && g.ids.includes(sel)) ?? groups.find((g) => g.ids.includes(sel));
  return groupsHtml(groups, (g, id) => {
    const c = getCreature(id);
    const on = g === home && id === sel;
    const body = g.color ? colorCell(id) : `${img(id)}<span class="sp-flags">${flags(c)}</span><small>${esc(c.name)}</small>`;
    return `<button class="am-cell ${g.color ? 'sp-color' : ''} r${c.rarity} ${on ? 'sel' : ''} ${c.retired ? 'retired' : ''}" data-pick="${g.id}|${id}" aria-expanded="${on}" title="${esc(c.name)}（${RARITY_NAME[c.rarity]}）">${body}</button>${on ? detailHtml(c) : ''}`;
  });
}

/** 詳細のカード（図鑑の詳細と同じ並び＋季節・漁法・合同調査） */
function detailHtml(c) {
  const sci = c.sci || c.aka ? `<small>${c.sci ? `<em>${esc(c.sci)}</em>` : ''}${c.sci && c.aka ? ' ・ ' : ''}${c.aka ? `別名 ${esc(c.aka)}` : ''}</small>` : '';
  const season = c.seasons?.length ? c.seasons.map((i) => SEASONS[i]).join('・') : '通年';
  const methods = (SPECIES_METHODS[c.id] ?? []).map((m) => getMethod(m)?.name ?? m).join('・') || 'なし';
  const joint = allPools().filter((p) => p.joint && p.pool.includes(c.id)).map((p) => p.name.replace(/^合同：/, '')).join('・');
  const row = (k, v) => `<dt>${k}</dt><dd>${esc(v)}</dd>`;
  const map = zukanMap(c.id, Infinity, { hint: '旗か名前をタップすると、その採取地の魚種に絞り込みます。', label: (name) => `${name}の魚種に絞り込む` });
  return `<div class="sp-card" id="sp-card"><div class="sp-info">
      <div class="sp-head"><span class="am-cell sp-pic r${c.rarity}">${img(c.id)}</span><div><b>${esc(c.name)} ${flags(c)}</b>${sci}<small>${creatureInfo(c.id, `集客力 ${c.appeal}`)}</small><small>id：${esc(c.id)}</small></div></div>
      <p class="sp-size">全長 ${size(c.len)} ・ ${WATER[zoneOf(c.id)].label}</p>
      <p class="sp-text">${esc(NOTES[c.id] ?? '（解説はまだありません）')}</p>
      <dl>${row('季節', season)}${row('漁法', methods)}${joint ? row('合同調査', joint) : ''}</dl>
      <div class="ad-acts"><button id="sp-edit" class="primary">編集する</button></div></div>
    <div class="sp-where">${map || '<p class="ad-note">どの採取地・合同調査でも捕れません。</p>'}${colorRow(c.id)}</div></div>`;
}

/** 押したブロックの詳細を開く（開いていれば閉じる）。詳細は一覧に1つだけ。開いたら true */
export function openCard(cell) {
  const list = cell.closest('#sp-list');
  const old = list.querySelector('[data-pick].sel');
  old?.classList.remove('sel');
  old?.setAttribute('aria-expanded', 'false');
  list.querySelector('#sp-card')?.remove();
  if (old === cell) return false;
  cell.classList.add('sel');
  cell.setAttribute('aria-expanded', 'true');
  cell.insertAdjacentHTML('afterend', detailHtml(getCreature(cell.dataset.pick.split('|')[1])));
  bindCard(list);
  return true;
}

/** 色違いの画像を頼み、カードの吹き出しの先を選んだブロックに合わせる（列の数は画面の幅で変わる） */
export function bindCard(root) {
  watchShots(root);
  const card = root.querySelector('#sp-card');
  const cell = card?.previousElementSibling;
  if (!card) return;
  new ResizeObserver(() => card.style.setProperty('--tip', `${cell.offsetLeft - card.offsetLeft + cell.offsetWidth / 2}px`)).observe(card);
}
