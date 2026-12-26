import { ib } from '../ui/iconBtn.js';
import { t } from '../i18n/i18n.js';
import { esc, nameOf } from './shotCell.js';

/** ユーザー設定の「ブロックした人」（ベストショット）。rows：shot_blocked の返事 */
export function blocksHtml(rows) {
  const list = rows.map((r) => `<div class="fp-link-row"><span>${nameOf(r)}</span><button data-act="unblock" data-id="${esc(r.user_id)}">${ib('userOk', t('ブロックを解除'))}</button></div>`).join('');
  return `<button data-act="account-back">${ib('back', t('戻る'))}</button>
    <h4>${t('ブロックした人')}</h4>
    <p class="muted">${t('おたがいのベストショットの投稿が見えない相手です。解除すると、また見えるようになります。')}</p>
    ${list || `<p class="muted">${t('ブロックした人はいません。')}</p>`}`;
}
