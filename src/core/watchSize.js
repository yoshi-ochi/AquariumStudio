/**
 * 要素の大きさが変わるたびに fn を呼ぶ。止める関数を返す。
 * window の resize だけだと、iPhone で画面を回した直後（まだ前の大きさ）に来たきりのことがあり、
 * キャンバスが古い大きさのまま引き伸ばされる。要素そのものを見張れば、最後の大きさに必ず合う
 */
export function watchSize(el, fn) {
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => fn()) : null;
  ro?.observe(el);
  window.addEventListener('resize', fn);
  return () => {
    ro?.disconnect();
    window.removeEventListener('resize', fn);
  };
}
