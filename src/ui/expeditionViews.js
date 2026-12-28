import { ib, tabIb } from './iconBtn.js';
import { creatureThumb } from './creatureThumb.js';
import { SEASONS, getCreature, getDestination, travelPlan, inSeason } from '../expedition/creatureData.js';
import { getMethod, waterOf } from '../expedition/fishingData.js';
import { catchPool, isSlugId, methodsAt } from '../expedition/slugMode.js';
import { coin as yen } from './currency.js';
import { pickBoost } from './boostPicker.js';
import { askCatchMults } from './catchUse.js';
import { catchLabel as label } from './catchBlocks.js';
import { gain, creatureGains } from './rewardReveal.js';
import { LOCALE, t as tr } from '../i18n/i18n.js';

export const fmtTime = (s) => (s >= 60 ? tr('{0}分{1}', [Math.floor(s / 60), s % 60 ? tr('{0}秒', [s % 60]) : '']) : tr('{0}秒', [s]));
const until = (t) => `<span data-until="${t}">${fmtTime(Math.max(0, Math.ceil((t - Date.now()) / 1000)))}</span>`;

/** 採取遠征：調査隊の状況と行き先 */
export class ExpeditionView {
  constructor({ economy, expeditions, toast, getHome, previews, getDiscount, getCapacity, fishing, items, wallet, hasSlug, onChange }) {
    Object.assign(this, { economy, expeditions, toast, getHome, previews, getDiscount, getCapacity, fishing, items, wallet, hasSlug, onChange });
    this.slugMode = false; // ウミウシモード（ウミウシ館を解放した人だけ選べる）
    this.focus = null; // 地図で選んだ採取地
    this.methodId = null; // 選んだ漁法
  }

  /** 図鑑の地図から：採取地 dest を、その種が捕れる隊（通常／ウミウシ）と漁法を選んだ状態にする */
  aim(dest, creature) {
    this.focus = dest;
    this.slugMode = isSlugId(creature) && !!this.hasSlug?.();
    const m = methodsAt(getDestination(dest), this.slugMode ? 'slug' : 'normal').find((x) => x.catches.includes(creature));
    if (m) this.methodId = m.method.id;
  }

  html() {
    const ex = this.expeditions;
    const level = this.economy.stage.level;
    const trips = ex.trips.map((t, i) => {
      const d = getDestination(t.dest);
      return ex.isDone(t)
        ? `<div class="gs-row"><div class="gs-info"><b>${d.name}${t.mode === 'slug' ? tr('（ウミウシ）') : ''}</b><small>${tr('調査隊が帰還しました')}</small></div><button data-act="claim" data-id="${i}" class="primary">${ib('take', tr('受け取る'))}</button></div>`
        : `<div class="gs-row"><div class="gs-info"><b>${d.name}${t.mode === 'slug' ? tr('（ウミウシ）') : ''}</b><small>${tr('採取中 ・ 残り {0}', [until(t.doneAt)])}</small></div>${this.items ? `<button data-act="trip-boost" data-id="${i}">${ib('bolt', tr('加速'))}</button>` : ''}</div>`;
    });
    const teamCost = ex.nextTeamCost;
    const addTeam = teamCost == null
      ? `<small>${tr('調査隊は上限まで追加済みです')}</small>`
      : `<button data-act="team-add" ${this.economy.canAfford(teamCost) ? '' : 'disabled'}>${ib('userAdd', tr('調査隊を追加'), yen(teamCost))}</button>`;
    const status = `<div class="st-sum"><div class="st-head"><b>${tr('調査隊 {0}/{1}隊', [ex.trips.length, ex.teamLimit(level)])}</b><small>${tr('追加 {0}隊{1}', [ex.extraTeams, ex.getBonusTeams() ? tr(' ・ 特典 {0}隊', [ex.getBonusTeams()]) : ''])}</small></div>${addTeam}</div>${trips.join('')}`;
    const d = this.focus && getDestination(this.focus);
    if (!d) return `${status}<p class="gs-empty">${tr('地図の採取地をタップして行き先を選びます。')}</p>`;
    // 通常の隊はウミウシ以外、ウミウシモードの隊はウミウシだけを捕る
    const slugOk = !!this.hasSlug?.();
    if (!slugOk) this.slugMode = false;
    const mode = this.slugMode ? 'slug' : 'normal';
    const modeTab = (id, ic, label) => `<button data-act="ex-mode" data-id="${id}" class="${mode === id ? 'active' : ''}">${tabIb(ic, label)}</button>`;
    const modeSeg = slugOk ? `<h4 class="gs-sub">${tr('捕る生き物')}</h4><div class="ex-methods ex-mode">${modeTab('normal', 'fish', tr('通常'))}${modeTab('slug', 'slug', tr('ウミウシ'))}</div>` : '';
    const methods = methodsAt(d, mode);
    if (!methods.length) {
      const why = this.slugMode ? tr('この採取地にはウミウシがいません。') : d.pool.some(isSlugId) ? tr('この採取地で捕れるのはウミウシだけです。ウミウシ館を解放すると、ウミウシモードの調査隊で捕れます。') : tr('この採取地で捕れる生き物がいません。');
      return `<div class="st-sum"><div class="st-head"><b>${d.name}</b></div>${modeSeg}<p class="gs-empty">${why}</p></div>${status}`;
    }
    if (!methods.some((m) => m.method.id === this.methodId)) this.methodId = methods[0].method.id;
    const sel = methods.find((m) => m.method.id === this.methodId);
    const plan = this._plan(d, sel.method);
    const tabs = methods.map(({ method: m }) => `<button data-act="method" data-id="${m.id}" class="${m.id === this.methodId ? 'active' : ''}">${m.name}</button>`).join('');
    // 採取できる種：レア度の高い順
    const species = [...sel.catches].sort((a, b) => getCreature(b).rarity - getCreature(a).rarity).map((id) => {
      const c = getCreature(id);
      const off = !inSeason(c);
      return `<div class="ex-sp${off ? ' off' : ''}">${creatureThumb(this.previews, id)}<small>${c.name}</small><small>${off ? tr('季節外（{0}）', [c.seasons.map((i) => SEASONS[i]).join(tr('・'))]) : ''}</small></div>`;
    }).join('');
    const locked = d.stage > level;
    const full = ex.usedSlots >= this.getCapacity();
    const ok = !locked && !full && ex.canDepart(level) && this.economy.canAfford(plan.cost);
    return `<div class="st-sum"><div class="st-head"><b>${d.name}</b><small>${tr('立地から {0}km', [plan.km.toLocaleString(LOCALE)])}</small></div><small>${d.text}</small>${modeSeg}
      <h4 class="gs-sub">${tr('漁法を選ぶ')}</h4><div class="ex-methods">${tabs}</div>
      <small>${sel.method.how}</small>
      <button data-act="method-preview" data-id="${d.id}">${ib('play', tr('{0}の様子を見る', [sel.method.name]))}</button>
      <div class="ex-species">${species}</div>
      <small>${tr('魚の保持 {0}/{1}枠', [ex.usedSlots, this.getCapacity()])}</small>
      ${full ? `<em class="gs-alert">${tr('保持枠がいっぱいです。バックヤードで拡張してください')}</em>` : ''}
      ${locked ? `<em class="gs-alert">${tr('ステージ{0}で解放', [d.stage])}</em>` : `<button data-act="depart" data-id="${d.id}" class="primary" ${ok ? '' : 'disabled'}>${ib('ship', tr('{0}で出港', [sel.method.name]), `${yen(plan.cost)} ・ ${fmtTime(plan.seconds)}`)}</button>`}</div>${status}`;
  }

  /** 研究「採取技術」の割引を反映した費用。時間は距離だけで決まる（漁法によらない） */
  _plan(d, method) {
    const plan = travelPlan(d, this.getHome());
    return { ...plan, cost: Math.round(plan.cost * method.cost * (1 - this.getDiscount())) };
  }

  act(act, id) {
    const ex = this.expeditions;
    if (act === 'team-add') {
      const cost = ex.nextTeamCost;
      if (cost != null && this.economy.spend(cost)) {
        ex.addTeam();
        this.toast(tr('調査隊を追加しました'));
      }
      return true;
    }
    if (act === 'ex-mode') {
      this.slugMode = id === 'slug' && !!this.hasSlug?.();
      return true;
    }
    if (act === 'method') {
      this.methodId = id;
      return true;
    }
    if (act === 'method-preview') {
      this.fishing.play(this.methodId, '', waterOf(getDestination(id)));
      return true;
    }
    if (act === 'depart') {
      const d = getDestination(id);
      const method = getMethod(this.methodId, waterOf(d));
      const plan = this._plan(d, method);
      const mode = this.slugMode && this.hasSlug?.() ? 'slug' : 'normal';
      if (!ex.canDepart(this.economy.stage.level) || !this.economy.spend(plan.cost)) return true;
      // 漁の作業を再現してから、待ち時間に入る
      // はじめての遠征（まだ1種も見つけていない・隊も出ていない）は20秒で帰る（チュートリアルで長く待たせない）
      const first = !Object.keys(ex.seen).length && !ex.trips.length;
      this.fishing.play(method.id, '', waterOf(d)).then(() => {
        ex.depart(d, first ? Math.min(20, plan.seconds) : plan.seconds, method.id, Date.now(), mode);
      });
      return true;
    }
    if (act === 'trip-boost') {
      const trip = ex.trips[+id];
      if (!trip || ex.isDone(trip)) return true;
      pickBoost({ items: this.items, wallet: this.wallet, toast: this.toast, left: (trip.doneAt - Date.now()) / 1000, title: tr('遠征の加速') }).then((sec) => {
        const i = ex.trips.indexOf(trip);
        if (sec && i >= 0) ex.boost(i, sec);
        this.onChange?.();
      });
      return true;
    }
    if (act === 'claim') {
      this._claim(+id);
      return true;
    }
    return false;
  }

  /** 成果を見せてから受け取る（採取倍のアイテムで2倍・4倍にできる） */
  async _claim(index) {
    const ex = this.expeditions;
    const trip = ex.trips[index];
    if (!trip || !ex.isDone(trip)) return;
    const mults = await askCatchMults({ items: this.items, expeditions: ex, trips: [trip] });
    const i = ex.trips.findIndex((x) => x.seed === trip.seed);
    if (!mults || i < 0) return this.onChange?.();
    const seenBefore = { ...ex.seen }; // 初めての種に NEW を付けるため
    const caught = ex.claim(i, Date.now(), mults[trip.seed]);
    gain([...creatureGains(caught, false, seenBefore), ...creatureGains(ex.released, true), ...creatureGains(ex.refused, 'refuse')]); // 採取の様子の再生が終わってから獲得アイテム一覧に出る
    const released = ex.released.length ? tr('／満杯のため放流：{0}', [label(ex.released)]) : '';
    const refused = ex.refused.length ? tr('／受取拒否のため放流：{0}', [label(ex.refused)]) : '';
    const text = `${label(caught) || tr('持ち帰れる生き物はいませんでした')}${released}${refused}`;
    if (trip.method) this.fishing.play(trip.method, text, waterOf(getDestination(trip.dest)));
    this.onChange?.();
  }
}

