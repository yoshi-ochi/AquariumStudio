import { esc, toast } from './adminUi.js';
import { SnsAccounts } from './adminSnsAccounts.js';
import { picked, bulkTargets, bulkKey, byAccount } from './adminSnsBulk.js';

/**
 * SNS予約タブ：Claude が npm run sns:add で入れた下書きを、動画・画像・文面を見て承認する（supabase/sns.sql の sns_posts）。
 * 1件ずつのほか、選んだ言語（1つ・複数・すべて）の承認待ちをまとめて承認できる（_bulk。対象は adminSnsBulk.js）。
 * 承認した予約だけが、決まった時刻に Edge Function sns-publish から投稿される。承認は DB のトリガーで管理者本人の操作に限っている。
 * 承認したあとに文面や時刻を変えると、承認は外れる（もう一度承認が要る）。
 */
const BUCKET = 'sns-media';
const STATES = {
  draft: ['承認待ち', 'ready'],
  approved: ['承認済み', 'work'],
  processing: ['投稿中', 'work'],
  posted: ['投稿済み', 'done'],
  failed: ['失敗', 'req'],
  canceled: ['取り消し', 'hold'],
};
const KIND = { reel: 'リール', image: '画像', carousel: '複数枚', story: 'ストーリーズ', text: '文章', video: '動画' };
const PLAT = { instagram: 'Instagram', threads: 'Threads' };
const FILTERS = [['open', '予定'], ['posted', '投稿済み'], ['all', 'すべて']];
const inFilter = (r, f) => f === 'all' || (f === 'posted' ? r.status === 'posted' || r.status === 'canceled' : r.status !== 'posted' && r.status !== 'canceled');
const when = (s) => new Date(s).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit' });
/** datetime-local の値（この端末の時刻） */
const localInput = (s) => {
  const d = new Date(s);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const LIMIT = { instagram: 2200, threads: 500 };

export class SnsTab {
  constructor(sb, rerender) {
    Object.assign(this, { sb, rerender });
    this.rows = null;
    this.sel = null;
    this.filter = 'open';
    this.accs = new Set(); // 表示する言語（sns_accounts の key。空はすべて）
    this.accounts = new SnsAccounts(sb, () => this.rerender());
    this.urls = new Map(); // path → 期限つき URL（選んだ予約の分だけ作る）
    this.keys = null; // 鍵の状態（Edge Function の status）
    this.busy = false;
    this.error = '';
  }

  async _load() {
    if (this._loading) return;
    this._loading = true;
    const [res] = await Promise.all([this.sb.from('sns_posts').select('*').order('scheduled_at', { ascending: true }), this.accounts.load()]);
    this._loading = false;
    if (res.error) {
      this.error = `読み込めませんでした（supabase/sns.sql を実行してください）：${res.error.message}`;
      return this.rerender();
    }
    this.rows = res.data;
    this.rerender();
  }

  html() {
    if (!this.rows) {
      this._load();
      return `<section class="ad-card"><p class="ad-note">${esc(this.error || '読み込み中…')}</p></section>`;
    }
    const mine = this.rows.filter((r) => picked(this.accs, r.account));
    const shown = mine.filter((r) => inFilter(r, this.filter));
    const count = (f) => mine.filter((r) => inFilter(r, f)).length;
    const x = this.rows.find((r) => r.id === this.sel);
    return `<div class="ad-split"><section class="ad-card">
      <h3>SNS予約 <small>承認したものだけが、予定の時刻に投稿されます</small></h3>
      <div class="ad-bar ad-seg" id="ad-sfilters">${FILTERS.map(([f, t]) => `<button data-filter="${f}" class="${this.filter === f ? 'active' : ''}">${t} ${count(f)}</button>`).join('')}
        <button id="ad-sreload">再読み込み</button></div>
      ${this.accounts.pickerHtml(this.accs, this.rows)}${this._bulkHtml()}
      <div class="ad-scroll"><table class="ad-table"><thead><tr><th>予定</th><th>SNS</th><th>状態</th><th>文面</th></tr></thead><tbody id="ad-slist">
      ${shown.map((r) => `<tr data-id="${r.id}" class="${r.id === this.sel ? 'sel' : ''}"><td>${esc(when(r.scheduled_at))}</td>
        <td>${PLAT[r.platform]}<small>${esc(this.accounts.label(r.account))}・${KIND[r.kind] ?? r.kind}</small></td>
        <td><i class="ad-mst ${STATES[r.status][1]}">${STATES[r.status][0]}</i></td>
        <td class="ad-at">${esc(r.caption.slice(0, 60))}${r.caption.length > 60 ? '…' : ''}</td></tr>`).join('') || '<tr><td colspan="4" class="ad-note">予約はありません</td></tr>'}
      </tbody></table></div>
      ${this._keysHtml()}${this.accounts.html(this.keys)}</section>
      <section class="ad-card ad-edit">${x ? this._detailHtml(x) : '<p class="ad-note">左の一覧から予約を選んでください。</p>'}</section></div>`;
  }

  _keysHtml() {
    const k = this.keys;
    const line = (p) => {
      const s = k?.[p];
      if (!s) return '';
      if (!s.connected) return `<li>${PLAT[p]}：未接続${s.error ? `（${esc(s.error)}）` : ''}</li>`;
      const q = s.quota?.error ? `Meta の上限は確認できず（${esc(s.quota.error)}）` : `Meta 側 ${s.quota.used}/${s.quota.total}件`;
      return `<li>${PLAT[p]}：@${esc(s.username)}・鍵の期限 ${s.expires_at ? esc(when(s.expires_at)) : '不明'}・24時間で ${s.posted24h}/${s.cap}件（${q}）</li>`;
    };
    return `<h4>鍵の状態</h4>${k ? `<ul class="ad-issues">${line('instagram')}${line('threads')}</ul>` : '<p class="ad-note">「確かめる」で Instagram・Threads との接続と、24時間の投稿数を確認します（投稿はしません）。</p>'}
      <button id="ad-skeys" ${this.busy ? 'disabled' : ''}>確かめる</button>`;
  }

  /** 素材の保存リンク。期限つき URL に download を足すと、開かずに指定の名前で保存される */
  _dlHtml(path, label, name) {
    const u = this.urls.get(path);
    return u ? `<a class="ad-dl" href="${esc(u)}&download=${encodeURIComponent(name)}" rel="noopener">${label}</a>` : '';
  }

  _detailHtml(x) {
    const edit = x.status === 'draft' || x.status === 'approved' || x.status === 'failed';
    const media = x.media.map((m) => {
      const u = this.urls.get(m.path);
      if (!u) return `<p class="ad-note">${esc(m.path.split('/').pop())}（読み込み中…）</p>`;
      const poster = x.cover_path && this.urls.get(x.cover_path);
      return m.type === 'video' ? `<video src="${esc(u)}" controls preload="none" playsinline ${poster ? `poster="${esc(poster)}"` : ''}></video>` : `<img src="${esc(u)}" alt="">`;
    }).join('');
    const file = (path) => path.split('/').pop();
    const stem = x.media[0] ? file(x.media[0].path).replace(/\.[^.]+$/, '') : '';
    const downloads = x.media.map((m) => this._dlHtml(m.path, `${m.type === 'video' ? '動画' : '画像'}をダウンロード`, file(m.path))).join('')
      + (x.cover_path ? this._dlHtml(x.cover_path, '表紙をダウンロード', `${stem}-cover.jpg`) : '');
    const len = [...x.caption].length;
    const past = new Date(x.scheduled_at) <= new Date();
    return `<h3>${PLAT[x.platform]}（${esc(this.accounts.name(x.account))}）・${KIND[x.kind] ?? x.kind} <i class="ad-mst ${STATES[x.status][1]}">${STATES[x.status][0]}</i></h3>
      ${x.note ? `<p class="ad-note">${esc(x.note)}</p>` : ''}
      <div class="ad-sns-media">${media || '<p class="ad-note">素材なし（文章だけ）</p>'}</div>
      ${downloads ? `<div class="ad-acts">${downloads}</div>` : ''}
      ${x.cover_path ? '<p class="ad-note">表紙あり（動画の再生前に表示）</p>' : ''}
      <label class="ad-field wide"><span>予定の時刻</span><input id="ad-swhen" type="datetime-local" value="${localInput(x.scheduled_at)}" ${edit ? '' : 'disabled'}></label>
      <label class="ad-field wide"><span>文面（${len}/${LIMIT[x.platform]}文字）</span><textarea id="ad-stext" rows="10" ${edit ? '' : 'disabled'}>${esc(x.caption)}</textarea></label>
      ${Object.keys(x.options ?? {}).length ? `<p class="ad-note">設定：${esc(JSON.stringify(x.options))}</p>` : ''}
      ${x.error ? `<p class="ad-warn">${esc(x.error)}</p>` : ''}
      ${x.permalink ? `<p><a href="${esc(x.permalink)}" target="_blank" rel="noopener">投稿を開く</a></p>` : ''}
      ${x.approved_at ? `<p class="ad-note">承認：${esc(when(x.approved_at))}</p>` : ''}
      ${past && (x.status === 'draft' || x.status === 'failed') ? '<p class="ad-warn">予定の時刻を過ぎています。承認するとすぐに投稿されます。</p>' : ''}
      <div class="ad-acts ad-ops">
        ${x.status === 'draft' || x.status === 'failed' ? '<button class="primary" data-act="approve">この内容で承認</button>' : ''}
        ${x.status === 'approved' ? '<button data-act="unapprove">承認を取り消す</button>' : ''}
        ${edit ? '<button data-act="save">文面と時刻を保存</button>' : ''}
        ${x.status !== 'processing' && x.status !== 'posted' ? '<button class="danger" data-act="delete">削除</button>' : ''}
      </div>
      ${x.status === 'approved' ? '<p class="ad-note">文面や時刻を保存すると承認は外れます。</p>' : ''}`;
  }

  bind(root) {
    root.querySelector('#ad-sfilters')?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-filter]');
      if (b) (this.filter = b.dataset.filter), this.rerender();
    });
    root.querySelector('#ad-sreload')?.addEventListener('click', () => ((this.rows = null), this.rerender()));
    this.accounts.bind(root, (accs) => (Object.assign(this, { accs, sel: null, armed: null }), this.rerender()));
    root.querySelector('#ad-sbulk')?.addEventListener('click', () => !this.busy && this._bulk(root));
    root.querySelector('#ad-skeys')?.addEventListener('click', () => this._checkKeys());
    root.querySelector('#ad-slist')?.addEventListener('click', (e) => {
      const tr = e.target.closest('[data-id]');
      if (!tr) return;
      this.sel = tr.dataset.id;
      this._signUrls();
      this.rerender();
      if (innerWidth <= 900) root.querySelector('.ad-edit')?.scrollIntoView({ behavior: 'smooth' });
    });
    root.querySelector('.ad-edit .ad-ops')?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (b && !this.busy) this._act(b.dataset.act, root);
    });
  }

  async _signUrls() {
    const x = this.rows.find((r) => r.id === this.sel);
    const paths = [...(x?.media ?? []).map((m) => m.path), ...(x?.cover_path ? [x.cover_path] : [])].filter((p) => !this.urls.has(p));
    if (!paths.length) return;
    const res = await this.sb.storage.from(BUCKET).createSignedUrls(paths, 3600);
    if (res.error) return toast(`素材を読み込めませんでした：${res.error.message}`, 'error');
    for (const s of res.data) if (s.signedUrl) this.urls.set(s.path, s.signedUrl);
    this.rerender();
  }

  async _checkKeys() {
    this.busy = true;
    this.rerender();
    const res = await this.sb.functions.invoke('sns-publish', { body: { mode: 'status' } });
    this.busy = false;
    if (res.error) toast(`確かめられませんでした（Edge Function sns-publish を配置してください）：${res.error.message}`, 'error');
    else this.keys = res.data.status;
    this.rerender();
  }

  async _update(id, patch, done) {
    this.busy = true;
    const res = await this.sb.from('sns_posts').update(patch).eq('id', id).select().single();
    this.busy = false;
    if (res.error) return toast(res.error.message, 'error');
    this.rows = this.rows.map((r) => (r.id === id ? res.data : r));
    toast(done);
    this.rerender();
  }

  /** 確かめの2回押し（ブラウザによっては confirm が出ないため）。1回目はボタンの文字を変え、8秒以内の2回目で実行 */
  _sure(root, act, text, id = this.sel) {
    if (this.armed?.act === act && this.armed.id === id && Date.now() - this.armed.at < 8000) {
      this.armed = null;
      return true;
    }
    this.armed = { act, id, at: Date.now() };
    const b = root.querySelector(`[data-act="${act}"]`);
    if (b) b.textContent = text;
    setTimeout(() => this.armed?.act === act && ((this.armed = null), this.rerender()), 8000);
    return false;
  }

  _bulkTargets() {
    return bulkTargets(this.filter === 'posted' ? [] : this.rows, this.accs, this.accounts.rows);
  }

  _bulkText(ok) {
    return `${ok.length}件（${byAccount(ok, this.accounts.rows)}）を、それぞれの時刻に投稿します。もう一度押して承認`;
  }

  _bulkHtml() {
    const { ok, late, noName } = this._bulkTargets();
    const left = [late && `時刻を過ぎた ${late}件は、1件ずつ承認してください`, noName && `ユーザー名が未設定の ${noName}件は承認できません`].filter(Boolean).join('。');
    if (!ok.length && !left) return '';
    // 2回目を待っているあいだは、ほかの操作で描き直しても確かめの文を出しておく
    const armed = this.armed?.act === 'bulk' && this.armed.id === bulkKey(ok);
    const scope = this.accs.size ? '選んだ言語' : 'すべての言語';
    return `<div class="ad-acts">${ok.length ? `<button id="ad-sbulk" class="primary" data-act="bulk" ${this.busy ? 'disabled' : ''}>${armed ? esc(this._bulkText(ok)) : `${scope}の承認待ち ${ok.length}件をまとめて承認`}</button>` : ''}</div>
      ${ok.length ? `<p class="ad-note">${esc(byAccount(ok, this.accounts.rows))}</p>` : ''}${left ? `<p class="ad-note">${left}。</p>` : ''}`;
  }

  async _bulk(root) {
    const { ok } = this._bulkTargets();
    if (!ok.length) return;
    // 1回目に見せた予約と中身（更新時刻）まで同じときだけ承認する
    if (!this._sure(root, 'bulk', this._bulkText(ok), bulkKey(ok))) return;
    this.busy = true;
    this.rerender();
    const errors = [];
    const one = async (r) => {
      const res = await this.sb.from('sns_posts').update({ status: 'approved' }).eq('id', r.id).eq('updated_at', r.updated_at).select().maybeSingle();
      if (res.error) errors.push(res.error.message);
      else if (!res.data) errors.push('内容が変わった予約があります。再読み込みしてください');
      else this.rows = this.rows.map((x) => (x.id === r.id ? res.data : x));
    };
    for (let i = 0; i < ok.length; i += 5) await Promise.all(ok.slice(i, i + 5).map(one));
    this.busy = false;
    toast(errors.length ? `${ok.length - errors.length}件を承認、${errors.length}件は承認できませんでした：${errors[0]}` : `${ok.length}件を承認しました。`, errors.length ? 'error' : undefined);
    this.rerender();
  }

  async _act(act, root) {
    const x = this.rows.find((r) => r.id === this.sel);
    if (!x) return;
    if (act === 'approve') {
      const minute = (t) => Math.floor(new Date(t).getTime() / 60000);
      if (root.querySelector('#ad-stext').value !== x.caption || minute(root.querySelector('#ad-swhen').value) !== minute(x.scheduled_at)) {
        return toast('文面か時刻が変わっています。先に「保存」してから承認してください。', 'error');
      }
      if (!this._sure(root, 'approve', `${when(x.scheduled_at)} に ${PLAT[x.platform]}（${this.accounts.name(x.account)}）へ投稿します。もう一度押して承認`)) return;
      return this._update(x.id, { status: 'approved' }, '承認しました。予定の時刻に投稿されます。');
    }
    if (act === 'unapprove') return this._update(x.id, { status: 'draft' }, '承認を取り消しました。');
    if (act === 'save') {
      const caption = root.querySelector('#ad-stext').value;
      const at = new Date(root.querySelector('#ad-swhen').value);
      if (Number.isNaN(at.getTime())) return toast('時刻が正しくありません。', 'error');
      if ([...caption].length > LIMIT[x.platform]) return toast(`文面が${LIMIT[x.platform]}文字を超えています。`, 'error');
      return this._update(x.id, { caption, scheduled_at: at.toISOString() }, x.status === 'approved' ? '保存しました。承認は外れました。' : '保存しました。');
    }
    if (act === 'delete') {
      if (!this._sure(root, 'delete', 'もう一度押して削除（元に戻せません）')) return;
      this.busy = true;
      const paths = [...x.media.map((m) => m.path), ...(x.cover_path ? [x.cover_path] : [])];
      if (paths.length) await this.sb.storage.from(BUCKET).remove(paths);
      const res = await this.sb.from('sns_posts').delete().eq('id', x.id);
      this.busy = false;
      if (res.error) return toast(res.error.message, 'error');
      this.rows = this.rows.filter((r) => r.id !== x.id);
      this.sel = null;
      toast('削除しました。');
      this.rerender();
    }
  }
}
