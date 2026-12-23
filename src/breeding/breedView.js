import { CREATURES, RARITY_NAME, getCreature } from '../expedition/creatureData.js';
import { creatureThumb } from '../ui/creatureThumb.js';
import { CreatureBrowser } from '../ui/creatureBrowser.js';
import { stamp } from './breedStamps.js';
import { pickBoost, pickNurse } from '../ui/boostPicker.js';
import { fmtLeft } from '../management/buildTimes.js';
import { dia } from '../ui/currency.js';
import { stageNames, stageNote, stageSeconds, hasPair, sexLabel, sexChangeOf, isDeepSea, broodOf, SUCCESS_RATIO, DEEP_DEVICE_PRICE, morphChance } from './breedData.js';
import { t as tr } from '../i18n/i18n.js';

const left = (t) => `<span data-until="${t}">${fmtLeft((t - Date.now()) / 1000)}</span>`;
const pct = (x) => `${Math.round(x * 1000) / 10}%`;

/** 種ごとの繁殖ロードマップ（図鑑の種の詳細・バックヤードの繁殖で見る） */
export function roadmapHtml(breeding, expeditions, id) {
  const c = getCreature(id);
  if (!c) return '';
  const r = breeding.record(id);
  const names = stageNames(id);
  // スタンプラリー：段階ごとの絵柄のスタンプを、達成したら押す
  const times = (n) => (n ? tr('{0}回', [n]) : '');
  const steps = [
    ['pair', hasPair(id, expeditions.count(id)), tr('ペア'), sexLabel(id, expeditions.count(id))],
    ['spawn', r.spawn > 0, names[0], times(r.spawn)],
    ['hatch', r.hatch > 0, names[1], times(r.hatch)],
    ['raise', r.raised > 0, tr('保育成功'), times(r.raised)],
    ['master', r.raised >= 5, tr('繁殖の名人'), tr('保育5回')],
    ['morph', r.albino + r.morph > 0, tr('変わり種'), r.albino + r.morph ? tr('アルビノ{0}・変色{1}', [r.albino, r.morph]) : ''],
  ];
  const need = [isDeepSea(id) ? tr('深海繁殖装置') : '', !breeding.backyard.canBreed(c) ? tr('繁殖技術 Lv2') : ''].filter(Boolean);
  const done = steps.filter(([, ok]) => ok).length;
  return `<div class="br-road"><b>${tr('繁殖ロードマップ {0}/{1}', [done, steps.length])}</b>${need.length ? `<small>${tr('必要：{0}', [need.join(tr('・'))])}</small>` : ''}${stageNote(id) ? `<small>${stageNote(id)}</small>` : ''}
    <ol class="bs-card">${steps.map(([key, ok, label, sub]) => stamp(key, ok, label, sub)).join('')}</ol></div>`;
}

/** バックヤードの「繁殖」：繁殖水槽ごとの状態・世話・加速・保育管理・深海繁殖装置 */
export class BreedView {
  constructor({ backyard, expeditions, previews, items, wallet, toast, onChange }) {
    Object.assign(this, { backyard, expeditions, previews, items, wallet, toast, onChange });
    this.road = null; // ロードマップを開いている種
    this.lists = new Map(); // 繁殖水槽 uid → 生き物の一覧（開いているタブ）
  }

  get breeding() {
    return this.backyard.breeding;
  }

  html() {
    const slots = this.backyard.breeders.map((uid, i) => this._slot(uid, i));
    const chance = pct(morphChance(this.backyard.level('breeding')));
    return `<h4 class="gs-sub">${tr('繁殖')}</h4>${slots.length ? `<p class="gs-empty">${tr('オスとメスを入れると、{0}と進みます。段階ごとに期限つきの世話があり、逃すと子が死んでしまいます（全部死ぬこともあります）。保育成功は世話を{1}%以上期限内に済ませたときだけ。アルビノ・変色個体の確率 {2}', [tr('産卵（妊娠）→ふ化（出産）→保育'), SUCCESS_RATIO * 100, chance])}</p>` : ''}${slots.join('') || `<p class="gs-empty">${tr('レイアウトでバックヤードに繁殖水槽を設置すると、オスとメスのペアから赤ちゃんを増やせます。親は減りません。')}</p>`}`;
  }

  _list(uid) {
    if (!this.lists.has(uid)) this.lists.set(uid, new CreatureBrowser({ previews: this.previews, expeditions: this.expeditions, act: 'br' }));
    return this.lists.get(uid);
  }

  _slot(uid, i) {
    const br = this.breeding;
    const deep = br.isDeepTank(uid);
    const title = tr('繁殖水槽{0}{1}', [i + 1, deep ? tr('（深海繁殖装置）') : '']);
    const job = br.jobs[uid];
    if (job) return this._job(uid, title, job);
    const ex = this.expeditions;
    const have = CREATURES.filter((c) => ex.count(c.id) > 0);
    const ok = have.filter((c) => !br.blocker(uid, c.id));
    const noPair = have.filter((c) => !hasPair(c.id, ex.count(c.id))).length;
    // 繁殖できる種を、図鑑と同じ分類のアイコンで並べる（タップでその種のペアを入れる）。下に名前、右下にオス・メスの数
    const cell = (id) => {
      const c = getCreature(id);
      const sc = sexChangeOf(c.id);
      const sex = sc ? `<span class="sex">${tr('{0}匹', [ex.count(c.id)])}</span>` : sexLabel(c.id, ex.count(c.id));
      return `<button class="br-sp" data-act="br-start" data-id="${uid}:${c.id}" aria-label="${tr('{0}（{1}）を繁殖させる', [c.name, RARITY_NAME[c.rarity]])}">${creatureThumb(this.previews, c.id)}<small>${c.name}</small><i class="br-sex">${sex}</i></button>`;
    };
    const { tabs, groups } = this._list(uid).view(ok.map((c) => c.id), { tag: `${uid}|` });
    const pick = `<div class="br-find">${tabs}${groups.map((g) => `<h4 class="gs-sub">${tr('{0} {1}種', [g.name, g.ids.length])}</h4><div class="br-pick">${g.ids.map(cell).join('')}</div>`).join('')}</div>`;
    const upgrade = deep ? '' : `<button data-act="br-deep" data-id="${uid}" ${this.wallet.canAfford(DEEP_DEVICE_PRICE) ? '' : 'disabled'}>${tr('深海繁殖装置に改造 {0}', [dia(DEEP_DEVICE_PRICE)])}</button>`;
    return `<div class="gs-row wrap"><div class="gs-info"><b>${tr('{0}：空き', [title])}</b><small>${tr('ペアのそろった生き物を選びます{0}{1}', [noPair ? tr(' ・ オスとメスがそろわない種 {0}', [noPair]) : '', deep ? '' : tr(' ・ 深海の種には深海繁殖装置が必要')])}</small></div>
      ${ok.length ? pick : `<small>${tr('繁殖できる生き物がいません')}</small>`}<div class="gs-btns">${upgrade}</div></div>`;
  }

  _job(uid, title, job) {
    const br = this.breeding;
    const c = getCreature(job.id);
    const names = stageNames(job.id);
    const now = Date.now();
    const steps = names.map((n, k) => `<span class="${k < job.stage ? 'done' : k === job.stage ? 'cur' : ''}">${n}</span>`).join('→');
    const count = job.stage === 0 ? tr('生まれる予定 {0}匹', [broodOf(job.id)]) : tr('生き残り {0}/{1}匹', [job.alive, broodOf(job.id)]);
    const t = br.pendingTask(job, now);
    const next = job.tasks.find((x) => !x.done && x.at > now);
    const auto = job.autoUntil > now ? `<small class="br-auto">${tr('保育管理中 あと{0}', [left(job.autoUntil)])}</small>` : '';
    const care = t
      ? `<div class="br-care"><b>${tr('🔔 世話：{0}', [br.careText(job)])}</b><small>${tr('期限まで {0}', [left(t.until)])}</small><button data-act="br-care" data-id="${uid}" class="primary">${tr('世話をする')}</button></div>`
      : `<small>${next ? tr('次の世話まで {0}', [left(next.at)]) : tr('世話は済んでいます')}</small>`;
    const ratio = job.total ? `<small>${tr('期限内の世話 {0}/{1}回（保育成功には{2}%以上）', [job.onTime, job.total, SUCCESS_RATIO * 100])}</small>` : '';
    const btns = [
      job.stage < 2 ? `<button data-act="br-boost" data-id="${uid}">${tr('⚡加速')}</button>` : `<button data-act="br-nurse" data-id="${uid}">${tr('保育管理')}</button>`,
      `<button data-act="br-road" data-id="${job.id}">${this.road === job.id ? tr('ロードマップを閉じる') : tr('ロードマップ')}</button>`,
    ].join('');
    const road = this.road === job.id ? roadmapHtml(br, this.expeditions, job.id) : '';
    return `<div class="gs-row wrap br-job">${creatureThumb(this.previews, job.id)}<div class="gs-info"><b>${title}：${c.name}</b>
      <small class="br-steps">${tr('{0} ・ {1}の残り {2}', [steps, names[job.stage], left(job.end)])}</small><small>${count}</small><small class="br-hours">${tr('繁殖の目安：{0}', [stageHoursText(job.id, this.backyard.level('breeding'))])}</small>${ratio}${auto}${care}</div>
      <div class="gs-btns">${btns}</div>${road}</div>`;
  }

  act(act, id) {
    const br = this.breeding;
    if (act === 'br-genre' || act === 'br-mode') {
      const [uid, key] = id.split('|');
      this._list(+uid).act(act, key);
    } else if (act === 'br-start') {
      const [uid, cid] = id.split(':');
      if (br.start(+uid, cid)) this.toast(tr('{0}のペアを繁殖水槽に入れました', [getCreature(cid).name]));
    } else if (act === 'br-care') {
      if (br.care(+id)) this.toast(tr('世話をしました'));
    } else if (act === 'br-deep') {
      if (br.upgradeDeep(+id)) this.toast(tr('深海繁殖装置に改造しました'));
      else this.toast(tr('ダイヤが足りません'), { error: true });
    } else if (act === 'br-road') this.road = this.road === id ? null : id;
    else if (act === 'br-boost') {
      const job = br.jobs[id];
      if (job) pickBoost({ items: this.items, wallet: this.wallet, toast: this.toast, left: (job.end - Date.now()) / 1000, title: tr('{0}の加速', [stageNames(job.id)[job.stage]]) }).then((sec) => {
        if (sec) br.boost(+id, sec);
        this.onChange?.();
      });
    } else if (act === 'br-nurse') {
      const job = br.jobs[id];
      if (job) pickNurse({ items: this.items, wallet: this.wallet, toast: this.toast, text: tr('保育の残り {0}。', [fmtLeft((job.end - Date.now()) / 1000)]) }).then((sec) => {
        if (sec) br.autoCare(+id, sec);
        this.onChange?.();
      });
    } else return false;
    return true;
  }
}

/** 段階の時間の目安（種の詳細用） */
export const stageHoursText = (id, level) => {
  const c = getCreature(id);
  return stageNames(id).map((n, k) => `${n} ${fmtLeft(stageSeconds(k, c.rarity, level))}`).join(' → ');
};
