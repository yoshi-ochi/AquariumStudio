import { esc, toast, toLocal, fromLocal } from './adminUi.js';

/** 英語のほかの言語（announcements.i18n のキー・名前・件名と本文の欄の見出し） */
const OTHER = [['zh', '繁体字', '標題', '內文'], ['ko', '韓国語', '제목', '내용'], ['es', 'スペイン語', 'Título', 'Texto'], ['th', 'タイ語', 'หัวข้อ', 'เนื้อหา']];

/**
 * お知らせタブ（supabase/announcements.sql）：運営からのお知らせを書き、ゲームのメールの「システム」タブに届ける。
 * 届くのは掲載期間中に起動した（または画面に戻った）利用者だけ。1人に1回。消しても、届いたメールは利用者の手元に残る。
 */
const JST = { timeZone: 'Asia/Tokyo' };
const when = (s) => (s ? new Date(s).toLocaleString('ja-JP', { ...JST, year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');

export class NewsTab {
  constructor(sb, rerender) {
    Object.assign(this, { sb, rerender });
    this.rows = null;
    this.error = '';
    this.edit = null; // 書き直しているお知らせ
  }

  async _load() {
    if (this._loading) return;
    this._loading = true;
    const res = await this.sb.from('announcements').select('*').order('starts_at', { ascending: false }).limit(100);
    this._loading = false;
    if (res.error) this.error = `読み込めませんでした（supabase/announcements.sql を実行してください）：${res.error.message}`;
    else (this.rows = res.data), (this.error = '');
    this.rerender();
  }

  html() {
    if (!this.rows && !this.error) this._load();
    const e = this.edit;
    const form = `<section class="ad-card"><h3>${e ? `お知らせの書き直し（#${e.id}）` : 'お知らせを書く'}</h3>
      <p class="ad-note">ゲームのメールの「システム」タブに「アクスタ運営」から届きます。掲載期間中にゲームを開いた人に1回だけ届きます（書き直しても、もう届いた人には届き直しません）。改行はそのまま出ます。</p>
      <div class="ad-form">
        <input id="nw-title" maxlength="60" placeholder="件名（60文字まで）" value="${esc(e?.title ?? '')}">
        <textarea id="nw-body" maxlength="2000" rows="7" placeholder="本文（2000文字まで）">${esc(e?.body ?? '')}</textarea>
        <p class="ad-note">英語（任意）：ゲームを英語で遊んでいる人には、こちらが届きます。空なら日本語のまま届きます。</p>
        <input id="nw-title-en" maxlength="80" placeholder="Title（英語の件名・80文字まで）" value="${esc(e?.title_en ?? '')}">
        <textarea id="nw-body-en" maxlength="3000" rows="5" placeholder="Body（英語の本文・3000文字まで）">${esc(e?.body_en ?? '')}</textarea>
        ${OTHER.map(([id, label, t, b]) => `<p class="ad-note">${label}（任意）：ゲームを${label}で遊んでいる人には、こちらが届きます。空なら英語（それも空なら日本語）が届きます。</p>
        <input id="nw-title-${id}" maxlength="60" placeholder="${t}（${label}の件名・60文字まで）" value="${esc(e?.i18n?.[id]?.title ?? '')}">
        <textarea id="nw-body-${id}" maxlength="2000" rows="5" placeholder="${b}（${label}の本文・2000文字まで）">${esc(e?.i18n?.[id]?.body ?? '')}</textarea>`).join('')}
        <div class="ad-acts">添付ダイヤ <input id="nw-gems" type="number" min="0" max="10000" step="1" value="${e?.gems ?? 0}"> <small>（0 なら無し。掲載期間中に1人1回だけ受け取れる無償ダイヤ）</small></div>
        <div class="ad-acts">掲載 <input id="nw-start" type="datetime-local" value="${toLocal(e?.starts_at ?? new Date().toISOString())}">
        〜 <input id="nw-end" type="datetime-local" value="${toLocal(e?.ends_at)}"> <small>（終わりは空なら無期限・日本時間）</small></div>
        <div class="ad-acts"><button data-act="nw-save" class="primary">${e ? '書き直す' : '掲載する'}</button>${e ? '<button data-act="nw-cancel">やめる</button>' : ''}</div>
      </div></section>`;
    if (!this.rows) return `${form}<section class="ad-card"><h3>お知らせ一覧</h3><p class="ad-note">${esc(this.error || '読み込み中…')}</p><button data-act="nw-reload">再読み込み</button></section>`;
    const now = Date.now();
    const state = (r) => (Date.parse(r.starts_at) > now ? '予約' : r.ends_at && Date.parse(r.ends_at) <= now ? '終了' : '掲載中');
    const rows = this.rows.map((r) => `<tr><td>${esc(r.title)}${r.title_en ? ' <small>（英語あり）</small>' : ''}${OTHER.filter(([id]) => r.i18n?.[id]).map(([, label]) => ` <small>（${label}あり）</small>`).join('')}${r.gems ? ` <small>（${r.gems}ダイヤ）</small>` : ''}<br><small>${esc(r.body.slice(0, 60))}${r.body.length > 60 ? '…' : ''}</small></td><td>${when(r.starts_at)}<br>〜 ${when(r.ends_at)}</td><td>${state(r)}</td>
      <td><button data-act="nw-edit" data-id="${r.id}">書き直す</button> <button data-act="nw-del" data-id="${r.id}">消す</button></td></tr>`).join('');
    return `${form}<section class="ad-card"><h3>お知らせ一覧</h3>
      <table class="ad-table"><thead><tr><th>件名・本文</th><th>掲載期間</th><th>状態</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="4">まだありません</td></tr>'}</tbody></table>
      <div class="ad-acts"><button data-act="nw-reload">再読み込み</button></div></section>`;
  }

  bind(root) {
    root.onclick = async (ev) => {
      const b = ev.target.closest('[data-act]');
      const act = b?.dataset.act;
      const row = () => this.rows?.find((r) => r.id === Number(b.dataset.id));
      if (act === 'nw-reload') return (this.rows = null), (this.error = ''), this._load();
      if (act === 'nw-edit') return (this.edit = row() ?? null), this.rerender();
      if (act === 'nw-cancel') return (this.edit = null), this.rerender();
      if (act === 'nw-del') {
        const r = row();
        if (!r || !confirm(`「${r.title}」を消しますか？（もう届いたメールは利用者の手元に残ります）`)) return;
        const res = await this.sb.rpc('admin_announce_delete', { p_id: r.id });
        if (res.error) return toast(`消せませんでした：${res.error.message}`, 'error');
        toast('消しました');
        if (this.edit?.id === r.id) this.edit = null;
        return (this.rows = null), this._load();
      }
      if (act !== 'nw-save') return;
      const v = (id) => root.querySelector(`#${id}`).value;
      const title = v('nw-title').trim();
      const body = v('nw-body').trim();
      if (!title || !body) return toast('件名と本文を入れてください', 'error');
      if (!v('nw-title-en').trim() !== !v('nw-body-en').trim()) return toast('英語は件名と本文の両方を入れてください（使わないなら両方空に）', 'error');
      // ほかの言語の欄は残す。欄が空で元も空なら送らない（announcements.sql を実行し直す前でも保存できるように）
      const i18n = { ...this.edit?.i18n };
      for (const [id, label] of OTHER) {
        const own = { title: v(`nw-title-${id}`).trim(), body: v(`nw-body-${id}`).trim() };
        if (!own.title !== !own.body) return toast(`${label}は件名と本文の両方を入れてください（使わないなら両方空に）`, 'error');
        if (own.title) i18n[id] = own;
        else delete i18n[id];
      }
      const send = Object.keys(i18n).length || Object.keys(this.edit?.i18n ?? {}).length;
      const gems = Number(v('nw-gems') || 0);
      if (!Number.isInteger(gems) || gems < 0 || gems > 10000) return toast('添付ダイヤは 0〜10000 の整数にしてください', 'error');
      const res = await this.sb.rpc('admin_announce_upsert', { p_id: this.edit?.id ?? null, p_title: title, p_body: body, p_starts: fromLocal(v('nw-start')), p_ends: fromLocal(v('nw-end')), p_title_en: v('nw-title-en').trim() || null, p_body_en: v('nw-body-en').trim() || null, p_gems: gems, ...(send && { p_i18n: i18n }) });
      if (res.error) return toast(`保存できませんでした：${res.error.message}`, 'error');
      toast(this.edit ? '書き直しました' : '掲載しました');
      this.edit = null;
      this.rows = null;
      this._load();
    };
  }
}
