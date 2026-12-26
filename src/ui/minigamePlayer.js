import { ib } from './iconBtn.js';
import './minigame.css';
import { getMinigame, starLabels, PLAYS_PER_DAY, STAR_REWARD } from '../minigames/minigameData.js';
import { getItem } from '../management/walletData.js';
import { coin, coinText, dia } from './currency.js';
import { gain } from './rewardReveal.js';
import { askConfirm } from './dialog.js';
import { LOCALE, t } from '../i18n/i18n.js';

const num = (n) => Math.round(n).toLocaleString(LOCALE);
export const starsHtml = (n) => `<span class="mg-stars" aria-label="★${n}">${'★'.repeat(n)}<i>${'★'.repeat(4 - n)}</i></span>`;
export const scoreText = (game, n) => (game.yen ? coinText(n) : `${num(n)}${game.unit}`);

/**
 * ミニゲームを全画面の枠（iframe）で開き、ゲームの知らせ（src/minigames/bridge.js）を受けて結果と報酬を出す。
 * 獲得アイテム一覧はこの画面を閉じてから出る（rewardReveal.js が #mg-player の間は待つ）。
 */
export class MinigamePlayer {
  constructor({ minigames, onClose }) {
    Object.assign(this, { minigames, onClose });
    this.el = null;
    this.frame = null;
    window.addEventListener('message', (e) => this._message(e));
  }

  get isOpen() {
    return !!this.el;
  }

  /** practice：練習（記録・報酬なし）。本番の回数が残っていなければ練習になる */
  open(id, { practice = false } = {}) {
    const game = getMinigame(id);
    if (!game) return;
    if (!practice && !this.minigames.playsLeft(id)) practice = true;
    Object.assign(this, { game, practice, started: false, done: false });
    if (!this.el) this._build();
    this.frame?.remove();
    // ゲームごとに新しい枠にする（描画や音を前の回から持ち越さない）
    this.frame = document.createElement('iframe');
    this.frame.className = 'mg-frame';
    this.frame.title = game.name;
    this.frame.allow = 'autoplay; fullscreen';
    this.frame.src = `${import.meta.env.BASE_URL}minigames/${game.page}.html${practice ? '?mode=practice' : ''}`;
    this.el.prepend(this.frame);
    this.el.querySelector('.mg-loading').hidden = false;
    this.el.querySelector('.mg-result').hidden = true;
    this._label();
    this.frame.focus();
  }

  _build() {
    this.el = document.createElement('div');
    this.el.id = 'mg-player';
    this.el.setAttribute('role', 'dialog');
    this.el.innerHTML = `<p class="mg-loading">${t('読み込み中…')}</p>
      <div class="mg-bar"><button type="button" class="mg-close" data-mg="close" aria-label="${t('ミニゲームを閉じる')}">${ib('close', t('ミニゲームを閉じる'))}</button><span class="mg-label"></span></div>
      <div class="mg-result" hidden><div class="mg-card"></div></div>`;
    this.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-mg]');
      if (b) this._act(b.dataset.mg);
    });
    document.body.append(this.el);
  }

  _label() {
    const left = this.minigames.playsLeft(this.game.id);
    const n = PLAYS_PER_DAY - left + (this.started ? 0 : 1);
    this.el.querySelector('.mg-label').textContent = this.practice ? t('{0} ・ 練習（記録・報酬なし）', [this.game.name]) : t('{0} ・ 本番 {1}/{2}回目', [this.game.name, Math.min(n, PLAYS_PER_DAY), PLAYS_PER_DAY]);
  }

  _message(e) {
    if (!this.frame || e.source !== this.frame.contentWindow || !e.data?.aqMinigame) return;
    const { event } = e.data;
    if (event === 'ready') this.el.querySelector('.mg-loading').hidden = true;
    else if (event === 'start') {
      if (this.started || this.practice) return;
      // 別の画面で回数を使い切っていたら、この回は練習として扱う
      if (!this.minigames.begin(this.game.id)) this.practice = true;
      this.started = !this.practice;
      this._label();
    } else if (event === 'result') this._finish(e.data.score, e.data.info, false);
    else if (event === 'quit') this._finish(0, {}, true);
  }

  /** 1回が終わった：本番なら記録して報酬を渡し、少し待ってから結果のカードを出す（ゲームの結果の画面を先に見せる） */
  _finish(score, info, quit) {
    if (this.done) return;
    this.done = true;
    let sum = null;
    if (this.started) {
      sum = this.minigames.record(this.game.id, Math.max(0, Math.round(score) || 0), info);
      gain(sum.gains);
    } else if (quit) return; // 練習をやめただけ
    const frame = this.frame;
    setTimeout(() => this.frame === frame && this._showResult(score, sum, quit), quit ? 0 : 1400);
  }

  _showResult(score, sum, quit) {
    const g = this.game;
    const left = this.minigames.playsLeft(g.id);
    const labels = starLabels(g);
    let body;
    if (!sum) {
      body = `<small>${t('練習の結果（記録・報酬なし）')}</small><b class="mg-score">${scoreText(g, score)}</b>`;
    } else {
      const head = quit ? `<small>${t('途中でやめました（0点の1回）')}</small>` : `<small>${sum.newBest && sum.best > 0 ? t('今日の最高を更新しました') : t('今日の最高 {0}', [scoreText(g, sum.best)])}</small>`;
      const items = sum.got.items.map((id) => getItem(id)?.name).filter(Boolean);
      const reward = sum.star > sum.prevStar
        ? `<p class="mg-reward">${t('★{0} 達成：{1} {2}{3}', [sum.star, dia(sum.got.dia), coin(sum.got.coin), items.length ? t(' ・ {0}', [items.join(t('・'))]) : ''])}</p>`
        : '';
      const ns = Math.max(sum.star, sum.prevStar);
      const next = ns < 4 ? `<small>${t('次の★{0}：{1}（{2}）', [ns + 1, labels[ns], dia(STAR_REWARD[ns].dia)])}</small>` : `<small>${t('今日の★はすべて達成しました')}</small>`;
      body = `${head}<b class="mg-score">${scoreText(g, sum.score)}</b>${starsHtml(sum.star)}${reward}${next}`;
    }
    let again;
    if (left > 0 && !this.practice) again = `<button type="button" class="primary" data-mg="again">${ib('reload', t('もう一度（本番 残り{0}回）', [left]), `×${left}`)}</button>`;
    else if (left > 0) again = `<button type="button" class="primary" data-mg="again">${ib('play', t('本番を遊ぶ（残り{0}回）', [left]), `×${left}`)}</button>`;
    else again = `<button type="button" data-mg="practice">${ib('reload', this.practice ? t('もう一度（練習）') : t('練習する'), t('練習'))}</button>`;
    const card = this.el.querySelector('.mg-card');
    card.innerHTML = `<h3>${g.icon} ${g.name}</h3>${body}<div class="mg-btns">${again}<button type="button" data-mg="close">${ib('close', t('閉じる'))}</button></div>`;
    this.el.querySelector('.mg-result').hidden = false;
  }

  async _act(act) {
    if (act === 'again') return this.open(this.game.id);
    if (act === 'practice') return this.open(this.game.id, { practice: true });
    if (act !== 'close') return;
    if (this.started && !this.done) {
      const ok = await askConfirm({ title: t('ミニゲームをやめますか'), text: t('本番の途中でやめると、今回の1回は0点として数えます。'), ok: t('やめる'), danger: true });
      if (!ok || !this.el) return;
      this._finish(0, {}, true);
    }
    this.close();
  }

  close() {
    if (!this.el) return;
    this.el.remove();
    this.el = null;
    this.frame = null;
    this.onClose?.();
  }
}
