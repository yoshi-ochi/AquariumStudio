import { ib, tabIb } from '../ui/iconBtn.js';
import { part } from '../ui/sheetPatch.js';
import { t } from '../i18n/i18n.js';
import { shotRulesUrl } from '../online/appLinks.js';
import { cell, esc, num } from './shotCell.js';
import { ShotRankView } from './shotRankView.js';
import { canWithdraw, withdrawBtn } from './shotWithdraw.js';
import './shotFeed.css';

/** 読めなかった静止画を読み直す（中身が同じマスは作り直されないので、自分で読ませる） */
function retryLost() {
  for (const pic of document.querySelectorAll('.sf-pic.lost')) {
    pic.classList.remove('lost');
    const img = pic.querySelector('img');
    img.src = img.src;
  }
}

/**
 * イベントの「ベストショット」タブ：ワールド・同盟・ランキング（docs/best-shot.md の「タイムライン」）。
 * 一覧は静止画だけを並べ、押すと投稿を開く（shotViewer.js）。続きは下まで送ると読む。
 */
export class ShotFeedView {
  constructor({ feed, api, viewer, rewards, onChange }) {
    Object.assign(this, { feed, api, viewer, rewards, onChange });
    this.tab = 'world';
    this.sort = 'new';
    this.rank = new ShotRankView({ feed });
    // 続きのボタンが見えたら読む（失敗したあとは、押すまで読まない）
    this.more = new IntersectionObserver((list) => list.some((e) => e.isIntersecting) && this._more(), { rootMargin: '300px' });
    document.addEventListener('error', (e) => e.target.matches?.('img[data-shot]') && e.target.parentElement.classList.add('lost'), true);
  }

  get _box() {
    return this.feed.list(this.tab, this.sort);
  }

  /** タブを開いた。届いていない報酬があれば受け取る */
  async open() {
    if (!this.api.uid) return;
    if (this.tab === 'rank') this.rank.load();
    else await this.feed.loadList(this.tab, this.sort);
    const me = await this.api.me().catch(() => null);
    await this.rewards.claim(me);
  }

  _more() {
    if (this.tab !== 'rank' && !this._box.error) this.feed.loadList(this.tab, this.sort, { next: true });
  }

  /** 自分の今日の投稿のようす */
  _mine() {
    const me = this.api.state;
    if (!me || me.uid !== this.api.uid) return '';
    const p = me.today;
    if (me.banned) return t('投稿が止められています。お問い合わせください');
    if (!p) return t('今日はまだ投稿していません。自分の館の「館内を歩く」で「撮影」を押すと投稿できます');
    if (p.state !== 'live') return t('今日はもう投稿しました。次は日本時間の0時から投稿できます');
    if (p.hidden) return t('今日の投稿は通報が集まったため、確認が終わるまで隠れています');
    return t('今日の投稿のいいね：{0}', [num(this.feed.post(p.id)?.likes ?? p.likes)]);
  }

  _list() {
    const box = this._box;
    const sort = (id, ic, label) => `<button data-act="sf-sort" data-id="${id}" class="${this.sort === id ? 'active' : ''}">${tabIb(ic, label)}</button>`;
    const head = `<div class="sf-bar"><div class="sp-seg rf-seg">${sort('new', 'clock', t('新着'))}${sort('hot', 'flame', t('今日の人気'))}</div><button data-act="sf-reload">${ib('reload', t('再読み込み'))}</button></div>`;
    const undo = canWithdraw(this.api.state?.uid === this.api.uid ? this.api.state : null) ? withdrawBtn('sf-withdraw') : '';
    const mine = `<p class="gs-empty sf-mine"><span>${this._mine()}</span>${undo}<a href="${shotRulesUrl()}" target="_blank" rel="noopener">${t('投稿の決まり')}</a></p>`;
    const cells = box.ids.map((id) => part(cell(this.feed.post(id)))).join('');
    let foot = '';
    if (box.error) foot = `<p class="gs-empty">${esc(box.error)}</p>${box.ids.length ? `<button data-act="sf-more">${ib('moreList', t('続きを読み込む'))}</button>` : ''}`;
    else if (box.loading) foot = `<p class="gs-empty">${t('読み込み中…')}</p>`;
    else if (box.more) foot = `<button data-act="sf-more" class="sf-more">${ib('moreList', t('続きを読み込む'))}</button>`;
    else if (!box.ids.length && box.at) {
      const empty = this.tab === 'ally' ? t('同盟の仲間の投稿はまだありません。同盟に入ると、仲間の投稿がここに並びます。') : t('まだ投稿がありません。');
      foot = `<p class="gs-empty">${empty}</p>`;
    }
    return `${head}${mine}<div class="sf-grid">${cells}</div>${part(`<div class="sf-foot">${foot}</div>`)}`; // 続きを読むときに、並んだ静止画を作り直さない
  }

  html() {
    if (!this.api.ready) return `<p class="gs-empty">${t('投稿の機能は準備中です')}</p>`;
    if (!this.api.uid) return `<p class="gs-empty">${t('ログインすると、みんなのベストショットを見られます。')}</p>`;
    const tab = (id, ic, label) => `<button data-act="sf-tab" data-id="${id}" class="${this.tab === id ? 'active' : ''}">${tabIb(ic, label)}</button>`;
    const tabs = `<div class="sp-seg zk-mode sf-tabs">${tab('world', 'globe', t('ワールド'))}${tab('ally', 'ally', t('同盟'))}${tab('rank', 'trophy', t('ランキング'))}</div>`;
    return tabs + (this.tab === 'rank' ? this.rank.html() : this._list());
  }

  act(act, id) {
    if (!act.startsWith('sf-')) return false;
    if (act === 'sf-tab') {
      this.tab = ['ally', 'rank'].includes(id) ? id : 'world';
      this.open();
    } else if (act === 'sf-sort') {
      this.sort = id === 'hot' ? 'hot' : 'new';
      this.feed.loadList(this.tab, this.sort);
    } else if (act === 'sf-reload') {
      retryLost();
      this.feed.loadList(this.tab, this.sort, { force: true });
    } else if (act === 'sf-more') this.feed.loadList(this.tab, this.sort, { next: true });
    else if (act === 'sf-open') this.viewer.open(id);
    else if (act === 'sf-withdraw') {
      const mine = canWithdraw(this.api.state);
      if (mine) this.viewer.withdraw(mine.id, true).catch((err) => this.viewer.toast(err.message, { error: true }));
    }
    else return this.rank.act(act, id);
    return true;
  }

  afterRender(el) {
    this.more.disconnect();
    const btn = el.querySelector('.sf-more');
    if (btn) this.more.observe(btn);
  }
}
