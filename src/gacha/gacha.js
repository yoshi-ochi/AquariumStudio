import { getCreature } from '../expedition/creatureData.js';
import { PITY, TEN_MIN_RARITY, poolOf, sharesOf } from './gachaData.js';
import { pickRarity, tiersOf } from './gachaRates.js';

/**
 * 生き物ガチャの抽選と天井。引いた生き物はその場で在庫と図鑑に入る。
 * state = { pity: { 区分: ★4が出ずに引いた回数 }, pulls: { 区分: 累計回数 }, eggs: [{ id, … }] }
 * eggs は、ふ化待ちがあったころ（2026-12 まで）の卵。セーブに残っていれば releaseEggs で渡す（新しくは増えない）。
 * 抽選の乱数は外から渡す（有償ダイヤを使う回はサーバーの乱数。purchases.js）。1回につき2つ使う。
 */
export class Gacha extends EventTarget {
  constructor({ expeditions, getPool = poolOf }) {
    super();
    Object.assign(this, { expeditions, getPool });
    this.state = Gacha.emptyState();
  }

  static emptyState() {
    return { pity: {}, pulls: {}, eggs: [] };
  }

  pityLeft(cat) {
    return PITY - (this.state.pity[cat] ?? 0);
  }

  /** 同じレア度の中から1種（出にくい種の割合は gachaData.js の sharesOf） */
  _pickSpecies(list, u) {
    let x = u;
    const i = sharesOf(list).findIndex((p) => (x -= p) < 0);
    return list[i < 0 ? list.length - 1 : i];
  }

  /**
   * count 回引く（1 か 10）。rand は 2×count 個の 0〜1 の乱数。在庫と図鑑に加えて、結果 [{ id, rarity }] を引いた順に返す
   */
  pull(cat, count, rand) {
    const pool = this.getPool(cat);
    if (!pool.length || rand.length < count * 2) return [];
    const st = this.state;
    const out = [];
    const tiers = tiersOf(cat, pool.map((c) => c.rarity));
    const top = tiers.at(-1).rarity;
    for (let i = 0; i < count; i++) {
      const [u1, u2] = [rand[i * 2], rand[i * 2 + 1]];
      st.pity[cat] = (st.pity[cat] ?? 0) + 1;
      let rarity;
      if (st.pity[cat] >= PITY) rarity = top; // 天井
      else if (count === 10 && i === count - 1 && !out.some((o) => o.rarity >= TEN_MIN_RARITY)) rarity = pickRarity(tiers.filter((t) => t.rarity >= Math.min(TEN_MIN_RARITY, top)), u1); // 10連の確定枠
      else rarity = pickRarity(tiers, u1);
      if (rarity >= top) st.pity[cat] = 0;
      const list = pool.filter((c) => c.rarity === rarity);
      const c = this._pickSpecies(list, u2);
      out.push({ id: c.id, rarity });
    }
    st.pulls[cat] = (st.pulls[cat] ?? 0) + count;
    this._give(out.map((o) => o.id));
    this._emit();
    return out;
  }

  /** 在庫と図鑑へ入れる */
  _give(ids) {
    const n = {};
    for (const id of ids) n[id] = (n[id] ?? 0) + 1;
    this.expeditions.discoverMany(n);
  }

  /** ふ化待ちだったころの卵を全部渡し、生き物の id を返す（まだ端末に無い種の卵は、次に読み込むまで残す） */
  releaseEggs() {
    const ids = this.state.eggs.filter((e) => getCreature(e.id)).map((e) => e.id);
    if (!ids.length) return [];
    this.state.eggs = this.state.eggs.filter((e) => !getCreature(e.id));
    this._give(ids);
    this._emit();
    return ids;
  }

  toJSON() {
    return { ...this.state, eggs: [...this.state.eggs] };
  }

  fromJSON(data) {
    const s = { ...Gacha.emptyState(), ...(data ?? {}) };
    s.eggs = Array.isArray(s.eggs) ? s.eggs.filter((e) => e?.id) : [];
    this.state = s;
    this._emit();
  }

  _emit() {
    this.dispatchEvent(new Event('change'));
  }
}
