import { getCreature, RARITY_NAME } from '../expedition/creatureData.js';
import { CATS } from '../gacha/gachaData.js';
import { getItem } from '../management/walletData.js';
import { creatureThumb } from './creatureThumb.js';
import { icon } from './icons.js';
import { shortNum } from './currency.js';

/**
 * 獲得アイテム一覧（rewardReveal.js）のブロックと詳細の中身。
 * 受け取る物の書き方（entry）：
 *   { kind: 'coin', n } / { kind: 'dia', n, note }
 *   { kind: 'creature', id, n, gone }   gone：満杯で放流した分（灰色・飛ばさない）
 *   { kind: 'egg', cat, rarity, n }
 *   { kind: 'item', id, n }             ショップのアイテム（walletData.js の ITEMS）
 *   { kind: 'decor', key, name, rarity, chip }  内装ガチャの景品
 *   { kind: 'badge', name }
 */
const num = (n) => Math.floor(n).toLocaleString('ja-JP');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const svg = (body) => `<svg class="ic-fill" viewBox="0 0 24 24" width="44" height="44" aria-hidden="true">${body}</svg>`;

/** アイテムの種類ごとの塗りのアイコン */
const ITEM_ICON = {
  catch: (it) => svg(`<circle cx="12" cy="12" r="10.5" fill="#2fb39a"/><text x="12" y="16" text-anchor="middle" font-size="10.500" font-weight="700" fill="#fff">×${it.mult}</text>`),
  boost: () => svg('<circle cx="12" cy="12" r="10.5" fill="#ffb53d"/><path d="M13.500 3.500L6.500 13.500H11l-1 7 7-10h-4.500z" fill="#fff"/>'),
  nurse: () => svg('<circle cx="12" cy="12" r="10.5" fill="#ff8fa8"/><path d="M12 18s-5.500-3.400-5.500-7.400a3.100 3.100 0 0 1 5.500-1.900 3.100 3.100 0 0 1 5.500 1.900c0 4-5.500 7.400-5.500 7.400z" fill="#fff"/>'),
  event: () => svg('<rect x="2.500" y="5" width="19" height="14" rx="3" fill="#8f6be8"/><path d="M12 7.600l1.400 2.900 3.100.4-2.300 2.200.6 3.100-2.800-1.500-2.800 1.500.6-3.100-2.300-2.200 3.100-.4z" fill="#ffe27a"/>'),
};
/** 内装ガチャのデザイン（水槽台・説明プレート・天井照明）：その物の形を、デザインの色で塗る */
const SKIN_ICON = {
  stand: (c) => svg(`<rect x="4" y="3.500" width="16" height="7" rx="1" fill="#bfe6f5" stroke="#6aa9c6" stroke-width=".8"/><rect x="3" y="11" width="18" height="2.500" rx=".8" fill="${c}" stroke="rgba(0,0,0,.25)" stroke-width=".6"/><path d="M4.500 13.500h3v7h-3zM16.500 13.500h3v7h-3z" fill="${c}" stroke="rgba(0,0,0,.25)" stroke-width=".6"/>`),
  plate: (c) => svg(`<rect x="3" y="6" width="18" height="12" rx="1.800" fill="${c}" stroke="rgba(0,0,0,.3)" stroke-width=".8"/><path d="M6 10h8M6 13h12M6 15.500h9" stroke="rgba(120,120,120,.75)" stroke-width="1.100" stroke-linecap="round"/>`),
  light: (c) => svg(`<path d="M12 2v6" stroke="#6b7680" stroke-width="1.200"/><path d="M5 15a7 7 0 0 1 14 0z" fill="${c}" stroke="rgba(0,0,0,.3)" stroke-width=".8"/><path d="M8 17.500h8l-1.500 3h-5z" fill="#fff4b0"/>`),
};
const skinKind = (key) => (key?.startsWith('skin:') ? key.split(':')[1] : null);
const BADGE = svg('<path d="M8 2.500h8l-2.500 7h-3z" fill="#e05656"/><circle cx="12" cy="14.500" r="6.500" fill="#f5b921"/><circle cx="12" cy="14.500" r="3.800" fill="#ffe27a"/>');
const BOX = svg('<path d="M3 8l9-5 9 5v8l-9 5-9-5z" fill="#c9a06a"/><path d="M3 8l9 5 9-5-9-5z" fill="#e3c08c"/><path d="M12 13v8l9-5V8z" fill="#a9824f"/>');
/** 加速・保育管理は時間だけを小さく添える（アイコンが同じなので） */
const itemCap = (it) => (it.kind === 'boost' || it.kind === 'nurse' ? it.name.replace(/^(加速 |保育管理 )/, '') : '');

/** 同じ物をまとめるためのキー */
export function keyOf(e) {
  const id = e.kind === 'egg' ? `${e.cat}:${e.rarity}` : e.id ?? e.key ?? e.name ?? '';
  return `${e.kind}:${id}:${e.gone ? 1 : 0}`;
}

/** 閉じたあとに入っていく先：コイン・ダイヤは上部の資産、それ以外はメニューの「アイテム」 */
export const targetOf = (e) => (e.kind === 'coin' ? 'coin' : e.kind === 'dia' ? 'dia' : 'box');

function picture(e, previews) {
  if (e.kind === 'coin') return icon('coin', 44);
  if (e.kind === 'dia') return icon('gem', 44);
  if (e.kind === 'creature') return creatureThumb(previews, e.id);
  if (e.kind === 'egg') return `<i class="rw-eggpic" style="--egg:${CATS[e.cat]?.egg ?? '#eee'}"></i>`;
  if (e.kind === 'item') {
    const it = getItem(e.id);
    return it ? ITEM_ICON[it.kind]?.(it) ?? BOX : BOX;
  }
  if (e.kind === 'badge') return BADGE;
  if (e.kind === 'decor') {
    const url = e.key?.startsWith('obj:') ? previews.get(e.key.slice(4)) : null;
    if (url) return `<img class="rw-img" src="${url}" alt="">`;
    const skin = SKIN_ICON[skinKind(e.key)];
    return skin ? skin(e.chip ?? '#ccc') : BOX;
  }
  return BOX;
}

/** レア度（枠の色に使う）。無い物は 0 */
function rarityOf(e) {
  if (e.kind === 'creature') return getCreature(e.id)?.rarity ?? 1;
  return e.rarity ?? 0;
}

/**
 * 画面の中に置く結果のブロック（ガチャの結果など）。左詰めで並べ、タップで下に詳細。
 * act：タップを受ける data-act（data-id はブロックの番号）。pick：詳細を出しているブロック
 */
export function resultGrid(entries, previews, { act, pick = -1, pop = false } = {}) {
  const blocks = entries.map((e, i) => blockHtml(e, i, previews, act).replace('class="rw-block', `class="rw-block${i === pick ? ' on' : ''}`)).join('');
  const detail = entries[pick] ? `<div class="rw-detail rw-inline">${detailHtml(entries[pick])}</div>` : '';
  return `<div class="rw-grid rw-inline${pop ? ' rw-pop' : ''}">${blocks}</div>${detail}`;
}

/** ブロック1つ：絵と、右下の ×数（コイン・ダイヤは常に、ほかは2個以上のとき） */
export function blockHtml(e, i, previews, act = '') {
  const many = e.kind === 'coin' || e.kind === 'dia' || e.n > 1;
  const it = e.kind === 'item' ? getItem(e.id) : null;
  const cap = it ? itemCap(it) : '';
  const tag = e.gone ? '放流' : e.isNew ? 'NEW' : '';
  const tap = act ? ` data-act="${act}" data-id="${i}"` : '';
  return `<button type="button" class="rw-block rw-${e.kind} r${rarityOf(e)}${e.gone ? ' gone' : ''}" data-i="${i}"${tap} style="--i:${Math.min(i, 14)}" aria-label="${esc(nameOf(e))}${many ? ` ×${num(e.n)}` : ''}">
    <span class="rw-pic">${picture(e, previews)}</span>${cap ? `<i class="rw-cap">${esc(cap)}</i>` : ''}${tag ? `<i class="rw-tag">${tag}</i>` : ''}${many ? `<b class="rw-n">×${shortNum(e.n)}</b>` : ''}</button>`;
}

export function nameOf(e) {
  if (e.kind === 'coin') return 'コイン';
  if (e.kind === 'dia') return 'ダイヤ';
  if (e.kind === 'creature') return getCreature(e.id)?.name ?? e.id;
  if (e.kind === 'egg') return `${CATS[e.cat]?.name ?? ''}の卵`;
  if (e.kind === 'item') return getItem(e.id)?.name ?? e.id;
  if (e.kind === 'badge') return `記念バッジ「${e.name}」`;
  return e.name ?? '';
}

/** ブロックをタップしたときの詳細（名前・数・1行の説明） */
export function detailHtml(e) {
  const r = rarityOf(e);
  let sub = '';
  if (e.kind === 'dia') sub = (e.notes ?? []).join(' ・ ');
  else if (e.kind === 'creature') sub = `レア度 ${RARITY_NAME[r]}${e.gone ? ' ・ 保持枠がいっぱいのため放流' : ''}`;
  else if (e.kind === 'egg') sub = `レア度 ${RARITY_NAME[r]} ・ 中身はかえるまでのお楽しみ`;
  else if (e.kind === 'item') sub = getItem(e.id)?.text ?? '';
  else if (e.kind === 'decor') sub = `レア度 ${RARITY_NAME[r] ?? ''}`;
  else if (e.kind === 'coin') sub = (e.notes ?? []).join(' ・ ');
  return `<b>${esc(nameOf(e))} <span>×${num(e.n)}</span></b>${sub ? `<small>${esc(sub)}</small>` : ''}`;
}
