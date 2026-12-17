import { t } from '../i18n/i18n.js';
import { serverError } from '../i18n/serverText.js';
// ミニゲームのランキング（supabase/minigames.sql）。ログインしていないとき・SQL がまだ無いときは使わない

const missing = (error) => error && (error.code === 'PGRST202' || /could not find the function/i.test(error.message));

export class MinigameApi {
  constructor(online) {
    this.online = online;
    this.ready = true; // SQL が無いと分かったら false（送らない・「準備中」と出す）
  }

  get user() {
    return this.online.user;
  }

  /** 本番の1回の点数を送る。戻り値はサーバーに残ったその日の最高点 */
  async submit(game, score) {
    if (!this.user || !this.ready) return null;
    const { data, error } = await this.online.sb.rpc('submit_minigame', { p_game: game, p_score: score });
    if (missing(error)) {
      this.ready = false;
      return null;
    }
    if (error) throw serverError(error.message);
    return data;
  }

  /** その日の上位50人・自分の順位・参加人数 */
  async ranking(game) {
    const { data, error } = await this.online.sb.rpc('minigame_ranking', { p_game: game });
    if (missing(error)) {
      this.ready = false;
      throw new Error(t('ランキングは準備中です'));
    }
    if (error) throw serverError(error.message);
    return { rows: data?.rows ?? [], me: data?.me ?? null, players: data?.players ?? 0 };
  }

  /** 終わった日のランキングの報酬（まだ受け取っていない分）：[{ day, game, rank, players, score }] */
  async claim() {
    if (!this.user || !this.ready) return [];
    const { data, error } = await this.online.sb.rpc('claim_minigame_rewards');
    if (missing(error)) {
      this.ready = false;
      return [];
    }
    if (error) throw serverError(error.message);
    return data ?? [];
  }
}
