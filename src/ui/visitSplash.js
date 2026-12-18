import { t } from '../i18n/i18n.js';
/**
 * ほかのプレイヤーの水族館を訪ねるときの読み込み画面。読み込みが速くても最低 MIN_MS は出す
 * （相手のデータの呼び出しに時間がかかることがあり、画面が急に切り替わらないように）。
 *   const done = showVisitSplash('ボウ');  …読み込み…  await done.close();
 */
const MIN_MS = 3000;

export function showVisitSplash(name) {
  const el = document.createElement('div');
  el.id = 'visit-splash';
  el.setAttribute('role', 'status');
  const bubbles = Array.from({ length: 10 }, (_, i) => `<i style="--x:${8 + ((i * 37) % 84)}%;--d:${(i % 5) * 0.45}s;--s:${8 + ((i * 7) % 12)}px"></i>`).join('');
  el.innerHTML = `<div class="vs-bubbles">${bubbles}</div><div class="vs-box"><svg class="vs-fish" viewBox="0 0 64 32" aria-hidden="true"><path d="M6 16c8-11 30-13 42-2-12 11-34 9-42 2z" fill="#ffb347"/><path d="M48 14l12-9-3 11 3 11-12-9z" fill="#ff9a2e"/><circle cx="15" cy="13" r="2.300" fill="#1d3446"/></svg><b>${t('{0} さんの水族館へ', [String(name).replace(/[&<>"']/g, '')])}</b><small>${t('移動しています…')}</small><span class="vs-bar"><i></i></span></div>`;
  document.body.append(el);
  const start = performance.now();
  return {
    async close() {
      const wait = MIN_MS - (performance.now() - start);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      el.classList.add('vs-out');
      setTimeout(() => el.remove(), 250);
    },
  };
}
