import { distanceKm, getCreature } from '../expedition/creatureData.js';
import { AQUARIUMS, getAquarium } from './aquariums.js';
import { t } from '../i18n/i18n.js';

/**
 * 水族館スタンプ帳。現地の位置情報で来館を判定し、スタンプを押して代表種を1匹わたす。
 * state = { v: { 水族館id: { n: 来館回数, first: 'YYYY-MM-DD', last: 'YYYY-MM-DD' } } }
 * 同じ館は1日1回まで（端末の日付）。位置の誤差は ACC_MAX m まで判定の半径に足す。
 * 位置の偽装は端末だけでは防げない（サーバーでの確認は今後。報酬は生き物1匹とコインだけにしてある）。
 */
const ACC_MAX = 300; // 位置の誤差として認める上限（m）
export const STAMP_COIN = 3000; // 代表種がまだ準備中の館のスタンプ報酬

const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export class StampBook extends EventTarget {
  constructor({ expeditions }) {
    super();
    this.expeditions = expeditions;
    this.state = { v: {} };
  }

  visits(id) {
    return this.state.v[id]?.n ?? 0;
  }

  get stampedCount() {
    return AQUARIUMS.filter((a) => this.visits(a.id) > 0).length;
  }

  /** 今日もう押した館か */
  doneToday(id, now = new Date()) {
    return this.state.v[id]?.last === today(now);
  }

  /** 代表種のうちモデルのある種（もらえる順） */
  static ready(a) {
    return a.species.filter((id) => getCreature(id));
  }

  /** n 回目の来館でもらえる生き物（無ければ null） */
  static rewardOf(a, n) {
    const list = StampBook.ready(a);
    return list.length ? list[(n - 1) % list.length] : null;
  }

  /** 位置 { lat, lon, accuracy(m) } から、判定の範囲に入っている一番近い館（無ければ null） */
  static near(pos) {
    const slack = Math.min(pos.accuracy ?? ACC_MAX, ACC_MAX) / 1000;
    let best = null;
    for (const a of AQUARIUMS) {
      const d = distanceKm(pos, a);
      if (d <= a.r + slack && (!best || d < best.d)) best = { a, d };
    }
    return best?.a ?? null;
  }

  /** 一番近い館と距離 km（範囲外のときの案内用） */
  static nearest(pos) {
    return AQUARIUMS.map((a) => ({ a, d: distanceKm(pos, a) })).sort((x, y) => x.d - y.d)[0];
  }

  /**
   * 来館を記録する。{ ok, reason, aquarium, n, creature, coin } を返す（コインは呼び出し側で economy に入れる）
   *   reason：'far'（範囲外）・'today'（今日は押した）
   */
  stamp(pos, now = new Date()) {
    const a = StampBook.near(pos);
    if (!a) return { ok: false, reason: 'far', ...StampBook.nearest(pos) };
    if (this.doneToday(a.id, now)) return { ok: false, reason: 'today', aquarium: a };
    const rec = this.state.v[a.id] ?? { n: 0, first: today(now) };
    rec.n += 1;
    rec.last = today(now);
    this.state.v[a.id] = rec;
    const creature = StampBook.rewardOf(a, rec.n);
    if (creature) this.expeditions.discover(creature);
    this.dispatchEvent(new Event('change'));
    return { ok: true, aquarium: a, n: rec.n, creature, coin: creature ? 0 : STAMP_COIN };
  }

  toJSON() {
    return { v: structuredClone(this.state.v) };
  }

  fromJSON(data) {
    const v = {};
    for (const [id, r] of Object.entries(data?.v ?? {})) if (getAquarium(id) && r?.n > 0) v[id] = { n: r.n | 0, first: r.first ?? null, last: r.last ?? null };
    this.state = { v };
    this.dispatchEvent(new Event('change'));
  }
}

/** 端末の位置を1回だけ取る（{ lat, lon, accuracy }）。失敗したら日本語の理由で reject */
export function currentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error(t('この端末では位置情報を使えません')));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude, accuracy: p.coords.accuracy }),
      (e) => reject(new Error(e.code === 1 ? t('位置情報の利用が許可されていません（設定で許可してください）') : t('現在地を取得できませんでした。屋外や窓の近くで試してください'))),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 },
    );
  });
}
