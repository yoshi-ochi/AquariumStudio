import { esc, num, toast } from './adminUi.js';
import { PROMO_COLORS } from '../promo/promoColors.js';

/**
 * 配布コードタブ（supabase/promo_codes.sql）：コードの発行・上書きと、使われた回数の一覧。
 * 中身は色違いか無償ダイヤ（数を指定）。「枚数」を2以上にすると、1回限りのコードをその数だけまとめて作る（SNS の DM で1人1コード配るとき）。
 * 読み書きは管理者だけ（RLS と admin_promo_upsert の is_admin）。使った人の一覧は出さない（回数だけ）。
 */
const day = (s) => new Date(s).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo', year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const colorName = (p) => PROMO_COLORS.find((c) => c.product === p)?.name ?? p;
const what = (r) => (r.product === 'dia_free' ? `無償ダイヤ ${num(r.amount)}` : colorName(r.product));
const randomCode = () => `AQ-${Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('')}`;
const inTwoWeeks = () => new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);

export class PromoTab {
  constructor(sb, rerender) {
    Object.assign(this, { sb, rerender });
    this.rows = null;
    this.error = '';
    this.made = []; // まとめて作ったコード（コピー用に並べる）
  }

  async _load() {
    if (this._loading) return;
    this._loading = true;
    const res = await this.sb.from('promo_codes').select('*').order('created_at', { ascending: false });
    this._loading = false;
    if (res.error) this.error = `読み込めませんでした（supabase/promo_codes.sql を実行してください）：${res.error.message}`;
    else (this.rows = res.data), (this.error = '');
    this.rerender();
  }

  html() {
    if (!this.rows && !this.error) this._load();
    const opts = `<option value="dia_free">無償ダイヤ</option>${PROMO_COLORS.map((c) => `<option value="${c.product}">${esc(c.name)}</option>`).join('')}`;
    const form = `<section class="ad-card"><h3>配布コードの発行</h3>
      <p class="ad-note">コードを使うと、中身（無償ダイヤか色違い）をアカウントに記録します（1アカウント1回）。入力は Web 版のユーザー設定だけで、アプリには同期で出ます。同じコードで発行し直すと、中身・上限・期限・メモを上書きします（使われた回数はそのまま）。枚数を2以上にすると、上限1回のコードをその数だけ新しく作ります（コード欄と上限は使いません）。</p>
      <div class="ad-acts"><input id="pr-code" value="${randomCode()}" maxlength="32"><select id="pr-product">${opts}</select>
      ダイヤ <input id="pr-amount" type="number" min="1" max="100000" value="5000" style="width:6em">
      上限 <input id="pr-max" type="number" min="1" value="1000" style="width:7em">
      期限 <input id="pr-exp" type="date" value="${inTwoWeeks()}">
      枚数 <input id="pr-count" type="number" min="1" max="50" value="1" style="width:4em">
      <input id="pr-note" placeholder="メモ（例：Instagram 12月）" maxlength="80">
      <button data-act="pr-save" class="primary">発行</button></div>${this.made.length ? `<p class="ad-note">作ったコード（${this.made.length}枚）：</p><textarea readonly rows="${Math.min(10, this.made.length)}" style="width:100%">${esc(this.made.join('\n'))}</textarea>` : ''}</section>`;
    if (!this.rows) return `${form}<section class="ad-card"><h3>コード一覧</h3><p class="ad-note">${esc(this.error || '読み込み中…')}</p><button data-act="pr-reload">再読み込み</button></section>`;
    const now = Date.now();
    const rows = this.rows.map((r) => {
      const state = Date.parse(r.expires_at) < now ? '期限切れ' : r.uses >= r.max_uses ? '上限' : '配布中';
      return `<tr><td><code>${esc(r.code)}</code></td><td>${esc(what(r))}</td><td>${num(r.uses)} / ${num(r.max_uses)}</td><td>${day(r.expires_at)}</td><td>${state}</td><td>${esc(r.note)}</td></tr>`;
    }).join('');
    return `${form}<section class="ad-card"><h3>コード一覧</h3>
      <table class="ad-table"><thead><tr><th>コード</th><th>中身</th><th>使われた回数</th><th>期限</th><th>状態</th><th>メモ</th></tr></thead><tbody>${rows || '<tr><td colspan="6">まだありません</td></tr>'}</tbody></table>
      <div class="ad-acts"><button data-act="pr-reload">再読み込み</button></div></section>`;
  }

  bind(root) {
    root.onclick = async (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'pr-reload') return (this.rows = null), (this.error = ''), this._load();
      if (act !== 'pr-save') return;
      const v = (id) => root.querySelector(`#${id}`).value.trim();
      const count = Math.min(50, Math.max(1, Number(v('pr-count')) | 0));
      const amount = Number(v('pr-amount')) | 0;
      if (v('pr-product') === 'dia_free' && !(amount >= 1 && amount <= 100000)) return toast('ダイヤの数は1〜100,000', 'error');
      const codes = count > 1 ? Array.from({ length: count }, randomCode) : [v('pr-code').toUpperCase()];
      if (!/^[A-Z0-9-]{4,32}$/.test(codes[0])) return toast('コードは英大文字・数字・ハイフンの4〜32文字', 'error');
      const max = count > 1 ? 1 : Math.max(1, Number(v('pr-max')) | 0);
      // 期限はその日の終わり（日本時間）
      for (const code of codes) {
        const res = await this.sb.rpc('admin_promo_upsert', { p_code: code, p_product: v('pr-product'), p_max: max, p_expires: `${v('pr-exp')}T23:59:59+09:00`, p_note: v('pr-note'), p_amount: amount || 1 });
        if (res.error) return toast(`発行できませんでした：${res.error.message}`, 'error');
      }
      this.made = count > 1 ? codes : [];
      toast(count > 1 ? `${count}枚発行しました` : `発行しました：${codes[0]}`);
      this.rows = null;
      this._load();
    };
  }
}
