import { t as tr } from '../i18n/i18n.js';
/**
 * 一覧の外にあるバッジの方向を、一覧の上端・下端の赤い「！」で知らせる（図鑑・メールなど）。
 * 移動するのは「！」を押したときだけ。押すと、その方向で一番近いバッジの項目を一覧の中央へ出し、
 * 少し光らせる（スクロールするのは一覧だけ。画面全体は動かさない）。項目はそのままタップで詳細を開ける。
 *   updateBadgeHint(sheetEl)   シートを描くたびに呼ぶ（一覧 .gs-list のスクロールも追う）
 */
const BADGES = [
  '.zk-up', // 図鑑：成長できる
  '.zk-genre:not(.active) .zk-dot', // 図鑑：お知らせのある、ほかのジャンル
  '[data-act="zk-claim"]', // 図鑑：達成報酬
  '.ml-head.unread', // メール：未読
  '.ml-todo', // メール：要対応
  '.ml-gift', // メール：受け取っていない報酬
  '[data-badge]', // ほかの画面で付ける印
].join(', ');
const ITEM = '.zk-cell, .zk-genre, .ml-mail, .gs-row, button'; // 中央へ出す単位
const MARGIN = 8; // 端からこれだけ入っていれば見えているとみなす

const watched = new WeakSet();

function targets(list) {
  const box = list.getBoundingClientRect();
  const above = [];
  const below = [];
  for (const b of list.querySelectorAll(BADGES)) {
    const el = b.closest(ITEM) ?? b;
    const r = el.getBoundingClientRect();
    if (!r.height) continue; // 隠れている
    if (r.bottom < box.top + MARGIN) above.push([el, r]);
    else if (r.top > box.bottom - MARGIN) below.push([el, r]);
  }
  // 近い順（上は下から、下は上から）
  above.sort((a, b) => b[1].top - a[1].top);
  below.sort((a, b) => a[1].top - b[1].top);
  return { above, below, box };
}

/** 一覧だけを動かして、項目を中央に出す */
function jump(list, el) {
  const box = list.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  list.scrollTop += r.top - box.top - (box.height - r.height) / 2;
  el.classList.remove('bh-flash');
  void el.offsetWidth; // 続けて押したときも光らせ直す
  el.classList.add('bh-flash');
  setTimeout(() => el.classList.remove('bh-flash'), 1300);
}

function button(sheet, dir) {
  let b = sheet.querySelector(`.bh-${dir}`);
  if (!b) {
    b = document.createElement('button');
    b.type = 'button';
    b.className = `bh bh-${dir}`;
    b.setAttribute('aria-label', dir === 'up' ? tr('上のお知らせへ移動') : tr('下のお知らせへ移動'));
    b.innerHTML = `<b>!</b><i aria-hidden="true">${dir === 'up' ? '▲' : '▼'}</i>`;
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const list = sheet.querySelector('.gs-list');
      const t = list && targets(list)[dir === 'up' ? 'above' : 'below'][0];
      if (t) jump(list, t[0]);
      place(sheet);
    });
    sheet.append(b);
  }
  return b;
}

function place(sheet) {
  const list = sheet.querySelector('.gs-list');
  const up = button(sheet, 'up');
  const down = button(sheet, 'down');
  if (!list || sheet.hidden) {
    up.hidden = down.hidden = true;
    return;
  }
  const { above, below, box } = targets(list);
  const s = sheet.getBoundingClientRect();
  up.hidden = !above.length;
  down.hidden = !below.length;
  // 一覧の右端に寄せる（項目の上にかぶる所を小さくする）
  const right = `${s.right - box.right + 6}px`;
  up.style.right = down.style.right = right;
  up.style.top = `${box.top - s.top + 6}px`;
  down.style.top = `${box.bottom - s.top - 6 - 30}px`;
}

export function updateBadgeHint(sheet) {
  const list = sheet.querySelector('.gs-list');
  if (list && !watched.has(list)) {
    watched.add(list);
    let raf = 0;
    list.addEventListener('scroll', () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => place(sheet));
    }, { passive: true });
  }
  place(sheet);
}
