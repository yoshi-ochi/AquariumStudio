import { esc, select, toast } from './adminUi.js';
import { CommentCard } from './commentCardPanel.js';
import { FILTERS, KINDS, STATES, inFilter, kindOf } from './commentData.js';

/**
 * コメントの依頼タブ：Instagram の投稿に付いたコメントを取り込み、依頼の処理状況とメモを付ける（supabase/sns_comments.sql）。
 * 取り込みは3時間ごとと「今すぐ取り込む」（Edge Function sns-publish の mode: comments）。読むだけで、返信などはしない。
 * 種類は言葉から推定して出し、状況か種類を変えたときに保存する。
 */
const LIMIT = 1000; // Supabase が1回に返す上限
const when = (s) => new Date(s).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo', year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const badge = (s) => `<i class="ad-mst ${STATES[s][1]}">${STATES[s][0]}</i>`;
const who = (r) => (r.username ? `@${esc(r.username)}` : '（不明）');
const text = (r) => (r.gone_at ? '（Instagram で削除されたコメント）' : r.body || '（文字なし）');
const safeUrl = (u) => (/^https:\/\/(www\.)?instagram\.com\//.test(u ?? '') ? esc(u) : '');

export class CommentsTab {
  constructor(sb, rerender) {
    Object.assign(this, { sb, rerender });
    this.rows = null;
    this.sync = null; // 最後の取り込みの結果
    this.sel = null;
    this.filter = 'open';
    this.draft = null; // 書きかけのメモ（選んだコメントの分）
    this.card = new CommentCard(); // Instagram と同じ見た目のカード（リール用）
    this.busy = false;
    this.error = '';
  }

  async _load() {
    if (this._loading) return;
    this._loading = true;
    const [list, sync] = await Promise.all([
      this.sb.from('sns_comments').select('*').order('commented_at', { ascending: false }).limit(LIMIT),
      this.sb.from('sns_comment_sync').select('*').maybeSingle(),
    ]);
    this._loading = false;
    if (list.error) this.error = `読み込めませんでした（supabase/sns_comments.sql を実行してください）：${list.error.message}`;
    else Object.assign(this, { rows: list.data, sync: sync.data ?? null, error: '' });
    this.rerender();
  }

  html() {
    if (!this.rows) {
      if (!this.error) this._load();
      return `<section class="ad-card"><h3>コメントの依頼</h3><p class="ad-note">${esc(this.error || '読み込み中…')}</p>${this.error ? '<button id="ad-cmreload">再読み込み</button>' : ''}</section>`;
    }
    const others = this.rows.filter((r) => !r.is_own);
    const replied = new Set(this.rows.filter((r) => r.is_own && r.parent_id).map((r) => r.parent_id));
    const shown = others.filter((r) => inFilter(r, this.filter));
    const x = others.find((r) => r.id === this.sel);
    const link = (r) => (safeUrl(r.permalink) ? `<a href="${safeUrl(r.permalink)}" target="_blank" rel="noopener">開く</a>` : '—');
    const s = this.sync;
    return `<div class="ad-split"><section class="ad-card">
      <h3>コメントの依頼 <small>Instagram の投稿に付いたコメント（読むだけ。返信はしません）</small></h3>
      <div class="ad-bar ad-seg ad-cm-seg" id="ad-cmfilters">${FILTERS.map(([f, t]) => `<button data-filter="${f}" class="${this.filter === f ? 'active' : ''}">${t} ${others.filter((r) => inFilter(r, f)).length}</button>`).join('')}</div>
      <div class="ad-scroll"><table class="ad-table ad-cm-table"><thead><tr><th>状況</th><th>コメント</th><th>種類</th><th>投稿者・日時</th><th>投稿</th></tr></thead><tbody id="ad-cmlist">
      ${shown.map((r) => `<tr data-id="${esc(r.id)}" class="${r.id === this.sel ? 'sel' : ''}"><td>${kindOf(r) === 'none' ? '—' : badge(r.status)}</td>
        <td class="ad-cm-cell">${esc([...text(r)].slice(0, 80).join(''))}${[...text(r)].length > 80 ? '…' : ''}${replied.has(r.id) ? '<small>返信済み</small>' : ''}</td>
        <td>${KINDS[kindOf(r)]}${r.kind ? '' : '<small>推定</small>'}</td><td>${who(r)}<small>${esc(when(r.commented_at))}</small></td><td>${link(r)}</td></tr>`).join('') || '<tr><td colspan="5" class="ad-note">コメントはありません</td></tr>'}
      </tbody></table></div>
      ${this.rows.length >= LIMIT ? `<p class="ad-warn">新しい ${LIMIT}件だけを出しています。</p>` : ''}
      <p class="${s && !s.ok ? 'ad-warn' : 'ad-note'}">最後の取り込み：${s ? `${esc(when(s.ran_at))}　${esc(s.message)}` : 'まだありません'}</p>
      <div class="ad-acts"><button id="ad-cmsync" class="primary" ${this.busy ? 'disabled' : ''}>${this.busy ? '取り込み中…' : '今すぐ取り込む'}</button><button id="ad-cmreload">再読み込み</button></div></section>
      <section class="ad-card ad-edit">${x ? this._detailHtml(x, link(x)) : '<p class="ad-note">左の一覧からコメントを選んでください。</p>'}</section></div>`;
  }

  _repliesOf(x) {
    return this.rows.filter((r) => r.parent_id === x.id).sort((a, b) => a.commented_at.localeCompare(b.commented_at));
  }

  _detailHtml(x, link) {
    const kind = kindOf(x);
    const parent = x.parent_id && this.rows.find((r) => r.id === x.parent_id);
    const replies = this._repliesOf(x);
    const sub = (r) => `<div class="ad-cm-body sub"><small>${who(r)}${r.is_own ? '（自分）' : ''}・${esc(when(r.commented_at))}</small>${esc(text(r))}</div>`;
    return `<h3>${who(x)} <small>${esc(when(x.commented_at))}${x.like_count ? `・いいね ${x.like_count}` : ''}</small></h3>
      ${parent ? `<h4>返信先</h4>${sub(parent)}` : ''}
      ${x.gone_at || !x.body ? `<div class="ad-cm-body">${esc(text(x))}</div>` : this.card.html(x, replies)}
      ${replies.length ? `<h4>返信</h4>${replies.map(sub).join('')}` : ''}
      <p class="ad-note">元の投稿：${link}　${esc(x.media_caption)}</p>
      ${select('種類', 'kind', kind, Object.entries(KINDS).map(([v, t]) => [v, !x.kind && v === kind ? `${t}（推定）` : t]))}
      <h4>処理状況${x.status_at ? ` <small>${esc(when(x.status_at))} に変更</small>` : ''}</h4>
      <div class="ad-acts" id="ad-cmstates">${Object.entries(STATES).map(([s, [t]]) => `<button data-status="${s}" class="${x.status === s && kind !== 'none' ? 'active' : ''}" ${kind === 'none' ? 'disabled' : ''}>${t}</button>`).join('')}</div>
      ${kind === 'none' ? '<p class="ad-note">依頼として扱うときは、先に種類を選んでください。</p>' : ''}
      <label class="ad-field wide"><span>メモ（管理者だけが見られます）</span><textarea id="ad-cmnote" rows="4" maxlength="2000">${esc(this.draft ?? x.note)}</textarea></label>
      <div class="ad-acts"><button id="ad-cmsave">メモを保存</button></div>`;
  }

  bind(root) {
    const x = this.rows?.find((r) => r.id === this.sel);
    if (x) this.card.bind(root, x, this._repliesOf(x));
    const on = (sel, type, fn) => root.querySelector(sel)?.addEventListener(type, fn);
    on('#ad-cmreload', 'click', () => {
      this.rows = null;
      this.error = '';
      this.rerender();
    });
    on('#ad-cmsync', 'click', () => this._sync());
    on('#ad-cmfilters', 'click', (e) => {
      const b = e.target.closest('[data-filter]');
      if (!b) return;
      this.filter = b.dataset.filter;
      this.rerender();
    });
    on('#ad-cmlist', 'click', (e) => {
      const tr = e.target.closest('[data-id]');
      if (!tr || e.target.closest('a')) return;
      if (this.sel !== tr.dataset.id) this.draft = null;
      this.sel = tr.dataset.id;
      this.rerender();
      if (innerWidth <= 900) document.querySelector('.ad-edit')?.scrollIntoView({ behavior: 'smooth' });
    });
    on('#ad-cmnote', 'input', (e) => (this.draft = e.target.value));
    on('[data-f="kind"]', 'change', (e) => this._update({ kind: e.target.value }, '種類を保存しました。'));
    on('#ad-cmstates', 'click', (e) => {
      const s = e.target.closest('[data-status]')?.dataset.status;
      if (s) this._update({ status: s }, `「${STATES[s][0]}」にしました。`);
    });
    on('#ad-cmsave', 'click', () => this._update({}, 'メモを保存しました。'));
  }

  /** 選んだコメントを保存する。書きかけのメモも一緒に保存し、推定の種類はここで確定する */
  async _update(patch, done) {
    const x = this.rows?.find((r) => r.id === this.sel);
    if (!x || this._saving) return;
    this._saving = true;
    const note = this.draft ?? x.note;
    const res = await this.sb.from('sns_comments').update({ kind: kindOf(x), note, ...patch }).eq('id', x.id).select().single();
    this._saving = false;
    if (res.error) {
      toast(`保存できませんでした：${res.error.message}`, 'error');
      return this.rerender();
    }
    this.rows = this.rows?.map((r) => (r.id === x.id ? res.data : r)) ?? null;
    if (this.sel === x.id && this.draft === note) this.draft = null;
    toast(done);
    this.rerender();
  }

  async _sync() {
    if (this.busy) return;
    this.busy = true;
    this.rerender();
    const res = await this.sb.functions.invoke('sns-publish', { body: { mode: 'comments' } });
    this.busy = false;
    const r = res.data?.comments;
    if (res.error) toast(`取り込めませんでした：${res.error.message}`, 'error');
    // 古い版の Function は mode: comments を知らず、ほかの結果を返す
    else if (!r) toast('Edge Function sns-publish が古い版です。配置し直してください（docs/sns/auto-post.md）。', 'error');
    else toast(r.message, r.ok ? 'ok' : 'error');
    if (!r) return this.rerender();
    await this._load();
  }
}
