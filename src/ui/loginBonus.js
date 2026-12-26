import { ib } from './iconBtn.js';
import './loginBonus.css';
import { LOGIN } from '../management/walletData.js';
import { loginDia } from '../game/loginStreak.js';
import { askConfirm } from './dialog.js';
import { dia, diaBtn } from './currency.js';
import { sceneBusy } from './rewardReveal.js';
import { t, LOCALE } from '../i18n/i18n.js';

const num = (n) => n.toLocaleString(LOCALE);
const DAYS = LOGIN.max / LOGIN.step; // 上限に届く日（10日目）

/** 10日分のます。連続が10日を超えたら全部に印を付ける */
function cells(n) {
  return Array.from({ length: DAYS }, (_, i) => {
    const d = i + 1;
    const cls = d === Math.min(n, DAYS) ? 'today' : d < n ? 'done' : '';
    return `<li class="${cls}"><small>${t('{0}日目', [d])}${d === DAYS ? t('〜') : ''}</small>${dia(loginDia(d))}${d <= n ? '<i aria-hidden="true">✓</i>' : ''}</li>`;
  }).join('');
}

/** 途切れた連続の回復（回復できるときだけ）。data-act は置いた画面が受ける。inSheet：ダイヤが足りないときにショップへ移れる画面か */
export function restoreHtml(daily, act, { inSheet = true } = {}) {
  const o = daily.restoreOffer;
  if (!o) return '';
  const attrs = inSheet || daily.wallet.canAfford(LOGIN.restore) ? diaBtn(daily.wallet, LOGIN.restore, act, '', { cls: '' }) : 'class="lack" disabled';
  return `<div class="lb-restore"><b>${t('連続{0}日のログインが途切れました', [o.before])}</b>
    <small>${t('回復すると連続{0}日になり、今日のボーナスとの差の {1} を受け取れます。来なかった日の分は受け取れません。回復できるのは、あと{2}日です。', [o.n, dia(o.diff), o.left])}</small>
    <button ${attrs}>${dia(LOGIN.restore)} ${t('で回復する')}</button></div>`;
}

/** 回復の確認。したら true */
export async function confirmRestore(daily) {
  const o = daily.restoreOffer;
  if (!o) return false;
  const text = t('{0}ダイヤを使って、連続ログインを{1}日に回復します（無償ダイヤから先に使います）。今日のボーナスとの差の{2}ダイヤを受け取れます。', [num(LOGIN.restore), o.n, o.diff]);
  return (await askConfirm({ title: t('連続ログインの回復'), text, ok: t('回復する') })) && daily.restoreStreak();
}

/** その日の最初のログインで出す画面。ダイヤは先に渡してあり、閉じると獲得アイテム一覧に出る。閉じたら解決する Promise を返す */
export async function showLoginBonus(daily) {
  // ミニゲーム・演出・操作の案内の途中で日付が変わったときは、終わるまで待つ
  while (sceneBusy() || document.querySelector('#guide:not([hidden])')) await new Promise((r) => setTimeout(r, 1000));
  if (document.getElementById('login-bonus')) return;
  const el = document.createElement('div');
  el.id = 'login-bonus';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', t('連続ログインボーナス'));
  const render = () => {
    const n = daily.streak;
    el.innerHTML = `<div class="lb-card"><h3>${t('連続ログインボーナス')}</h3>
      <p class="lb-day"><b>${t('連続{0}日目', [num(n)])}</b><span>${dia(`+${num(loginDia(n))}`)}</span></p>
      <ol class="lb-days">${cells(n)}</ol>
      <p>${n >= DAYS ? t('これからも毎日 {0} を受け取れます。', [dia(LOGIN.max)]) : t('明日もログインすると {0}。1日の区切りは日本時間の0時です。', [dia(loginDia(n + 1))])}</p>
      ${restoreHtml(daily, 'lb-restore', { inSheet: false })}
      <button data-act="lb-close" class="primary">${ib('take', t('受け取る'))}</button></div>`;
  };
  render();
  document.body.append(el);
  el.querySelector('[data-act="lb-close"]').focus({ preventScroll: true });
  await new Promise((resolve) => {
    el.addEventListener('click', async (e) => {
      const act = e.target.closest('button')?.dataset.act;
      if (act === 'lb-close') resolve();
      else if (act === 'lb-restore' && (await confirmRestore(daily))) render();
    });
  });
  el.remove();
}
