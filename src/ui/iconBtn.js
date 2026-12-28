import { icon } from './icons.js';

/**
 * アイコンだけのボタンの中身（見た目は iconBtn.css）。名前は画面に出さず、読み上げとマウスの吹き出し用に残す。
 *   ib(アイコン名, 名前, 値)     値（値段・数。HTML 可）だけは文字で出す
 *   tabIb(アイコン名, 名前, 値)  タブ用：選んでいるタブ（.active / aria-pressed）だけ、アイコンの下に名前も出す（幅は変えない）
 *   capIb(アイコン名, 名前)      行き先のボタン用：アイコンの下に小さく名前を出す
 *   dotIb(色, 名前)              色を選ぶボタン用：その色の丸だけを出す
 *   setIb(ボタン, …)            あとから中身を差し替える
 */
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const make = (cls, name, label, value) =>
  `<span class="ib${cls}" title="${esc(label)}">${icon(name)}<span class="ib-name">${esc(label)}</span>${value === '' ? '' : `<span class="ib-val">${value}</span>`}</span>`;

export const ib = (name, label, value = '') => make('', name, label, value);
export const tabIb = (name, label, value = '') => make(' ib-tab', name, label, value);
export const capIb = (name, label) => make(' ib-cap', name, label, '');

/** 色を選ぶボタン：名前の代わりにその色の丸を出す */
export const dotIb = (color, label) => `<span class="ib" title="${esc(label)}"><i class="ib-dot" style="background:${color}"></i><span class="ib-name">${esc(label)}</span></span>`;

export function setIb(btn, name, label, value = '') {
  btn.innerHTML = ib(name, label, value);
  btn.setAttribute('aria-label', label);
  btn.title = label;
}

/** index.html に直接書いたボタン：data-ib（アイコン名）と aria-label から中身を作る。data-ib-cap・data-ib-tab があれば capIb・tabIb */
export function fillIcons(root = document) {
  root.querySelectorAll('[data-ib]').forEach((b) => {
    const put = 'ibCap' in b.dataset ? capIb : 'ibTab' in b.dataset ? tabIb : ib;
    b.innerHTML = put(b.dataset.ib, b.getAttribute('aria-label') ?? '');
  });
}
