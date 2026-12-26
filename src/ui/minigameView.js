import { ib } from './iconBtn.js';
import { PLAYS_PER_DAY, STAR_REWARD, RANK_REWARD, starLabels, msToNextDay, getMinigame } from '../minigames/minigameData.js';
import { getItem } from '../management/walletData.js';
import { coin, dia } from './currency.js';
import { starsHtml, scoreText } from './minigamePlayer.js';
import { LOCALE, t } from '../i18n/i18n.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (n) => Math.round(n).toLocaleString(LOCALE);
const left = (ms) => {
  const m = Math.max(1, Math.ceil(ms / 60000));
  return m >= 60 ? t('{0}時間{1}分', [Math.floor(m / 60), m % 60]) : t('{0}分', [m]);
};
const RANK_AGE = 60000; // ランキングを読み直す間隔（タブを開き直したとき）

/**
 * イベントの「ミニゲーム」タブ：今日の3種・本番の残り回数・★、ゲームごとの今日のランキング、報酬の一覧。
 * タブを開いたとき、終わった日のランキングの報酬をメールに届け（onReward）、送れなかった点数を送り直す。
 */
export class MinigameView {
  constructor({ minigames, player, toast, isVisiting, onChange, onReward }) {
    Object.assign(this, { minigames, player, toast, isVisiting, onChange, onReward });
    this.pick = null; // ランキングを見ているゲーム
    this.boards = {}; // { [id]: { data, error, loading, at } }
    this.claiming = false;
  }

  get api() {
    return this.minigames.api;
  }

  /** タブを開いた */
  open() {
    if (!this.minigames.today.some((g) => g.id === this.pick)) this.pick = this.minigames.today[0].id;
    this._load(this.pick);
    this._claim();
  }

  async _claim() {
    if (this.claiming || !this.api.user || this.isVisiting()) return;
    this.claiming = true;
    try {
      await this.minigames.flush();
      const { dia, items, lines } = await this.minigames.claimRanks();
      if (lines.length) {
        this.onReward({ title: t('ミニゲームのランキングの報酬'), body: lines.join('\n'), dia, items });
        this.toast(t('ランキングの報酬がメールに届きました'));
      }
    } catch (err) {
      console.warn(err.message);
    }
    this.claiming = false;
  }

  async _load(id, force = false) {
    const b = (this.boards[id] ??= {});
    if (!this.api.user || b.loading || (!force && b.data && Date.now() - b.at < RANK_AGE)) return;
    b.loading = true;
    b.error = '';
    try {
      b.data = await this.api.ranking(id);
      b.at = Date.now();
    } catch (err) {
      b.error = err.message;
    }
    b.loading = false;
    this.onChange();
  }

  _gameRow(g) {
    const e = this.minigames.entry(g.id);
    const n = this.minigames.playsLeft(g.id);
    const btn = n ? `<button data-act="mg-play" data-id="${g.id}" class="primary">${ib('play', t('遊ぶ'))}</button>` : `<button data-act="mg-practice" data-id="${g.id}">${ib('play', t('練習'), t('練習'))}</button>`;
    return `<div class="gs-row wrap mg-row"><div class="mg-ic" aria-hidden="true">${g.icon}</div><div class="gs-info"><b>${g.name}</b><small>${g.text}</small>
      <small>${t('{0} 今日の最高 {1} ・ 本番 残り{2}/{3}回', [starsHtml(e.star), e.plays ? scoreText(g, e.best) : '—', n, PLAYS_PER_DAY])}</small></div>${btn}</div>`;
  }

  _board() {
    const g = getMinigame(this.pick);
    const tabs = `<div class="sp-seg mg-tabs">${this.minigames.today.map((x) => `<button data-act="mg-rank" data-id="${x.id}" class="${x.id === this.pick ? 'active' : ''}">${x.name}</button>`).join('')}</div>`;
    if (!this.api.user) return `${tabs}<p class="gs-empty">${t('ログインするとランキングに参加できます（★の報酬はログインしなくてももらえます）。')}</p>`;
    const b = this.boards[this.pick] ?? {};
    if (b.error) return `${tabs}<p class="gs-empty">${esc(b.error)}</p><button data-act="mg-reload" data-id="${this.pick}">${ib('reload', t('再読み込み'))}</button>`;
    if (!b.data) return `${tabs}<p class="gs-empty">${t('読み込み中…')}</p>`;
    const me = this.api.user.id;
    const mine = b.data.me ? t('今日のあなた：{0}位 / {1}人（{2}）', [num(b.data.me.pos), num(b.data.players), scoreText(g, b.data.me.score)]) : t('参加 {0}人。本番を遊ぶと載ります。', [num(b.data.players)]);
    const rows = b.data.rows.length
      ? b.data.rows.map((r) => `<div class="rk-row ${r.user_id === me ? 'me' : ''}"><b>${num(r.pos)}</b><span>${esc(r.name ?? t('館長'))}</span><small></small><em>${scoreText(g, r.score)}</em></div>`).join('')
      : `<p class="gs-empty">${t('まだ参加者がいません。')}</p>`;
    return `${tabs}<p class="mg-me">${mine}</p>${rows}`;
  }

  _rewards() {
    const g = getMinigame(this.pick);
    const labels = starLabels(g);
    const scale = this.minigames.scale;
    const star = STAR_REWARD.map((r, i) => `<tr><th>★${i + 1}</th><td>${esc(labels[i])}</td><td>${dia(r.dia)} ${coin(Math.round((r.coin * scale) / 100) * 100)}${r.item ? ` ${getItem(r.item).name}` : ''}</td></tr>`).join('');
    const rank = RANK_REWARD.map((r) => `<tr><th>${r.label}</th><td>${dia(r.dia)}${r.item ? ` ${getItem(r.item).name}` : ''}</td></tr>`).join('');
    return `<h4 class="gs-sub">${t('★の報酬（{0}・その日に初めて届いたとき）', [g.name])}</h4><table class="mg-table">${star}</table>
      <h4 class="gs-sub">${t('ランキングの報酬（ゲームごと・次の日に受け取り）')}</h4><table class="mg-table">${rank}</table>
      <p class="gs-empty">${t('ランキングは日本時間の0時で締め切ります。報酬は7日以内にこのタブを開くと受け取れます。')}</p>`;
  }

  html() {
    if (this.isVisiting()) return `<p class="gs-empty">${t('ほかの水族館を見ている間は遊べません。')}</p>`;
    const head = `<div class="mo-card"><small>${t('今日のミニゲーム ・ 入れ替えまで {0}', [left(msToNextDay())])}</small><b>${t('毎日3種・本番は1種{0}回まで', [PLAYS_PER_DAY])}</b>
      <small>${t('★に届くとダイヤとコイン、日ごとのランキングの順位でもダイヤがもらえます。本番を使い切ったあとは練習（記録・報酬なし）。')}</small></div>`;
    return `${head}${this.minigames.today.map((g) => this._gameRow(g)).join('')}<h4 class="gs-sub">${t('今日のランキング')}</h4>${this._board()}${this._rewards()}`;
  }

  act(act, id) {
    if (act === 'mg-play' || act === 'mg-practice') {
      if (this.isVisiting()) return true;
      this.player.open(id, { practice: act === 'mg-practice' });
      return true;
    }
    if (act === 'mg-rank') {
      this.pick = id;
      this._load(id);
      return true;
    }
    if (act === 'mg-reload') {
      this._load(id, true);
      return true;
    }
    return false;
  }

  /** ミニゲームを閉じた：点数が変わったのでランキングを読み直す */
  refresh() {
    if (this.pick) setTimeout(() => this._load(this.pick, true), 1200); // 点数の送信（非同期）が済んでから
  }
}
