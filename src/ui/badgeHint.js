/**
 * 一覧の外にあるバッジの方向を、一覧の上端・下端の赤い「！」で知らせる（図鑑・メールなど）。
 * タップすると、その方向で一番近いバッジの項目までスクロールする。
 *   updateBadgeHint(sheetEl)   シートを描くたびに呼ぶ（一覧 .gs-list のスクロールも追う）
 */
const BADGES = [
  '.zk-up', // 図鑑：成長できる
  '.zk-dot', // 図鑑：お知らせのあるジャンル
  '[data-act="zk-claim"]', // 図鑑：達成報酬
  '.ml-head.unread', // メール：未読
  '.ml-todo', // メール：要対応
  '[data-badge]', // ほかの画面で付ける印
].join(', ');
const ITEM = 'button, .zk-cell, .ml-mail, .gs-row, .st-sum'; // スクロールして見せる単位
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
    if (r.bottom < box.top + MARGIN) above.push(el);
    else if (r.top > box.bottom - MARGIN) below.push(el);
  }
  // 近い順（上は下から、下は上から）
  above.sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top);
  below.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
  return { above, below, box };
}

function button(sheet, dir) {
  let b = sheet.querySelector(`.bh-${dir}`);
  if (!b) {
    b = document.createElement('button');
    b.type = 'button';
    b.className = `bh bh-${dir}`;
    b.setAttribute('aria-label', dir === 'up' ? '上にお知らせがあります' : '下にお知らせがあります');
    b.innerHTML = `<b>!</b><i aria-hidden="true">${dir === 'up' ? '▲' : '▼'}</i>`;
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const list = sheet.querySelector('.gs-list');
      const t = list && targets(list)[dir === 'up' ? 'above' : 'below'][0];
      t?.scrollIntoView({ block: 'center', behavior: 'smooth' });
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
  up.style.top = `${box.top - s.top + 6}px`;
  down.style.top = `${box.bottom - s.top - 6 - 34}px`;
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
