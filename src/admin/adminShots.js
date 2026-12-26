import { esc, num, toast } from './adminUi.js';
import { deleteShot, shotThumbUrl, shotUrl } from '../shot/shotRemote.js';

/**
 * 投稿タブ（ベストショット。supabase/shots_safety.sql）：通報された投稿を上に並べ、非表示・戻す・削除・投稿の停止をする。
 * 通報は24時間以内に確かめる（docs/best-shot.md の「安全」）。読み書きは管理者だけ（関数の is_admin）。
 * 人は表示名とユーザー ID の先頭8文字で出し、メールアドレスは出さない。
 */
const PAGE = 50;
const FILTERS = [['reported', '通報あり'], ['hidden', '非表示'], ['all', '新着']];
const REASON = { sexual: '性的', violence: '暴力', hate: '差別・嫌がらせ', name: '表示名', other: 'その他' };
const when = (s) => new Date(s).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
/** 通報から24時間を過ぎて、まだ確かめていない */
const late = (r) => r.reports > 0 && !r.cleared && Date.now() - Date.parse(r.reported_at) > 86400000;

export class ShotsTab {
  constructor(sb, rerender) {
    Object.assign(this, { sb, rerender });
    this.filter = 'reported';
    this.rows = null;
    this.more = false;
    this.error = '';
  }

  async _load(next = false) {
    if (this._loading) return;
    this._loading = true;
    const { filter } = this;
    const res = await this.sb.rpc('shot_admin_list', { p_filter: filter, p_offset: next ? this.rows.length : 0 });
    this._loading = false;
    if (filter !== this.filter) return this._load(); // 読んでいる間に切り替えた
    if (res.error) this.error = `読み込めませんでした（supabase/shots_safety.sql を実行してください）：${res.error.message}`;
    else {
      const old = next ? this.rows : [];
      this.rows = [...old, ...res.data.filter((r) => !old.some((o) => o.id === r.id))];
      this.more = res.data.length === PAGE;
      this.error = '';
    }
    this.rerender();
  }

  _row(r) {
    const reasons = Object.entries(r.reasons ?? {}).map(([k, n]) => `${REASON[k] ?? k} ${num(n)}`).join('、');
    const state = [r.hidden && '非表示', r.cleared && '問題なしと確認ずみ', r.banned && '投稿停止中'].filter(Boolean).join('・') || '公開中';
    const btn = (act, label, cls = '') => `<button data-act="${act}" data-id="${r.id}" class="${cls}">${label}</button>`;
    return `<tr><td><a href="${esc(shotUrl(r))}" target="_blank" rel="noopener"><img class="sh-thumb" src="${esc(shotThumbUrl(r.id))}" alt="${r.kind === 'video' ? '動画' : '写真'}を開く" loading="lazy"></a></td>
      <td><b>${esc(r.name)}</b><br><code>${esc(r.user_id.slice(0, 8))}</code><br><small>${when(r.at)}・${r.scope === 'world' ? 'ワールド' : '同盟内'}・館レベル ${num(r.level)}・いいね ${num(r.likes)}</small></td>
      <td>${r.reports ? `<b>${num(r.reports)}件</b><br><small>${esc(reasons)}<br>最初の通報 ${when(r.reported_at)}</small>${late(r) ? '<br><span class="ad-warn">24時間を過ぎています</span>' : ''}` : '—'}</td>
      <td>${state}</td>
      <td><div class="ad-acts">${r.hidden || (r.reports && !r.cleared) ? btn('sh-show', r.hidden ? '問題なし（戻す）' : '問題なし') : ''}${r.hidden ? '' : btn('sh-hide', '非表示')}${btn('sh-delete', '削除', 'danger')}${btn('sh-ban', r.banned ? '投稿停止を解除' : '投稿を停止', r.banned ? '' : 'danger')}</div></td></tr>`;
  }

  html() {
    if (!this.rows && !this.error) this._load();
    const tabs = FILTERS.map(([id, label]) => `<button data-act="sh-filter" data-id="${id}" class="${this.filter === id ? 'primary' : ''}">${label}</button>`).join('');
    const head = `<section class="ad-card"><h3>ベストショットの投稿</h3>
      <p class="ad-note">通報は24時間以内に確かめます。「非表示」は一覧と順位から外すだけで、動画の URL を知っている人は見られます。見せてはいけない物は「削除」にします（元に戻せません）。非表示・削除にすると、その投稿のまだ受け取っていない報酬も取り消します。「問題なし」にした投稿は、通報で再び隠れません。</p>
      <div class="ad-acts">${tabs}<button data-act="sh-reload">再読み込み</button></div></section>`;
    if (!this.rows) return `${head}<section class="ad-card"><p class="ad-note">${esc(this.error || '読み込み中…')}</p></section>`;
    const rows = this.rows.map((r) => this._row(r)).join('');
    return `${head}<section class="ad-card">${this.error ? `<p class="ad-warn">${esc(this.error)}</p>` : ''}
      <div class="ad-scroll"><table class="ad-table"><thead><tr><th>投稿</th><th>投稿した人</th><th>通報</th><th>状態</th><th>操作</th></tr></thead><tbody>${rows || '<tr><td colspan="5">ありません</td></tr>'}</tbody></table></div>
      ${this.more ? '<div class="ad-acts"><button data-act="sh-more">続きを読み込む</button></div>' : ''}</section>`;
  }

  /** 操作して一覧を読み直す */
  async _do(act, r) {
    if (act === 'sh-delete') {
      if (!confirm(`${r.name} の投稿を削除しますか？ 動画も消え、元に戻せません。`)) return;
      // 先に記録を消し（報酬の取り消しも）、続けて動画を消す
      await this._rpc('shot_admin_set', { p_id: r.id, p_action: 'delete' });
      await deleteShot(this.sb, r.id).catch((err) => {
        throw new Error(`一覧からは消しましたが、動画を消せませんでした。毎晩の片付けで消えます（${err.message}）`);
      });
      return '削除しました';
    }
    if (act === 'sh-ban') {
      if (!r.banned && !confirm(`${r.name} の投稿を停止しますか？ 見る・いいねはできます。出ている投稿はそのままです。`)) return;
      await this._rpc('shot_admin_ban', { p_user: r.user_id, p_on: !r.banned });
      return r.banned ? '投稿の停止を解除しました' : '投稿を停止しました';
    }
    await this._rpc('shot_admin_set', { p_id: r.id, p_action: act === 'sh-show' ? 'show' : 'hide' });
    return act === 'sh-show' ? '問題なしにしました' : '非表示にしました';
  }

  async _rpc(fn, args) {
    const res = await this.sb.rpc(fn, args);
    if (res.error) throw new Error(res.error.message);
  }

  bind(root) {
    root.onclick = async (e) => {
      const btn = e.target.closest('button[data-act]');
      if (!btn) return;
      const { act, id } = btn.dataset;
      if (act === 'sh-more') return this._load(true);
      if (act === 'sh-filter' || act === 'sh-reload') {
        if (act === 'sh-filter') this.filter = id;
        this.rows = null;
        this.error = '';
        return this.rerender();
      }
      const r = this.rows?.find((x) => x.id === id);
      if (!r) return;
      btn.disabled = true;
      try {
        const done = await this._do(act, r);
        if (done) toast(done);
        else return void (btn.disabled = false);
      } catch (err) {
        toast(err.message, 'error');
      }
      this._load();
    };
  }
}
