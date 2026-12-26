import { ib } from './iconBtn.js';
import { coin } from './currency.js';
import { gain } from './rewardReveal.js';
import { t, LOCALE } from '../i18n/i18n.js';

const num = (n) => Math.round(n).toLocaleString(LOCALE);

/** 留守にしていた時間の書き方（「3時間12分」「45分」） */
function awayText(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${h ? t('{0}時間', [h]) : ''}${h && !m ? '' : t('{0}分', [m])}`;
}

/**
 * 起動時（スプラッシュのあと）の「おかえりなさい、館長」。留守中の営業結果を見せ、収入をその場で受け取る。
 *   report：lifeSystems.takeOffline() の中身 { away, visitors, income, wages, net, capped }
 * 受け取ると獲得アイテム一覧（コイン）を出して閉じる。閉じたら解決する Promise を返す
 */
export function welcomeBack(el, { report, economy, save }) {
  if (!report) return Promise.resolve();
  const { away, visitors, income, wages, net, capped } = report;
  el.innerHTML = `<div class="wb-card" role="document">
    <h3>${t('おかえりなさい、館長')}</h3>
    <p>${t('留守のあいだ（{0}）も営業していました。', [awayText(away)])}</p>
    <dl>
      <dt>${t('来館者')}</dt><dd>${t('{0}人', [num(visitors)])}</dd>
      <dt>${t('入館料')}</dt><dd>${coin(income)}</dd>
      <dt>${t('賃金')}</dt><dd>−${coin(wages)}</dd>
      <dt class="wb-net">${t('受け取り')}</dt><dd class="wb-net">${coin(net)}</dd>
    </dl>
    ${capped ? `<small>${t('計算されるのは最大{0}時間までです。', [capped])}</small>` : ''}
    <button class="primary" data-wb="take">${net > 0 ? ib('take', t('受け取る'), coin(net)) : ib('check', t('閉じる'))}</button>
  </div>`;
  el.setAttribute('aria-label', t('おかえりなさい、館長'));
  el.hidden = false;
  return new Promise((resolve) => {
    el.querySelector('[data-wb="take"]').addEventListener('click', () => {
      el.hidden = true;
      el.innerHTML = '';
      if (net > 0) {
        economy.earn(net);
        gain([{ kind: 'coin', n: net }]);
      }
      save?.();
      resolve();
    }, { once: true });
  });
}
