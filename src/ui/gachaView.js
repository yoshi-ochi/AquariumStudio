import { CATS, PRICE, PITY, machinesAt, isOpen, oddsOf } from '../gacha/gachaData.js';
import { RARITY_NAME, getCreature } from '../expedition/creatureData.js';
import { fmtLeft } from '../management/buildTimes.js';
import { pickBoost } from './boostPicker.js';
import { dia, diaBtn } from './currency.js';
import { decorOdds } from '../decor/decor.js';
import { byCount } from '../decor/decorData.js';
import { keyOf } from './rewardBlocks.js';
import { gain } from './rewardReveal.js';
import { playGacha } from './gachaMotion.js';
import { t as tr } from '../i18n/i18n.js';

/** 同じ物をまとめて数を足す（並び順は最初に出た順） */
const merge = (entries) => {
  const out = [];
  for (const e of entries) {
    const hit = out.find((x) => keyOf(x) === keyOf(e));
    if (hit) hit.n += 1;
    else out.push({ ...e, n: 1 });
  }
  return out;
};

const RARITY_COLOR = { 1: '#5cb85c', 2: '#3a8ad8', 3: '#9a5ad0', 4: '#d8a400' };
const egg = (cat, rarity) => `<i class="gc-egg" style="--egg:${CATS[cat].egg};--ring:${RARITY_COLOR[rarity] ?? '#9aa'}"></i>`;
const pct = (n) => `${n >= 1 ? n.toFixed(1) : n.toFixed(2)}%`;

/**
 * 卵ガチャ：並んでいる台・確率の表示・天井・卵のふ化。
 * 卵のレア度は引いたときに分かり、中身（種）はかえるまで分からない。
 */
export class GachaView {
  constructor({ gacha, decor, wallet, items, purchases, previews, toast, onChange }) {
    Object.assign(this, { gacha, decor, wallet, items, purchases, previews, toast, onChange });
    this.odds = null; // 確率を開いている区分
    this.busy = false;
  }

  /** 開封の演出を見せてから、結果を獲得アイテム一覧で出す（ガチャの画面には結果を出さない） */
  async _show(motion, entries) {
    await playGacha(motion);
    gain(entries);
  }

  html() {
    const now = Date.now();
    const machines = machinesAt(now).map(({ cat, until }) => this._machine(cat, until, now)).join('');
    return `<p class="gs-empty">${tr('卵ガチャでしか手に入らない生き物がいます。海獣はいつでも引けます。ほかは2台が並び、3日ごとに1台が入れ替わります。')}</p>${machines}${this._eggs(now)}${this.decor ? this._decor() : ''}`;
  }

  _machine(cat, until, now) {
    const c = CATS[cat];
    const head = `<div class="st-head"><b>${egg(cat, 4)} ${c.name}</b><small>${until ? tr('入れ替わりまで {0}', [fmtLeft((until - now) / 1000)]) : tr('いつでも')}</small></div><small>${c.text}</small>`;
    if (!isOpen(cat)) {
      return `<div class="st-sum gc-machine gc-soon">${head}<em class="gc-soon-note">${tr('近日登場 ・ 準備ができしだい引けるようになります')}</em></div>`;
    }
    const w = this.wallet;
    const left = this.gacha.pityLeft(cat);
    const btn = (count, price) => `<button ${diaBtn(w, price, 'gc-pull', `${cat}:${count}`, { busy: this.busy })}>${count === 10 ? tr('10連') : tr('1回')} ${dia(price)}</button>`;
    const odds = this.odds === cat ? this._odds(cat) : '';
    const tiers = oddsOf(cat);
    const rule = tiers.length === 1 ? tr('出る生き物はすべて{0}です', [RARITY_NAME[tiers[0].rarity]]) : tr('10連は{0}以上が1つ確定 ・ {1}が出ずに{2}回引くと{3}が確定（あと{4}回）', [RARITY_NAME[3], RARITY_NAME[4], PITY, RARITY_NAME[4], left]);
    return `<div class="st-sum gc-machine">${head}
      <small>${rule}</small>
      <div class="gs-btns">${btn(1, PRICE.one)}${btn(10, PRICE.ten)}<button data-act="gc-odds" data-id="${cat}">${this.odds === cat ? tr('確率を閉じる') : tr('出る確率')}</button></div>${odds}</div>`;
  }

  _odds(cat) {
    const rows = oddsOf(cat).map((t) => `<tr><th colspan="2">${RARITY_NAME[t.rarity]} ${pct(t.rate)}</th></tr>${t.species.map((s) => `<tr><td>${s.name}</td><td>${pct(s.rate)}</td></tr>`).join('')}`).join('');
    return `<table class="gc-odds">${rows}</table><small>${tr('10連の確定枠・天井の回は、その条件の中で同じ割合で選びます。')}</small>`;
  }

  _eggs(now) {
    const eggs = [...this.gacha.eggs].sort((a, b) => a.until - b.until);
    if (!eggs.length) return '';
    const ready = eggs.filter((e) => e.until <= now).length;
    const rows = eggs.map((e) => {
      const done = e.until <= now;
      const right = done ? `<button data-act="gc-hatch" data-id="${e.seq}" class="primary">${tr('ふ化させる')}</button>` : `<button data-act="gc-boost" data-id="${e.seq}">${tr('⚡加速')}</button>`;
      return `<div class="gs-row">${egg(e.cat, e.rarity)}<div class="gs-info"><b>${tr('{0}の{1}の卵', [CATS[e.cat].name, RARITY_NAME[e.rarity]])}</b><small>${done ? tr('かえりそうです！') : `${tr('ふ化まで')} <span data-until="${e.until}">${fmtLeft((e.until - now) / 1000)}</span>`}</small></div>${right}</div>`;
    });
    const all = ready > 1 ? `<button data-act="gc-hatch-all" class="primary tv-wide">${tr('かえった卵をまとめてふ化（{0}個）', [ready])}</button>` : '';
    return `<h4 class="gs-sub">${tr('ふ化中の卵 {0}個', [eggs.length])}</h4>${all}${rows.join('')}`;
  }

  /** 内装ガチャ（常設）：水槽台・説明プレート・天井照明のデザインと、観葉植物・和風の館内オブジェ */
  _decor() {
    const w = this.wallet;
    const btn = (count, price) => `<button ${diaBtn(w, price, 'dc-pull', count, { busy: this.busy })}>${count === 10 ? tr('10連') : tr('1回')} ${dia(price)}</button>`;
    const odds = this.odds === 'decor' ? `<table class="gc-odds">${decorOdds().map((t) => `<tr><th colspan="2">${RARITY_NAME[t.rarity]} ${pct(t.rate)}</th></tr>${t.items.map((s) => `<tr><td>${s.name}</td><td>${pct(s.rate)}</td></tr>`).join('')}`).join('')}</table>` : '';
    return `<h4 class="gs-sub">${tr('内装ガチャ（いつでも）')}</h4><div class="st-sum gc-machine"><small>${byCount() ? tr('水槽台・説明プレート・天井照明のデザインと、観葉植物・和風の館内オブジェが出ます。当たった数だけ置けます・使えます（無料。撤去や付け替えで戻ります）。') : tr('水槽台・説明プレート・天井照明のデザインと、観葉植物・和風の館内オブジェが出ます。出た物は何個でも使えます（置くときはコイン）。持っている物が出たらコインに替わります。')}</small>
      <small>${tr('10連は{0}以上が1つ確定 ・ {1}が出ずに{2}回で{3}が確定（あと{4}回）', [RARITY_NAME[3], RARITY_NAME[4], PITY, RARITY_NAME[4], this.decor.pityLeft])}</small>
      <div class="gs-btns">${btn(1, PRICE.one)}${btn(10, PRICE.ten)}<button data-act="gc-odds" data-id="decor">${this.odds === 'decor' ? tr('確率を閉じる') : tr('出る確率')}</button></div>${odds}</div>`;
  }

  async _decorPull(count) {
    if (this.busy) return;
    const price = count === 10 ? PRICE.ten : PRICE.one;
    if (!this.wallet.canAfford(price)) return this.toast(tr('ダイヤが足りません'), { error: true });
    this.busy = true;
    let got = null;
    try {
      const paidPart = Math.max(0, price - this.wallet.free);
      const { rand, serverPaid } = await this.purchases.gachaRandom('decor', count, paidPart);
      if (!this.wallet.spend(price, 'gacha:decor', { remote: !serverPaid })) throw new Error(tr('ダイヤが足りません'));
      got = this.decor.pull(count, rand);
    } catch (err) {
      this.toast(err.message, { error: true });
    } finally {
      this.busy = false;
      this.onChange?.();
    }
    if (!got?.length) return;
    // レア度の高い順。同じ物は1つのブロックにまとめて数を出す
    const dups = got.filter((p) => p.coins); // コインに替わった分（COUNT_FROM まで）
    const entries = merge(got.filter((p) => !p.coins).map((p) => ({ kind: 'decor', key: p.key, name: p.name, rarity: p.rarity, chip: p.chip, isNew: p.isNew })).sort((a, b) => b.rarity - a.rarity));
    if (dups.length) entries.push({ kind: 'coin', n: dups.reduce((s, p) => s + p.coins, 0), note: tr('持っていた{0}個をコインに', [dups.length]) });
    this._show({ kind: 'decor', rarity: Math.max(...got.map((p) => p.rarity)), count }, entries);
  }

  act(act, id) {
    if (act === 'dc-pull') return this._decorPull(+id), true;
    if (act === 'gc-odds') this.odds = this.odds === id ? null : id;
    else if (act === 'gc-pull') {
      const [cat, n] = id.split(':');
      this._pull(cat, +n);
    } else if (act === 'gc-boost') {
      const e = this.gacha.eggs.find((x) => x.seq === +id);
      if (e) pickBoost({ items: this.items, wallet: this.wallet, toast: this.toast, left: (e.until - Date.now()) / 1000, title: tr('卵のふ化の加速') }).then((sec) => {
        if (sec) this.gacha.boost(id, sec);
        this.onChange?.();
      });
    } else if (act === 'gc-hatch') this._hatch([+id]);
    else if (act === 'gc-hatch-all') this._hatch(this.gacha.ready().map((e) => e.seq));
    else return false;
    return true;
  }

  async _pull(cat, count) {
    if (this.busy || !isOpen(cat) || !machinesAt().some((m) => m.cat === cat)) return;
    const price = count === 10 ? PRICE.ten : PRICE.one;
    if (!this.wallet.canAfford(price)) return this.toast(tr('ダイヤが足りません'), { error: true });
    this.busy = true;
    let eggs = null;
    try {
      const paidPart = Math.max(0, price - this.wallet.free);
      const { rand, serverPaid } = await this.purchases.gachaRandom(cat, count, paidPart);
      if (!this.wallet.spend(price, `gacha:${cat}`, { remote: !serverPaid })) throw new Error(tr('ダイヤが足りません'));
      eggs = this.gacha.pull(cat, count, rand);
    } catch (err) {
      this.toast(err.message, { error: true });
    } finally {
      this.busy = false;
      this.onChange?.();
    }
    if (!eggs?.length) return;
    const entries = merge(eggs.map((e) => ({ kind: 'egg', cat: e.cat, rarity: e.rarity })).sort((a, b) => b.rarity - a.rarity));
    this._show({ kind: 'egg', color: CATS[cat].egg, rarity: Math.max(...eggs.map((e) => e.rarity)), count }, entries);
  }

  _hatch(seqs) {
    const eggs = seqs.map((s) => this.gacha.eggs.find((e) => e.seq === s)).filter(Boolean);
    const seenBefore = { ...(this.gacha.expeditions?.seen ?? {}) }; // 初めての種に NEW を付けるため
    const got = seqs.map((s) => this.gacha.hatch(s)).filter((id) => getCreature(id));
    if (!got.length) return;
    const entries = merge(got.map((id) => ({ kind: 'creature', id, isNew: !(seenBefore[id] > 0) })).sort((a, b) => getCreature(b.id).rarity - getCreature(a.id).rarity));
    const cat = eggs[0]?.cat;
    this._show({ kind: 'hatch', color: CATS[cat]?.egg, rarity: Math.max(...got.map((id) => getCreature(id).rarity)), count: got.length }, entries);
  }
}
