import { CREATURES, RARITY_NAME, getCreature, activeCreatures } from '../expedition/creatureData.js';
import { PLANNED } from '../expedition/speciesRoster.js';
import { AQUARIUMS, SPECIES_PER_AQUARIUM } from '../stamps/aquariums.js';
import { aquariumEntry } from './adminState.js';
import { esc } from './adminUi.js';

const planned = (id) => PLANNED.find((p) => p.id === id);
const nameOf = (id) => getCreature(id)?.name ?? planned(id)?.name ?? id;

/**
 * 水族館スタンプタブ：水族館ごとの2種（1種目がスタンプ限定、2種目はほかでも手に入る種）と判定の半径。
 * 1種目に置いた種は採取地・合同調査・卵ガチャに入らず、図鑑・目標の発見数に数えない。種の名前やレア度は「魚種」タブで直す。
 */
export class StampsTab {
  constructor(state, changed) {
    Object.assign(this, { state, changed });
  }

  html() {
    return `<p class="ad-note">代表種は館ごとに${SPECIES_PER_AQUARIUM}種で固定です。1種目がその館だけのスタンプ限定（ほかの館には置かない）、2種目はほかでも手に入る種です（理由と出典は docs/stamps-species.md）。n 回目の来館で、モデルのある種のうち n 番目（一巡したら最初から）をわたします。モデル待ちの種は飛ばし、もらえる種が無い館はコインだけです。同じ館は1日1回、ほかの館は同じ日でも押せます。</p>
      ${this._limited()}${AQUARIUMS.map((a) => this._aquarium(a)).join('')}`;
  }

  /** スタンプ限定種の一覧（各館の1種目。ここでは変えられない） */
  _limited() {
    const on = CREATURES.filter((c) => c.visit && !c.retired);
    const chips = on.map((c) => `<span class="ad-chip r${c.rarity}">${esc(c.name)}<small>${RARITY_NAME[c.rarity]}</small></span>`).join('');
    return `<section class="ad-card"><h3>スタンプ限定種 ${on.length}種</h3>
      <p class="ad-note">各館の1種目が自動で限定になり、採取地・合同調査・卵ガチャから外れ、図鑑・目標の発見数と達成報酬に数えません。1種目から外した種は、採取地の「魚種」に足すと捕れるようになります。</p>
      <div class="ad-chips">${chips || '<span class="ad-note">いません</span>'}</div></section>`;
  }

  _aquarium(a) {
    const chips = a.species.map((id, i) => {
      const c = getCreature(id);
      const tag = c ? `${RARITY_NAME[c.rarity]}${i ? '' : '・限定'}` : planned(id) ? `モデル待ち${i ? '' : '・限定'}` : '不明';
      const up = i ? `<button data-up="${a.id}:${i}" aria-label="${esc(nameOf(id))}を前へ" title="前へ">◀</button>` : '';
      return `<span class="ad-chip ${c ? `r${c.rarity}` : ''}">${i + 1}. ${esc(nameOf(id))}<small>${tag}</small>${up}<button data-drop="${a.id}:${i}" aria-label="${esc(nameOf(id))}を外す">×</button></span>`;
    }).join('');
    const options = [
      ...activeCreatures().filter((c) => !a.species.includes(c.id) && !c.visit && !c.gacha && !c.promo).map((c) => `<option value="${c.id}">${esc(c.name)}（${RARITY_NAME[c.rarity]}）</option>`),
      ...PLANNED.filter((p) => !getCreature(p.id) && !p.gacha && !a.species.includes(p.id)).map((p) => `<option value="${p.id}">${esc(p.name)}（モデル待ち）</option>`),
    ].join('');
    return `<section class="ad-card"><h3>${esc(a.name)} <small>${esc(a.pref)}</small></h3>
      <div class="ad-bar"><label>判定の半径(km) <input type="number" data-r="${a.id}" value="${a.r}" step="0.1" min="0.1" max="5"></label>
      <span class="ad-note">位置 ${a.lat}, ${a.lon}（位置の誤差は最大300m まで半径に足す）</span></div>
      <h4>もらえる種 ${a.species.length}種 <small>来館の順</small></h4><div class="ad-chips">${chips || '<span class="ad-note">いません（コインだけ）</span>'}</div>
      ${a.species.length < SPECIES_PER_AQUARIUM ? `<div class="ad-bar"><select data-add="${a.id}"><option value="">生き物を加える…</option>${options}</select></div>` : '<p class="ad-note">替えるときは、先に1種を外します。</p>'}</section>`;
  }

  _set(id, species) {
    aquariumEntry(this.state.cfg, id).species = species;
    this.changed();
  }

  bind(root) {
    const list = (id) => [...AQUARIUMS.find((a) => a.id === id).species];
    root.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.drop) {
        const [id, i] = b.dataset.drop.split(':');
        const s = list(id);
        s.splice(+i, 1);
        this._set(id, s);
      } else if (b.dataset.up) {
        const [id, i] = b.dataset.up.split(':');
        const s = list(id);
        [s[+i - 1], s[+i]] = [s[+i], s[+i - 1]];
        this._set(id, s);
      }
    };
    for (const sel of root.querySelectorAll('[data-add]')) {
      sel.onchange = () => sel.value && this._set(sel.dataset.add, [...list(sel.dataset.add), sel.value]);
    }
    for (const inp of root.querySelectorAll('[data-r]')) {
      inp.onchange = () => {
        const r = +inp.value;
        if (!(r >= 0.1 && r <= 5)) return alert('半径は 0.1〜5km にしてください');
        aquariumEntry(this.state.cfg, inp.dataset.r).r = r;
        this.changed();
      };
    }
  }
}
