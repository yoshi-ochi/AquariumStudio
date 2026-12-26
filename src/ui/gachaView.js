import { ib, tabIb } from './iconBtn.js';
import './gacha.css';
import { CATS, PRICE, PITY, TEN_MIN_RARITY, isOpen, oddsOf } from '../gacha/gachaData.js';
import { machinesAt } from '../gacha/gachaMachines.js';
import { isDecor, themeOf } from '../decor/decorThemes.js';
import { RARITY_NAME, getCreature } from '../expedition/creatureData.js';
import { fmtLeft } from '../management/buildTimes.js';
import { coin, dia, diaBtn } from './currency.js';
import { decorOdds } from '../decor/decor.js';
import { DECOR_PRICE, byCount } from '../decor/decorData.js';
import { icon } from './icons.js';
import { oddsGrid } from './oddsGrid.js';
import { bannerHtml } from './gachaScenes.js';
import { gain } from './rewardReveal.js';
import { playGacha } from './gachaMotion.js';
import { t as tr } from '../i18n/i18n.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** くじであることの注意書き（台湾は確率の表示と合わせて必須。繁体字の訳は法定の文言のまま） */
const chanceNote = () => `<p class="gc-note">${tr('抽選の商品です。購入・参加しても、特定の景品が手に入るとは限りません。')}</p>`;

/**
 * ガチャの画面：「生き物ガチャ」「内装ガチャ」の2つのタブ。それぞれ、各ガチャの帯の一覧 → 個別ページ（詳細・1連・10連） → 詳細（出る確率と決まり）。
 * どれも常設で、非表示・期間・期間限定のガチャは管理者が決める（gachaMachines.js）。引いた物はその場で手に入り、結果は演出（gachaMotion.js）の中で見せる。
 */
export class GachaView {
  constructor({ gacha, decor, wallet, purchases, previews, toast, onChange }) {
    Object.assign(this, { gacha, decor, wallet, purchases, previews, toast, onChange });
    this.busy = false;
    this.kind = 'creature'; // 開いているタブ：creature・decor
    this.reset();
  }

  /** 一覧から始める */
  reset() {
    this.page = null; // 開いているガチャの id
    this.info = false; // 詳細を開いているか
  }

  get title() {
    return tr('ガチャ');
  }

  /** いま並んでいるガチャ。まだ引けない物（近日登場）はうしろへ */
  _list() {
    const list = machinesAt();
    return [...list.filter((m) => this._open(m.id)), ...list.filter((m) => !this._open(m.id))];
  }

  _name({ id, limited, name }) {
    if (limited) return esc(name);
    if (isDecor(id)) return themeOf(id)?.name ?? tr('テーマなしガチャ');
    return tr('{0}ガチャ', [CATS[id].name]);
  }

  _text({ id, limited, text }) {
    if (limited) return esc(text);
    if (!isDecor(id)) return CATS[id].text;
    if (themeOf(id)) return `${themeOf(id).text}${byCount() ? tr('当たった数だけ置けます・使えます（無料。撤去や付け替えで戻ります）。') : ''}`;
    return byCount() ? tr('水槽台・説明プレート・天井照明のデザインと、受付や休憩の家具・お土産・裏方の道具などの館内オブジェが出ます。当たった数だけ置けます・使えます（無料。撤去や付け替えで戻ります）。') : tr('水槽台・説明プレート・天井照明のデザインと、観葉植物・和風の館内オブジェが出ます。出た物は何個でも使えます（置くときはコイン）。持っている物が出たらコインに替わります。');
  }

  _open(id) {
    return isDecor(id) || isOpen(id);
  }

  _until({ until }) {
    return until ? `<span class="gc-until">${tr('終了まで')} <span data-until="${until}">${fmtLeft((until - Date.now()) / 1000)}</span></span>` : '';
  }

  html() {
    const machine = this._list().find((m) => m.id === this.page);
    if (!machine) {
      this.reset(); // 開いている間に終わったガチャは、一覧へ戻す
      return this._top();
    }
    return this.info ? this._info(machine) : this._machine(machine);
  }

  _top() {
    const tab = (kind, ic, label) => `<button data-act="gc-kind" data-id="${kind}" class="${this.kind === kind ? 'active' : ''}">${tabIb(ic, label)}</button>`;
    const bars = this._list().filter((m) => isDecor(m.id) === (this.kind === 'decor')).map((m) => `<button data-act="gc-tab" data-id="${m.id}" class="gc-bar">${bannerHtml(m.scene)}<span class="gc-bar-text">${m.limited ? `<em class="lim">${tr('期間限定')}</em>` : ''}<b>${this._name(m)}</b>${this._open(m.id) ? this._until(m) : `<em>${tr('近日登場')}</em>`}</span></button>`);
    const lead = this.kind === 'decor' ? tr('水族館を飾る家具やデザインが、コインで引けます。') : tr('ガチャでしか手に入らない生き物がいます。');
    return `<div class="gs-tabs">${tab('creature', 'fish', tr('生き物ガチャ'))}${tab('decor', 'sofa', tr('内装ガチャ'))}</div><p class="gs-empty">${lead}</p><div class="gc-bars">${bars.join('')}</div>`;
  }

  _back(id, label) {
    return `<button data-act="gc-tab" data-id="${id}" class="gc-back">${ib('back', label)}</button>`;
  }

  _machine(m) {
    const { id } = m;
    const open = this._open(id);
    const hero = `<div class="gc-hero">${bannerHtml(m.scene)}<div class="gc-hero-text"><b>${this._name(m)}</b>${open ? this._until(m) : ''}</div></div>`;
    const lead = this._text(m) ? `<p class="gc-lead">${this._text(m)}</p>` : '';
    const back = this._back('', tr('ガチャ一覧'));
    if (!open) return `${back}${hero}${lead}<p class="gc-soon">${tr('近日登場 ・ 準備ができしだい引けるようになります')}</p>`;
    const attrs = (count, price) => isDecor(id)
      ? `data-act="gc-pull" data-id="${id}:${count}" class="primary gc-pull${this.decor.economy.canAfford(price) ? '' : ' lack'}"${this.busy ? ' disabled' : ''}`
      : diaBtn(this.wallet, price, 'gc-pull', `${id}:${count}`, { busy: this.busy, cls: 'primary gc-pull' });
    const btn = (count) => {
      const price = this._price(id, count);
      return `<button ${attrs(count, price)} aria-label="${count === 10 ? tr('10連') : tr('1連')}"><b>${icon('egg', 22)}×${count}</b>${isDecor(id) ? coin(price) : dia(price)}</button>`;
    };
    return `${back}${hero}${lead}
      <button data-act="gc-tab" data-id="${id}:info" class="gc-info">${ib('percent', tr('詳細（出る確率）'))}</button>
      ${this._pity(id)}<div class="gc-pulls">${btn(1)}${btn(10)}</div>${chanceNote()}`;
  }

  /** 値段：内装ガチャはコイン、生き物ガチャはダイヤ */
  _price(id, count) {
    const p = isDecor(id) ? DECOR_PRICE : PRICE;
    return count === 10 ? p.ten : p.one;
  }

  _tiers(id) {
    if (isDecor(id)) return decorOdds(id).map((t) => ({ ...t, items: t.items.map((s) => ({ ...s, entry: { kind: 'decor', key: s.key, chip: s.chip } })) }));
    return oddsOf(id).map((t) => ({ ...t, items: t.species.map((s) => ({ ...s, entry: { kind: 'creature', id: s.id } })) }));
  }

  /** 天井までの残り（1つのレア度しか出ない台には無い）。確定するのは、その台でいちばん上のレア度 */
  _pity(id) {
    const tiers = this._tiers(id);
    if (tiers.length < 2) return '';
    const left = isDecor(id) ? this.decor.pityLeft(id) : this.gacha.pityLeft(id);
    return `<div class="gc-pity"><span>${tr('{0}の確定まで', [RARITY_NAME[tiers.at(-1).rarity]])}<b>${tr('あと{0}回', [left])}</b></span><i style="--p:${((PITY - left) / PITY) * 100}%"></i></div>`;
  }

  _info(m) {
    const { id } = m;
    const tiers = this._tiers(id);
    const top = tiers.at(-1).rarity;
    const rules = tiers.length === 1
      ? [tr('出る生き物はすべて{0}です', [RARITY_NAME[tiers[0].rarity]])]
      : [top > TEN_MIN_RARITY ? tr('10連は{0}以上が1つ確定します。', [RARITY_NAME[TEN_MIN_RARITY]]) : tr('10連は{0}が1つ確定します。', [RARITY_NAME[top]]), tr('{0}が出ずに{1}回引くと、{0}が確定します。{0}が出ると数え直します。', [RARITY_NAME[top], PITY]), tr('10連の確定枠・天井の回は、出るレア度をしぼったうえで、この表の割合で選びます。')];
    return `${this._back(id, this._name(m))}<div class="st-sum gc-detail"><b>${tr('決まり')}</b><ul class="gc-rules">${rules.map((r) => `<li>${r}</li>`).join('')}</ul>${chanceNote()}</div>
      <div class="st-sum gc-detail"><b>${tr('出る確率')}</b>${oddsGrid(tiers, this.previews)}</div>`;
  }

  act(act, id) {
    if (act === 'gc-kind') this.kind = id;
    else if (act === 'gc-tab') {
      const [page, info] = id.split(':');
      this.page = page || null;
      this.info = info === 'info';
    } else if (act === 'gc-pull') {
      const [machine, n] = id.split(':');
      this._pull(machine, +n);
    } else return false;
    return true;
  }

  async _pull(id, count) {
    const machine = this._list().find((m) => m.id === id);
    if (this.busy || !machine || !this._open(id)) return;
    const price = this._price(id, count);
    const byCoin = isDecor(id);
    const { economy } = this.decor;
    const lack = byCoin ? tr('コインが足りません') : tr('ダイヤが足りません');
    if (!(byCoin ? economy : this.wallet).canAfford(price)) return this.toast(lack, { error: true });
    this.busy = true;
    let entries = [];
    let coins = null;
    try {
      const paidPart = byCoin ? 0 : Math.max(0, price - this.wallet.free); // コインの台は端末で乱数を作る
      const { rand } = await this.purchases.gachaRandom(id, count, paidPart);
      if (!(byCoin ? economy.spend(price) : this.wallet.spendDrawn(price))) throw new Error(lack);
      if (byCoin) {
        const got = this.decor.pull(id, count, rand);
        entries = got.map((p) => ({ kind: 'decor', key: p.key, name: p.name, rarity: p.rarity, chip: p.chip, isNew: p.isNew, n: 1 }));
        const dups = got.filter((p) => p.coins); // コインに替わった分（COUNT_FROM まで）
        if (dups.length) coins = { kind: 'coin', n: dups.reduce((s, p) => s + p.coins, 0), note: tr('持っていた{0}個をコインに', [dups.length]) };
      } else {
        const seen = { ...this.gacha.expeditions.seen }; // 初めての種に NEW を付けるため
        entries = this.gacha.pull(id, count, rand).map(({ id: c, rarity }) => {
          const isNew = !(seen[c] > 0);
          seen[c] = 1;
          return { kind: 'creature', id: c, name: getCreature(c).name, rarity, isNew, n: 1 };
        });
      }
    } catch (err) {
      this.toast(err.message, { error: true });
    } finally {
      this.busy = false;
      this.onChange?.();
    }
    if (!entries.length) return;
    const done = playGacha({ cat: machine.scene, entries, previews: this.previews });
    if (coins) gain([coins]); // 演出が終わってから出る
    await done;
  }
}
