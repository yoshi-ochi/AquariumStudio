import { ib } from './iconBtn.js';
import './purchaseWait.css';
import { icon } from './icons.js';
import { t } from '../i18n/i18n.js';

/**
 * 購入・復元の待ち画面（画面全体を切り替える。起動画面と同じ紺の海に泡が上る）。
 * const w = openPurchaseWait({ title, steps: ['準備', …] });
 * w.step(文)：次の段階へ進める／w.finish(見出し)：済んだ印と見出しを出して少し後に閉じる
 * w.fail(文, { title, soft })：見出し・文・「閉じる」を出し、閉じられるまで待つ／w.close()：すぐ閉じる
 */
const BUBBLES = 14;
const rand = (a, b) => a + Math.random() * (b - a);

export function openPurchaseWait({ title, steps = [] }) {
  const el = document.createElement('div');
  el.id = 'purchase-wait';
  el.setAttribute('role', 'alertdialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-live', 'polite');
  const bubbles = Array.from({ length: BUBBLES }, () => {
    const s = rand(6, 22).toFixed(0);
    return `<i style="left:${rand(2, 98).toFixed(1)}%;width:${s}px;height:${s}px;--d:${rand(5, 11).toFixed(1)}s;--w:${rand(-2, 2).toFixed(1)}s;--x:${rand(-24, 24).toFixed(0)}px"></i>`;
  }).join('');
  el.innerHTML = `
    <div class="pw-bubbles" aria-hidden="true">${bubbles}</div>
    <div class="pw-box">
      <div class="pw-gem" aria-hidden="true"><span class="pw-ring"></span><span class="pw-ring r2"></span><span class="pw-ic">${icon('gem', 64)}</span><span class="pw-mark"></span></div>
      <h2 class="pw-title">${title}</h2>
      <ol class="pw-steps" style="--n:${steps.length}">${steps.map((s) => `<li><b></b><span>${s}</span></li>`).join('')}</ol>
      <p class="pw-text"></p>
      <div class="pw-bar" aria-hidden="true"><span></span></div>
      <button type="button" class="pw-close" hidden>${ib('close', t('閉じる'))}</button>
    </div>`;
  document.body.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const items = [...el.querySelectorAll('.pw-steps li')];
  let at = -1;
  const mark = () => items.forEach((li, i) => li.className = i < at ? 'done' : i === at ? 'on' : '');

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    el.classList.add('out');
    setTimeout(() => el.remove(), 220);
  };

  return {
    step(text) {
      if (closed) return;
      at = Math.min(at + 1, items.length - 1);
      mark();
      $('.pw-text').textContent = text;
    },
    finish(title) {
      if (closed) return Promise.resolve();
      at = items.length;
      mark();
      el.classList.add('ok');
      $('.pw-title').textContent = title;
      $('.pw-text').textContent = '';
      return new Promise((res) => setTimeout(() => { close(); setTimeout(res, 220); }, 900));
    },
    fail(text, { title, soft = false } = {}) {
      if (closed) return Promise.resolve();
      el.classList.add(soft ? 'soft' : 'ng');
      if (title) $('.pw-title').textContent = title;
      $('.pw-text').textContent = text;
      const btn = $('button.pw-close');
      btn.hidden = false;
      btn.focus();
      return new Promise((res) => btn.addEventListener('click', () => { close(); res(); }, { once: true }));
    },
    close,
    el,
  };
}

/** Web版で購入ボタンを押したとき：アプリ版で買うよう案内する（同じ海の画面）。url が空なら「準備中」 */
export function showAppOnly(url) {
  const w = openPurchaseWait({ title: t('Web版では購入できません') });
  w.el.classList.add('pw-guide');
  if (url) w.el.querySelector('button.pw-close').insertAdjacentHTML('beforebegin', `<a class="pw-close pw-link" href="${url}" target="_blank" rel="noopener">${t('App Store で見る')}</a>`);
  const text = url
    ? t('App Store からダウンロードしたアプリ版でプレイしてください。同じアカウントでログインすれば、買ったダイヤやパスはWeb版にも反映されます。')
    : t('App Store のアプリ版で購入できるようになります（公開の準備中です）。同じアカウントでログインすれば、買ったダイヤやパスはWeb版にも反映されます。');
  return w.fail(text, { soft: true });
}
