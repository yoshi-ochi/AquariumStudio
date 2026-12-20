import { getMinigame, gamesOfDay, mgDay, tierOf, PLAYS_PER_DAY, STAR_REWARD, rankReward } from './minigameData.js';
import { t } from '../i18n/i18n.js';

const emptyDay = (day) => ({ day, games: {}, pending: [] });

/**
 * ミニゲームの毎日の進み具合と報酬（セーブの minigames）。
 * state = { day: 'YYYY-MM-DD'（日本時間）, games: { [id]: { plays, best, star } }, pending: [送れなかった点数 { game, score }] }
 * - その日の3種だけ本番で遊べる。1種3回まで。それ以降は練習（記録・報酬なし）。
 * - ★の報酬はその日の最高の★まで（あとの回で上がれば差の分だけ）。
 * - ランキングの報酬は終わった日の分を claimRanks() で受け取る（サーバーが二重に渡さない）。
 */
export class Minigames extends EventTarget {
  constructor({ wallet, economy, items, api }) {
    super();
    Object.assign(this, { wallet, economy, items, api });
    this.state = emptyDay(mgDay());
  }

  _roll(now = Date.now()) {
    const d = mgDay(now);
    if (this.state.day !== d) this.state = emptyDay(d);
  }

  /** 今日の3種 */
  get today() {
    this._roll();
    return gamesOfDay(this.state.day);
  }

  entry(id) {
    this._roll();
    return this.state.games[id] ?? { plays: 0, best: 0, star: 0 };
  }

  isToday(id) {
    return this.today.some((g) => g.id === id);
  }

  playsLeft(id) {
    return this.isToday(id) ? Math.max(0, PLAYS_PER_DAY - this.entry(id).plays) : 0;
  }

  /** 本番の1回を始めた（ゲームが「始めた」と知らせたとき）。回数を使う */
  begin(id) {
    if (!this.playsLeft(id)) return false;
    const e = { ...this.entry(id) };
    e.plays++;
    this.state.games[id] = e;
    this._emit();
    return true;
  }

  /** 報酬の倍率（イベントの報酬と同じ：水族館の規模で増やす。Lv1 で1倍） */
  get scale() {
    return this.economy.stage.visitorFactor / 4;
  }

  /**
   * 本番の1回の結果。最高点・★を更新し、新しく届いた★の報酬を渡す。
   * 戻り値 { score, best, newBest, star, prevStar, got: { dia, coin, items }, gains（獲得アイテム一覧に出すコイン・アイテム。ダイヤは wallet の granted で出る）}
   */
  record(id, score, info) {
    const game = getMinigame(id);
    const e = { ...this.entry(id) };
    const star = tierOf(game, score, info);
    const prevStar = e.star;
    const newBest = score > e.best;
    e.best = Math.max(e.best, score);
    e.star = Math.max(e.star, star);
    this.state.games[id] = e;
    const gains = [];
    const got = { dia: 0, coin: 0, items: [] };
    for (let s = prevStar; s < e.star; s++) {
      const r = STAR_REWARD[s];
      const coin = Math.round((r.coin * this.scale) / 100) * 100;
      this.wallet.grant(r.dia, t('ミニゲーム「{0}」★{1}', [game.name, s + 1]));
      this.economy.earn(coin);
      gains.push({ kind: 'coin', n: coin });
      got.dia += r.dia;
      got.coin += coin;
      if (r.item) {
        this.items.add(r.item);
        gains.push({ kind: 'item', id: r.item });
        got.items.push(r.item);
      }
    }
    this._send(id, score);
    this._emit();
    this.dispatchEvent(new Event('played')); // デイリーミッション
    return { score, best: e.best, newBest, star, prevStar, got, gains };
  }

  /** 点数をサーバーへ送る（ログインしているときだけ。送れなかった分は次に開いたとき送り直す） */
  _send(game, score) {
    if (!this.api.user) return;
    this.api.submit(game, score).catch((err) => {
      console.warn(err.message);
      this.state.pending.push({ game, score });
    });
  }

  /** 送れなかった点数を送り直す（同じ日の分だけ。日が変わると捨てる） */
  async flush() {
    this._roll();
    const list = this.state.pending.splice(0);
    for (const p of list) {
      try {
        await this.api.submit(p.game, p.score);
      } catch (err) {
        console.warn(err.message);
      }
    }
  }

  /** 終わった日のランキングの報酬を受け取る。戻り値 { gains（アイテム）, lines（「12/9 投網 3位/20人」など）} */
  async claimRanks() {
    const rows = await this.api.claim();
    const gains = [];
    const lines = [];
    for (const r of rows) {
      const game = getMinigame(r.game);
      const rw = rankReward(r.rank);
      if (!game || !rw) continue;
      this.wallet.grant(rw.dia, t('ミニゲーム「{0}」{1}位', [game.name, r.rank])); // 獲得アイテム一覧には granted で出る
      if (rw.item) {
        this.items.add(rw.item);
        gains.push({ kind: 'item', id: rw.item });
      }
      const [, m, d] = String(r.day).split('-');
      lines.push(t('{0}/{1} {2} {3}位/{4}人', [+m, +d, game.name, r.rank, r.players]));
    }
    if (lines.length) this._emit();
    return { gains, lines };
  }

  _emit() {
    this.dispatchEvent(new Event('change'));
  }

  toJSON() {
    return { day: this.state.day, games: structuredClone(this.state.games), pending: [...this.state.pending] };
  }

  fromJSON(data) {
    this.state = data?.day ? { ...emptyDay(data.day), games: data.games ?? {}, pending: data.pending ?? [] } : emptyDay(mgDay());
    this._roll();
  }
}
