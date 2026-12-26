import { askConfirm } from './dialog.js';
import { esc } from './iconBtn.js';

/**
 * 消す・戻すボタンの確認。ボタンに confirmAttr(…) を付けておくと、押したときに先に確認の画面を出し、
 * 「はい」のときだけ、いつもの操作（data-act など）を動かす。画面ごとの処理は書き換えなくてよい。
 *   <button data-act="build-clear" ${confirmAttr({ title, text, ok })}>
 */
export const confirmAttr = (opt) => `data-confirm="${esc(JSON.stringify(opt))}"`;

const KEYS = ['act', 'id', 'v'];
const same = (a, b) => KEYS.every((k) => a.dataset[k] === b.dataset[k]);

export function installConfirm(root = document) {
  let passed = null; // 確認が済んで、これから押し直すボタン
  root.addEventListener('click', async (e) => {
    const b = e.target.closest?.('button[data-confirm]');
    if (!b || b.disabled || b === passed) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!(await askConfirm({ danger: true, ...JSON.parse(b.dataset.confirm) }))) return;
    // 確認の間に画面が描き直されていたら、同じ操作のボタンを探し直す（もう無ければ何もしない）
    passed = b.isConnected ? b : [...document.querySelectorAll('button[data-confirm]')].find((x) => same(x, b)) ?? null;
    passed?.click();
    passed = null;
  }, true);
}
