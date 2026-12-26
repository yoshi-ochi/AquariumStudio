import { getDef } from '../tanks/tankData.js';
import { PITY, TEN_MIN_RARITY } from '../gacha/gachaData.js';
import { DECOR, machineOfPrize } from './decorThemes.js';
import { pickRarity, tiersOf } from '../gacha/gachaRates.js';
import { SKINS, SKIN_KINDS, GACHA_OBJECTS, DUP_COINS, BIGWOOD_DIA, byCount, skinKey, objKey } from './decorData.js';
import { t } from '../i18n/i18n.js';

const PRIZES = [
  ...Object.entries(SKINS).flatMap(([kind, list]) => list.filter((s) => !s.free).map((s) => ({ key: skinKey(kind, s.id), rarity: s.rarity, name: t('{0}：{1}', [SKIN_KINDS[kind], s.name]), chip: s.chip }))),
  ...GACHA_OBJECTS.map((o) => ({ key: objKey(o.id), rarity: o.rarity, name: getDef(o.id).name })),
];
/** 内装ガチャに入っている景品 [{ key, rarity, name, machine }]（machine：出る台。decorThemes.js） */
export const DECOR_POOL = PRIZES.map((p) => ({ ...p, machine: machineOfPrize(p.key) }));

/**
 * 内装の持ち物：ガチャで出たデザイン・館内オブジェと、ダイヤで解放した大型流木。
 * ガチャの景品は当たった数だけ持ち、持っている数まで使える（置くのは無料、撤去・付け替えで戻る）。
 * （decorData.js の COUNT_FROM までは、以前の「解放」のまま）
 * 使っている数は保存せず、館内の物から数える（getUse）。大型流木は解放で、何個でも使える（置くときはコイン）。
 * state = { counts: { key: 持っている数 }, pity, themePity: { 台: 回数 }, pulls }（天井は台ごとに数える。pity はテーマなしの台）
 */
export class Decor extends EventTarget {
  /** getUse：館内で使っている数 { key: 数 } を返す（decorUse.js） */
  constructor({ economy, wallet, getUse = () => ({}) }) {
    super();
    Object.assign(this, { economy, wallet, getUse });
    this.state = { counts: {}, pity: 0, themePity: {}, pulls: 0 };
  }

  /** 持っている数（使っている分も含む） */
  count(key) {
    return this.state.counts[key] ?? 0;
  }

  /** まだ使っていない数（在庫） */
  left(key) {
    if (!byCount()) return Infinity;
    return Math.max(0, this.count(key) - (this.getUse()[key] ?? 0));
  }

  /** まだ置いていない館内オブジェの数 */
  leftDef(def) {
    return this.left(objKey(def.id));
  }

  owns(key) {
    return this.count(key) > 0;
  }

  /** 持っている物の種類の数 */
  get kinds() {
    return Object.keys(this.state.counts).length;
  }

  /** 選べるデザイン。left は在庫の数（標準のデザインは null ＝ 何個でも） */
  ownedSkins(kind) {
    return SKINS[kind]
      .filter((s) => s.free || this.owns(skinKey(kind, s.id)))
      .map((s) => ({ ...s, left: s.free || !byCount() ? null : this.left(skinKey(kind, s.id)) }));
  }

  /** そのデザインをもう1つ使えるか */
  canUseSkin(kind, id) {
    const s = this.ownedSkins(kind).find((x) => x.id === id);
    return !!s && (s.left == null || s.left > 0);
  }

  /** 置ける定義か（解放が要る物は解放済みのときだけ） */
  ownsDef(def) {
    return !def.unlock || this.owns(objKey(def.id));
  }

  /** ダイヤで解放する（大型流木） */
  async unlockWithDia(def) {
    if (def.unlock !== 'dia' || this.ownsDef(def)) return false;
    if (!(await this.wallet.pay(def.diaPrice ?? BIGWOOD_DIA, `unlock:${def.id}`))) return false;
    this._own(objKey(def.id));
    return true;
  }

  /** 課金などでまとめて解放する */
  grant(keys) {
    for (const k of keys) this._own(k);
  }

  _own(key) {
    this.state.counts[key] ??= 1;
    this._emit();
  }

  /**
   * 使っている数が持っている数より多ければ、その数まで増やす。
   * 以前は「解放」で何個でも置けたので、置いてある物がそのまま残るようにする（読み込みのたびに呼ぶ）
   */
  coverUse() {
    if (!byCount()) return;
    const use = this.getUse();
    for (const { key } of DECOR_POOL) if ((use[key] ?? 0) > this.count(key)) this.state.counts[key] = use[key];
    this._emit();
  }

  _pity(id) {
    return id === DECOR ? this.state.pity : this.state.themePity[id] ?? 0;
  }

  _setPity(id, n) {
    if (id === DECOR) this.state.pity = n;
    else this.state.themePity[id] = n;
  }

  /** その台の天井までの残り */
  pityLeft(id) {
    return PITY - this._pity(id);
  }

  /** その台（id）を count 回引く（rand は 2×count 個）。結果 [{ key, rarity, name, chip, isNew, coins }]（同じ物が出たら数が増える。COUNT_FROM まではコインに替わり、coins に入る） */
  pull(id, count, rand) {
    const pool = poolIn(id);
    const tiers = decorTiers(id);
    const top = tiers.at(-1).rarity;
    const out = [];
    for (let i = 0; i < count; i++) {
      const [u1, u2] = [rand[i * 2], rand[i * 2 + 1]];
      this._setPity(id, this._pity(id) + 1);
      let rarity;
      if (this._pity(id) >= PITY) rarity = top;
      else if (count === 10 && i === count - 1 && !out.some((o) => o.rarity >= TEN_MIN_RARITY)) rarity = pickRarity(tiers.filter((t) => t.rarity >= Math.min(TEN_MIN_RARITY, top)), u1);
      else rarity = pickRarity(tiers, u1);
      if (rarity >= top) this._setPity(id, 0);
      const list = pool.filter((p) => p.rarity === rarity);
      const prize = list[Math.min(list.length - 1, Math.floor(u2 * list.length))];
      const isNew = !this.owns(prize.key);
      const coins = isNew || byCount() ? 0 : DUP_COINS[rarity];
      if (coins) this.economy.earn(coins);
      else this.state.counts[prize.key] = this.count(prize.key) + 1;
      out.push({ ...prize, isNew, coins });
    }
    this.state.pulls += count;
    this._emit();
    return out;
  }

  toJSON() {
    // owned は、まだ更新していないアプリが読むために残す
    return { ...this.state, counts: { ...this.state.counts }, themePity: { ...this.state.themePity }, owned: Object.keys(this.state.counts) };
  }

  fromJSON(data) {
    const counts = {};
    for (const [key, n] of Object.entries(data?.counts ?? {})) if (n > 0) counts[key] = Math.floor(n);
    // 以前の保存（解放した物の一覧だけ）は1個ずつ持っていることにする
    for (const key of Array.isArray(data?.owned) ? data.owned : []) counts[key] ??= 1;
    this.state = { counts, pity: data?.pity ?? 0, themePity: { ...data?.themePity }, pulls: data?.pulls ?? 0 };
    this._emit();
  }

  _emit() {
    this.dispatchEvent(new Event('change'));
  }
}

const poolIn = (id) => DECOR_POOL.filter((p) => p.machine === id);
const decorTiers = (id) => tiersOf(id, poolIn(id).map((p) => p.rarity));
/** 出る確率の表 [{ rarity, rate, items: [{ key, chip, name, rate }] }] */
export function decorOdds(id) {
  return decorTiers(id).map(({ rarity: r, rate }) => {
    const list = poolIn(id).filter((p) => p.rarity === r);
    return { rarity: r, rate, items: list.map((p) => ({ key: p.key, chip: p.chip, name: p.name, rate: rate / list.length })) };
  });
}
