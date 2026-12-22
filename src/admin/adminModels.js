import { CREATURES, RARITY_NAME } from '../expedition/creatureData.js';
import { categoryOf, categoryName, CATEGORIES } from '../expedition/speciesCategories.js';
import { MODE_NAMES } from '../expedition/behaviorData.js';
import { esc, toast } from './adminUi.js';
import { categoryTabsHtml, inCategory, bindCategoryTabs } from './categoryTabs.js';
import { RedoStore } from './modelRedoStore.js';
import { SwimPreview } from './swimPreview.js';

/**
 * モデル一覧タブ：ゲームにある全種をブロックで並べる（ジャンル別・レア度の色はゲーム内と同じ）。
 *  - ブロックを押すと、右の試し見でその種を動かす。上の動作ボタンで動きを切り替える（種が使えない動作は「泳いでは止まる」になる）。
 *  - 「選択」を押すと、写真アプリのように複数のブロックにチェックを付けられる。「再生成待ちに追加」で、右の再生成待ちに入る。
 *  - 再生成待ちは Supabase の model_redo 表（supabase/model_redo.sql）。Claude は npm run model:redo で読んで作り直す。
 */
const THUMB = /github\.io$/.test(location.hostname) ? '../thumbs/' : 'https://yoshi-ochi.github.io/AquariumStudio/thumbs/';
/** 動作ボタン。beh は c.beh に重ねる値（mode が無ければ種の標準） */
const MOTIONS = [
  ['own', '標準', {}],
  ['cruise', '周回', { mode: 'cruise' }],
  ['wander', '泳いでは止まる', { mode: 'wander' }],
  ['rest', '底で休む', { mode: 'rest' }],
  ['walk', '歩く', { mode: 'walk' }],
  ['pulse', '漂う', { mode: 'pulse' }],
  ['burst', '突進', { every: 4, burst: 4 }],
];
const RARITIES = [[0, 'すべて'], ...[1, 2, 3, 4].map((r) => [r, RARITY_NAME[r]])];

export class ModelsTab {
  constructor(sb, rerender) {
    Object.assign(this, { rerender });
    this.store = new RedoStore(sb);
    this.cat = 'all';
    this.rarity = 0;
    this.q = '';
    this.selecting = false;
    this.picked = new Set();
    this.focus = null; // 試し見の種
    this.motion = 'own';
    this.preview = null;
    this.loaded = false;
  }

  _queued() {
    return new Set(this.store.items?.map((x) => x.id));
  }

  _cell(c, queued) {
    const on = this.picked.has(c.id);
    const mark = this.selecting ? `<i class="am-check ${on ? 'on' : ''}">${on ? '✓' : ''}</i>` : '';
    const wait = queued.has(c.id) ? '<i class="am-wait">待ち</i>' : '';
    return `<button class="am-cell r${c.rarity} ${on ? 'picked' : ''} ${!this.selecting && this.focus === c.id ? 'sel' : ''}" data-id="${esc(c.id)}" title="${esc(c.name)}（${RARITY_NAME[c.rarity]}）">
      <img src="${THUMB}c_${esc(c.id)}.webp" alt="" loading="lazy" onerror="this.style.visibility='hidden'">${mark}${wait}<small>${esc(c.name)}</small></button>`;
  }

  _shown() {
    const q = this.q.trim().toLowerCase();
    return CREATURES.filter((c) => (!this.rarity || c.rarity === this.rarity) && (!q || c.name.includes(q) || c.id.includes(q) || c.sci?.toLowerCase().includes(q)));
  }

  html() {
    if (!this.loaded) {
      this.loaded = true;
      this.store.load().then(() => this.rerender());
    }
    if (!this.store.items) return '<section class="ad-card"><p class="ad-note">読み込み中…</p></section>';
    const queued = this._queued();
    const base = this._shown();
    const shown = base.filter((c) => inCategory(categoryOf(c), this.cat));
    const keys = CATEGORIES.map((c) => c.key).filter((k) => k !== 'all');
    const groups = this.cat === 'all' ? keys : [this.cat];
    const sections = groups
      .map((k) => [k, shown.filter((c) => categoryOf(c) === k)])
      .filter(([, list]) => list.length)
      .map(([k, list]) => `<h4>${esc(categoryName(k))} <small>${list.length}種</small></h4><div class="am-grid">${list.map((c) => this._cell(c, queued)).join('')}</div>`)
      .join('');
    const chips = RARITIES.map(([r, t]) => `<button data-rar="${r}" class="${this.rarity === r ? 'active' : ''}">${t}</button>`).join('');
    const motions = MOTIONS.map(([k, t]) => `<button data-motion="${k}" class="${this.motion === k ? 'active' : ''}">${t}</button>`).join('');
    const selBar = this.selecting
      ? `<div class="am-selbar"><b>${this.picked.size}種を選択中</b>
          <button id="am-all">表示中をすべて選ぶ</button><button id="am-none" ${this.picked.size ? '' : 'disabled'}>選択を解除</button>
          <button id="am-add" class="primary" ${this.picked.size ? '' : 'disabled'}>再生成待ちに追加</button></div>`
      : '';
    return `<div class="ad-split"><section class="ad-card"><h3>モデル一覧 <small>${CREATURES.length}種（ゲームにあるモデル）</small></h3>
      <p class="ad-note">ブロックを押すと右で動かせます。「選択」で複数にチェックを付け、作り直したい種を再生成待ちに入れます。</p>
      <div class="ad-chips am-motions">${motions}</div>
      <div class="ad-bar"><input id="am-q" placeholder="和名・学名・id で検索" value="${esc(this.q)}"><button id="am-select" class="${this.selecting ? 'active' : ''}">${this.selecting ? '選択をやめる' : '選択'}</button></div>
      ${categoryTabsHtml(base.map((c) => categoryOf(c)), this.cat)}<div class="ad-chips" id="am-rar">${chips}</div>${selBar}
      <div class="am-list">${sections || '<p class="ad-note">該当する種がありません。</p>'}</div></section>
      <section class="ad-card am-side">${this._side(queued)}</section></div>`;
  }

  _side(queued) {
    const c = CREATURES.find((x) => x.id === this.focus);
    const view = c
      ? `<h3>${esc(c.name)} <i>${RARITY_NAME[c.rarity]}</i> ${queued.has(c.id) ? '<i>再生成待ち</i>' : ''}</h3><div class="ad-swim-view" id="am-view"><button type="button" class="ad-swim-zoom" id="am-zoom">${this.preview?.follow ? '水槽全体' : '寄って見る'}</button></div>
        <p class="ad-note" id="am-info"></p>${queued.has(c.id) ? '' : '<div class="ad-acts"><button id="am-one">この種を再生成待ちに追加</button></div>'}`
      : '<h3>試し見</h3><p class="ad-note">ブロックを押すと、ここで動かせます。</p>';
    const items = this.store.items;
    const list = items.length
      ? `<ul class="am-queue">${items.map((x) => `<li data-id="${esc(x.id)}"><div><b>${esc(x.name)}</b><button data-rm="${esc(x.id)}" title="取り下げる">✕</button></div>
          <input data-memo="${esc(x.id)}" placeholder="直したい所（顔・色・姿勢など）" value="${esc(x.memo)}"></li>`).join('')}</ul>`
      : '<p class="ad-note">再生成待ちはありません。</p>';
    const warn = this.store.local
      ? `<p class="ad-note am-warn">${this.store.error ? `Supabase に保存できません（${esc(this.store.error)}）。` : ''}supabase/model_redo.sql を SQL Editor で実行するまで、このブラウザにだけ保存されます（Claude は読めません）。</p>`
      : '';
    return `${view}<h3 class="am-qh">再生成待ち <small>${items.length}種</small></h3>${warn}${list}
      <p class="ad-note">Claude に「再生成待ちを作り直して」と伝えると、この一覧を読んで作り直し、終わった種は一覧から外れます（<code>npm run model:redo</code>）。</p>`;
  }

  bind(root) {
    bindCategoryTabs(root, (key) => ((this.cat = key), this.rerender()));
    const on = (sel, fn) => root.querySelector(sel)?.addEventListener('click', fn);
    root.querySelector('#am-rar')?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-rar]');
      if (b) (this.rarity = +b.dataset.rar), this.rerender();
    });
    root.querySelector('.am-motions')?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-motion]');
      if (b) (this.motion = b.dataset.motion), this.rerender();
    });
    const qi = root.querySelector('#am-q');
    if (qi) qi.oninput = () => {
      this.q = qi.value;
      this.rerender();
      const el = document.getElementById('am-q');
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    };
    on('#am-select', () => {
      this.selecting = !this.selecting;
      this.picked.clear();
      this.rerender();
    });
    root.querySelector('.am-list')?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-id]');
      if (!b) return;
      if (this.selecting) this.picked.has(b.dataset.id) ? this.picked.delete(b.dataset.id) : this.picked.add(b.dataset.id);
      else this.focus = b.dataset.id;
      this.rerender();
    });
    on('#am-all', () => {
      for (const c of this._shown().filter((x) => inCategory(categoryOf(x), this.cat))) this.picked.add(c.id);
      this.rerender();
    });
    on('#am-none', () => (this.picked.clear(), this.rerender()));
    on('#am-add', () => this._add([...this.picked], true));
    on('#am-one', () => this._add([this.focus], false));
    root.querySelector('.am-queue')?.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-rm]');
      if (b) await this._do(() => this.store.remove(b.dataset.rm));
    });
    root.querySelector('.am-queue')?.addEventListener('change', async (e) => {
      const m = e.target.closest('[data-memo]');
      if (m) await this._do(() => this.store.setMemo(m.dataset.memo, m.value.trim()), false);
    });
    this._mountPreview(root);
  }

  async _do(fn, rerender = true) {
    try {
      await fn();
      if (rerender) this.rerender();
    } catch (err) {
      toast(`保存できませんでした：${err.message}`, 'error');
    }
  }

  async _add(ids, endSelect) {
    const list = ids.map((id) => CREATURES.find((c) => c.id === id)).filter(Boolean).map((c) => ({ id: c.id, name: c.name }));
    await this._do(async () => {
      const n = await this.store.add(list);
      toast(n ? `${n}種を再生成待ちに追加しました` : 'すでに再生成待ちです', 'info');
      if (endSelect) (this.selecting = false), this.picked.clear();
    });
  }

  _mountPreview(root) {
    const c = CREATURES.find((x) => x.id === this.focus);
    const view = root.querySelector('#am-view');
    if (!c || !view) return;
    this.preview ??= new SwimPreview();
    const beh = MOTIONS.find((m) => m[0] === this.motion)[2];
    this.preview.show({ ...c, beh: { ...c.beh, ...beh } });
    this.preview.mount(view);
    root.querySelector('#am-zoom')?.addEventListener('click', (e) => {
      this.preview.follow = !this.preview.follow;
      e.target.textContent = this.preview.follow ? '水槽全体' : '寄って見る';
      this.preview.frame();
    });
    const info = root.querySelector('#am-info');
    if (info) info.textContent = `動き：${MODE_NAMES[this.preview.life.children[0]?.userData.motion?.mode] ?? '—'}・全長 ${c.len}m`;
  }
}
