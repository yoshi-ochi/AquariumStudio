import { t } from '../i18n/i18n.js';

/** 最後に押してから送るまで・最初に押してから送るまでの上限（ミリ秒） */
const WAIT_MS = 700;
const MAX_WAIT_MS = 3000;
/** 1回の通信で出資できる上限（supabase/joint_daily.sql の fund_joint と同じ値） */
const MAX_AMOUNT = 100000000;

/**
 * 合同調査への出資を、続けて押した分だけまとめて1回の通信で送る（通信の回数を減らす）。
 * コインは押したときに払い、受け付けられなかった分は返す。送る前に画面を閉じる・裏へ回すときは、まだ送っていない分を返す。
 */
export class AllianceFund {
  constructor({ api, economy, toast, onChanged }) {
    Object.assign(this, { api, economy, toast, onChanged });
    this.wait = {}; // { 調査: まだ送っていない金額 }
    this.sending = {}; // { 調査: 送っている金額 }
    this.queue = Promise.resolve();
    this.since = 0;
    const giveBack = () => document.visibilityState === 'hidden' && this._refund();
    document.addEventListener('visibilitychange', giveBack);
    window.addEventListener('pagehide', () => this._refund());
  }

  /** サーバーの返事を待っている金額 */
  pending(pid) {
    return (this.wait[pid] ?? 0) + (this.sending[pid] ?? 0);
  }

  add(pid, amount) {
    if (!this.economy.spend(amount)) return false;
    this.wait[pid] = (this.wait[pid] ?? 0) + amount;
    this.since ||= Date.now();
    clearTimeout(this.timer);
    const full = this.wait[pid] + 10000000 > MAX_AMOUNT; // 次の1回で上限を超えるなら、すぐ送る
    this.timer = setTimeout(() => this.flush(), full ? 0 : Math.max(0, Math.min(WAIT_MS, this.since + MAX_WAIT_MS - Date.now())));
    return true;
  }

  flush() {
    clearTimeout(this.timer);
    this.since = 0;
    const list = Object.entries(this.wait);
    this.wait = {};
    for (const [pid, amount] of list) {
      this.sending[pid] = (this.sending[pid] ?? 0) + amount;
      this.queue = this.queue.then(() => this._send(pid, amount));
    }
    return this.queue;
  }

  async _send(pid, amount) {
    let taken = 0;
    try {
      taken = await this.api.fund(pid, amount);
      if (taken < amount) this.toast(this.api.left === 0 ? t('今日の合同調査は上限に達しました。受け付けられなかった出資は返しました') : t('同時に調査できる上限に達しました。受け付けられなかった出資は返しました'));
    } catch (err) {
      this.toast(err.message, { error: true });
    }
    if (taken < amount) this.economy.earn(amount - taken);
    this.sending[pid] -= amount;
    this.onChanged();
  }

  _refund() {
    clearTimeout(this.timer);
    this.since = 0;
    for (const amount of Object.values(this.wait)) this.economy.earn(amount);
    this.wait = {};
  }
}
