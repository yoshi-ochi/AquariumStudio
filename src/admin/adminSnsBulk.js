/**
 * SNS予約の「まとめて承認」の対象選び（adminSns.js から使う。画面にも通信にも触らない）。
 * accs は選んでいる言語（sns_accounts の key の Set）。空は「すべて」。
 */
export const picked = (accs, key) => !accs.size || accs.has(key);

/**
 * 承認待ちを、まとめて承認できるもの（ok）と、できないものの件数に分ける。
 * late：予定の時刻を過ぎている（承認するとすぐ出るので、1件ずつ見て承認する）、noName：投稿先のユーザー名が入っていない（DB が承認を断る）
 */
export function bulkTargets(rows, accs, accounts, now = new Date()) {
  const ready = new Set(accounts.filter((a) => a.username).map((a) => a.key));
  const out = { ok: [], late: 0, noName: 0 };
  for (const r of rows) {
    if (r.status !== 'draft' || !picked(accs, r.account)) continue;
    if (!ready.has(r.account)) out.noName++;
    else if (new Date(r.scheduled_at) <= now) out.late++;
    else out.ok.push(r);
  }
  return out;
}

/** 中身の目印。1回目に見せた予約と、2回目に承認する予約が同じかを確かめる */
export const bulkKey = (rows) => rows.map((r) => `${r.id}@${r.updated_at}`).sort().join();

/** 言語ごとの件数（例：日本語 4・英語 2）。並びは accounts の順 */
export const byAccount = (rows, accounts) => accounts.map((a) => [a.label, rows.filter((r) => r.account === a.key).length]).filter(([, n]) => n).map(([l, n]) => `${l} ${n}`).join('・');
