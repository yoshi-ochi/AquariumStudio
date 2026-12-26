/**
 * メール：採取の帰還・留守中の報告・1日の報告・掃除やエサの依頼などを届ける受信箱。
 * 各メールは key で重複を防ぐ（同じ出来事から2通届かない）。指示ボタンの処理は mailView.js が受け持つ。
 */
import { EARN } from '../management/walletData.js';
import { isGift } from './mailRewards.js';
import { t as tr } from '../i18n/i18n.js';

const MAX_MAILS = 60;
const MAX_KEYS = 300;
const MAX_NEWS = 200; // 届けた運営のお知らせの id（src/online/news.js）
/** 多すぎる分を古いものから消す：済んだメール → 対応待ち。受け取っていない報酬のメールは、上限を超えても消さない */
function trim(items) {
  while (items.length > MAX_MAILS) {
    let i = items.findLastIndex((m) => m.done || !m.actionable);
    if (i < 0) i = items.findLastIndex((m) => !isGift(m));
    if (i < 0) break;
    items.splice(i, 1);
  }
  return items;
}
const today = (t = Date.now()) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const newDay = (date = today()) => ({ date, income: 0, peak: 0, trips: 0, cleans: 0, feeds: 0, caught: 0, satSum: 0, satN: 0 });

/** メールの種類 → 表示するタブ（system / report / ally） */
export const TAB_OF = (kind) => (kind === 'trip' ? 'report' : ['ally', 'allyrun', 'allyall'].includes(kind) ? 'ally' : 'system');

/** 1日の総合評価：お客さまの満足度の平均で決める */
export function gradeOf(day) {
  const sat = day.satN ? day.satSum / day.satN : 0;
  return sat >= 90 ? 'S' : sat >= 75 ? 'A' : sat >= 60 ? 'B' : sat >= 40 ? 'C' : 'D';
}

export class Mailbox extends EventTarget {
  constructor() {
    super();
    this.items = [];
    this.keys = []; // 届けたことのある key（削除後も同じ出来事で再送しない）
    this.news = []; // 届けた運営のお知らせの id（ほかの key に押し出されないよう別に持つ）
    this.seq = 0;
    this.day = newDay();
  }

  get unread() {
    return this.items.filter((m) => !m.read).length;
  }

  /** 指示や受け取りが残っているメール */
  get pending() {
    return this.items.filter((m) => m.actionable && !m.done).length;
  }

  has(key) {
    return this.keys.includes(key);
  }

  /** 新しいメールを届ける。同じ key は一度だけ */
  add({ key, kind, title, body, data = {}, actionable = false }) {
    if (key && this.has(key)) return null;
    const mail = { id: ++this.seq, key, kind, title, body, data, actionable, at: Date.now(), read: false, done: false };
    this.items.unshift(mail);
    if (key) {
      this.keys.push(key);
      if (this.keys.length > MAX_KEYS) this.keys.splice(0, this.keys.length - MAX_KEYS);
    }
    trim(this.items);
    this._emit();
    return mail;
  }

  /** 報酬の入ったメールを届ける（中身は mailRewards.js の rewardOf。「受け取る」を押すまで渡さない） */
  addReward({ key, kind = 'reward', title, body, coin = 0, dia = 0, items = [], data = {} }) {
    // 図鑑のリセットのあとなど、同じ key でもう一度起きた出来事の報酬も届ける
    return this.add({ key: key && this.has(key) ? null : key, kind, title, body, data: { ...data, coin, dia, items }, actionable: coin > 0 || dia > 0 || items.length > 0 });
  }

  /** 運営のお知らせを届けたことを残す */
  markNews(id) {
    this.news.push(id);
    if (this.news.length > MAX_NEWS) this.news.splice(0, this.news.length - MAX_NEWS);
  }

  get(id) {
    return this.items.find((m) => m.id === id);
  }

  read(id) {
    const m = this.get(id);
    if (m && !m.read) {
      m.read = true;
      this._emit();
    }
  }

  readAll() {
    this.items.forEach((m) => (m.read = true));
    this._emit();
  }

  /** 届いているメールの件名・本文・中身を書き換える（件数が変わる知らせ） */
  update(id, patch) {
    const m = this.get(id);
    if (!m) return;
    Object.assign(m, patch);
    this._emit();
  }

  /** 受け取り・指示が済んだ。result は本文の下に残す結果。read: false なら既読にしない（開かずにまとめて受け取ったとき） */
  finish(id, result, { read = true } = {}) {
    const m = this.get(id);
    if (!m) return;
    Object.assign(m, { done: true, read: m.read || read, result });
    this._emit();
  }

  remove(id) {
    this.items = this.items.filter((m) => m.id !== id);
    this._emit();
  }

  /** 既読で、指示の要らない（または済んだ）メールを消す。only でタブなどに絞る */
  clearDone(only = () => true) {
    this.items = this.items.filter((m) => !only(m) || !m.read || (m.actionable && !m.done));
    this._emit();
  }

  // ---- 1日の報告 ---------------------------------------------------------------

  /** 毎秒：その日の集計を進め、日付が変わっていたら前日の報告を届ける */
  tickDay({ incomePerSec, visitors, satisfaction }, now = Date.now()) {
    if (this.day.date !== today(now)) this.closeDay(now);
    this.day.income += incomePerSec;
    this.day.peak = Math.max(this.day.peak, visitors);
    // 満足度は1分ごとに記録する（評価の平均に使う）
    if (Number.isFinite(satisfaction) && now - (this._satAt ?? 0) >= 60000) {
      this._satAt = now;
      this.day.satSum += satisfaction;
      this.day.satN++;
    }
  }

  /** 出来事を数える（trips / cleans / feeds / caught） */
  count(field, n = 1) {
    if (this.day.date !== today()) this.closeDay();
    this.day[field] = (this.day[field] ?? 0) + n;
    this.dispatchEvent(new CustomEvent('counted', { detail: { field, n } }));
  }

  closeDay(now = Date.now()) {
    const d = this.day;
    this.day = newDay(today(now));
    if (!d.income && !d.trips && !d.cleans && !d.feeds) return;
    const [, m, dd] = d.date.split('-').map(Number);
    const dia = EARN.daily[gradeOf(d)] ?? 0; // 1日の評価のダイヤ（受け取れるようにするのは daily.js）
    this.add({
      key: `daily:${d.date}`, kind: 'daily', title: tr('{0}月{1}日の報告（評価・まとめ）', [m, dd]),
      body: tr('{0}月{1}日の営業の評価とまとめです。', [m, dd]),
      data: { ...d, dia },
    });
    if (dia) this.dispatchEvent(new CustomEvent('dayclosed', { detail: { date: d.date, dia } }));
  }

  // ---- 保存 ------------------------------------------------------------------

  toJSON() {
    return { items: this.items, keys: this.keys, news: this.news, seq: this.seq, day: this.day };
  }

  fromJSON(data) {
    // 合同調査の出資の記録はメールに残さない（以前のセーブに残っている分も消す）
    this.items = Array.isArray(data?.items) ? trim(data.items.filter((m) => !(m.kind === 'ally' && /に出資しました$/.test(m.title ?? '')))) : [];
    this.keys = Array.isArray(data?.keys) ? data.keys.slice(-MAX_KEYS) : [];
    this.news = Array.isArray(data?.news) ? data.news.slice(-MAX_NEWS) : [];
    this.seq = Math.max(data?.seq ?? 0, ...this.items.map((m) => m.id ?? 0));
    this.day = data?.day?.date ? { ...newDay(data.day.date), ...data.day } : newDay();
    // 閉じている間に日付が変わっていれば、その日の報告を届ける
    if (this.day.date !== today()) this.closeDay();
    this._emit();
  }

  _emit() {
    this.dispatchEvent(new Event('change'));
  }
}
