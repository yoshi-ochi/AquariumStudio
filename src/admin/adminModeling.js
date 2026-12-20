import { PLANNED, plannedPlaceIds } from '../expedition/speciesRoster.js';
import { DESTINATIONS, HIDDEN_PLACES } from '../expedition/creatureData.js';
import { isModeled } from '../expedition/speciesRelease.js';
import { limitedIds } from '../stamps/aquariums.js';
import { RELEASES } from '../expedition/speciesReleases.js';
import { esc, toast } from './adminUi.js';
import { addFormHtml, bindAddForm } from './modelingAdd.js';
import { isMammal } from '../expedition/exclusive.js';
import { categoryOf } from '../expedition/speciesCategories.js';
import { categoryTabsHtml, inCategory, bindCategoryTabs } from './categoryTabs.js';

const GACHA_CAT = { fish: '魚類・古代魚', amphibian: '両生類', reptile: '爬虫類', bird: '鳥類', mammal: '海獣' };

/**
 * モデル待ちタブ：追加予定種（speciesRoster.js）と、和名だけで仮登録した種の一覧。参考画像（横・上・正面・その他）とメモを登録し、
 * 「モデル制作へ」で制作を依頼する。画像は Supabase の非公開ストレージ species-ref、状況は species_intake 表（supabase/species_intake.sql）。
 * PC 側は npm run species:pull で reference/fish/<和名>/ に取り込み、状況を「制作中」にする。
 * 仮登録の種（id が c_ で始まる行）は、モデルを作るときに情報を調べて npm run species:add で追加予定種に加える。加えたあとは和名で行とつなぐ。
 */
const BUCKET = 'species-ref';
const KINDS = [
  ['side', '横から（メイン）', '真横から体全体が写った1枚。輪郭・体色の基準になります', false],
  ['top', '上から', '体の幅・厚みの参考', false],
  ['front', '正面', '体の厚み・顔つきの参考', false],
  ['ref', 'その他', 'ひれ・模様のアップ、雌雄・幼魚など（何枚でも）', true],
];
const STATES = {
  released: ['公開済み', 'done'],
  modeled: ['モデル完成', 'done'],
  modeling: ['制作中', 'work'],
  requested: ['制作依頼済み', 'req'],
  hold: ['保留', 'hold'],
  ready: ['画像あり', 'ready'],
  wait: ['画像待ち', 'wait'],
};
const FILTERS = [['todo', '未完成'], ['wait', '画像待ち'], ['ready', '画像あり'], ['req', '依頼・制作中'], ['hold', '保留'], ['done', '完成・公開'], ['all', 'すべて']];
/** 絞り込みに合うか。「未完成」は完成した種と保留の種を除く */
const inFilter = (x, f) => {
  const c = STATES[x.state][1];
  return f === 'all' || (f === 'todo' ? c !== 'done' && c !== 'hold' : f === 'req' ? c === 'req' || c === 'work' : c === f);
};
const MAX_SIDE = 2000;
const placeName = (id) => [...DESTINATIONS, ...HIDDEN_PLACES].find((d) => d.id === id)?.name ?? id;

/** 画像を縦横 MAX_SIDE 以内の JPEG にする（スマホの大きな写真をそのまま送らない） */
async function shrink(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * k);
  cv.height = Math.round(bmp.height * k);
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  bmp.close();
  const blob = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.9));
  return { blob, w: cv.width, h: cv.height };
}

export class ModelingTab {
  constructor(sb, rerender) {
    Object.assign(this, { sb, rerender });
    this.rows = null; // id → species_intake の行
    this.urls = new Map(); // path → 署名付き URL
    this.sel = null;
    this.filter = 'todo';
    this.cat = 'all'; // 分類のタブ（speciesCategories.js のキー）
    this.q = '';
    this.busy = false;
    this.error = '';
    this.pasteKind = null; // 貼り付け先の欄（未指定なら空いている欄）
    document.addEventListener('paste', (e) => this._onPaste(e));
  }

  /** 貼り付け先：選んだ欄が空き（または複数可）ならそこ、だめなら横→上→正面→その他の順で空いている欄 */
  _pasteKind(x) {
    const imgs = x.row?.images ?? [];
    const free = ([kind, , , multi]) => multi || !imgs.some((i) => i.kind === kind);
    const pick = KINDS.find((k) => k[0] === this.pasteKind);
    return (pick && free(pick) ? pick : KINDS.find(free))[0];
  }

  /** Ctrl+V：モデル待ちタブで種を選んでいるときだけ受け付ける（メモ欄などへの文字の貼り付けは邪魔しない） */
  _onPaste(e) {
    if (!document.querySelector('.ad-edit [data-slot]') || this.busy) return;
    const x = this._list().find((i) => i.id === this.sel);
    if (!x || x.state === 'released' || x.state === 'modeled') return;
    const files = [...(e.clipboardData?.items ?? [])].filter((i) => i.kind === 'file' && i.type.startsWith('image/')).map((i) => i.getAsFile());
    if (!files.length) return;
    e.preventDefault();
    const kind = this._pasteKind(x);
    this._upload(x, kind, KINDS.find((k) => k[0] === kind)[3] ? files : files.slice(0, 1));
  }

  /** 📋 ボタン：クリップボードの画像を読む（ブラウザが許可を聞くことがある） */
  async _pasteButton(x, kind) {
    try {
      const items = await navigator.clipboard.read();
      const blobs = [];
      for (const it of items) {
        const type = it.types.find((t) => t.startsWith('image/'));
        if (type) blobs.push(await it.getType(type));
      }
      if (!blobs.length) return toast('クリップボードに画像がありません', 'error');
      this._upload(x, kind, KINDS.find((k) => k[0] === kind)[3] ? blobs : blobs.slice(0, 1));
    } catch {
      toast('クリップボードを読めませんでした。Ctrl+V で貼り付けてください', 'error');
    }
  }

  /** 一覧の項目 [{ id, name, places, planned, row, state }] */
  _list() {
    const rows = this.rows ?? {};
    const limited = limitedIds();
    const out = PLANNED.map((p) => ({ id: p.id, name: p.name, planned: p, places: p.gacha ? [`卵ガチャ（${GACHA_CAT[p.gacha]}）`] : limited.has(p.id) ? ['水族館スタンプ'] : isMammal(p) ? ['海獣ガチャ'] : plannedPlaceIds(p).map(placeName) }));
    for (const r of Object.values(rows)) {
      if (out.some((x) => x.id === r.id)) continue;
      const hit = out.find((x) => x.name === r.name); // 仮登録を補完して追加予定種になった種は、和名で行とつなぐ
      if (!hit) out.push({ id: r.id, name: r.name, places: [], row: r });
      else if (!rows[hit.id]) hit.row = r;
    }
    for (const x of out) {
      x.row ??= rows[x.id];
      const side = x.row?.images.some((i) => i.kind === 'side');
      x.cat = x.planned ? categoryOf(x.planned) : null; // 和名だけの仮登録は体形が未定なので「すべて」にだけ出る
      x.state = x.planned && RELEASES[x.id] ? 'released' : x.planned && isModeled(x.planned) ? 'modeled' : x.row?.status === 'hold' ? 'hold' : x.row?.status === 'modeling' ? 'modeling' : x.row?.status === 'requested' ? 'requested' : side ? 'ready' : 'wait';
    }
    return out;
  }

  html() {
    if (!this.rows) {
      this._load();
      return `<section class="ad-card"><p class="ad-note">${esc(this.error || '読み込み中…')}</p></section>`;
    }
    const all = this._list();
    const cls = (x) => STATES[x.state][1];
    const q = this.q.trim();
    const shown = all.filter((x) => !q || x.name.includes(q) || x.id.includes(q) || x.planned?.sci?.toLowerCase().includes(q.toLowerCase())).filter((x) => inFilter(x, this.filter) && inCategory(x.cat, this.cat));
    const count = (f) => all.filter((x) => inFilter(x, f) && inCategory(x.cat, this.cat)).length;
    const cats = categoryTabsHtml(all.filter((x) => inFilter(x, this.filter)).map((x) => x.cat), this.cat);
    const chips = FILTERS.map(([f, t]) => `<button data-filter="${f}" class="${this.filter === f ? 'active' : ''}">${t} ${count(f)}</button>`).join('');
    const items = shown.map((x) => {
      const side = x.row?.images.find((i) => i.kind === 'side');
      const thumb = side && this.urls.get(side.path) ? `<img src="${esc(this.urls.get(side.path))}" alt="">` : '<span>🐟</span>';
      const n = x.row?.images.length ?? 0;
      return `<li data-id="${esc(x.id)}" class="${this.sel === x.id ? 'sel' : ''}"><div class="ad-mthumb">${thumb}</div>
        <div><b>${esc(x.name)}</b>${x.planned?.sci ? ` <em>${esc(x.planned.sci)}</em>` : ''}<small>${esc(x.planned ? x.places.join('・') || '採取地なし' : '仮登録（情報は未補完）')}${n ? ` ・ 画像${n}枚` : ''}</small></div>
        <i class="ad-mst ${cls(x)}">${STATES[x.state][0]}</i></li>`;
    }).join('');
    const cur = all.find((x) => x.id === this.sel);
    return `<div class="ad-split"><section class="ad-card"><h3>モデル待ちの魚種</h3>
      <p class="ad-note">参考画像を登録して「モデル制作へ」を押すと、制作の対象になります。モデルが出来た種は、次の公開で自動的にゲームへ加わります。</p>
      ${addFormHtml(this)}
      <div class="ad-bar"><input id="ad-mq" placeholder="和名・学名で検索" value="${esc(this.q)}"><span>${shown.length}種</span></div>${cats}<div class="ad-chips" id="ad-mfilters">${chips}</div><ul class="ad-mlist">${items || '<p class="ad-note">該当する種はありません。</p>'}</ul></section>
      <section class="ad-card ad-edit">${cur ? this._editor(cur) : '<p class="ad-note">一覧の種を選ぶと、画像を登録できます。</p>'}</section></div>`;
  }

  _editor(x) {
    const imgs = x.row?.images ?? [];
    const locked = x.state === 'released' || x.state === 'modeled';
    const target = this._pasteKind(x);
    const slots = KINDS.map(([kind, label, hint, multi]) => {
      const list = imgs.filter((i) => i.kind === kind);
      const pics = list.map((i) => `<figure><img src="${esc(this.urls.get(i.path) ?? '')}" alt=""><button data-del="${esc(i.path)}" title="削除" ${this.busy ? 'disabled' : ''}>✕</button></figure>`).join('');
      const add = multi || !list.length ? `<label class="ad-mup ${this.busy ? 'off' : ''}">＋ ${list.length ? '追加' : '画像を選ぶ'}<input type="file" accept="image/*" data-kind="${kind}" ${multi ? 'multiple' : ''} hidden ${this.busy ? 'disabled' : ''}></label>
        <button class="ad-mup ad-mpaste" data-paste="${kind}" ${this.busy ? 'disabled' : ''}>📋 貼り付け</button>` : '';
      return `<div class="ad-mslot ${kind === target ? 'paste' : ''}" data-slot="${kind}"><h4>${label}${kind === 'side' ? ' <small>必須</small>' : ''}</h4><p class="ad-note">${hint}</p><div class="ad-mpics">${pics}${add}</div></div>`;
    }).join('');
    const p = x.planned;
    const info = p ? `${p.sci ? `<p><em>${esc(p.sci)}</em></p>` : ''}<p class="ad-note">id ${esc(p.id)} ・ 全長 ${p.len}m ・ ${esc(x.places.join('・') || '採取地なし')}</p>${p.note ? `<p class="ad-note">${esc(p.note)}</p>` : ''}` : '<p class="ad-note">和名だけの仮登録です。ID・学名・体形・全長・レア度・採取地・解説は、モデルを作るときに調べて補います（補った値は報告されます。全長・レア度・採取地・解説などは、公開後に「魚種」タブで直せます）。</p>';
    const status = x.row?.status ?? 'draft';
    const act = locked
      ? `<p class="ad-note">モデルは完成しています（${STATES[x.state][0]}）。</p>`
      : status === 'hold'
        ? `<span class="ad-note">保留中です。「未完成」の一覧と制作の取り込みから外れています。</span><button id="ad-munhold" ${this.busy ? 'disabled' : ''}>保留を解く</button>`
      : status === 'draft'
        ? `<button id="ad-mreq" class="primary" ${imgs.some((i) => i.kind === 'side') && !this.busy ? '' : 'disabled'}>モデル制作へ</button>${imgs.some((i) => i.kind === 'side') ? '' : '<span class="ad-note">横からの画像を登録すると依頼できます</span>'}`
        : `<span class="ad-mst ${STATES[x.state][1]}">${STATES[x.state][0]}</span><button id="ad-mcancel" ${this.busy ? 'disabled' : ''}>依頼を取り下げる</button>`;
    return `<h3>${esc(x.name)} <i class="ad-mst ${STATES[x.state][1]}">${STATES[x.state][0]}</i></h3>${info}
      <p class="ad-note">コピーした画像は Ctrl+V（Mac は ⌘V）で、枠の付いた欄に貼り付けられます。欄をクリックすると貼り付け先が変わります。</p>
      ${slots}
      <label class="ad-field wide"><span>制作メモ（体色・模様・雌雄など、伝えたいこと）</span><textarea id="ad-mmemo" rows="3">${esc(x.row?.memo ?? '')}</textarea></label>
      <div class="ad-acts"><button id="ad-mmemo-save" ${this.busy ? 'disabled' : ''}>メモを保存</button>${act}${!locked && status !== 'hold' ? `<button id="ad-mhold" ${this.busy ? 'disabled' : ''}>保留にする</button>` : ''}${!p && !imgs.length ? '<button id="ad-mdrop" class="danger">この種を一覧から消す</button>' : ''}</div>
      ${this.busy ? '<p class="ad-note">送信中…</p>' : ''}`;
  }

  bind(root) {
    bindCategoryTabs(root, (key) => ((this.cat = key), this.rerender()));
    root.querySelector('#ad-mfilters')?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-filter]');
      if (b) (this.filter = b.dataset.filter), this.rerender();
    });
    root.querySelector('.ad-mlist')?.addEventListener('click', (e) => {
      const li = e.target.closest('[data-id]');
      if (!li) return;
      this.sel = li.dataset.id;
      this.rerender();
      if (innerWidth <= 900) root.querySelector('.ad-edit')?.scrollIntoView({ behavior: 'smooth' });
    });
    const qi = root.querySelector('#ad-mq');
    if (qi) qi.oninput = () => {
      this.q = qi.value;
      this.rerender();
      const el = document.getElementById('ad-mq');
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    };
    bindAddForm(root, this, { list: () => this._list(), add: (name) => this._addCustom(name), open: (id) => ((this.sel = id), (this.filter = 'all'), (this.cat = 'all'), this.rerender()) });
    const edit = root.querySelector('.ad-edit');
    const x = this._list().find((i) => i.id === this.sel);
    if (!edit || !x) return;
    edit.querySelectorAll('input[type=file]').forEach((el) => el.addEventListener('change', () => this._upload(x, el.dataset.kind, [...el.files])));
    edit.querySelectorAll('[data-del]').forEach((el) => el.addEventListener('click', () => this._remove(x, el.dataset.del)));
    edit.querySelectorAll('[data-slot]').forEach((el) => el.addEventListener('click', () => {
      this.pasteKind = el.dataset.slot;
      edit.querySelectorAll('[data-slot]').forEach((s) => s.classList.toggle('paste', s.dataset.slot === this._pasteKind(x)));
    }));
    edit.querySelectorAll('[data-paste]').forEach((el) => el.addEventListener('click', () => this._pasteButton(x, el.dataset.paste)));
    edit.querySelector('#ad-mmemo-save')?.addEventListener('click', () => this._save(x, { memo: edit.querySelector('#ad-mmemo').value }, 'メモを保存しました'));
    edit.querySelector('#ad-mreq')?.addEventListener('click', () => this._save(x, { status: 'requested', memo: edit.querySelector('#ad-mmemo').value }, `${x.name}をモデル制作に回しました`));
    edit.querySelector('#ad-mcancel')?.addEventListener('click', () => confirm('制作の依頼を取り下げますか？') && this._save(x, { status: 'draft' }, '依頼を取り下げました'));
    edit.querySelector('#ad-mhold')?.addEventListener('click', () => this._save(x, { status: 'hold', memo: edit.querySelector('#ad-mmemo').value }, `${x.name}を保留にしました`));
    edit.querySelector('#ad-munhold')?.addEventListener('click', () => this._save(x, { status: 'draft' }, '保留を解きました'));
    edit.querySelector('#ad-mdrop')?.addEventListener('click', () => this._drop(x));
  }

  async _load() {
    if (this._loading) return;
    this._loading = true;
    const res = await this.sb.from('species_intake').select('*');
    this._loading = false;
    if (res.error) {
      this.error = `読み込めませんでした（supabase/species_intake.sql を実行してください）：${res.error.message}`;
      return this.rerender();
    }
    this.rows = Object.fromEntries(res.data.map((r) => [r.id, r]));
    await this._sign(res.data.flatMap((r) => r.images.map((i) => i.path)));
    this.rerender();
  }

  /** 非公開の画像を表示するための署名付き URL（1時間） */
  async _sign(paths) {
    const need = paths.filter((p) => !this.urls.has(p));
    if (!need.length) return;
    const res = await this.sb.storage.from(BUCKET).createSignedUrls(need, 3600);
    for (const s of res.data ?? []) if (s.signedUrl) this.urls.set(s.path, s.signedUrl);
  }

  async _write(x, patch) {
    const { data: { user } } = await this.sb.auth.getUser();
    const row = { id: x.row?.id ?? x.id, name: x.name, status: x.row?.status ?? 'draft', images: x.row?.images ?? [], memo: x.row?.memo ?? '', ...patch, updated_at: new Date().toISOString(), updated_by: user.id };
    const res = await this.sb.from('species_intake').upsert(row).select().single();
    if (res.error) throw res.error;
    this.rows[res.data.id] = res.data;
  }

  async _run(fn, done) {
    this.busy = true;
    this.rerender();
    try {
      await fn();
      if (done) toast(done);
    } catch (e) {
      toast(`失敗しました：${e.message ?? e}`, 'error');
    }
    this.busy = false;
    this.rerender();
  }

  _save(x, patch, done) {
    return this._run(() => this._write(x, patch), done);
  }

  _upload(x, kind, files) {
    if (!files.length) return;
    return this._run(async () => {
      const added = [];
      for (const f of files) {
        const { blob, w, h } = await shrink(f);
        const path = `${x.id}/${kind}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.jpg`;
        const up = await this.sb.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' });
        if (up.error) throw up.error;
        added.push({ kind, path, w, h });
      }
      await this._write(x, { images: [...(x.row?.images ?? []), ...added] });
      await this._sign(added.map((i) => i.path));
    }, `${files.length}枚を登録しました`);
  }

  _remove(x, path) {
    if (!confirm('この画像を削除しますか？')) return;
    return this._run(async () => {
      await this._write(x, { images: x.row.images.filter((i) => i.path !== path) });
      await this.sb.storage.from(BUCKET).remove([path]);
    }, '画像を削除しました');
  }

  /** 和名だけの仮登録（重複は modelingAdd.js の欄で確かめてある） */
  _addCustom(name) {
    const x = { id: `c_${Date.now().toString(36)}`, name };
    this.sel = x.id;
    return this._save(x, {}, `${name}を仮登録しました。参考画像を登録してください`);
  }

  _drop(x) {
    if (!confirm(`${x.name}を一覧から消しますか？`)) return;
    return this._run(async () => {
      const res = await this.sb.from('species_intake').delete().eq('id', x.id);
      if (res.error) throw res.error;
      delete this.rows[x.id];
      this.sel = null;
    }, '消しました');
  }
}
