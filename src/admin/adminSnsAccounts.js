import { esc, toast } from './adminUi.js';

/**
 * SNS予約の投稿先アカウント（supabase/sns.sql の sns_accounts。言語ごとに1つ）。SnsTab（adminSns.js）から使う。
 * ユーザーが Instagram でアカウントを作り、共通の鍵に足したあと、ここにユーザー名を入れると投稿できるようになる（手順は docs/sns/overseas.md）。
 */
export class SnsAccounts {
  constructor(sb, rerender) {
    Object.assign(this, { sb, rerender });
    this.rows = [];
    this.error = '';
  }

  async load() {
    const res = await this.sb.from('sns_accounts').select('*').order('sort');
    this.error = res.error ? `アカウントを読み込めませんでした（supabase/sns.sql を実行してください）：${res.error.message}` : '';
    this.rows = res.data ?? [];
  }

  label(key) {
    return this.rows.find((a) => a.key === key)?.label ?? key ?? '日本語';
  }

  /** 投稿先の名前。ユーザー名が入っていれば @ 付き */
  name(key) {
    const u = this.rows.find((a) => a.key === key)?.username;
    return u ? `${this.label(key)} @${u}` : this.label(key);
  }

  /** 言語の選択（いくつでも選べる。sel は選んだ key の Set、空はすべて）。数字は承認待ちの件数 */
  pickerHtml(sel, posts = []) {
    this.sel = sel;
    if (!this.rows.length) return '';
    const wait = (key) => posts.filter((r) => r.status === 'draft' && (!key || r.account === key)).length;
    const chip = (key, text, on, title) => `<button data-pick="${esc(key)}" class="${on ? 'active' : ''}" aria-pressed="${on}" title="${esc(title)}">${esc(text)} ${wait(key)}</button>`;
    return `<div class="ad-bar ad-seg ad-langs" id="ad-saccs" role="group" aria-label="言語（複数選べます）">${chip('', 'すべての言語', !sel.size, 'すべてのアカウント')}${this.rows
      .map((a) => chip(a.key, `${a.label}${a.username ? '' : '（未設定）'}`, sel.has(a.key), this.name(a.key))).join('')}</div>
      <p class="ad-note">言語はいくつでも選べます。数字は承認待ちの件数です。</p>`;
  }

  /** 日本語以外のユーザー名の入力と、つながっているか（keys は Edge Function の status） */
  html(keys) {
    if (this.error) return `<p class="ad-warn">${esc(this.error)}</p>`;
    const state = (a) => {
      const s = keys?.accounts?.[a.key];
      if (!a.username) return '未設定';
      if (!s) return '「確かめる」で接続を確認';
      return s.connected ? `接続済み・24時間で ${s.posted24h}/${s.cap}件` : `未接続${s.error ? `：${esc(s.error)}` : ''}`;
    };
    return `<h4>海外のアカウント</h4><p class="ad-note">Instagram で作ったアカウントのユーザー名を入れます（@ なし）。空のあいだは承認できません。</p>
      ${this.rows.filter((a) => a.key !== 'ja').map((a) => `<div class="ad-bar" data-acc="${esc(a.key)}"><label class="ad-field"><span>${esc(a.label)}（${state(a)}）</span>
        <input value="${esc(a.username ?? '')}" maxlength="31" autocapitalize="off" autocomplete="off" spellcheck="false"></label><button data-accsave>保存</button></div>`).join('')}`;
  }

  bind(root, onPick) {
    root.querySelector('#ad-saccs')?.addEventListener('click', (e) => {
      const key = e.target.closest('[data-pick]')?.dataset.pick;
      if (key === undefined) return;
      const next = new Set(key ? this.sel : []);
      if (key && !next.delete(key)) next.add(key);
      onPick(next.size === this.rows.length ? new Set() : next);
    });
    root.querySelectorAll('[data-accsave]').forEach((b) => b.addEventListener('click', () => {
      const box = b.closest('[data-acc]');
      this._save(box.dataset.acc, box.querySelector('input').value);
    }));
  }

  async _save(key, value) {
    const username = value.trim().replace(/^@/, '').toLowerCase() || null;
    if (username && !/^[a-z0-9._]{1,30}$/.test(username)) return toast('ユーザー名は英数字と「.」「_」で30文字までです。', 'error');
    const res = await this.sb.from('sns_accounts').update({ username, updated_at: new Date().toISOString() }).eq('key', key).select().single();
    if (res.error) return toast(res.error.code === '23505' ? 'そのユーザー名は、ほかの言語に入っています。' : res.error.message, 'error');
    this.rows = this.rows.map((a) => (a.key === key ? res.data : a));
    toast(`${this.label(key)}のアカウントを保存しました。「確かめる」で接続を確認してください。`);
    this.rerender();
  }
}
