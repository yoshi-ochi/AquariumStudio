import { RARITY_NAME } from '../expedition/creatureData.js';
import { DECOR_POOL, decorOdds } from '../decor/decor.js';
import { DECOR_IDS, themeOf } from '../decor/decorThemes.js';
import { getDef } from '../tanks/tankData.js';
import { picture } from '../ui/rewardBlocks.js';
import { DecorPreview } from './decorPreview.js';
import { esc } from './adminUi.js';

/**
 * 内装一覧タブ：内装ガチャの景品をブロックで並べる（ガチャの台ごと・レア度の色はゲーム内と同じ）。見るだけで、編集はしない。
 * ブロックを押すと、右の試し見で形を回して見られる。画像は配信サムネイル（開発中は手元の public/thumbs/）。
 */
const LOCAL = '../../public/thumbs/';
const THUMB = import.meta.env.DEV ? new URL(LOCAL, import.meta.url).href : /github\.io$/.test(location.hostname) ? '../thumbs/' : 'https://yoshi-ochi.github.io/AquariumStudio/thumbs/';
const RARITIES = [[0, 'すべて'], ...[1, 2, 3, 4].map((r) => [r, RARITY_NAME[r]])];
const nameOf = (id) => themeOf(id)?.name ?? 'テーマなしガチャ';
/** 景品の形：館内オブジェはその物、水槽台・説明プレートのデザインは代表の1つに塗る。天井照明は形が部屋の側にあるので無い */
const SKIN_DEF = { stand: 'stand60', plate: 'infoPlate' };
function shapeOf(key) {
  const [type, a, b] = key.split(':');
  if (type === 'obj') return { def: getDef(a) };
  return SKIN_DEF[a] ? { def: getDef(SKIN_DEF[a]), skin: b } : null;
}

export class DecorTab {
  constructor(rerender) {
    Object.assign(this, { rerender, machine: 'all', rarity: 0, q: '', focus: null, preview: null });
  }

  _shown() {
    const q = this.q.trim().toLowerCase();
    return DECOR_POOL.filter((p) => (!this.rarity || p.rarity === this.rarity) && (!q || p.name.toLowerCase().includes(q) || p.key.toLowerCase().includes(q)));
  }

  _cell(p) {
    const img = p.key.startsWith('obj:') ? `<img src="${THUMB}d_${esc(p.key.slice(4))}.webp" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : `<span class="am-icon">${picture({ kind: 'decor', key: p.key, chip: p.chip }, new Map())}</span>`;
    return `<button class="am-cell r${p.rarity} ${this.focus === p.key ? 'sel' : ''}" data-key="${esc(p.key)}" title="${esc(p.name)}（${RARITY_NAME[p.rarity]}）">${img}<small>${esc(p.name)}</small></button>`;
  }

  html() {
    const base = this._shown();
    const count = (id) => base.filter((p) => id === 'all' || p.machine === id).length;
    const tabs = ['all', ...DECOR_IDS].map((id) => `<button data-machine="${id}" class="${this.machine === id ? 'active' : ''}">${id === 'all' ? 'すべて' : esc(nameOf(id))}<small>${count(id)}</small></button>`).join('');
    const sections = (this.machine === 'all' ? DECOR_IDS : [this.machine])
      .map((id) => [id, base.filter((p) => p.machine === id).sort((a, b) => b.rarity - a.rarity)])
      .filter(([, list]) => list.length)
      .map(([id, list]) => `<h4>${esc(nameOf(id))} <small>${list.length}点</small></h4><div class="am-grid">${list.map((p) => this._cell(p)).join('')}</div>`)
      .join('');
    return `<div class="ad-split"><section class="ad-card"><h3>内装一覧 <small>${DECOR_POOL.length}点（内装ガチャの景品）</small></h3>
      <p class="ad-note">ブロックを押すと、形を回して見られます。出る確率は「ガチャ」タブで変えられます。</p>
      <div class="ad-bar"><input id="dc-q" placeholder="名前・id で検索" value="${esc(this.q)}"></div>
      <div class="ad-chips ad-cats" id="dc-machine">${tabs}</div>
      <div class="ad-chips" id="dc-rar">${RARITIES.map(([r, t]) => `<button data-rar="${r}" class="${this.rarity === r ? 'active' : ''}">${t}</button>`).join('')}</div>
      <div class="am-list">${sections || '<p class="ad-note">該当する物がありません。</p>'}</div></section>
      <section class="ad-card am-side">${this._side()}</section></div>`;
  }

  _side() {
    const p = DECOR_POOL.find((x) => x.key === this.focus);
    if (!p) return '<h3>試し見</h3><p class="ad-note">ブロックを押すと、ここに出ます。</p>';
    const rate = decorOdds(p.machine).flatMap((t) => t.items).find((x) => x.key === p.key)?.rate;
    const shape = shapeOf(p.key);
    const s = p.key.startsWith('obj:') && shape.def.size;
    const facts = [nameOf(p.machine), rate == null ? '出ません（排出率0%）' : `出る確率 ${+rate.toFixed(2)}%`, s && `幅${s.w}×奥行${s.d}×高さ${s.h}m`, s && shape.def.walk && 'くぐれる', p.key].filter(Boolean);
    return `<h3>${esc(p.name)} <i>${RARITY_NAME[p.rarity]}</i></h3>
      ${shape ? '<div class="ad-swim-view" id="dc-view"></div>' : '<p class="ad-note">天井照明の形は、ゲームの部屋の編集で確かめてください。</p>'}
      <p class="ad-note">${facts.map(esc).join('・')}</p>`;
  }

  bind(root) {
    const pick = (sel, attr, fn) => root.querySelector(sel)?.addEventListener('click', (e) => {
      const b = e.target.closest(`[data-${attr}]`);
      if (b) fn(b.dataset[attr]), this.rerender();
    });
    pick('#dc-machine', 'machine', (v) => (this.machine = v));
    pick('#dc-rar', 'rar', (v) => (this.rarity = +v));
    pick('.am-list', 'key', (v) => {
      this.focus = v;
      // 狭い画面では試し見が一覧の下に来るので、そこまで動かす（描き直しのあと）
      if (matchMedia('(max-width: 900px)').matches) requestAnimationFrame(() => document.querySelector('.am-side')?.scrollIntoView({ block: 'center' }));
    });
    const qi = root.querySelector('#dc-q');
    qi.oninput = (e) => {
      if (e.isComposing) return; // 変換の途中で描き直さない
      this.q = qi.value;
      this.rerender();
      const el = document.getElementById('dc-q');
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    };
    qi.addEventListener('compositionend', () => qi.oninput({}));
    const view = root.querySelector('#dc-view');
    if (!view) return;
    const { def, skin } = shapeOf(this.focus);
    this.preview ??= new DecorPreview();
    this.preview.show(def, skin);
    this.preview.mount(view);
  }
}
