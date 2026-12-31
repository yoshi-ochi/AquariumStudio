import { CREATURES, SEASONS, RARITY_LIST, RARITY_NAME, getCreature } from '../expedition/creatureData.js';
import { METHODS, SPECIES_METHODS } from '../expedition/fishingData.js';
import { NOTES } from '../expedition/creatureNotes.js';
import { WATER } from '../expedition/husbandry.js';
import { baseCreature } from '../expedition/creatureConfig.js';
import { speciesEntry, allPools, setInPool, validId, idTaken, pruneConfig } from './adminState.js';
import { esc, hex, unhex, field, select, checks, readFields, readChecks, toast } from './adminUi.js';
import { swimHtml, bindSwim, readSwim } from './adminSwim.js';
import { nextGenre } from '../game/zukanGenres.js';
import { ALL, listSpecies, genreHtml, modeHtml, groupsHtml, openCard, pointCard } from './speciesGrid.js';

const FORMS = () => [...new Set(CREATURES.map((c) => c.form))].sort();
const PATTERNS = [['', 'なし'], ['spots', '斑点'], ['bands', '横帯'], ['stripes', '縦じま'], ['mottle', 'まだら'], ['mask', '目の帯'], ['lateral', '側線'], ['clown', 'クマノミ'], ['palette', 'ナンヨウハギ']];
const ZONES = [['', '自動（採取地から）'], ...Object.entries(WATER).map(([k, v]) => [k, v.label])];

/** 魚種タブ：図鑑と同じ見せ方の一覧（speciesGrid.js）と、詳細の「編集する」で開く編集画面 */
export class SpeciesTab {
  constructor(state, changed) {
    Object.assign(this, { state, changed });
    this.q = '';
    this.pool = '';
    this.genre = ALL; // ジャンルのキー（zukanGenres.js）
    this.mode = 'area';
    this.sel = null; // 詳細を開いている種
    this.group = null; // その種をタップしたまとまり
    this.editing = false; // sel の編集画面を開いている
    this.touched = false; // 編集画面に、確定していない入力がある
    this.back = 0; // 一覧に戻ったときのスクロール位置
  }

  html() {
    const c = this.sel && getCreature(this.sel);
    if (!c) this.editing = false;
    if (this.editing) return `<section class="ad-card sp-form"><div class="ad-acts"><button id="sp-back">← 一覧に戻る</button></div>${this._editor(c)}</section>`;
    const list = listSpecies(this);
    return `<section class="ad-card"><div class="sp-top"><div class="ad-bar"><input id="ad-q" type="search" placeholder="和名・学名・id で検索" value="${esc(this.q)}">
      <select id="ad-pool" aria-label="採取地"><option value="">すべての採取地</option>${allPools().map((p) => `<option value="${p.id}" ${p.id === this.pool ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
      ${modeHtml(this.mode)}<span>${list.ids.length}種</span><button id="ad-new">＋ 魚種を追加</button></div>${genreHtml(list)}</div>
      <div id="sp-list">${groupsHtml(list.groups, this)}</div></section>`;
  }

  _editor(c) {
    const e = speciesEntry(this.state.cfg, c.id);
    const base = baseCreature(c.id);
    const pools = allPools();
    const look = c.added
      ? `<h4>見た目（追加した魚種）</h4><div class="ad-grid">${select('体形', 'form', c.form, FORMS().map((f) => [f, f]))}${select('模様', 'pat', c.pat ?? '', PATTERNS)}
          ${field('体の色', 'body', hex(c.colors.body), { type: 'color' })}${field('腹の色', 'belly', hex(c.colors.belly), { type: 'color' })}${field('ひれの色', 'fin', hex(c.colors.fin), { type: 'color' })}${field('模様の色', 'mark', hex(c.mark ?? 0x222222), { type: 'color' })}</div>`
      : '';
    return `<h3>${esc(c.name)} <small>${c.id}</small></h3>
      ${base ? `<p class="ad-note">組み込みの値：レア度 ${RARITY_NAME[base.rarity]} ・ 体長 ${base.len}m ・ 集客力 ${base.appeal}</p>` : ''}
      <div class="ad-grid">
        ${field('名前', 'name', c.name)}
        ${select('レア度（カードの色）', 'rarity', c.rarity, RARITY_LIST.map((n) => [n, RARITY_NAME[n]]))}
        ${field('標準体長(m)', 'len', c.len, { type: 'number', step: 0.01, min: 0.01 })}
        ${field('集客力', 'appeal', c.appeal, { type: 'number', step: 0.1, min: 0 })}
        ${select('生息環境（水温）', 'zone', e.zone ?? '', ZONES)}
      </div>
      ${checks('季節（どれも選ばない＝通年）', 'season', SEASONS.map((s, i) => [String(i), s]), (c.seasons ?? []).map(String))}
      ${checks('漁法（採取地で捕るのに必要）', 'method', METHODS.map((m) => [m.id, m.name]), SPECIES_METHODS[c.id] ?? [])}
      ${checks('採取地・合同調査', 'pool', pools.map((p) => [p.id, p.name]), pools.filter((p) => p.pool.includes(c.id)).map((p) => p.id))}
      <label class="ad-field wide"><span>図鑑の解説</span><textarea data-f="note" rows="3">${esc(NOTES[c.id] ?? '')}</textarea></label>
      ${look}
      ${swimHtml(c)}
      <div class="ad-acts"><button id="ad-apply" class="primary">この内容にする</button>
        ${c.retired ? '<button id="ad-restore">削除を取り消す</button>' : '<button id="ad-remove" class="danger">この魚種を削除</button>'}</div>
      <p class="ad-note">削除しても、すでに持っているプレイヤーの在庫・展示は残ります（捕れなくなり、図鑑の対象から外れます）。</p>`;
  }

  bind(root) {
    if (this.editing) this._bindEditor(root);
    else this._bindList(root);
  }

  /** 絞り込みや分け方を変えて描き直す。一覧の途中にいたら、一覧の先頭へ戻す */
  _filter(set) {
    Object.assign(this, set);
    const lefts = [...document.querySelectorAll('.sp-genres')].map((el) => el.scrollLeft);
    this.changed();
    document.querySelectorAll('.sp-genres').forEach((el, i) => (el.scrollLeft = lefts[i] ?? 0));
    const top = document.getElementById('sp-list').getBoundingClientRect().top;
    const bar = Math.max(...['.sp-top', '.sp-genres'].map((x) => document.querySelector(x).getBoundingClientRect().bottom)); // 狭い画面はジャンルの1行だけが上に残る
    if (top < bar) window.scrollBy(0, top - bar);
  }

  /** 詳細を開く・閉じる（一覧は描き直さない）。上の詳細が閉じても、タップしたブロックは画面の同じ高さに残す */
  _pick(cell) {
    const [group, id] = cell.dataset.pick.split('|');
    const y = cell.getBoundingClientRect().top;
    this.sel = openCard(cell) ? id : null;
    this.group = group;
    window.scrollBy(0, cell.getBoundingClientRect().top - y);
    document.getElementById('sp-card')?.scrollIntoView({ block: 'nearest' });
  }

  _bindList(root) {
    const q = root.querySelector('#ad-q');
    const search = () => {
      if (q.value === this.q) return;
      this._filter({ q: q.value });
      const el = document.getElementById('ad-q');
      el.focus({ preventScroll: true });
      el.setSelectionRange(el.value.length, el.value.length);
    };
    // 日本語の変換中に描き直すと入力が途切れるので、確定してから絞り込む
    q.oninput = (e) => !e.isComposing && search();
    q.addEventListener('compositionend', search);
    root.querySelector('#ad-pool').onchange = (e) => this._filter({ pool: e.target.value });
    root.querySelector('.sp-top').addEventListener('click', (e) => {
      const b = e.target.closest('[data-genre], [data-mode]');
      if (b?.dataset.mode) this._filter({ mode: b.dataset.mode });
      else if (b) this._filter({ genre: b.dataset.genre === ALL ? ALL : nextGenre(this.genre, b.dataset.genre) });
    });
    root.querySelector('#sp-list').addEventListener('click', (e) => {
      const b = e.target.closest('[data-pick], [data-act="zk-place"], #sp-edit');
      if (!b) return;
      if (b.id === 'sp-edit') this._open(this.sel);
      else if (b.dataset.pick) this._pick(b);
      else this._filter({ pool: b.dataset.id.split('|')[0], q: '', genre: ALL, sel: null });
    });
    root.querySelector('#ad-new').onclick = () => this._add();
    pointCard(root);
  }

  /** 編集画面を開く */
  _open(id) {
    this.back = window.scrollY;
    Object.assign(this, { sel: id, editing: true, touched: false });
    this.changed();
    window.scrollTo(0, 0);
  }

  _bindEditor(root) {
    const edit = root.querySelector('.sp-form');
    bindSwim(edit, getCreature(this.sel));
    edit.addEventListener('input', (e) => (this.touched ||= e.target.id !== 'ad-swim-with'));
    edit.addEventListener('click', (e) => (this.touched ||= e.target.id === 'ad-swim-reset'));
    edit.querySelector('#sp-back').onclick = () => {
      if (this.touched && !confirm('「この内容にする」で確定していない変更があります。破棄して一覧に戻りますか？')) return;
      Object.assign(this, { editing: false, touched: false });
      this.changed();
      window.scrollTo(0, this.back);
    };
    edit.querySelector('#ad-apply').addEventListener('click', () => this._save(edit));
    edit.querySelector('#ad-remove')?.addEventListener('click', () => this._setRemoved(true));
    edit.querySelector('#ad-restore')?.addEventListener('click', () => this._setRemoved(false));
  }

  _save(root) {
    const c = getCreature(this.sel);
    const f = readFields(root);
    if (!f.name.trim()) return alert('名前を入力してください');
    if (!(f.len > 0)) return alert('体長は0より大きくしてください');
    const before = JSON.stringify(pruneConfig(this.state.cfg));
    const e = speciesEntry(this.state.cfg, c.id);
    Object.assign(e, { name: f.name.trim(), rarity: +f.rarity, len: +f.len, appeal: +f.appeal || 0, zone: f.zone, note: f.note.trim() });
    delete e.xp;
    e.seasons = readChecks(root, 'season').map(Number);
    e.methods = readChecks(root, 'method');
    const { swim, beh } = readSwim(root.querySelector('#ad-swim'), c);
    for (const [k, v] of [['swim', swim], ['beh', beh]]) if (v) e[k] = v; else delete e[k];
    if (c.added) {
      Object.assign(e, { form: f.form, pat: f.pat, colors: { body: unhex(f.body), belly: unhex(f.belly), fin: unhex(f.fin) }, mark: unhex(f.mark) });
      if (!e.methods.length) e.methods = ['setnet'];
    }
    const chosen = new Set(readChecks(root, 'pool'));
    for (const p of allPools()) if (chosen.has(p.id) !== p.pool.includes(c.id)) setInPool(this.state.cfg, p.id, c.id, chosen.has(p.id));
    const same = JSON.stringify(pruneConfig(this.state.cfg)) === before;
    this.touched = false;
    this.changed();
    toast(same ? `${f.name.trim()}：変更はありません` : `${f.name.trim()} の内容を確定しました。全プレイヤーへは画面下の「保存して全プレイヤーに反映」で公開されます`, same ? 'info' : 'ok');
  }

  _setRemoved(on) {
    const c = getCreature(this.sel);
    if (on && !confirm(`${c.name} を削除しますか？（あとで取り消せます）`)) return;
    speciesEntry(this.state.cfg, c.id).removed = on;
    this.changed();
  }

  _add() {
    const name = prompt('新しい魚種の名前（和名）');
    if (!name?.trim()) return;
    const id = prompt('id（英小文字・数字・_。例：kumanomi2）')?.trim();
    if (!id) return;
    if (!validId(id)) return alert('id は英小文字で始まる2〜31文字（英小文字・数字・_）にしてください');
    if (idTaken(id)) return alert('その id はすでに使われています');
    this.state.cfg.added ??= [];
    this.state.cfg.added.push({ id, name: name.trim(), form: 'perch', len: 0.2, rarity: 1, appeal: 1, colors: { body: 0x8a8a8a, belly: 0xe0e0e0, fin: 0x6a6a6a }, methods: ['setnet', 'diving'] });
    Object.assign(this, { q: '', pool: '', genre: ALL, group: null });
    this._open(id);
  }
}
