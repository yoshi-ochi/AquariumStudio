import './gachaMotion.css';
import { t } from '../i18n/i18n.js';

/**
 * ガチャの演出（卵ガチャ・内装ガチャ・卵のふ化）。画面いっぱいに出して、終わるかタップで resolve する。
 *   playGacha({ kind: 'egg' | 'decor' | 'hatch', color, rarity, count })
 *   color：卵の色（内装ガチャは使わない） rarity：出た物の最高レア度（光の色） count：引いた数
 * 流れ：落ちてくる → 揺れる（レア度が高いほど長く） → ひびが入る → 割れて光る。
 * 結果そのものはガチャの画面にブロックで出す（ここでは見せない）。
 */
const GLOW = { 1: '#7cdc7f', 2: '#5fa8f0', 3: '#b07cf0', 4: '#ffcc3a' };
const SPARKS = 14;

export function playGacha({ kind = 'egg', color = '#f4efe2', rarity = 1, count = 1 } = {}) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.id = 'gacha-motion';
    el.className = `gm-${kind === 'decor' ? 'box' : 'egg'} gm-r${rarity}`;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', kind === 'hatch' ? t('卵がかえります') : t('ガチャの演出'));
    el.style.setProperty('--egg', color);
    el.style.setProperty('--glow', GLOW[rarity] ?? GLOW[1]);
    // 揺れる回数：レア度が高いほど長く引っぱる
    el.style.setProperty('--shake', `${560 + rarity * 140}ms`);
    const sparks = Array.from({ length: SPARKS }, (_, i) => `<i style="--a:${(360 / SPARKS) * i}deg;--d:${70 + ((i * 37) % 60)}px"></i>`).join('');
    el.innerHTML = `<div class="gm-rays"></div><div class="gm-stage">
        <div class="gm-obj"><i class="gm-bottom"></i><i class="gm-top"></i><svg class="gm-crack" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><polyline points="2,10 14,4 26,14 38,5 50,15 62,4 74,14 86,5 98,11"/></svg></div>
        <div class="gm-flash"></div><div class="gm-sparks">${sparks}</div>
      </div>${count > 1 ? `<b class="gm-count">×${count}</b>` : ''}<small class="gm-skip">${t('タップでスキップ')}</small>`;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      el.classList.add('gm-out');
      setTimeout(() => el.remove(), 180);
      resolve();
    };
    el.addEventListener('click', finish);
    document.body.append(el);
    // 揺れの長さ＋割れて光るまで
    const total = 380 + 560 + rarity * 140 + 260 + 900;
    const timer = setTimeout(finish, total);
  });
}
