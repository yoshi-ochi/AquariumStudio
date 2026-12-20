import { EARN, DAILY_TASKS, LOGIN, OLD_LOGIN_DIA } from '../management/walletData.js';
import { jstDay, loginDia, restoreOffer, stepStreak } from './loginStreak.js';
import { t as tr } from '../i18n/i18n.js';

/** 日付の区切りは mailbox の1日の報告と同じ（端末の日付） */
const today = (t = Date.now()) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const FIELD_TASK = { feeds: 'feed', cleans: 'clean', trips: 'trip' };
const emptyDay = (date) => ({ date, login: false, streakLogin: false, tasks: [], cleanDia: 0 });

/**
 * 毎日のダイヤ：連続ログインボーナス（数え方は loginStreak.js）・毎日の依頼（エサやり・清掃・遠征）・清掃完了（1日25回まで）・1日の評価。
 * 連続の記録は streak（{ get(), set(s) }。main.js が life.state.streak につなぐ。この state は前の版のアプリが日付の変わり目に作り直すため）。
 * 'login'：その日のボーナスを渡した（画面を出す）。
 * state = { date, login, streakLogin: この版で渡した, tasks: [達成した依頼id], cleanDia: その日に清掃でもらった回数, evalDate: 評価のダイヤを渡した最後の日 }
 */
export class Daily extends EventTarget {
  constructor({ wallet, mail, toast, streak }) {
    super();
    Object.assign(this, { wallet, mail, toast, streakStore: streak });
    this.state = { ...emptyDay(today()), evalDate: '' };
    this.isActive = () => false; // 自分の水族館を遊んでいる間だけ true（main.js が差し込む。訪問中は渡さない）
    mail.addEventListener('counted', (e) => this._counted(e.detail.field));
    mail.addEventListener('dayclosed', (e) => this._evaluated(e.detail));
  }

  /** 毎秒：日付が変わったら切り替え、ログインボーナスを渡す */
  tick(now = Date.now()) {
    if (!this.isActive()) return;
    this._roll(now);
    this._login(jstDay(now));
  }

  _login(day) {
    const next = stepStreak(this.streakStore.get(), day);
    if (!next) return;
    const { back, ...s } = next;
    this.streakStore.set(s);
    const old = this.state.login && !this.state.streakLogin ? OLD_LOGIN_DIA : 0; // 今日、前の版のアプリで受け取った分
    this.state.login = this.state.streakLogin = true;
    const n = back ? 0 : Math.max(0, loginDia(s.n) - old);
    if (n) {
      this.wallet.grant(n, tr('連続ログイン {0}日目', [s.n]));
      this.dispatchEvent(new Event('login'));
    }
    this._emit();
  }

  /** 連続ログインの日数 */
  get streak() {
    return this.streakStore.get()?.n ?? 0;
  }

  /** 今、回復できる連続（なければ null） */
  get restoreOffer() {
    return restoreOffer(this.streakStore.get(), jstDay());
  }

  /** ダイヤを使って、途切れた連続を回復する。今日のボーナスの差額も渡す */
  restoreStreak() {
    const o = this.restoreOffer;
    if (!o || !this.isActive() || !this.wallet.spend(LOGIN.restore, 'login-restore')) return false;
    this.streakStore.set({ ...this.streakStore.get(), n: o.n, lost: null });
    if (o.diff) this.wallet.grant(o.diff, tr('連続ログインの回復（{0}日目との差）', [o.n]));
    this.dispatchEvent(new Event('restored'));
    this._emit();
    return true;
  }

  get tasks() {
    return DAILY_TASKS.map((t) => ({ ...t, done: this.state.tasks.includes(t.id), dia: EARN.dailyTask }));
  }

  get cleanLeft() {
    return Math.max(0, EARN.cleanPerDay - this.state.cleanDia);
  }

  _roll(now = Date.now()) {
    const d = today(now);
    if (this.state.date !== d) this.state = { ...emptyDay(d), evalDate: this.state.evalDate };
  }

  _counted(field) {
    if (!this.isActive()) return;
    this._roll();
    const task = FIELD_TASK[field];
    if (task && !this.state.tasks.includes(task)) {
      this.state.tasks.push(task);
      const t = DAILY_TASKS.find((x) => x.id === task);
      this.wallet.grant(EARN.dailyTask, tr('毎日の依頼「{0}」', [t.text]));
    }
    if (field === 'cleans' && this.cleanLeft > 0) {
      this.state.cleanDia++;
      this.wallet.grant(EARN.clean, tr('清掃完了（今日 {0}/{1}回）', [this.state.cleanDia, EARN.cleanPerDay]));
    }
    this._emit();
  }

  _evaluated({ date, dia }) {
    if (!this.isActive() || !dia || date <= (this.state.evalDate ?? '')) return;
    this.state.evalDate = date;
    this.wallet.grant(dia, tr('1日の評価'));
    this._emit();
  }

  /** 読込の直後：閉じている間に届いた1日の報告のダイヤを渡す（評価のダイヤを持つメールだけ） */
  catchUp() {
    const days = this.mail.items.filter((m) => m.kind === 'daily' && m.data?.dia > 0 && m.data.date > (this.state.evalDate ?? '')).sort((a, b) => (a.data.date < b.data.date ? -1 : 1));
    for (const m of days) this._evaluated({ date: m.data.date, dia: m.data.dia });
  }

  toJSON() {
    return { ...this.state, tasks: [...this.state.tasks] };
  }

  fromJSON(data) {
    const date = typeof data?.date === 'string' ? data.date : today();
    this.state = { ...emptyDay(date), ...(data ?? {}), tasks: Array.isArray(data?.tasks) ? [...data.tasks] : [], evalDate: data?.evalDate ?? '' };
    this._roll();
    this._emit();
  }

  _emit() {
    this.dispatchEvent(new Event('change'));
  }
}
