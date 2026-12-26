import { Notifier } from './notifier.js';
import { planNotices, offlineFull } from './noticePlan.js';
import { isLongJob } from '../management/buildTimes.js';
import { OFFLINE_MAX_HOURS } from '../game/gameData.js';
import { PASS } from '../management/walletData.js';
import { askConfirm } from '../ui/dialog.js';
import { t } from '../i18n/i18n.js';

const RETURN_MS = 300000; // これより短い離席は、留守の収入を計算しない（lifeSystems.settleOffline と同じ）

/**
 * 通知と、裏に回して戻ったときの処理をゲームにつなぐ。Web 版では何もしない。
 * @param {object} p
 *   isOwn：自分の水族館を見ているか ／ isReady：起動の案内がすべて済んだか ／ isBusy：操作の案内中か
 *   offlineIncome：留守の間に収入があるか ／ onReturn(離れた時刻)：裏から戻った ／ onOpen(種類)：通知をタップした
 */
export function setupNotices({ breeding, construction, wallet, isOwn, isReady, isBusy, offlineIncome, onReturn, onOpen }) {
  const notifier = new Notifier({
    plan: (prefs) => {
      if (!isOwn() || !isReady()) return null;
      const now = Date.now();
      const offline = offlineIncome() ? offlineFull({ now, hours: OFFLINE_MAX_HOURS, passHours: PASS.offlineHours, passUntil: wallet.passUntil }) : null;
      return planNotices({ now, breeding, jobs: construction.jobs, offline, prefs });
    },
  });
  if (!notifier.supported) return { notifier, ready: () => {} };

  let timer = 0;
  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(() => notifier.sync(), 2000);
  };
  breeding.addEventListener('change', later);
  construction.addEventListener('change', later);

  // 許可は、通知が役に立つ場面（繁殖・長い工事を始めたとき）で一度だけ案内する
  const offer = async () => {
    if (!isReady() || !isOwn() || isBusy() || !notifier.takeOffer()) return;
    const ok = await askConfirm({ title: t('通知を受け取りますか？'), text: t('世話の時間・赤ちゃんの成長・長い工事の完了・留守中の収入を、アプリを閉じている間に知らせます。夜10時から朝8時は送りません。メニューの「通知」でいつでも変えられます。'), ok: t('受け取る'), cancel: t('受け取らない') });
    if (ok && (await notifier.request())) notifier.sync();
  };
  breeding.addEventListener('started', offer);
  construction.addEventListener('started', (e) => isLongJob(e.detail) && offer());

  let leftAt = 0;
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'hidden') {
      leftAt = isReady() ? Date.now() : 0;
      notifier.sync();
      return;
    }
    if (leftAt && Date.now() - leftAt >= RETURN_MS && isOwn()) onReturn(leftAt);
    leftAt = 0;
    await notifier.refresh();
    notifier.tidy();
    notifier.sync();
  });

  // 起動が終わる前にタップの知らせが届いたら、終わってから開く
  let waiting = null;
  const open = (kind) => {
    if (!isReady()) waiting = kind;
    else if (kind && isOwn()) onOpen(kind);
  };
  notifier.onTap(open).catch((err) => console.warn(err));

  return {
    notifier,
    /** 起動の案内がすべて済んだ */
    async ready() {
      await notifier.refresh();
      notifier.tidy();
      notifier.sync();
      if (waiting) open(waiting);
      waiting = null;
    },
  };
}
