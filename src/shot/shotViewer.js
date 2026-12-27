import { ib, setIb } from '../ui/iconBtn.js';
import { askConfirm, choose } from '../ui/dialog.js';
import { askWithdraw, withdrawBtn } from './shotWithdraw.js';
import { t } from '../i18n/i18n.js';
import { serverText } from '../i18n/serverText.js';
import { shotThumbUrl, shotUrl } from './shotRemote.js';
import { esc, heart, nameOf, num, timeText } from './shotCell.js';
import { jstToday } from './shotFeed.js';

/** 通報の理由（supabase/shots_safety.sql の shot_report と同じ） */
const REASONS = () => [
  { key: 'sexual', label: t('性的な内容') },
  { key: 'violence', label: t('暴力的な内容') },
  { key: 'hate', label: t('差別や嫌がらせ') },
  { key: 'name', label: t('表示名が不適切') },
  { key: 'other', label: t('そのほかの違反') },
];

/**
 * 開いた投稿：動画（音なしで繰り返す）か写真・いいね・訪問かフレンド申請・通報とブロック（自分の投稿は取り下げ）。
 * getTie(user)：相手との間柄（Promise。'friend'・'ally'・'sent'・null）、onVisit(post)、onRequest(post) → 出す文（Promise）
 */
export class ShotViewer {
  constructor({ feed, api, toast, getTie, onVisit, onRequest }) {
    Object.assign(this, { feed, api, toast, getTie, onVisit, onRequest });
    this.id = null;
    const el = (this.el = document.createElement('div'));
    el.id = 'shot-viewer';
    el.hidden = true;
    document.body.append(el);
    el.addEventListener('click', (e) => {
      const act = e.target.closest('button[data-act]')?.dataset.act;
      if (act) this._act(act).catch((err) => this.toast(err.message, { error: true }));
    });
    addEventListener('keydown', (e) => e.key === 'Escape' && !el.hidden && !document.querySelector('.sh-back') && this.close());
  }

  get post() {
    return this.feed.post(this.id);
  }

  get own() {
    return this.post?.user_id === this.api.uid;
  }

  open(id) {
    const p = this.feed.post(id);
    if (!p) return;
    this.id = id;
    this.back = document.activeElement;
    const poster = esc(shotThumbUrl(id));
    const src = esc(shotUrl(p));
    const media = p.kind === 'video' ? `<video src="${src}" poster="${poster}" autoplay loop muted playsinline></video>` : `<img src="${src}" alt="">`;
    this.el.innerHTML = `
      <div class="sv-box" role="dialog" aria-modal="true" aria-label="${t('ベストショット')}">
        <div class="sv-head"><div><b>${nameOf(p)}</b><small>${t('館のレベル {0}', [num(p.level)])} ・ ${timeText(p.at)}</small></div><button type="button" class="pill" data-act="close" aria-label="${t('閉じる')}">${ib('close', t('閉じる'))}</button></div>
        <div class="sv-media">${media}<p hidden>${t('混み合っています。少し待ってからお試しください')}</p></div>
        <div class="shot-acts">
          <button type="button" class="pill sv-like" data-act="like"></button>
          <button type="button" class="pill accent" data-act="tie" hidden></button>
          ${this.own ? withdrawBtn('withdraw', 'pill') : `<button type="button" class="pill" data-act="menu">${ib('dots', t('その他'))}</button>`}
        </div>
      </div>`;
    this.el.hidden = false;
    const m = this.el.querySelector('video, .sv-media img');
    m.addEventListener('error', () => {
      m.hidden = true;
      this.el.querySelector('.sv-media p').hidden = false;
    });
    if (p.kind === 'video') {
      m.muted = true; // iOS は muted を属性だけで判定しないことがある
      m.play().catch(() => (m.controls = !m.error)); // 低電力モードなどで自動再生できないときは再生ボタンを出す
    }
    this.sync();
    this.el.querySelector('[data-act="close"]').focus({ preventScroll: true });
    this._tie();
  }

  close() {
    this.el.querySelector('video')?.removeAttribute('src'); // 読み込みを止める
    this.el.hidden = true;
    this.el.innerHTML = '';
    this.id = null;
    if (this.back?.isConnected) this.back.focus({ preventScroll: true });
  }

  /** いいねの数を合わせる（押したとき・送った結果が届いたとき） */
  sync() {
    const p = this.post;
    const btn = this.el.querySelector('.sv-like');
    if (!p || !btn) return;
    btn.innerHTML = `${heart(p.liked, 20)}<span>${num(p.likes)}</span>`;
    btn.disabled = this.own;
    btn.setAttribute('aria-pressed', !!p.liked);
    btn.setAttribute('aria-label', t('いいね {0}', [num(p.likes)]));
  }

  /** フレンド・同盟の仲間なら「訪問」、ほかの人なら「フレンド申請」 */
  async _tie() {
    if (this.own) return;
    const { id } = this;
    const tie = await this.getTie(this.post.user_id).catch(() => undefined);
    const btn = this.el.querySelector('[data-act="tie"]');
    if (tie === undefined || this.id !== id || !btn) return;
    this.tie = tie;
    setIb(btn, ...(tie === 'sent' ? ['clock', t('申請中')] : tie ? ['enter', t('この館を訪問')] : ['userAdd', t('フレンド申請')]));
    btn.disabled = tie === 'sent';
    btn.hidden = false;
  }

  async _act(act) {
    const { post } = this;
    if (act === 'close') return this.close();
    if (!post) return;
    if (act === 'like') {
      if (this.api.online.isGuest) throw new Error(serverText('ゲストは見ることだけできます。アカウントを登録してください'));
      return this.feed.likes.toggle(post.id);
    }
    if (act === 'tie') {
      if (this.tie) {
        this.close();
        return this.onVisit(post);
      }
      const btn = this.el.querySelector('[data-act="tie"]');
      btn.disabled = true; // 二重に申請しない
      try {
        this.toast(await this.onRequest(post));
      } finally {
        btn.disabled = false;
        this._tie();
      }
      return;
    }
    if (act === 'withdraw') return this.withdraw(post.id, post.day === jstToday());
    if (act === 'menu') return this._menu(post);
  }

  /** 自分の投稿を取り下げる（一覧の「今日の投稿」の行からも呼ぶ） */
  async withdraw(id, today) {
    if (!(await askWithdraw(today))) return;
    await this.feed.remove(id);
    if (this.id === id) this.close();
    this.toast(t('投稿を取り下げました'));
  }

  async _menu(post) {
    const pick = await choose({ title: post.name || t('館長'), buttons: [{ key: 'report', label: t('この投稿を通報') }, { key: 'block', label: t('この人をブロック'), kind: 'danger' }] });
    if (pick === 'report') {
      const reason = await choose({ title: t('通報の理由'), text: t('運営が内容を確かめます。通報したことは相手に伝わりません。'), buttons: REASONS() });
      if (!reason) return;
      await this.api.report(post.id, reason);
      this.toast(t('通報を受け付けました'));
    } else if (pick === 'block') {
      const ok = await askConfirm({ title: t('この人をブロックしますか？'), text: t('おたがいの投稿が見えなくなります。相手には伝わりません。「メニュー → ユーザー設定」で解除できます。'), ok: t('ブロックする'), danger: true });
      if (!ok) return;
      await this.feed.block(post.user_id);
      if (this.id === post.id) this.close();
      this.toast(t('ブロックしました'));
    }
  }
}
