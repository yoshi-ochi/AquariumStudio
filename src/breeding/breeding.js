import { getCreature } from '../expedition/creatureData.js';
import { mulberry32 } from '../tanks/random.js';
import { EARN } from '../management/walletData.js';
import { CARE, CARE_GAP, SUCCESS_RATIO, careNeed, babiesOf, stageSeconds, broodOf, hasPair, isDeepSea, morphChance, DEEP_DEVICE_PRICE } from './breedData.js';
import { pickKind, kindName, tidyKinds } from './variantKinds.js';
import { TankBirth } from './tankBirth.js';
import { t as tr } from '../i18n/i18n.js';

/** 種ごとの記録。色違いは生まれた種類ごとに数を足す（variantKinds.js の種類が、そのまま名前になる） */
const emptyRecord = () => ({ spawn: 0, hatch: 0, raised: 0, fail: 0, died: 0 });

/**
 * 繁殖：産卵（妊娠）→ふ化（出産）→保育の3段階を、繁殖施設の育成カプセル（置いた繁殖水槽1基＝1つ）で進める。
 * 段階は時間どおりに進み、最長5日で必ず育つ。世話は6時間あければでき（1日2回で満点）、した分だけ育つ数と報酬が増える。
 * 展示水槽で生まれた稚魚（tankBirth.js）は、ふ化まで済んだ保育の段階から始まる（adopt）。
 * state（backyard.state.breed）= { jobs: { 繁殖水槽uid: job }, records: { 種id: 記録 }, deep: [深海繁殖装置に改造した uid], wild }
 * job = { v: 2, id, seed, rc, stage, begin, start, end, alive, cares, last, autoUntil, wild }
 *   alive＝全部育ったときの数、cares＝した世話の回数、last＝最後の世話の時刻、tasks＝前の版のアプリが読んでも止まらないための空の一覧
 * 乱数は job ごとの seed で決まる（読み込み直しても結果が変わらない）。
 */
export class Breeding extends EventTarget {
  constructor({ backyard, expeditions, wallet, toast }) {
    super();
    Object.assign(this, { backyard, expeditions, wallet, toast });
    this.births = new TankBirth({ breeding: this, manager: backyard.manager });
  }

  get state() {
    const s = this.backyard.state;
    s.breed ??= { jobs: {}, records: {}, deep: [] };
    return s.breed;
  }

  get jobs() {
    return this.state.jobs;
  }

  record(id) {
    return { ...emptyRecord(), ...this.state.records[id] };
  }

  /** これまでに生まれた色違い { 種類: 匹数 } */
  bornKinds(id) {
    return tidyKinds(id, this.state.records[id]);
  }

  _rec(id) {
    return (this.state.records[id] = { ...emptyRecord(), ...this.state.records[id] });
  }

  isDeepTank(uid) {
    return this.state.deep.includes(+uid);
  }

  /** 繁殖水槽を深海繁殖装置に改造する（ダイヤ） */
  async upgradeDeep(uid) {
    if (this.isDeepTank(uid) || !this.backyard.breeders.includes(+uid)) return false;
    if (!(await this.wallet.pay(DEEP_DEVICE_PRICE, 'deepBreeder'))) return false;
    this.state.deep.push(+uid);
    this._emit();
    return true;
  }

  /** 始められない理由（始められるなら ''）。wild＝展示水槽で生まれた稚魚を入れるとき（親と研究は確かめない） */
  blocker(uid, id, wild = false) {
    const c = getCreature(id);
    if (!c) return tr('生き物が見つかりません');
    if (this.jobs[uid]) return tr('このカプセルは使用中です');
    if (!wild && !this.backyard.canBreed(c)) return tr('繁殖技術 Lv2 が必要です');
    if (!wild && !hasPair(id, this.expeditions.count(id))) return tr('2匹以上必要です');
    if (isDeepSea(id) && !this.isDeepTank(uid)) return tr('深海繁殖装置が必要です');
    if (this.expeditions.usedSlots + c.slots * broodOf(id) > this.backyard.capacity) return tr('保持枠が足りません');
    return '';
  }

  _job(uid, id, stage, now, extra) {
    const job = { v: 2, id, seed: Math.floor(Math.random() * 2 ** 31), rc: 0, begin: now, alive: broodOf(id), cares: 0, last: 0, autoUntil: 0, tasks: [], ...extra };
    this._enter(job, stage, now);
    this.jobs[uid] = job;
    return job;
  }

  /** ペアを入れて産卵（妊娠）の段階を始める。親は在庫から減らない */
  start(uid, id, now = Date.now()) {
    const why = this.blocker(uid, id);
    if (why) {
      this.toast(why, { error: true });
      return false;
    }
    this._job(uid, id, 0, now);
    this._emit();
    this.dispatchEvent(new Event('started'));
    return true;
  }

  /** 展示水槽で生まれた稚魚を、空いているカプセルへ移す。ふ化まで済んだ保育の段階から始まる。移せたらカプセルの uid */
  adopt(tankUid, now = Date.now()) {
    const w = this.births.of(tankUid, now);
    if (!w?.born) return null;
    const free = this.backyard.breeders.filter((uid) => !this.jobs[uid]);
    // ふつうの種は、深海の種のために深海繁殖装置をなるべく空けておく
    const list = free.sort((a, b) => this.isDeepTank(a) - this.isDeepTank(b)).map((uid) => [uid, this.blocker(uid, w.id, true)]);
    const uid = list.find(([, why]) => !why)?.[0];
    if (uid == null) {
      this.toast(list[0]?.[1] ?? (this.backyard.breeders.length ? tr('空いている育成カプセルがありません') : tr('レイアウトでバックヤードに繁殖水槽を設置してください')), { error: true });
      return null;
    }
    this._job(uid, w.id, 2, now, { seed: w.seed, wild: true });
    this.births.take(tankUid);
    const rec = this._rec(w.id);
    rec.spawn++;
    rec.hatch++;
    this._emit();
    this.dispatchEvent(new Event('started'));
    return uid;
  }

  _rand(job) {
    return mulberry32(job.seed + 7919 * job.rc++)();
  }

  _enter(job, stage, now) {
    const dur = stageSeconds(stage, getCreature(job.id).rarity, this.backyard.level('breeding'));
    Object.assign(job, { stage, start: now, end: now + dur * 1000 });
  }

  /** 全部終わる時刻 */
  doneAt(job) {
    let end = job.end;
    for (let k = job.stage + 1; k <= 2; k++) end += stageSeconds(k, getCreature(job.id).rarity) * 1000;
    return end;
  }

  /** 満点に必要な世話の回数（加速や研究で短くなれば減る） */
  need(job) {
    return careNeed((this.doneAt(job) - job.begin) / 1000);
  }

  /** 世話の割合（0〜1） */
  ratio(job) {
    return Math.min(1, job.cares / this.need(job));
  }

  /** もらえるダイヤ（世話の割合に合わせて増える） */
  reward(job, ratio = this.ratio(job)) {
    return Math.round((EARN.breed[getCreature(job.id).rarity] ?? 0) * ratio);
  }

  /** 次の世話ができる時刻（満点なら null） */
  nextCareAt(job) {
    return job.cares >= this.need(job) ? null : job.last + CARE_GAP * 1000;
  }

  canCare(job, now = Date.now()) {
    const at = this.nextCareAt(job);
    return at != null && at <= now && now < this.doneAt(job);
  }

  /** 今できる世話の内容 */
  careText(job) {
    return CARE[job.stage][job.cares % CARE[job.stage].length];
  }

  /** 世話のできるカプセルの uid */
  careable(now = Date.now()) {
    return this.backyard.breeders.filter((uid) => this.jobs[uid] && this.canCare(this.jobs[uid], now));
  }

  _care(job, at) {
    job.cares++;
    job.last = at;
  }

  /** 世話をする */
  care(uid, now = Date.now()) {
    const job = this.jobs[uid];
    if (!job || !this.canCare(job, now)) return false;
    this._care(job, now);
    this._emit();
    return true;
  }

  /** まとめて世話をする。世話をした数を返す */
  careAll(now = Date.now()) {
    const list = this.careable(now);
    for (const uid of list) this._care(this.jobs[uid], now);
    if (list.length) this._emit();
    return list.length;
  }

  /** 加速：産卵・ふ化の段階を sec 縮める */
  boost(uid, sec, now = Date.now()) {
    const job = this.jobs[uid];
    if (!job || job.stage >= 2) return;
    job.end = Math.max(now, job.end - sec * 1000);
    this.tick(now);
    this._emit();
  }

  /** 保育管理アイテム：sec の間の世話を自動で済ませる */
  autoCare(uid, sec, now = Date.now()) {
    const job = this.jobs[uid];
    if (!job || job.stage !== 2) return false;
    job.autoFrom = now;
    job.autoUntil = Math.max(now, job.autoUntil ?? 0) + sec * 1000;
    this.tick(now);
    this._emit();
    return true;
  }

  /** 保育管理中の世話を済ませる（閉じていた間の分も） */
  _auto(job, now) {
    let changed = false;
    for (let guard = 0; guard < 20; guard++) {
      const next = this.nextCareAt(job);
      if (next == null) break;
      const at = Math.max(next, job.autoFrom ?? job.start);
      if (at > now || at > (job.autoUntil ?? 0) || at >= job.end) break;
      this._care(job, at);
      changed = true;
    }
    return changed;
  }

  /** 毎秒：保育管理中の世話・段階の終わり・展示水槽での産卵を処理する */
  tick(now = Date.now()) {
    let changed = this.births.tick(now);
    for (const [uid, job] of Object.entries(this.jobs)) {
      if (!this.backyard.breeders.includes(+uid)) {
        delete this.jobs[uid]; // 繁殖水槽が撤去された
        changed = true;
        continue;
      }
      // 段階をまたいで閉じていた間も、順に進める
      for (let guard = 0; guard < 4; guard++) {
        if (job.stage === 2 && this._auto(job, now)) changed = true;
        if (job.end > now) break;
        changed = true;
        if (job.stage === 2) {
          this._finish(uid, job);
          break;
        }
        const rec = this._rec(job.id);
        if (job.stage === 0) rec.spawn++;
        else rec.hatch++;
        this._enter(job, job.stage + 1, job.end);
      }
    }
    if (changed) this._emit();
  }

  /** 終わり：育った子を在庫へ。結果を 'finished' で知らせる */
  _finish(uid, job) {
    const c = getCreature(job.id);
    const rec = this._rec(job.id);
    const ratio = this.ratio(job);
    const success = ratio >= SUCCESS_RATIO;
    delete this.jobs[uid];
    const babies = babiesOf(job.alive, ratio);
    const morphs = {};
    const p = morphChance(this.backyard.level('breeding'));
    for (let k = 0; k < babies; k++) {
      if (this._rand(job) >= p) continue;
      const kind = pickKind(job.id, this._rand(job));
      morphs[kind] = (morphs[kind] ?? 0) + 1;
    }
    this.expeditions.discover(job.id);
    if (babies > 1) this.expeditions.give(job.id, babies - 1);
    this.expeditions.addVariants(job.id, morphs);
    for (const [k, n] of Object.entries(morphs)) rec[k] = (rec[k] ?? 0) + n;
    if (success) rec.raised++;
    else rec.fail++;
    const gem = this.reward(job, ratio);
    if (gem) this.wallet?.grant(gem, success ? tr('保育成功：{0}', [c.name]) : tr('繁殖：{0}', [c.name]));
    const extra = Object.entries(morphs).map(([k, n]) => tr('{0} {1}匹', [kindName(job.id, k), n])).join(tr('・'));
    const text = tr('{0}の赤ちゃんが{1}匹育ちました{2}。', [c.name, babies, extra ? tr('（{0}が生まれました！）', [extra]) : ''])
      + (ratio < 1 ? tr('世話は{0}%でした。1日2回世話をすると、もっと多く育ちます。', [Math.round(ratio * 100)]) : '');
    this.dispatchEvent(new CustomEvent('finished', { detail: { uid: +uid, id: job.id, kind: success ? 'raised' : 'partial', text, babies, morphs } }));
  }

  /** 前の版の進行中の繁殖（期限つきの世話）を、いまの形に直す。段階と残り時間はそのまま、期限内にした世話を引き継ぐ */
  upgradeJobs() {
    for (const [uid, j] of Object.entries(this.jobs)) {
      if (j?.v === 2) continue;
      if (!getCreature(j?.id) || !(j.end > 0) || !(j.stage >= 0 && j.stage <= 2)) {
        delete this.jobs[uid];
        continue;
      }
      this.jobs[uid] = { v: 2, id: j.id, seed: j.seed ?? 1, rc: j.rc ?? 0, stage: j.stage, begin: j.start ?? j.end, start: j.start ?? j.end, end: j.end, alive: broodOf(j.id), cares: j.onTime ?? 0, last: 0, autoUntil: j.autoUntil ?? 0, tasks: [] };
    }
  }

  /** 以前の繁殖（親2匹・時間だけ）を、産卵の段階として引き継ぐ */
  migrate(oldJobs, now = Date.now()) {
    for (const [uid, j] of Object.entries(oldJobs ?? {})) {
      if (!getCreature(j?.id) || this.jobs[uid]) continue;
      this._job(uid, j.id, 0, now).end = Math.max(now, j.until ?? now);
    }
  }

  _emit() {
    this.dispatchEvent(new Event('change'));
  }
}
