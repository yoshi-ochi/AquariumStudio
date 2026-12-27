import { Capacitor } from '@capacitor/core';
import { ALL_IDS, KINDS } from './noticePlan.js';

/**
 * iPhone の通知（端末の中の予約。サーバーは使わない）。アプリ版だけで動き、Web 版では何もしない。
 * 予約はいつも丸ごと組み直す（同じ番号は置き換わり、要らない番号は消す）。
 * 開発用：?notice=mock で、予約を window.__notices に出す代わりのものを使う（noticeMock.js）
 */
const KEY = 'aqua-notice'; // { off: [止めた種類], asked: 案内を出した }

const useMock = () => import.meta.env.DEV && new URLSearchParams(location.search).get('notice') === 'mock';
export const noticeSupported = () => useMock() || (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('LocalNotifications'));

export class Notifier {
  /** plan(prefs)：予約する通知の一覧。自分の水族館を見ていないときは null（前の予約のまま） */
  constructor({ plan }) {
    this.plan = plan;
    this.supported = noticeSupported();
    this.permission = 'prompt'; // 'prompt' | 'granted' | 'denied'
    this.queue = Promise.resolve();
    this.state = { off: [], asked: false };
    try {
      Object.assign(this.state, JSON.parse(localStorage.getItem(KEY)));
    } catch {
      /* 保存できない環境 */
    }
  }

  _save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.state));
    } catch {
      /* 保存できない環境 */
    }
  }

  // プラグインは Promise のように見える（then を呼ぶと実機で失敗する）ので、必ずモジュールごと受け取る
  _load() {
    return (this.module ??= useMock() ? import('./noticeMock.js') : import('@capacitor/local-notifications'));
  }

  get prefs() {
    return Object.fromEntries(KINDS.map((k) => [k, !this.state.off.includes(k)]));
  }

  /** 実際に届く状態か（設定がオンで、iPhone の許可もある） */
  isOn(kind) {
    return this.permission === 'granted' && this.prefs[kind];
  }

  /** 許可の状態を読み直す（iPhone の「設定」で変えて戻ったとき） */
  async refresh() {
    if (!this.supported) return;
    const { LocalNotifications: LN } = await this._load();
    this.permission = (await LN.checkPermissions()).display;
  }

  /** iPhone の許可を求める（一度断られると、次からは iPhone の「設定」でしか変えられない） */
  async request() {
    const { LocalNotifications: LN } = await this._load();
    this.permission = (await LN.requestPermissions()).display;
    return this.permission === 'granted';
  }

  /** 種類ごとのオン・オフ。オンにできたら true */
  async setKind(kind, on) {
    if (on && this.permission !== 'granted') {
      this.state.asked = true;
      if (!(await this.request())) {
        this._save();
        return false;
      }
      this.state.off = [...KINDS]; // 許可が無い間は全部オフに見えているので、押した種類だけをオンにする
    }
    this.state.off = this.state.off.filter((k) => k !== kind).concat(on ? [] : [kind]);
    this._save();
    this.sync();
    return on;
  }

  /** 案内をまだ出していなければ true（一度だけ） */
  takeOffer() {
    if (!this.supported || this.state.asked || this.permission === 'granted' || this.permission === 'denied') return false;
    this.state.asked = true;
    this._save();
    return true;
  }

  /** いまの状態で予約を組み直す */
  sync() {
    if (!this.supported || this.permission !== 'granted') return this.queue;
    const list = this.plan(this.prefs);
    return list ? this._put(list) : this.queue;
  }

  /** 予約をすべて消す（ログアウト） */
  clear() {
    return this.supported ? this._put([]) : this.queue;
  }

  _put(list) {
    this.queue = this.queue.then(async () => {
      const { LocalNotifications: LN } = await this._load();
      const ids = new Set(list.map((x) => x.id));
      await LN.cancel({ notifications: ALL_IDS.filter((id) => !ids.has(id)).map((id) => ({ id })) });
      if (list.length) await LN.schedule({ notifications: list.map(({ id, kind, at, title, body }) => ({ id, title, body, schedule: { at: new Date(at) }, extra: { kind } })) });
    }).catch((err) => console.warn('通知の予約：', err?.message ?? err));
    return this.queue;
  }

  /** 届いて残っている知らせを片付ける（アプリを開いたとき） */
  async tidy() {
    if (!this.supported) return;
    const { LocalNotifications: LN } = await this._load();
    await LN.removeAllDeliveredNotifications();
  }

  /** 通知をタップして開いたとき（起動のきっかけになった分も届く） */
  async onTap(fn) {
    if (!this.supported) return;
    const { LocalNotifications: LN } = await this._load();
    await LN.addListener('localNotificationActionPerformed', (e) => fn(e.notification?.extra?.kind));
  }
}
