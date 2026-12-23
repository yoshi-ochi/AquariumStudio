import { icon } from './icons.js';
import { LOCALE, lang } from '../i18n/i18n.js';
import { shortNum } from './currency.js';

/**
 * 合同調査に出資したときの動き：押したボタンからコインが調査のバーへ飛び、バーが光って「＋◯万」が浮かぶ。
 * バーの伸びは allianceView.js が描き直すときに付ける（前の長さから伸ばす）。
 */
export function fundBurst(btn, amount) {
  if (!btn || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const row = btn.closest('.gs-row');
  const bar = row?.querySelector('.st-bar');
  if (!bar) return;
  const from = btn.getBoundingClientRect();
  const to = bar.getBoundingClientRect();
  for (let k = 0; k < 6; k++) {
    const c = document.createElement('i');
    c.className = 'fb-coin';
    c.innerHTML = icon('coin', 18);
    const x0 = from.left + from.width / 2 + (k - 2.5) * 6;
    const y0 = from.top + from.height / 2;
    Object.assign(c.style, { left: `${x0 - 9}px`, top: `${y0 - 9}px` });
    document.body.append(c);
    const dx = to.left + to.width * (0.3 + k * 0.08) - x0;
    const dy = to.top + to.height / 2 - y0;
    c.animate(
      [
        { transform: 'translate(0, 0) scale(.6)', opacity: 0 },
        { transform: `translate(${dx * 0.3}px, ${dy * 0.3 - 40}px) scale(1.1)`, opacity: 1, offset: 0.35 },
        { transform: `translate(${dx}px, ${dy}px) scale(.5)`, opacity: 0.2 },
      ],
      { duration: 650, delay: k * 45, easing: 'cubic-bezier(.3, .6, .5, 1)', fill: 'both' },
    ).onfinish = () => c.remove();
  }
  const plus = document.createElement('b');
  plus.className = 'fb-plus';
  plus.innerHTML = `${icon('coin', 14)}+${amount < 10000 ? amount.toLocaleString(LOCALE) : lang === 'ja' ? `${amount / 10000}万` : shortNum(amount)}`;
  Object.assign(plus.style, { left: `${to.left + to.width / 2}px`, top: `${to.top - 4}px` });
  document.body.append(plus);
  setTimeout(() => plus.remove(), 1300);
  bar.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.6)' }, { filter: 'brightness(1)' }], { duration: 500, delay: 450 });
}
