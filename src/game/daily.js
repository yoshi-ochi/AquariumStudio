import { EARN, LOGIN, OLD_LOGIN_DIA } from '../management/walletData.js';
import { DAILY_BONUS, DAILY_MISSIONS } from './missionData.js';
import { jstDay, loginDia, restoreOffer, stepStreak } from './loginStreak.js';
import { t as tr } from '../i18n/i18n.js';

/** 1日の区切りは日本時間の0時（連続ログイン・ミニゲームと同じ） */
const DAY = 86400000;
const today = (t = Date.now()) => new Date(jstDay(t) * DAY).toISOString().slice(0, 10);
const dayNo = (date) => Date.parse(`${date}T00:00:00Z`) / DAY;
const emptyDay = (date) => ({ date, login: false, streakLogin: false, tasks: [], prog: {}, cleanDia: 0 });

/**
 * 毎日のダイヤ：連続ログインボーナス（数え方は loginStreak.js）・デイリーミッション（missionData.js）・清掃完了（1日25回まで）・1日の評価。
 * 連続の記録は streak（{ get(), set(s) }。main.js が life.state.streak につなぐ。この state は前の版のアプリが日付の変わり目に作り直すため）。
 * 'login'：その日のボーナスを渡した（画面を出す）。
 * state = { date, login, streakLogin: この版で渡した, tasks: [報酬を受け取ったミッションid], prog: { 出来事: 今日の回数 }, owed: 受け取り忘れの報酬 { dia, coin } | null,
 *           cleanDia: その日に清掃でもらった回数, evalDate: 評価のダイヤを届けた最後の日 }
 * payCoin(n)：コインを渡して獲得アイテム一覧に出す。scale()：コインの報酬の倍率（水族館の規模）。どちらも main.js が差し込む
 */
export class Daily extends EventTarget {
  constructor({ wallet, mail, toast, streak, payCoin = () => {}, scale = () => 1 }) {
    super();
    Object.assign(this, { wallet, mail, toast, streakStore: streak, payCoin, scale });
    this.state = { ...emptyDay(today()), evalDate: '' };
    this.isActive = () => false; // 自分の水族館を遊んでいる間だけ true（main.js が差し込む。訪問中は渡さない）
    mail.addEventListener('counted', (e) => this.count(e.detail.field, e.detail.n));
    mail.addEventListener('dayclosed', (e) => this._evaluated(e.detail));
  }

  /** 毎秒：日付が変わったら切り替え、ログインボーナスを渡す */
  tick(now = Date.now()) {
    if (!this.isActive()) return;
    const rolled = this._roll(now);
    this._payOwed();
    this._login(jstDay(now));
    if (rolled) this._emit();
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
  async restoreStreak() {
    const o = this.restoreOffer;
    if (!o || !this.isActive() || !(await this.wallet.pay(LOGIN.restore, 'login-restore'))) return false;
    this.streakStore.set({ ...this.streakStore.get(), n: o.n, lost: null });
    if (o.diff) this.wallet.grant(o.diff, tr('連続ログインの回復（{0}日目との差）', [o.n]));
    this.dispatchEvent(new Event('restored'));
    this._emit();
    return true;
  }

  /** 今日のデイリーミッション：{ …定義, have, done, claimed, coin（規模に合わせた額） }。最後の1つ（bonus）は「5つ達成」 */
  missions() {
    const { tasks, prog } = this.state;
    const row = (m, count) => {
      const claimed = tasks.includes(m.id);
      const have = claimed ? m.n : Math.min(m.n, count);
      return { ...m, have, done: have >= m.n, claimed, coin: m.coin ? Math.round((m.coin * this.scale()) / 100) * 100 : 0 };
    };
    const list = DAILY_MISSIONS.map((m) => row(m, prog[m.field] ?? 0));
    return [...list, { ...row(DAILY_BONUS, list.filter((m) => m.done).length), bonus: true }];
  }

  /** 目標カードに出す数：{ done, total, ready: 受け取れる報酬の数 } */
  get info() {
    const list = this.missions();
    const main = list.filter((m) => !m.bonus);
    return { done: main.filter((m) => m.done).length, total: main.length, ready: list.filter((m) => m.done && !m.claimed).length };
  }

  /** 達成した報酬を受け取る（ids を省くと全部）。受け取った数を返す。日付が変わっていたら、前の日の分は次の tick で届く */
  claim(ids = null) {
    if (!this.isActive()) return 0;
    this._roll();
    const got = this.missions().filter((m) => m.done && !m.claimed && (!ids || ids.includes(m.id)));
    if (!got.length) return 0;
    this.state.tasks.push(...got.map((m) => m.id));
    this._pay(got, tr('デイリーミッション'));
    this._emit();
    return got.length;
  }

  _pay(list, reason) {
    const sum = (k) => list.reduce((s, m) => s + (m[k] ?? 0), 0);
    this.wallet.grant(sum('dia'), reason);
    if (sum('coin')) this.payCoin(sum('coin'));
  }

  /** 受け取り忘れたまま日付が変わった分をメールで届ける */
  _payOwed() {
    const { owed } = this.state;
    if (!owed) return;
    this.state.owed = null;
    this.mail.addReward({ title: tr('受け取り忘れのデイリーミッション'), body: tr('達成したまま受け取っていなかったデイリーミッションの報酬です。'), dia: owed.dia, coin: Math.round((owed.coin * this.scale()) / 100) * 100 });
    this._emit();
  }

  get cleanLeft() {
    return Math.max(0, EARN.cleanPerDay - this.state.cleanDia);
  }

  _roll(now = Date.now()) {
    const d = today(now);
    const back = dayNo(this.state.date) - dayNo(d);
    // 時計が少し戻っただけなら、その日のまま待つ（前後させて二度もらえないように。連続ログインと同じ）
    if (back === 0 || (back > 0 && back <= LOGIN.restoreDays)) return false;
    const { evalDate, owed } = this.state;
    const left = this.missions().filter((m) => m.done && !m.claimed);
    const base = (id) => DAILY_MISSIONS.find((m) => m.id === id)?.coin ?? 0; // 倍率は渡すときに掛ける
    const next = { dia: left.reduce((s, m) => s + (m.dia ?? 0), owed?.dia ?? 0), coin: left.reduce((s, m) => s + base(m.id), owed?.coin ?? 0) };
    this.state = { ...emptyDay(d), evalDate, owed: next.dia || next.coin ? next : null };
    return true;
  }

  /** 出来事を数える（mailbox の count と、ミニゲームの本番 minis） */
  count(field, n = 1) {
    if (!this.isActive()) return;
    this._roll();
    const before = this.info.ready;
    this.state.prog[field] = (this.state.prog[field] ?? 0) + n;
    if (this.info.ready > before) this.toast(tr('デイリーミッションを達成しました。左上のカードから報酬を受け取れます'));
    if (field === 'cleans' && this.cleanLeft > 0) {
      this.state.cleanDia++;
      this.wallet.grant(EARN.clean, tr('清掃完了（今日 {0}/{1}回）', [this.state.cleanDia, EARN.cleanPerDay]));
    }
    this._emit();
  }

  _evaluated({ date, dia }) {
    if (!this.isActive() || !dia || date <= (this.state.evalDate ?? '')) return;
    this.state.evalDate = date;
    // ダイヤは1日の報告のメールで受け取る（同じ日の報告は1通だけなので、二度は渡らない）
    const mail = this.mail.items.find((m) => m.key === `daily:${date}` && !m.done);
    if (mail) this.mail.update(mail.id, { actionable: true });
    this._emit();
  }

  /** 読込の直後：閉じている間に届いた1日の報告のダイヤを受け取れるようにする（評価のダイヤを持つメールだけ） */
  catchUp() {
    const days = this.mail.items.filter((m) => m.kind === 'daily' && m.data?.dia > 0 && m.data.date > (this.state.evalDate ?? '')).sort((a, b) => (a.data.date < b.data.date ? -1 : 1));
    for (const m of days) this._evaluated({ date: m.data.date, dia: m.data.dia });
  }

  toJSON() {
    return { ...this.state, tasks: [...this.state.tasks], prog: { ...this.state.prog } };
  }

  fromJSON(data) {
    const date = typeof data?.date === 'string' ? data.date : today();
    this.state = { ...emptyDay(date), ...(data ?? {}), tasks: Array.isArray(data?.tasks) ? [...data.tasks] : [], prog: { ...data?.prog }, evalDate: data?.evalDate ?? '' };
    this._roll();
    this._emit();
  }

  _emit() {
    this.dispatchEvent(new Event('change'));
  }
}
