import { RARITY_NAME } from '../expedition/creatureData.js';
import { isDecor } from '../decor/decorThemes.js';
import { DEFAULT_RATES, RARITIES, ratesOf } from '../gacha/gachaRates.js';
import { oddsOf } from '../gacha/gachaData.js';
import { decorOdds } from '../decor/decor.js';
import { COMMON, ratesEntry } from './gachaState.js';
import { esc } from './adminUi.js';

const pct = (n) => `${+n.toFixed(2)}%`;

/** 排出率の表：共通の値と、ガチャごとの値（空欄なら共通）。下に、種ごとの実際の確率を出す */
export function ratesHtml(cfg, machines, nameOf, opened) {
  const row = (id, name) => {
    const own = ratesEntry(cfg, id) ?? {};
    const has = RARITIES.some((r) => own[r] != null && own[r] !== '');
    const base = id === COMMON ? DEFAULT_RATES : ratesOf(id);
    const sum = RARITIES.reduce((s, r) => s + (+own[r] || 0), 0);
    const cells = RARITIES.map((r) => `<td><input type="number" min="0" max="100" step="0.1" data-rate="${id}:${r}" value="${own[r] ?? ''}" placeholder="${has ? 0 : base[r]}" aria-label="${esc(name)}の${RARITY_NAME[r]}の確率"></td>`).join('');
    const total = !has ? `<small>${id === COMMON ? '初期の値' : '共通の値'}</small>` : `<span class="${Math.abs(sum - 100) > 0.01 ? 'ad-warn' : ''}">${pct(sum)}</span>`;
    return `<tr><td>${esc(name)}</td>${cells}<td>${total}</td><td>${has ? `<button data-rate-reset="${id}">元に戻す</button>` : ''}</td></tr>`;
  };
  return `<section class="ad-card"><h3>排出率</h3>
    <p class="ad-note">レア度ごとの確率（%）。1行の合計を100にします。空欄のガチャは「共通」と同じです。出る物がいないレア度と0%のレア度は除いて割り直します（下の「実際の確率」が、ゲームの確率表と抽選に使う値です）。10連の${RARITY_NAME[3]}以上の確定と、100回の天井は変わりません。</p>
    <div class="ad-scroll"><table class="ad-table ad-rates"><thead><tr><th>ガチャ</th>${RARITIES.map((r) => `<th>${RARITY_NAME[r]}</th>`).join('')}<th>合計</th><th></th></tr></thead>
    <tbody>${row(COMMON, '共通')}${machines.map((m) => row(m.id, nameOf(m))).join('')}</tbody></table></div>
    <h4>実際の確率 <small>押すと種ごとに出します</small></h4>${machines.map((m) => actual(m, nameOf, opened)).join('')}</section>`;
}

function actual(m, nameOf, opened) {
  const tiers = isDecor(m.id) ? decorOdds(m.id) : oddsOf(m.id);
  const head = tiers.map((t) => `${RARITY_NAME[t.rarity]} ${pct(t.rate)}`).join(' ・ ') || '出る生き物がいません';
  const chips = tiers.flatMap((t) => (t.species ?? t.items).map((x) => `<span class="ad-chip r${t.rarity}">${esc(x.name)}<small>${pct(x.rate)}</small></span>`));
  return `<details data-odds="${m.id}" ${opened.has(m.id) ? 'open' : ''}><summary>${esc(nameOf(m))}：${head}</summary><div class="ad-chips">${chips.join('')}</div></details>`;
}

/** 入力欄・元に戻す・開閉をつなぐ */
export function bindRates(root, cfg, opened, changed) {
  for (const el of root.querySelectorAll('[data-rate]')) {
    el.onchange = () => {
      const [id, r] = el.dataset.rate.split(':');
      ratesEntry(cfg, id, true)[r] = el.value === '' ? null : Math.min(100, Math.max(0, +el.value || 0));
      // 描き直しても、Tab などで移った先の欄に入力を続けられるようにする
      setTimeout(() => {
        const next = document.activeElement?.dataset?.rate;
        changed();
        if (next) root.querySelector(`[data-rate="${next}"]`)?.select();
      });
    };
  }
  for (const el of root.querySelectorAll('[data-rate-reset]')) {
    el.onclick = () => {
      const o = ratesEntry(cfg, el.dataset.rateReset, true);
      for (const r of RARITIES) delete o[r];
      changed();
    };
  }
  for (const el of root.querySelectorAll('[data-odds]')) el.ontoggle = () => opened[el.open ? 'add' : 'delete'](el.dataset.odds);
}
