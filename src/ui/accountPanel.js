/**
 * ユーザー設定のシート（メニュー → ユーザー設定）：プレイヤー名・アカウント設定・データの保存と読み込み・ログアウト。
 * フレンドは同盟の画面で扱う（allianceFriends.js）。
 * 操作は online（src/online/online.js）と、main から渡すコールバックに委ねる。
 */
import { ib } from './iconBtn.js';
import { accountHtml, accountAction } from './accountView.js';
import { Cancelled } from '../online/socialAuth.js';
import { privacyUrl } from '../online/appLinks.js';
import { blocksHtml } from '../shot/shotBlocks.js';
import { Capacitor } from '@capacitor/core';
import { t } from '../i18n/i18n.js';

/** どの画面からもプライバシーポリシーを開けるようにする（審査ガイドライン 5.1.1） */
const policy = () => `<p class="fp-policy"><a href="${privacyUrl()}" target="_blank" rel="noopener">${t('プライバシーポリシー')}</a></p>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export class AccountPanel {
  constructor({ el, online, toast, onSave, onLoad, onSignOut, beforeSignOut, onRedeem, blocks = null }) {
    Object.assign(this, { el, online, toast, onSave, onLoad, onSignOut, beforeSignOut, onRedeem, blocks }); // blocks：ShotApi（ベストショットを使えるとき）
    this.view = 'main';
    this.busy = false;
    el.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-act]');
      if (btn) this._act(btn.dataset.act, btn.dataset.id);
    });
  }

  /** view：'account' なら、登録・名前の画面から開く */
  open(view = 'main') {
    this.view = this.online.recovery ? 'account' : view;
    this.el.hidden = false;
    this.render();
  }

  close() {
    this.el.hidden = true;
  }

  async render() {
    const o = this.online;
    if (!o.enabled) {
      this.el.innerHTML = `${this._head()}<p class="muted">${t('ログインやデータの保存は、オンラインの接続が設定されていないため使えません。')}</p>${policy()}`;
      return;
    }
    if (this.view === 'account') {
      if (!o.providerList) await o.providers();
      if (o.isGuest) await o.refreshUser().catch((err) => console.warn(err.message)); // 確認メールのリンクを開いたあとの登録を反映
      this.el.innerHTML = `${this._head()}${accountHtml(o)}${policy()}`;
      return;
    }
    if (this.view === 'blocks') {
      let rows = null;
      try {
        rows = await this.blocks.blocked();
      } finally {
        if (!rows) this.view = 'main'; // 読めなければ元の画面のまま
      }
      if (this.view === 'blocks') this.el.innerHTML = `${this._head()}${blocksHtml(rows)}`;
      return;
    }
    const p = o.profile;
    // ゲスト：消えるとき戻せないことと、登録の入口を先に見せる
    const guest = o.isGuest
      ? `<p class="fp-guest"><b>${t('ゲストで遊んでいます')}</b><br>${t('アプリを消したり端末を替えたりすると、この水族館（買ったダイヤを含む）には戻れません。「登録・名前・削除」でメールアドレスか Apple・Google を登録すると、ほかの端末でも続けられます。')}</p>`
      : '';
    const out = o.isGuest
      ? `<p class="muted">${t('ログイン画面に戻ると、ゲストの水族館は削除されます。')}</p><div class="fp-row end"><button data-act="guest-out">${t('ログイン画面に戻る')}</button></div>`
      : `<div class="fp-row end"><button data-act="signout">${t('ログアウト')}</button></div>`;
    this.el.innerHTML = `${this._head()}
      <h4>${t('プレイヤー')}</h4>
      <div class="fp-me"><b class="fp-name">${esc(p.name)}</b><button data-act="account">${o.isGuest ? t('登録・名前・削除') : t('名前・ログイン方法・削除')}</button></div>${guest}
      <h4>${t('データ（クラウド）')}</h4>
      <p class="muted">${t('水族館は自動で保存されます。別の端末の内容に合わせるときは「読み込む」。')}</p>
      <div class="fp-row"><button data-act="save" class="primary">${ib('cloudUp', t('今すぐ保存'), t('保存'))}</button><button data-act="load">${ib('cloudDown', t('読み込む'), t('読み込む'))}</button></div>
      <p class="muted">${t('フレンドの申請と一覧は、同盟の画面（メンバーの行をタップ）にあります。')}</p>
      ${this.blocks?.ready ? `<h4>${t('ベストショット')}</h4><div class="fp-row"><button data-act="blocks">${ib('userOff', t('ブロックした人'))}</button></div>` : ''}${this._codeHtml()}${out}${policy()}`;
  }

  /** 配布コード：入力は Web 版だけ（App Store ガイドライン 3.1.1）。受け取った生き物はセーブでアプリにも同期される */
  _codeHtml() {
    if (Capacitor.isNativePlatform()) return '';
    return `<h4>${t('プレゼントコード')}</h4>
      <p class="muted">${t('SNS などで配ったコードで、限定の生き物（色違い）を受け取れます。同じアカウントでログインすると、アプリ版にも入っています。')}</p>
      <div class="fp-row"><input id="fp-code" maxlength="32" autocomplete="off" autocapitalize="characters" placeholder="${t('コード')}"><button data-act="redeem">${t('受け取る')}</button></div>`;
  }

  _head() {
    return `<div class="fp-head"><h3>${t('ユーザー設定')}</h3><button data-act="close" class="icon" aria-label="${t('閉じる')}">${ib('close', t('閉じる'))}</button></div>`;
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
      } else if (act === 'blocks') {
        this.view = 'blocks';
      } else if (act === 'unblock') {
        await this.blocks.block(id, false);
        this.toast(t('ブロックを解除しました'));
      } else if (act === 'email' || act === 'password' || act === 'link') {
        const done = await accountAction(act, o, this.el, id);
        if (done) this.toast(done);
      } else if (act === 'signout') {
        await this.beforeSignOut();
        await o.signOut();
        return this.onSignOut();
      } else if (act === 'guest-out') {
        // ゲストは二度とログインできないので、残さずに消す（購入したダイヤも消える）
        if (!confirm(t('ゲストの水族館は削除され、元に戻せません（買ったダイヤも消えます）。ログイン画面に戻りますか？'))) return;
        await o.deleteAccount();
        return this.onSignOut();
      } else if (act === 'delete-account') {
        if (val('delete-confirm').trim().toLowerCase() !== t('削除').toLowerCase()) return this.toast(t('確認欄に「削除」と入力してください'), { error: true });
        await o.deleteAccount();
        return this.onSignOut();
      } else if (act === 'rename') {
        await o.rename(val('rename') || o.profile.friend_code);
        this.toast(t('表示名を変更しました'));
      } else if (act === 'redeem') {
        const code = val('code');
        if (!code) return this.toast(t('コードを入力してください'), { error: true });
        const got = await this.onRedeem(code);
        this.toast(got === 'dia_free' ? t('ダイヤを受け取りました') : t('受け取りました。生物の在庫から水槽に入れられます'));
      } else if (act === 'save') return await this.onSave();
      else if (act === 'load') return await this.onLoad();
      await this.render();
    } catch (err) {
      if (!(err instanceof Cancelled)) this.toast(err.message, { error: true });
    } finally {
      this.busy = false;
    }
  }
}
