import { QUALITY, setLowQuality } from './quality.js';
import { settledFor } from './bootGuard.js';

/**
 * 描画（WebGL）が切られたときの復帰。
 * iPhone では、裏に回している間やメモリが足りないときに描画が切られ、画面が真っ暗のままになることがある。
 * 切られたら復帰を待ち、戻ったら（または待っても戻らなければ）読み込み直す。セーブは自動保存と端末内の控えで残る。
 * 読み込み直してすぐまた切られるときは、2回目で画質を「省エネ」に下げ、3回目は繰り返さずに知らせる。
 */
const KEY = 'aq.glStrikes';
/** 自動で画質を下げたことを、読み込み直したあとの画面で知らせるための印 */
export const AUTO_LOW_KEY = 'aq.glAutoLow';
const STABLE_MS = 30000; // 起動し終えてからこの時間もてば、前の読み込み直しは効いたとみなす
const WAIT_VISIBLE_MS = 4000; // 表に出たまま切られたとき、復帰を待つ時間
const WAIT_RETURN_MS = 1500; // 裏から戻ったとき、復帰を待つ時間

const store = {
  get(key) {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null; // 保存できない環境
    }
  },
  set(key, value) {
    try {
      sessionStorage.setItem(key, value);
      return true;
    } catch {
      return false; // 保存できない環境
    }
  },
};

/** 利用者が自分で読み込み直すとき（回数を数え直す） */
export function reloadFresh() {
  store.set(KEY, '0');
  location.reload();
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ onGiveUp?: () => void }} [opt] onGiveUp：読み込み直しを繰り返しても戻らなかったとき
 */
export function guardContext(canvas, { onGiveUp } = {}) {
  let lost = false;
  let timer = 0;

  const recover = () => {
    clearTimeout(timer);
    // 読み込み直してすぐまた切られた回数。しばらくもったあとなら数え直す
    const strikes = settledFor(STABLE_MS) ? 0 : Number(store.get(KEY)) || 0;
    if (strikes >= 2) return onGiveUp?.();
    if (strikes === 1 && !QUALITY.low) {
      setLowQuality(true);
      store.set(AUTO_LOW_KEY, '1');
    }
    if (!store.set(KEY, String(strikes + 1))) return onGiveUp?.(); // 回数を残せないと止められないので、自動では読み込み直さない
    location.reload();
  };
  const waitThenRecover = (ms) => {
    clearTimeout(timer);
    timer = setTimeout(() => lost && recover(), ms);
  };

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
    if (document.visibilityState === 'visible') waitThenRecover(WAIT_VISIBLE_MS);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    recover();
  });
  document.addEventListener('visibilitychange', () => {
    if (lost && document.visibilityState === 'visible') waitThenRecover(WAIT_RETURN_MS);
  });
}
