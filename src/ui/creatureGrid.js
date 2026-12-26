import { ib } from './iconBtn.js';
import { getCreature, RARITY_NAME } from '../expedition/creatureData.js';
import { creatureThumb } from './creatureThumb.js';
import { octagrams } from './octagram.js';
import { coin as yen, coinText, shortNum, usesMan } from './currency.js';
import { part } from './sheetPatch.js';
import { t, LOCALE } from '../i18n/i18n.js';

const COLS = 4;
const num = (n) => n.toLocaleString(LOCALE);
/** アイコンの上の小さな数：1万以上は「1.2万」（英語は 12K） */
const short = (n) => (n < 10000 ? n : usesMan ? t('{0}万', [+(n / 10000).toFixed(n >= 100000 ? 0 : 1)]) : shortNum(n));

/**
 * 生き物を4列のアイコンで並べる（種類が多くても一覧しやすい）。
 * タップで選ぶと、その行のすぐ下に操作カード（panel）を差し込む。カードの吹き出しの先が選んだアイコンを指す。
 * マスとカードは1つずつ部品（sheetPatch.js の part）にして、シートが変わった所だけ差し替えられるようにする。
 *   items: [{ id, n, pieces?, shown? }]（n は所持数など、アイコンの左上に ×n で出す。pieces は成長のピース数、
 *   shown はこの水槽で展示中の数（右上に「展示 n」。文字は shownLabel で変えられる。shownLow で絵の右下に出す＝大きな数が左上の数と重ならない）。n が 0 のアイコンは薄く出す）
 */
export function creatureGrid(previews, items, { sel = null, panel = '', group = null, shownLabel = t('展示'), shownLow = false } = {}) {
  const at = items.findIndex((it) => it.id === sel);
  const out = [];
  items.forEach(({ id, n, pieces, shown }, i) => {
    const c = getCreature(id);
    const showing = shown ? `<i class="cg-shown${shownLow ? ' low' : ''}" title="${t('{0}中 {1}匹', [shownLabel, shown])}">${shownLabel} ${short(shown)}</i>` : '';
    out.push(part(`<button class="cg-cell ${sel === id ? 'sel' : ''} ${n ? '' : 'none'}" data-act="cg-pick" data-id="${group ? `${group}|` : ''}${id}" aria-label="${t('{0} 所持{1}匹{2}', [c?.name ?? id, n, shown ? t(' {0}中{1}匹', [shownLabel, shown]) : ''])}" aria-expanded="${sel === id}">${creatureThumb(previews, id, pieces != null ? `<i class="oct-badge">${octagrams(pieces, { mini: true })}</i>` : '')}<i class="cg-n">×${short(n)}</i>${showing}<small>${c?.name ?? id}</small></button>`));
    // 選んだアイコンの行の最後（または一覧の最後）にカードを入れる
    const rowEnd = Math.min(items.length - 1, Math.floor(at / COLS) * COLS + COLS - 1);
    if (at >= 0 && panel && i === rowEnd) {
      const left = (((at % COLS) + 0.5) / COLS) * 100;
      out.push(part(`<div class="cg-pop" style="--tip:${left}%">${panel}</div>`));
    }
  });
  return `<div class="cg-grid">${out.join('')}</div>`;
}

/**
 * 操作カードの中身：名前と説明、数の選択（−・スライダー・＋・数・最大）、操作ボタン。
 * buttons: [{ act, id, icon, label, val?, unit?, primary?, disabled? }]
 *   ボタンに出すのは icon と val（既定は選んだ数）だけで、label は読み上げ用（iconBtn.js）
 *   id・label・val の {n} は選んだ数、{yen} は unit×数 の金額、{xp} は xp×数 の経験値に置き換わる（スライダーを動かすとその場で更新）
 */
export function qtyPanel({ title, sub = '', info = '', extra = '', after = '', max, qty, buttons, field = 'cg-qty' }) {
  const n = Math.max(1, Math.min(qty, max));
  const fill = (s, b) => s.replaceAll('{n}', n).replaceAll('{yen}', coinText((b.unit ?? 0) * n)).replaceAll('{xp}', ((b.xp ?? 0) * n).toLocaleString(LOCALE));
  const val = (b) => (b.val ?? '{n}').replaceAll('{n}', num(n)).replaceAll('{yen}', yen((b.unit ?? 0) * n));
  const btns = buttons.map((b) => `<button data-act="${b.act}" data-id="${fill(b.id, b)}" data-idtpl="${b.id}" data-tpl="${b.label}" data-val="${b.val ?? '{n}'}" data-unit="${b.unit ?? 0}" data-xp="${b.xp ?? 0}" class="${b.primary ? 'primary' : ''}" ${b.disabled ? 'disabled' : ''}>${ib(b.icon, fill(b.label, b), val(b))}</button>`);
  const stepper = max > 1
    ? `<div class="cg-step">
        <button data-act="cg-qty" data-repeat data-id="${Math.max(1, n - 1)}" aria-label="${t('1つ減らす')}" ${n <= 1 ? 'disabled' : ''}>${ib('minus', t('1つ減らす'))}</button>
        <input type="range" data-field="${field}" min="1" max="${max}" step="1" value="${n}" aria-label="${t('数')}" style="--p:${max > 1 ? ((n - 1) / (max - 1)) * 100 : 100}%">
        <button data-act="cg-qty" data-repeat data-id="${Math.min(max, n + 1)}" aria-label="${t('1つ増やす')}" ${n >= max ? 'disabled' : ''}>${ib('plus', t('1つ増やす'))}</button>
        <output class="cg-num">${n}</output>
        <button data-act="cg-qty" data-id="${max}" class="cg-max" aria-label="${t('最大')}" ${n >= max ? 'disabled' : ''}>${ib('max', t('最大'))}</button>
      </div>`
    : '';
  // 見出し（名前・sub・info）→ extra → 数の選択 → ボタン → after の順
  return `<div class="cg-head"><b>${title}</b>${sub}${info ? `<small>${info}</small>` : ''}</div>${extra}${stepper}<div class="cg-acts">${btns.join('')}</div>${after}`;
}

/** スライダーを動かしたとき：再描画せずに数と、ボタンの文字・対象の数を更新する */
export function updateQty(el) {
  const pop = el.closest('.cg-pop');
  if (!pop) return 0;
  const n = Number(el.value);
  const max = Number(el.max);
  el.style.setProperty('--p', `${max > 1 ? ((n - 1) / (max - 1)) * 100 : 100}%`);
  pop.querySelector('.cg-num').textContent = n;
  const [minus, plus, top] = pop.querySelectorAll('.cg-step button');
  minus.dataset.id = Math.max(1, n - 1);
  minus.disabled = n <= 1;
  plus.dataset.id = Math.min(max, n + 1);
  plus.disabled = n >= max;
  top.disabled = n >= max;
  pop.querySelectorAll('.cg-acts button[data-tpl]').forEach((b) => {
    const fill = (s) => s.replaceAll('{n}', n).replaceAll('{yen}', coinText(Number(b.dataset.unit) * n)).replaceAll('{xp}', (Number(b.dataset.xp) * n).toLocaleString(LOCALE));
    b.querySelector('.ib-name').textContent = fill(b.dataset.tpl);
    const v = b.querySelector('.ib-val');
    if (v) v.innerHTML = b.dataset.val.replaceAll('{n}', num(n)).replaceAll('{yen}', yen(Number(b.dataset.unit) * n));
    b.dataset.id = fill(b.dataset.idtpl);
  });
  return n;
}

/** 名前の横に出す短い説明（レア度・枠） */
export const creatureInfo = (id, extra = '') => {
  const c = getCreature(id);
  return t('レア度 {0} ・ 1匹 {1}枠{2}', [RARITY_NAME[c.rarity], c.slots, extra ? t(' ・ {0}', [extra]) : '']);
};
