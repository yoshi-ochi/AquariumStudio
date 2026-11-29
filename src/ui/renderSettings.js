import { QUALITY, setLowQuality } from '../core/quality.js';
import { AUTO_LOW_KEY, reloadFresh } from '../core/contextGuard.js';
import { toast } from './toast.js';

/**
 * 画質の切り替え（メニュー → 画質）と、描画が戻らなかったときの知らせ。
 * @param {{ sceneMgr: import('../core/scene.js').SceneManager, button: HTMLElement, lostBox: HTMLElement, reloadButton: HTMLElement }} p
 */
export function setupRenderSettings({ sceneMgr, button, lostBox, reloadButton }) {
  const sync = () => {
    button.textContent = QUALITY.low ? '省エネ' : '標準';
    button.classList.toggle('primary', !QUALITY.low);
    button.setAttribute('aria-pressed', String(QUALITY.low));
  };
  sync();
  button.addEventListener('click', () => {
    setLowQuality(!QUALITY.low);
    sceneMgr.applyQuality();
    sync();
    toast(QUALITY.low ? '画質を省エネにしました（発熱と電池を抑えます）' : '画質を標準に戻しました');
  });

  // 描画が続けて切られ、自動で省エネにして読み込み直したあと
  try {
    if (sessionStorage.getItem(AUTO_LOW_KEY)) {
      sessionStorage.removeItem(AUTO_LOW_KEY);
      toast('描画が不安定なため、画質を省エネにしました（メニュー → 画質 で戻せます）', { duration: 6000 });
    }
  } catch {
    /* 保存できない環境 */
  }


  sceneMgr.onContextGiveUp = () => {
    lostBox.hidden = false;
  };
  reloadButton.addEventListener('click', reloadFresh);
}
