import { packJSON, packJSONAsync, unpackJSON } from './saveCodec.js';

/**
 * 端末内の控え（localStorage）。クラウドへの保存は通信なので、急にサイトを閉じると間に合わないことがある。
 * 変更のたびに圧縮したセーブをこの端末に書き、閉じる瞬間（pagehide）にも同期的に書く。
 * 次に開いたとき、クラウドに届いていない控えがあればそれを使い、クラウドへ送り直す。
 *   rev    : 控えの元になったクラウドの版（updated_at）。別の端末がその後に保存していたら控えは使わない
 *   synced : クラウドへ保存済みか
 */
const key = (uid) => `aq.journal.${uid}`;

let seq = 0; // 書き込みの順番（小分けの圧縮が終わる前に、新しい書き込み・保存済みの印が来たら古い方は捨てる）

function put(uid, data, rev, synced, z) {
  try {
    localStorage.setItem(key(uid), JSON.stringify({ v: 1, rev: rev ?? null, synced, savedAt: data.savedAt, z }));
    return true;
  } catch (err) {
    console.warn('端末への控えを書けませんでした', err.message);
    return false;
  }
}

/** その場で圧縮して書く（画面を閉じる瞬間。同期） */
export function writeJournal(uid, data, rev, synced = false) {
  seq++;
  return put(uid, data, rev, synced, packJSON(data));
}

/** 小分けに圧縮してから書く（操作中の控え。画面を止めない）。書けたら true */
export async function writeJournalLater(uid, data, rev, synced = false) {
  const mine = ++seq;
  const z = await packJSONAsync(data);
  if (mine !== seq) return false; // 圧縮の間に、もっと新しい控えが書かれた
  return put(uid, data, rev, synced, z);
}

/** クラウドへ保存できたら印を付ける（中身は書き直さない） */
export function markJournalSynced(uid, rev) {
  seq++; // 圧縮の途中の古い控えは捨てる（保存済みの印を消さない）
  try {
    const j = JSON.parse(localStorage.getItem(key(uid)));
    if (!j) return;
    localStorage.setItem(key(uid), JSON.stringify({ ...j, rev, synced: true }));
  } catch { /* 読めなければ何もしない */ }
}

/**
 * クラウドに届いていない控え。cloud は読み込んだクラウドのセーブ、rev はその版。
 * 同じ版から作られ、クラウドより新しいときだけ返す（別の端末の新しい保存は上書きしない）
 */
export function pendingJournal(uid, cloud, rev) {
  try {
    const j = JSON.parse(localStorage.getItem(key(uid)));
    if (!j || j.synced || (j.rev ?? null) !== (rev ?? null)) return null;
    if (cloud?.savedAt && !(Date.parse(j.savedAt) > Date.parse(cloud.savedAt))) return null;
    return unpackJSON(j.z);
  } catch {
    return null;
  }
}
