/**
 * 選択肢をすべて並べた切り替え（メニューの「来館者」「画質」など）。選んでいるボタンを塗る。
 *   const set = segToggle([btnA, btnB], (i) => …)   押されたら onPick(i)。set(i) は見た目だけ合わせる
 */
export function segToggle(buttons, onPick) {
  const set = (i) => buttons.forEach((b, k) => {
    b.setAttribute('aria-pressed', String(k === i));
    b.classList.toggle('primary', k === i);
  });
  buttons.forEach((b, i) => b.addEventListener('click', () => {
    if (b.getAttribute('aria-pressed') === 'true') return; // 選んでいるほうは押しても何もしない
    set(i);
    onPick(i);
  }));
  return set;
}
