import { LOGIN } from '../management/walletData.js';

/**
 * 連続ログインの数え方（処理だけ。ダイヤを渡すのは daily.js、画面は src/ui/loginBonus.js）。
 * 1日の区切りは日本時間の0時（ミニゲームと同じ。端末の時刻帯によらない）。
 * state = { last: 最後に受け取った日の番号, n: 連続の日数, lost: 途切れる前の連続 { n, until: 回復できる最後の日 } | null }
 */
const DAY = 86400000;
export const jstDay = (t = Date.now()) => Math.floor((t + 9 * 3600000) / DAY);

/** 連続 n 日目のダイヤ（1日目 50、毎日 50 ずつ増え、10日目からは 500） */
export const loginDia = (n) => Math.min(LOGIN.max, LOGIN.step * Math.max(1, n));

/** その日の最初のログインを数えた新しい state。すでに数えた日なら null */
export function stepStreak(s, day) {
  if (s?.last == null) return { last: day, n: 1, lost: null };
  if (day === s.last) return null;
  // 端末の時計が戻った：渡さずに、受け取った日に追いつくまで待つ（前後させて同じ日を二度もらえないように）。
  // 大きくずれていたとき（先の日付で受け取っていた）だけ、今日を受け取り済みとして数え直す
  if (day < s.last) return s.last - day <= LOGIN.restoreDays ? null : { last: day, n: s.n, lost: null, back: true };
  const lost = s.lost && day <= s.lost.until ? s.lost : null;
  if (day === s.last + 1) return { last: day, n: s.n + 1, lost };
  // 途切れた：前の連続を、決まった日数のあいだ回復できる（まだ回復できる長い連続があれば、そちらを残す）
  const keep = s.n >= LOGIN.restoreMin && s.n > (lost?.n ?? 0) ? { n: s.n, until: day + LOGIN.restoreDays - 1 } : lost;
  return { last: day, n: 1, lost: keep };
}

/**
 * 回復したときのようす：{ n: 回復後の連続, left: 回復できる残りの日数（今日を含む）, diff: 今日のボーナスの差額 }。回復できなければ null。
 * 回復後の連続＝途切れる前の日数＋戻ってきてからの日数（来なかった日は数えず、その分のボーナスも渡さない）
 */
export function restoreOffer(s, day) {
  if (!s?.lost || s.last !== day || day > s.lost.until) return null;
  const n = s.lost.n + s.n;
  return { n, before: s.lost.n, left: s.lost.until - day + 1, diff: loginDia(n) - loginDia(s.n) };
}
