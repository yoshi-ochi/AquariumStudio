/**
 * ゲスト（新しくは始められない。2026-12 より前にログインせずに始めた人）への、アカウント登録の案内。
 * 起動したとき、1日1回だけ出す。閉じればそのまま遊べる。
 */
import { choose } from './dialog.js';
import { sceneBusy } from './rewardReveal.js';
import { t } from '../i18n/i18n.js';

const KEY = 'aq.guestNotice';
const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' });
const busy = () => sceneBusy() || document.querySelector('#guide:not([hidden]), #login-bonus, #reward-reveal, .sh-back');

/** onRegister：登録の画面を開く */
export async function showGuestNotice({ online, onRegister }) {
  if (!online.isGuest) return;
  const day = today();
  try {
    if (localStorage.getItem(KEY) === day) return;
  } catch {
    /* 記録を読めない環境では毎回出す */
  }
  await online.refreshUser(); // 確認メールのリンクを開いて、もう登録が済んでいる人には出さない
  if (!online.isGuest) return;
  while (busy()) await new Promise((r) => setTimeout(r, 1000));
  try {
    localStorage.setItem(KEY, day);
  } catch {
    /* 保存できない環境 */
  }
  const act = await choose({
    title: t('アカウントを登録してください'),
    text: t('いまはゲストで遊んでいます。アプリを消したり端末を替えたりすると、この水族館（買ったダイヤを含む）には戻れません。メールアドレスか Apple・Google を登録すると、いまの水族館のまま続けられます。'),
    buttons: [{ key: 'register', label: t('登録する'), kind: 'primary' }],
    cancel: t('あとで'),
  });
  if (act === 'register') onRegister();
}
