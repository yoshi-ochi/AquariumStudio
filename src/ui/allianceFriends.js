import { askConfirm } from './dialog.js';

/**
 * 同盟の画面のフレンド：メンバーの行（ユーザーバー）をタップして申請する。届いた申請・フレンド・申請中の一覧もここ。
 * 申請はプレイヤーの id で行う（online.requestUser）。ほかの画面にフレンドの入口は置かない。
 */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const CHIP = {
  none: ['al-chip add', '＋ フレンド申請'],
  outgoing: ['al-chip wait', '申請中'],
  incoming: ['al-chip in', 'フレンド申請が届いています'],
  friend: ['al-chip ok', 'フレンド'],
};

export class AllianceFriends {
  constructor({ online, toast, onVisit }) {
    Object.assign(this, { online, toast, onVisit });
    this.list = null; // { friends, incoming, outgoing }（読めなければ null）
  }

  async load() {
    try {
      this.list = this.online.user ? await this.online.friends() : null;
    } catch {
      this.list = null;
    }
  }

  status(id) {
    const l = this.list;
    if (!l) return null;
    if (l.friends.some((f) => f.id === id)) return 'friend';
    if (l.incoming.some((f) => f.id === id)) return 'incoming';
    if (l.outgoing.some((f) => f.id === id)) return 'outgoing';
    return 'none';
  }

  /** メンバーの行の名前と、フレンドの状態の印（タップでその状態に応じた操作） */
  memberBar(m, inner) {
    const st = this.status(m.id);
    if (!st) return `<div class="gs-info">${inner}</div>`;
    const [cls, label] = CHIP[st];
    return `<button class="gs-info al-member" data-act="ally-friend" data-id="${m.id}" data-name="${esc(m.name)}"${st === 'incoming' ? ' data-badge' : ''}>${inner}<i class="${cls}">${label}</i></button>`;
  }

  /** 届いているフレンド申請の数（「フレンド」タブの数字） */
  get incoming() {
    return this.list?.incoming.length ?? 0;
  }

  /** 「フレンド」タブの中身：届いた申請・フレンド・申請中 */
  section() {
    const l = this.list;
    if (!l) return '<p class="gs-empty">フレンドはログインすると使えます。</p>';
    const row = (f, buttons, badge = false) => `<div class="gs-row"${badge ? ' data-badge' : ''}><div class="gs-info"><b>${esc(f.name)}</b></div><div class="al-fr-btns">${buttons}</div></div>`;
    const btn = (act, f, label, primary = false) => `<button data-act="${act}" data-id="${f.id}" data-name="${esc(f.name)}"${primary ? ' class="primary"' : ''}>${label}</button>`;
    const rows = [
      ...l.incoming.map((f) => row(f, `${btn('ally-fr-accept', f, '承認', true)}${btn('ally-fr-remove', f, '拒否')}`, true)),
      ...l.friends.map((f) => row(f, `${btn('ally-fr-visit', f, '訪問', true)}${btn('ally-fr-remove', f, '解除')}`)),
      ...l.outgoing.map((f) => row(f, `<small class="al-chip wait">申請中</small>${btn('ally-fr-remove', f, '取消')}`)),
    ];
    const head = `<h4 class="gs-sub">フレンド ${l.friends.length}人${l.incoming.length ? ` ・ 届いた申請 ${l.incoming.length}件` : ''}</h4>`;
    const hint = '<p class="gs-empty">「同盟」タブのメンバーの行をタップすると、フレンドを申請できます。</p>';
    return `${head}${rows.join('')}${hint}`;
  }

  /** 'ally-friend'（メンバーの行）と 'ally-fr-*'（一覧のボタン）。扱ったら true */
  async act(act, id, btn) {
    const o = this.online;
    const name = btn?.dataset.name ?? '';
    if (act === 'ally-friend') {
      const st = this.status(id);
      if (st === 'friend') return true;
      if (st === 'incoming') {
        if (!(await askConfirm({ title: 'フレンド申請', text: `${name} さんから申請が届いています。承認しますか？`, ok: '承認する' }))) return true;
        await o.accept(id);
        this.toast(`${name} さんとフレンドになりました`);
      } else if (st === 'outgoing') {
        if (!(await askConfirm({ title: 'フレンド申請', text: `${name} さんへの申請を取り消しますか？`, ok: '取り消す' }))) return true;
        await o.remove(id);
      } else {
        if (!(await askConfirm({ title: 'フレンド申請', text: `${name} さんにフレンドを申請しますか？`, ok: '申請する' }))) return true;
        this.toast(await o.requestUser(id, name));
      }
    } else if (act === 'ally-fr-accept') {
      await o.accept(id);
      this.toast(`${name} さんとフレンドになりました`);
    } else if (act === 'ally-fr-remove') {
      await o.remove(id);
    } else if (act === 'ally-fr-visit') {
      await this.onVisit(id, name);
      return true;
    } else return false;
    await this.load();
    return true;
  }
}
