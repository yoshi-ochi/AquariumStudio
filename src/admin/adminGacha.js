import { CREATURES, RARITY_NAME, getCreature } from '../expedition/creatureData.js';
import { CATS, MIN_SPECIES, canPull, isOpen, oddsOf, poolOf } from '../gacha/gachaData.js';
import { allMachines, stateOf } from '../gacha/gachaMachines.js';
import { DECOR_THEMES, isDecor, themeOf } from '../decor/decorThemes.js';
import { DECOR_POOL } from '../decor/decor.js';
import { addLimited, machineEntry, removeLimited } from './gachaState.js';
import { bindRates, ratesHtml } from './adminGachaRates.js';
import { esc, toLocal, fromLocal } from './adminUi.js';

const STATE = { on: '公開中', hidden: '非表示', before: '開始前', after: '終了' };
/** 演出と帯の景色（src/ui/gachaScenes.js） */
const SCENES = [['bird', '草原（空から落ちる）'], ['reptile', '荒野（土から出る）'], ['mammal', 'ジャングル（茂みから跳び出す）'], ['land', '夕方の草原（茂みから跳び出す）'], ['fish', '海（水面から出る）'], ['amphibian', 'ハスの池（水面から出る）'], ['decor', '部屋（箱が落ちる）'], ...DECOR_THEMES.map((m) => [m.id, `${m.name}の景色（箱が落ちる）`])];
const nameOf = (m) => (m.limited ? m.name : isDecor(m.id) ? themeOf(m.id)?.name ?? 'テーマなしガチャ' : `${CATS[m.id].name}ガチャ`);
const local = (ms) => (ms ? toLocal(new Date(ms).toISOString()) : '');

/**
 * ガチャタブ：常設のガチャの非表示・期間と、期間限定のガチャ（名前・説明・景色・出る種・期間）。
 * 排出率の表は adminGachaRates.js。天井はどのガチャも同じ。値段は生き物がダイヤ（src/gacha/gachaData.js）、内装がコイン（src/decor/decorData.js）。
 */
export class GachaTab {
  constructor(state, changed) {
    Object.assign(this, { state, changed });
    this.opened = new Set(); // 「実際の確率」を開いているガチャ
  }

  html() {
    const list = allMachines();
    const base = list.filter((m) => !m.limited);
    const limited = list.filter((m) => m.limited);
    return `<section class="ad-card"><h3>常設のガチャ</h3>
      <p class="ad-note">いつでも引けます。非表示にするか、期間を決めるとその間だけ並びます（日本時間。空欄なら始まり・終わりなし）。変更は、保存したあとにゲームを起動した人から反映されます。</p>
      <div class="ad-scroll"><table class="ad-table"><thead><tr><th>ガチャ</th><th>状態</th><th>出る種</th><th>非表示</th><th>始まり</th><th>終わり</th></tr></thead><tbody>${base.map((m) => this._row(m)).join('')}</tbody></table></div></section>
      ${ratesHtml(this.state.cfg, list, nameOf, this.opened)}
      <section class="ad-card"><h3>期間限定のガチャ ${limited.length}件</h3>
      <p class="ad-note">期間の間だけ、一覧のいちばん上に「期間限定」と残り時間つきで並びます。値段・天井は常設と同じで、天井はガチャごとに数えます。排出率は上の表で決めます。</p>
      <div class="ad-acts"><button data-new class="primary">期間限定のガチャを追加</button></div></section>
      ${limited.map((m) => this._limited(m)).join('')}
      <datalist id="gc-names">${CREATURES.filter(canPull).map((c) => `<option value="${esc(c.name)}">${RARITY_NAME[c.rarity]}</option>`).join('')}</datalist>`;
  }

  _state(m) {
    const s = stateOf(m);
    return s === 'on' && !isDecor(m.id) && !isOpen(m.id) ? `近日登場<small>${m.limited ? '出る種がいません' : `モデルのある種が${MIN_SPECIES}種で引けます`}</small>` : STATE[s];
  }

  _dates(m) {
    const input = (k) => `<input type="datetime-local" data-g="${m.id}:${k}" value="${local(m[k])}" aria-label="${esc(nameOf(m))}の${k === 'from' ? '始まり' : '終わり'}">`;
    return [input('from'), input('until')];
  }

  _hidden(m) {
    return `<input type="checkbox" data-g="${m.id}:hidden" ${m.hidden ? 'checked' : ''} aria-label="${esc(nameOf(m))}を非表示">`;
  }

  _row(m) {
    const [from, until] = this._dates(m);
    return `<tr><td>${esc(nameOf(m))}</td><td>${this._state(m)}</td><td>${isDecor(m.id) ? `${DECOR_POOL.filter((p) => p.machine === m.id).length}点` : `${poolOf(m.id).length}種`}</td><td>${this._hidden(m)}</td><td>${from}</td><td>${until}</td></tr>`;
  }

  _limited(m) {
    const e = machineEntry(this.state.cfg, m.id);
    const [from, until] = this._dates(m);
    const text = (label, k, max) => `<label class="ad-field wide"><span>${label}</span><input data-g="${m.id}:${k}" value="${esc(e[k])}" maxlength="${max}"></label>`;
    const chips = m.species.map((id) => {
      const c = getCreature(id);
      return `<span class="ad-chip ${c ? `r${c.rarity}` : ''}">${esc(c?.name ?? id)}<small>${c ? RARITY_NAME[c.rarity] : '不明'}${c && !canPull(c) ? '・出せません' : ''}</small><button data-drop="${m.id}:${id}" aria-label="${esc(c?.name ?? id)}を外す">×</button></span>`;
    });
    const odds = isOpen(m.id) ? oddsOf(m.id).map((t) => `${RARITY_NAME[t.rarity]} ${+t.rate.toFixed(2)}%（${t.species.length}種）`).join(' ・ ') : '出る種を足すと表示します';
    return `<section class="ad-card"><h3>${esc(m.name)} <small>${this._state(m)}</small></h3>
      <div class="ad-grid">${text('名前', 'name', 24)}${text('名前（英語・任意）', 'nameEn', 40)}${text('説明', 'text', 120)}${text('説明（英語・任意）', 'textEn', 200)}${text('名前（繁体字・任意）', 'nameZh', 24)}${text('説明（繁体字・任意）', 'textZh', 120)}${text('名前（韓国語・任意）', 'nameKo', 24)}${text('説明（韓国語・任意）', 'textKo', 120)}${text('名前（スペイン語・任意）', 'nameEs', 40)}${text('説明（スペイン語・任意）', 'textEs', 200)}${text('名前（タイ語・任意）', 'nameTh', 40)}${text('説明（タイ語・任意）', 'textTh', 200)}
      <label class="ad-field"><span>景色と演出</span><select data-g="${m.id}:scene">${SCENES.map(([v, t]) => `<option value="${v}" ${m.scene === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="ad-field"><span>始まり（日本時間）</span>${from}</label><label class="ad-field"><span>終わり（日本時間）</span>${until}</label></div>
      <h4>出る種 ${m.species.length}種 <small>${odds}</small></h4><div class="ad-chips">${chips.join('') || '<span class="ad-note">いません</span>'}</div>
      <div class="ad-bar"><input data-add="${m.id}" list="gc-names" placeholder="生き物の名前で足す" aria-label="足す生き物の名前">
      <select data-group="${m.id}" aria-label="まとめて足す"><option value="">区分ごと足す…</option>${Object.entries(CATS).map(([id, c]) => `<option value="${id}">${c.name}（${poolOf(id).length}種）</option>`).join('')}</select></div>
      <div class="ad-acts"><label>${this._hidden(m)} 非表示</label><button data-del="${m.id}" class="danger">このガチャを削除</button></div></section>`;
  }

  _add(id, species) {
    const e = machineEntry(this.state.cfg, id);
    e.species = [...new Set([...(e.species ?? []), ...species])];
    this.changed();
  }

  bind(root) {
    bindRates(root, this.state.cfg, this.opened, this.changed);
    root.onclick = (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      const { cfg } = this.state;
      if ('new' in b.dataset) addLimited(cfg);
      else if (b.dataset.drop) {
        const [id, sp] = b.dataset.drop.split(':');
        const e = machineEntry(cfg, id);
        e.species = e.species.filter((x) => x !== sp);
      } else if (b.dataset.del) {
        if (!confirm('この期間限定ガチャを削除しますか？（引いた人の生き物は残ります）')) return;
        removeLimited(cfg, b.dataset.del);
      } else return;
      this.changed();
    };
    for (const el of root.querySelectorAll('[data-g]')) {
      el.onchange = () => {
        const [id, k] = el.dataset.g.split(':');
        machineEntry(this.state.cfg, id)[k] = k === 'hidden' ? el.checked : k === 'from' || k === 'until' ? Date.parse(fromLocal(el.value)) || null : el.value.trim();
        this.changed();
      };
    }
    for (const el of root.querySelectorAll('[data-add]')) {
      el.onchange = () => {
        const c = CREATURES.find((x) => canPull(x) && x.name === el.value.trim());
        if (c) this._add(el.dataset.add, [c.id]);
        else if (el.value.trim()) alert('その名前の、ガチャに出せる生き物が見つかりません');
      };
    }
    for (const el of root.querySelectorAll('[data-group]')) el.onchange = () => el.value && this._add(el.dataset.group, poolOf(el.value).map((c) => c.id));
  }
}
