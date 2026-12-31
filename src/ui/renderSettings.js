import { QUALITY, setLowQuality } from '../core/quality.js';
import { AUTO_LOW_KEY, reloadFresh } from '../core/contextGuard.js';
import { clearLightBoot } from '../core/bootGuard.js';
import { toast } from './toast.js';
import { segToggle } from './segToggle.js';
import { t } from '../i18n/i18n.js';

/**
 * 画質の切り替え（メニュー → 画質。［標準］［省エネ］の両方を並べ、選んでいるほうを塗る）と、描画が戻らなかったときの知らせ。
 * @param {{ sceneMgr: import('../core/scene.js').SceneManager, buttons: HTMLElement[], lostBox: HTMLElement, reloadButton: HTMLElement }} p
 */
export function setupRenderSettings({ sceneMgr, buttons, lostBox, reloadButton }) {
  const set = segToggle(buttons, (i) => {
    setLowQuality(i === 1);
    if (i === 0) clearLightBoot();
    sceneMgr.applyQuality();
  });
  set(QUALITY.low ? 1 : 0);

  // 描画が続けて切られ、自動で省エネにして読み込み直したあと
  try {
    if (sessionStorage.getItem(AUTO_LOW_KEY)) {
      sessionStorage.removeItem(AUTO_LOW_KEY);
      toast(t('描画が不安定なため、画質を省エネにしました（メニュー → 画質 で戻せます）'), { duration: 6000 });
    }
  } catch {
    /* 保存できない環境 */
  }

  const showLost = () => {
    lostBox.hidden = false;
  };
  sceneMgr.onContextGiveUp = showLost;
  if (sceneMgr.contextGaveUp) showLost();
  reloadButton.addEventListener('click', reloadFresh);
}
