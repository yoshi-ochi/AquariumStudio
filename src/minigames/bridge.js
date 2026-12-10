/**
 * ミニゲームのページ（minigames/*.html）と本体をつなぐ。本体はページを全画面の枠（iframe）で開き、
 * ページは「始めた」「終わった（点数）」「途中でやめた」を postMessage で知らせる。
 * - 本番（記録と報酬あり）：1回読み込むごとに1回だけ遊べる。もう一度は本体の画面から開き直す。
 * - 練習（?mode=practice、または単独で開いたとき）：何度でも遊べ、記録しない。
 */
const q = new URLSearchParams(location.search);
export const embedded = window.parent !== window;
export const practice = !embedded || q.get('mode') === 'practice';
/** 本体から本番として開かれている */
export const hosted = embedded && !practice;

let begun = false;

function post(event, data = {}) {
  if (!embedded) return;
  // 本体は送り元の枠（event.source）で確かめる。アプリ（capacitor://）でも届くよう、送り先は限定しない
  window.parent.postMessage({ aqMinigame: 1, event, ...data }, '*');
}

/** 本番の1回を始めてよいか（2回目は false。ゲームは何もしないで戻る） */
export function begin() {
  if (!hosted) return true;
  if (begun) return false;
  begun = true;
  post('start');
  return true;
}

/** 1回が終わった。score は 0 以上の整数にそろえる。info はゲームごとの判定の材料（正確さなど） */
export function finish(score, info = {}) {
  post('result', { score: Math.max(0, Math.round(Number(score) || 0)), info });
}

/** 遊んでいる途中でやめた（本番では 0 点の1回として数える） */
export function quit() {
  if (begun) post('quit');
}

/** 本番では、ゲームの中の「もう一度」などを隠す（本体の結果の画面から開き直す） */
export function hideWhenHosted(selector) {
  if (!hosted) return;
  const st = document.createElement('style');
  st.textContent = `${selector}{display:none!important}`;
  document.head.append(st);
}

post('ready');
