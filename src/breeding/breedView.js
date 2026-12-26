import { ib, capIb } from '../ui/iconBtn.js';
import { CREATURES, RARITY_NAME, getCreature } from '../expedition/creatureData.js';
import { creatureThumb } from '../ui/creatureThumb.js';
import { part } from '../ui/sheetPatch.js';
import { CreatureBrowser } from '../ui/creatureBrowser.js';
import { tankLabel } from '../tanks/tankLabel.js';
import { pickBoost, pickNurse } from '../ui/boostPicker.js';
import { fmtLeft } from '../management/buildTimes.js';
import { dia } from '../ui/currency.js';
import { capsuleArt } from './capsule.js';
import { CapsuleStage } from './capsuleStage.js';
import { roadmapHtml } from './roadmap.js';
import { stageNames, sexLabel, sexChangeOf, babiesOf, DEEP_DEVICE_PRICE, morphChance } from './breedData.js';
import { t as tr } from '../i18n/i18n.js';

const COLS = 3; // カプセルの列の数（breed.css の .cap-grid と同じ）
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const left = (t) => `<span data-until="${t}">${fmtLeft(Math.max(0, t - Date.now()) / 1000)}</span>`;
const pct = (x) => `${Math.round(x * 1000) / 10}%`;

/** 繁殖施設：育成カプセルを並べ、選んだカプセルの世話・加速・生き物選びをすぐ下に出す */
export class BreedView {
  /** onShowTank：展示水槽を注視する（生まれた稚魚を見に行く）、onLayout：繁殖水槽を置きに行く */
  constructor({ backyard, manager, expeditions, previews, items, wallet, toast }) {
    Object.assign(this, { backyard, manager, expeditions, previews, items, wallet, toast });
    this.sel = null; // 選んだカプセル（繁殖水槽の uid）
    this.list = new CreatureBrowser({ previews, expeditions, act: 'br' }); // 入れる生き物の一覧（開いているタブ）
    this.road = false;
    this.stage = new CapsuleStage((uid) => ({ job: this.breeding.jobs[uid], deep: this.breeding.isDeepTank(uid) }));
  }

  /** 描き直すたびに呼ばれる：選んだカプセルの3D（capsuleStage.js）を入れ直す */
  afterRender(root) {
    this.stage.mount(root);
  }

  get breeding() {
    return this.backyard.breeding;
  }

  html() {
    const br = this.breeding;
    const list = this.backyard.breeders;
    const births = this._births();
    if (!list.length) {
      return `${births}<p class="gs-empty">${tr('レイアウトでバックヤードに繁殖水槽を設置すると、1基につき1つ、育成カプセルが使えます。2匹いれば赤ちゃんを増やせます。親は減りません。')}</p><button data-act="br-layout" class="primary tv-wide">${capIb('layout', tr('レイアウトを開く'))}</button>`;
    }
    if (!list.includes(this.sel)) this.sel = null;
    const ready = br.careable().length;
    const using = list.filter((uid) => br.jobs[uid]).length;
    const nexts = list.map((uid) => br.jobs[uid]).filter((j) => j && br.nextCareAt(j) != null).map((j) => br.nextCareAt(j));
    const next = !ready && nexts.length ? `<small>${tr('次の世話まで {0}', [left(Math.min(...nexts))])}</small>` : '';
    const head = `<div class="st-sum"><div class="st-head"><b>${tr('育成カプセル {0}/{1}', [using, list.length])}</b><small>${tr('色違いの確率 {0}', [pct(morphChance(this.backyard.level('breeding')))])}</small></div>
      <small>${tr('朝と晩の1日2回、世話をすると全部育ちます。最長5日で育ち、忘れても死ぬことはありません（育つ数と報酬が減ります）。')}</small>
      <button data-act="br-care-all" class="primary" ${ready ? '' : 'disabled'}>${ready ? ib('care', tr('まとめて世話をする（{0}）', [ready]), `×${ready}`) : ib('check', tr('世話は済んでいます'))}</button>${next}</div>`;
    const at = list.indexOf(this.sel);
    const rowEnd = at >= 0 ? Math.min(list.length - 1, Math.floor(at / COLS) * COLS + COLS - 1) : -1;
    const cells = list.map((uid, i) => part(this._capsule(uid, i)) + (i === rowEnd ? part(this._detail(this.sel, at)) : '')).join('');
    return `${births}${head}<div class="cap-grid">${cells}</div>`;
  }

  /** 展示水槽で生まれた赤ちゃん（回収待ち） */
  _births() {
    const br = this.breeding;
    return Object.keys(br.births.state.tanks).map((uid) => {
      const w = br.births.of(uid);
      const tank = this.manager.objects.get(+uid);
      if (!w.born || !tank) return '';
      return `<div class="gs-row">${creatureThumb(this.previews, w.id)}<div class="gs-info"><b>${tr('{0}の赤ちゃんが生まれています', [getCreature(w.id).name])}</b><small>${esc(tankLabel(this.manager, tank))}</small></div><button data-act="br-tank" data-id="${uid}" class="primary">${ib('eye', tr('見に行く'))}</button></div>`;
    }).join('');
  }

  _capsule(uid, i) {
    const br = this.breeding;
    const job = br.jobs[uid];
    const deep = br.isDeepTank(uid);
    const sel = this.sel === uid ? 'sel' : '';
    const name = job ? getCreature(job.id).name : tr('空き');
    const label = `aria-label="${tr('育成カプセル{0}', [i + 1])} ${name}"`;
    if (!job) return `<button class="cap empty ${sel}" data-act="br-sel" data-id="${uid}" ${label}>${capsuleArt(this.previews, null, deep)}<b>${name}</b><small>${deep ? tr('深海対応') : tr('ペアを入れる')}</small></button>`;
    const care = br.canCare(job) ? `<i class="cap-care" aria-label="${tr('世話ができます')}">♥</i>` : '';
    const all = br.doneAt(job) - job.begin;
    const p = Math.min(100, Math.floor(((Date.now() - job.begin) / all) * 100));
    return `<button class="cap ${sel}" data-act="br-sel" data-id="${uid}" ${label}>${capsuleArt(this.previews, job, deep)}${care}<b>${name}</b><small>${stageNames(job.id)[job.stage]}</small><span class="cap-bar"><i style="width:${p}%"></i></span></button>`;
  }

  _detail(uid, at) {
    const job = this.breeding.jobs[uid];
    return `<div class="cg-pop cap-pop" style="--tip:${(((at % COLS) + 0.5) / COLS) * 100}%">${job ? this._job(uid, job) : this._picker(uid)}</div>`;
  }

  _job(uid, job) {
    const br = this.breeding;
    const c = getCreature(job.id);
    const names = stageNames(job.id);
    const need = br.need(job);
    const steps = names.map((n, k) => `<span class="${k < job.stage ? 'done' : k === job.stage ? 'cur' : ''}">${k < job.stage ? '✓' : ''}${n}</span>`).join('→');
    const hearts = `<span class="cap-hearts" aria-label="${tr('世話 {0}/{1}回', [Math.min(job.cares, need), need])}">${Array.from({ length: need }, (_, k) => `<i class="${k < job.cares ? 'on' : ''}">♥</i>`).join('')}</span>`;
    const nextAt = br.nextCareAt(job);
    const can = br.canCare(job);
    const care = can
      ? `<div class="br-care"><b>${br.careText(job)}</b><button data-act="br-care" data-id="${uid}" class="primary">${ib('care', tr('世話をする'))}</button></div>`
      : `<small>${nextAt == null ? tr('世話は全部済みました') : nextAt < br.doneAt(job) ? tr('次の世話まで {0}', [left(nextAt)]) : tr('世話は済んでいます')}</small>`;
    const auto = job.autoUntil > Date.now() ? `<small class="br-auto">${tr('保育管理中 あと{0}', [left(job.autoUntil)])}</small>` : '';
    const btns = [
      job.stage < 2 ? `<button data-act="br-boost" data-id="${uid}">${ib('bolt', tr('加速'))}</button>` : `<button data-act="br-nurse" data-id="${uid}">${ib('nurse', tr('保育管理'))}</button>`,
      `<button data-act="br-road">${this.road ? ib('fold', tr('ロードマップを閉じる')) : ib('road', tr('ロードマップ'))}</button>`,
    ].join('');
    return `<div class="cap-job"><b>${c.name}${job.wild ? ` <small>${tr('（水槽生まれ）')}</small>` : ''}</b><div class="cap-3d" data-cap3d="${uid}">${capsuleArt(this.previews, job, br.isDeepTank(uid))}</div><small class="br-steps">${steps}</small>
      <small>${tr('{0}の残り {1} ・ 育つまで {2}', [names[job.stage], left(job.end), left(br.doneAt(job))])}</small>${hearts}
      <small>${tr('今の世話なら {0}匹と{1} ・ 全部すると {2}匹と{3}', [babiesOf(job.alive, br.ratio(job)), dia(br.reward(job)), job.alive, dia(br.reward(job, 1))])}</small>${auto}${care}<div class="gs-btns">${btns}</div>${this.road ? roadmapHtml(br, this.expeditions, job.id) : ''}</div>`;
  }

  /** 空のカプセル：入れる生き物を、図鑑と同じ分類の一覧から選ぶ */
  _picker(uid) {
    const br = this.breeding;
    const ex = this.expeditions;
    const deep = br.isDeepTank(uid);
    const have = CREATURES.filter((c) => ex.count(c.id) >= 2).map((c) => [c.id, br.blocker(uid, c.id)]);
    const ok = have.filter(([, why]) => !why).map(([id]) => id);
    // 1種も入れられないとき、保持枠のせいならそう知らせる
    const none = have.some(([, why]) => why === tr('保持枠が足りません')) ? tr('保持枠が足りません') : tr('繁殖できる生き物がいません');
    const { tabs, subs, groups } = this.list.view(ok);
    const cell = (id) => {
      const c = getCreature(id);
      const n = ex.count(id);
      const sex = sexChangeOf(id) ? `<span class="sex">${tr('{0}匹', [n])}</span>` : sexLabel(id, n);
      return `<button class="br-sp" data-act="br-start" data-id="${uid}:${id}" aria-label="${tr('{0}（{1}）を繁殖させる', [c.name, RARITY_NAME[c.rarity]])}">${creatureThumb(this.previews, id)}<small>${c.name}</small><i class="br-sex">${sex}</i></button>`;
    };
    const pick = `<div class="br-find">${tabs}${subs}${groups.map((g) => `<h4 class="gs-sub">${tr('{0} {1}種', [g.name, g.ids.length])}</h4><div class="br-pick">${g.ids.map(cell).join('')}</div>`).join('')}</div>`;
    const upgrade = deep ? '' : `<div class="gs-btns"><button data-act="br-deep" data-id="${uid}" ${this.wallet.canAfford(DEEP_DEVICE_PRICE) ? '' : 'disabled'}>${ib('deep', tr('深海繁殖装置に改造'), dia(DEEP_DEVICE_PRICE))}</button></div>`;
    return `<div class="cap-job"><b>${tr('繁殖させる生き物を選ぶ')}</b><small>${tr('在庫に2匹以上いる種を入れられます。親は減りません。')}${deep ? '' : tr('深海の種には深海繁殖装置が必要です。')}</small>
      ${ok.length ? pick : `<em class="gs-alert">${none}</em>`}${upgrade}</div>`;
  }

  /** 開いたときに見せるカプセルを決める（稚魚を移した後など） */
  focus(uid) {
    this.sel = uid;
  }

  act(act, id) {
    const br = this.breeding;
    if (act === 'br-sel') {
      this.sel = this.sel === +id ? null : +id;
      this.road = false;
    } else if (act === 'br-genre' || act === 'br-mode') this.list.act(act, id);
    else if (act === 'br-care-all') {
      const n = br.careAll();
      if (n) this.toast(tr('{0}つのカプセルの世話をしました', [n]));
    } else if (act === 'br-start') {
      const [uid, cid] = id.split(':');
      if (br.start(+uid, cid)) this.toast(tr('{0}のペアを育成カプセルに入れました', [getCreature(cid).name]));
    } else if (act === 'br-care') {
      if (br.care(+id)) this.toast(tr('世話をしました'));
    } else if (act === 'br-deep') {
      br.upgradeDeep(+id).then((ok) => ok && this.toast(tr('深海繁殖装置に改造しました')));
    } else if (act === 'br-road') this.road = !this.road;
    else if (act === 'br-tank') {
      this.onShowTank?.(+id);
      return false;
    } else if (act === 'br-layout') {
      this.onLayout?.();
      return false;
    } else if (act === 'br-boost') {
      const job = br.jobs[id];
      if (job) pickBoost({ items: this.items, wallet: this.wallet, toast: this.toast, left: (job.end - Date.now()) / 1000, title: tr('{0}の加速', [stageNames(job.id)[job.stage]]) }).then((sec) => sec && br.boost(+id, sec));
    } else if (act === 'br-nurse') {
      const job = br.jobs[id];
      if (job) pickNurse({ items: this.items, wallet: this.wallet, toast: this.toast, text: tr('保育の残り {0}。', [fmtLeft((job.end - Date.now()) / 1000)]) }).then((sec) => sec && br.autoCare(+id, sec));
    } else return false;
    return true;
  }
}
