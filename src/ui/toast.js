const container = () => document.getElementById('toast');

/** 知らせを出す。出した要素を返す（途中経過を書き換えたり、早めに消したりするとき） */
export function toast(message, { error = false, duration = 2400 } = {}) {
  const el = document.createElement('div');
  el.className = `msg${error ? ' error' : ''}`;
  el.textContent = message;
  container().appendChild(el);
  setTimeout(() => el.remove(), duration);
  return el;
}
