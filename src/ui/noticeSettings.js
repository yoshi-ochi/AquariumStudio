import { tabIb } from './iconBtn.js';
import { segToggle } from './segToggle.js';
import { toast } from './toast.js';
import { t } from '../i18n/i18n.js';

const ROWS = [['care', t('通知：世話ができる')], ['raised', t('通知：赤ちゃんが育った')], ['build', t('通知：長い工事の完了')], ['offline', t('通知：留守中の収入')]];

/**
 * メニューの通知の設定（種類ごとの［オン］［オフ］）。アプリ版だけに出す。端末ごとに覚える。
 * iPhone の許可が無い間は、全部オフに見せる。
 * @param {{ notifier: import('../notify/notifier.js').Notifier, after: HTMLElement }} p after＝この行の下に並べる
 */
export function setupNoticeSettings({ notifier, after }) {
  if (!notifier.supported) return;
  const sets = {};
  const sync = () => ROWS.forEach(([k]) => sets[k](notifier.isOn(k) ? 0 : 1));
  for (const [kind, label] of [...ROWS].reverse()) {
    const row = document.createElement('div');
    row.className = 'menu-row';
    row.innerHTML = `<span>${label}</span><div class="menu-seg" role="group" aria-label="${label}"><button>${tabIb('bell', t('オン'))}</button><button>${tabIb('bellOff', t('オフ'))}</button></div>`;
    sets[kind] = segToggle([...row.querySelectorAll('button')], async (i) => {
      const ok = await notifier.setKind(kind, i === 0).catch((err) => (console.warn(err), false));
      if (i === 0 && !ok) toast(t('通知が許可されていません。iPhone の「設定」→「通知」→「アクスタ」で許可してください'), { error: true, duration: 6000 });
      sync();
    });
    after.after(row);
  }
  sync();
  // 許可は iPhone の「設定」や案内の画面で変わるので、メニューを開くたびに合わせる
  const menu = after.closest('#menu-sheet');
  new MutationObserver(() => !menu.hidden && sync()).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
}
