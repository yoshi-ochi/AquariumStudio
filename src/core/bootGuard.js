/**
 * 起動の途中で落ちるのを繰り返さないための見張り。
 * iPhone アプリは、メモリ不足などでページごと落ちると、Capacitor が何度でも読み込み直す。同じ所でまた落ちると、
 * 起動画面から永遠に進めない（ページごと消えるので contextGuard.js では気づけない）。
 * 起動を始めた回数を端末に残し、最後まで届いたら消す。続けて落ちたら軽い起動にし、それでもだめなら自動では始めない。
 * 裏に回した・閉じた・読み込み直したときは、落ちたとは数えない
 */
const KEY = 'aq.boot';
const LIGHT_AT = 2; // これだけ続けて落ちたら、軽い起動にする
const STOP_AT = 4; // これだけ続けて落ちたら、自動では始めない
const FORGET_MS = 10 * 60 * 1000; // 前に落ちてからこれだけたっていたら、数え直す
const SETTLE_MS = 10000; // 起動画面を閉じてからこの時間もてば、起動できたとみなす

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
}
function write(v) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* 保存できない環境 */
  }
}

let crashes = 0; // この起動の前に、続けて落ちた回数
let watching = false;
let settledAt = Infinity;
/** 軽い起動か（起動画面の 3D を出さない・水槽の写真を先に撮らない・画質は省エネ） */
export let lightBoot = false;

const mark = (n) => write({ ...read(), n, at: Date.now() });
const sync = () => watching && mark(document.visibilityState === 'visible' ? crashes + 1 : crashes);

/** 起動の最初に呼ぶ。eased：続けて落ちたので軽くした。stop：それでも落ちるので、利用者が押すまで重い準備を始めない */
export function beginBoot() {
  const s = read();
  crashes = Date.now() - (s.at ?? 0) < FORGET_MS ? s.n ?? 0 : 0;
  lightBoot = !!s.light || crashes >= LIGHT_AT;
  if (lightBoot && !s.light) write({ ...s, light: true }); // 次の起動も軽くする（画質を標準に戻すまで）
  watching = true;
  sync();
  document.addEventListener('visibilitychange', sync);
  addEventListener('pagehide', () => watching && mark(crashes)); // 自分で読み込み直す・閉じる
  return { stop: crashes >= STOP_AT, eased: crashes >= LIGHT_AT };
}

/** 起動画面を閉じたら呼ぶ */
export function bootShown() {
  setTimeout(() => {
    watching = false;
    settledAt = performance.now();
    mark(0);
  }, SETTLE_MS);
}

/** 起動し終えてから ms 以上たったか（読み込みに何十秒かかる端末でも、起動の途中を「もった」と数えない） */
export const settledFor = (ms) => performance.now() - settledAt >= ms;

/** 利用者が画質を標準に戻した：次から普通に起動する */
export function clearLightBoot() {
  write({ ...read(), light: false });
}
