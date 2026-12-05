/**
 * ユーザー設定のシート（メニュー → ユーザー設定）：プレイヤー名・アカウント設定・データの保存と読み込み・ログアウト。
 * フレンドは同盟の画面で扱う（allianceFriends.js）。
 * 操作は online（src/online/online.js）と、main から渡すコールバックに委ねる。
 */
import { accountHtml, accountAction } from './accountView.js';
import { Cancelled } from '../online/socialAuth.js';
import { privacyUrl } from '../online/appLinks.js';

/** どの画面からもプライバシーポリシーを開けるようにする（審査ガイドライン 5.1.1） */
const policy = () => `<p class="fp-policy"><a href="${privacyUrl()}" target="_blank" rel="noopener">プライバシーポリシー</a></p>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export class AccountPanel {
  constructor({ el, online, toast, onSave, onLoad, onSignOut, beforeSignOut }) {
    Object.assign(this, { el, online, toast, onSave, onLoad, onSignOut, beforeSignOut });
    this.view = 'main';
    this.busy = false;
    el.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-act]');
      if (btn) this._act(btn.dataset.act, btn.dataset.id);
    });
  }

  open() {
    this.view = this.online.recovery ? 'account' : 'main';
    this.el.hidden = false;
    this.render();
  }

  close() {
    this.el.hidden = true;
  }

  async render() {
    const o = this.online;
    if (!o.enabled) {
      this.el.innerHTML = `${this._head()}<p class="muted">ログインやデータの保存は、オンラインの接続が設定されていないため使えません。</p>${policy()}`;
      return;
    }
    if (this.view === 'account') {
      if (!o.providerList) await o.providers();
      this.el.innerHTML = `${this._head()}${accountHtml(o)}${policy()}`;
      return;
    }
    const p = o.profile;
    this.el.innerHTML = `${this._head()}
      <h4>プレイヤー</h4>
      <div class="fp-me"><b class="fp-name">${esc(p.name)}</b><button data-act="account">名前・ログイン方法・削除</button></div>
      <h4>データ（クラウド）</h4>
      <p class="muted">水族館は自動で保存されます。別の端末の内容に合わせるときは「読み込む」。</p>
      <div class="fp-row"><button data-act="save" class="primary">☁ 今すぐ保存</button><button data-act="load">☁ 読み込む</button></div>
      <p class="muted">フレンドの申請と一覧は、同盟の画面（メンバーの行をタップ）にあります。</p>
      <div class="fp-row end"><button data-act="signout">ログアウト</button></div>${policy()}`;
  }

  _head() {
    return `<div class="fp-head"><h3>ユーザー設定</h3><button data-act="close" class="icon" aria-label="閉じる">✕</button></div>`;
  }

  async _act(act, id) {
    if (act === 'close') return this.close();
    if (this.busy) return;
    const o = this.online;
    const val = (k) => this.el.querySelector(`#fp-${k}`)?.value.trim() ?? '';
    this.busy = true;
    try {
      if (act === 'account' || act === 'account-back') {
        this.view = act === 'account' ? 'account' : 'main';
      } else if (act === 'email' || act === 'password' || act === 'link') {
        const done = await accountAction(act, o, this.el, id);
        if (done) this.toast(done);
      } else if (act === 'signout') {
        await this.beforeSignOut();
        await o.signOut();
        return this.onSignOut();
      } else if (act === 'delete-account') {
        if (val('delete-confirm') !== '削除') return this.toast('確認欄に「削除」と入力してください', { error: true });
        await o.deleteAccount();
        return this.onSignOut();
      } else if (act === 'rename') {
        await o.rename(val('rename') || o.profile.friend_code);
        this.toast('表示名を変更しました');
      } else if (act === 'save') return await this.onSave();
      else if (act === 'load') return await this.onLoad();
      this.render();
    } catch (err) {
      if (!(err instanceof Cancelled)) this.toast(err.message, { error: true });
    } finally {
      this.busy = false;
    }
  }
}
