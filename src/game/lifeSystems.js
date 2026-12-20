import { INCOME_PER_VISITOR } from '../management/stageData.js';
import { CREATURES, DISCOVERY_REWARD, RARITY_NAME, getCreature } from '../expedition/creatureData.js';
import { feed, feedCost, isHungry, hasLife, setCareFacilities } from '../expedition/husbandry.js';
import { Backyard } from '../building/backyard.js';
import { researchBonus } from '../building/backyardData.js';
import { setCleanIntervalBoost } from '../tanks/tankCleaning.js';
import { BackyardView } from '../building/buildingViews.js';
import { Crowd } from '../visitors/crowd.js';
import { CareView, EventView, ZukanView } from './lifeViews.js';
import { EVENTS, GOALS, CHAPTERS, OFFLINE_MAX_HOURS, OFFLINE_RATE } from './gameData.js';
import { goalStats } from './goalStats.js';
import { EARN } from '../management/walletData.js';
import { Mailbox } from './mailbox.js';
import { Monthly } from './monthly.js';
import { coinText } from '../ui/currency.js';
import { gain } from '../ui/rewardReveal.js';
import { t as tr } from '../i18n/i18n.js';

const emptyState = () => ({ goals: [], flags: {}, zukan: [], event: null, cooldown: {}, monthly: null, badges: [], offline: null, streak: null });

/** 目標・オフライン収入・来館者・飼育・図鑑・イベントをまとめて管理する */
export class LifeSystems {
  constructor({ sceneMgr, room, manager, economy, ops, inventory, expeditions, previews, toast, getHome, goalEl, isUnlocked, wallet, items }) {
    Object.assign(this, { manager, economy, ops, inventory, expeditions, toast, getHome, goalEl, isUnlocked, wallet, items });
    this.offlineHours = () => OFFLINE_MAX_HOURS; // 館長パスで24時間（main.js が差し込む）
    this.extraCostPerSec = () => 0; // 環境保護区の差し引きの維持費（main.js が差し込む）
    this.state = emptyState();
    this.mail = new Mailbox();
    this.crowd = new Crowd({ scene: sceneMgr.scene, room, manager });
    this.monthly = new Monthly({ state: this.state, manager, expeditions });
    this.backyard = new Backyard({ manager, ops, economy, expeditions, toast, isUnlocked, wallet });
    expeditions.getCapacity = () => this.backyard.capacity;
    this.backyard.breeding.addEventListener('finished', (e) => this._breedResult(e.detail));
    expeditions.addEventListener('discovered', (e) => this._rewardDiscovery(e.detail));
    this.panels = {
      backyard: { title: tr('バックヤード'), live: true, view: new BackyardView({ backyard: this.backyard, expeditions, economy, previews, toast, items, wallet }) },
      care: { title: tr('飼育'), live: true, view: new CareView({ manager, economy, toast, onFed: () => {
        this.state.flags.fed = true;
        this.mail.count('feeds');
      } }) },
      zukan: { title: tr('生き物図鑑'), view: new ZukanView({ expeditions, manager, previews, economy, state: this.state, toast, wallet, backyard: this.backyard }) },
      event: { title: tr('イベント'), live: true, view: new EventView({ economy, items, state: this.state, monthly: this.monthly, previews, getStats: () => this.stats(), toast, onStart: () => { this.state.flags.event = true; this.state.flags.events = (this.state.flags.events ?? 0) + 1; this.monthly.countEvent(); } }) },
    };
    this.dailyInfo = () => null; // デイリーミッションの数 { done, total, ready }（main.js が差し込む）
    // 報酬のボタンで受け取る。カードのほかの所をタップすると、ミッションの画面（main.js の onGoalTap）
    goalEl.addEventListener('click', (e) => (e.target.closest('button') ? this.claimGoal() : this.onGoalTap?.()));
  }

  /**
   * 以前の不具合の救済（1回だけ）：保持枠が満杯で放流され、新種発見のメールが届いたのに1匹も持っていない魚種へ1匹渡す。
   * 展示中・成長に使った魚種は対象外。shown: 展示中の魚種 id の Set
   */
  repairDiscoveries(shown) {
    if (this.state.flags.discoveryFix) return 0;
    this.state.flags.discoveryFix = true;
    const ex = this.expeditions;
    let n = 0;
    for (const key of this.mail.keys) {
      const id = String(key).startsWith('discovery:') ? key.slice(10) : null;
      if (!id || !getCreature(id) || ex.count(id) > 0 || shown.has(id) || (ex.xp[id] ?? 0) > 0) continue;
      ex.give(id);
      n++;
    }
    return n;
  }

  /** 新種を初めて発見したら、レア度に応じた報酬を渡す */
  _rewardDiscovery(ids) {
    for (const id of new Set(ids)) {
      const c = getCreature(id);
      const yen = DISCOVERY_REWARD[c?.rarity] ?? 0;
      if (!c || !yen) continue;
      this.economy.earn(yen);
      gain([{ kind: 'coin', n: yen }]);
      const gem = c.gacha || c.visit || c.promo ? 0 : EARN.discovery[c.rarity] ?? 0; // ガチャ・スタンプ限定種は発見のダイヤなし
      if (gem) this.wallet?.grant(gem, tr('新種発見：{0}', [c.name]));
      this.mail.add({ key: `discovery:${id}`, kind: 'discovery', title: tr('新種発見：{0}', [c.name]), body: tr('図鑑に{0}（レア度 {1}）が載りました。発見の報酬 {2}{3} を受け取りました。', [c.name, RARITY_NAME[c.rarity], coinText(yen), gem ? tr('と{0}ダイヤ', [gem]) : '']), data: { id, yen, dia: gem } });
    }
  }

  stats() {
    const tanks = this.manager.tanks;
    const count = (id) => [...this.manager.objects.values()].filter((o) => o.userData.defId === id).length;
    return {
      tanks: tanks.length,
      creatures: tanks.reduce((s, t) => s + Object.values(t.userData.creatures ?? {}).reduce((a, n) => a + n, 0), 0),
      species: CREATURES.filter((c) => !c.gacha && !c.visit && !c.promo && this.expeditions.seenCount(c.id) > 0).length, // 目標の発見数にガチャ・スタンプ限定種は数えない
      guides: this.ops.staff.guide,
      shops: this.isUnlocked('store') ? 1 : 0,
      cafes: this.isUnlocked('diner') ? 1 : 0,
      hasHome: !!this.getHome(),
      trips: this.expeditions.trips.length,
      flags: this.state.flags,
      stage: this.economy.stageIndex + 1,
      events: this.state.flags.events ?? 0,
      ...goalStats(this.manager, this.expeditions),
    };
  }

  /** イベント開催中の来館者倍率 */
  get visitorMult() {
    const e = this.state.event;
    const event = e && e.until > Date.now() ? EVENTS.find((x) => x.id === e.id).mult : 1;
    return event * (1 + researchBonus(this.backyard.level('display'))) * this.monthly.bonus;
  }

  // ---- 毎秒の処理 ------------------------------------------------------------

  tick() {
    const s = this.stats();
    const count = (id) => [...this.manager.objects.values()].filter((o) => o.userData.defId === id).length;
    this.ops.shops = s.shops;
    this.ops.cafes = s.cafes;
    this.ops.wageMult = 1 - researchBonus(this.backyard.level('welfare'));
    this.ops.cleanerRelief = count('cleanCenter');
    setCleanIntervalBoost(1 + Math.min(4, count('waterPlant')) * 0.25);
    setCareFacilities({ freezer: count('freezer'), liveFeed: count('liveFeed'), foodPrep: count('foodPrep') });
    this.backyard.tick();
    this._breedMail();
    this._month();
    this._husbandry();
    this._renderGoal(s);
  }

  /** 繁殖の世話の時間になったらメールで知らせる（期限内に「世話をする」） */
  _breedMail(now = Date.now()) {
    const br = this.backyard.breeding;
    for (const [uid, job] of Object.entries(br.jobs)) {
      const t = br.pendingTask(job, now);
      if (!t) continue;
      const c = getCreature(job.id);
      const k = job.tasks.indexOf(t);
      this.mail.add({ key: `breed:${uid}:${job.seed}:${job.stage}:${k}`, kind: 'breed', title: tr('{0}の繁殖：世話の時間です', [c.name]), body: tr('{0}。期限を過ぎると子が死んでしまうことがあります。', [br.careText(job)]), data: { uid: +uid, seed: job.seed, stage: job.stage, k }, actionable: true });
    }
  }

  /** 繁殖の結果をメールで知らせる */
  _breedResult({ id, kind, text }) {
    const c = getCreature(id);
    this.mail.add({ kind: 'breedResult', title: tr('{0}の繁殖：{1}', [c?.name ?? '', { raised: tr('保育成功'), partial: tr('保育失敗'), died: tr('全滅'), nospawn: tr('産卵せず') }[kind] ?? tr('結果')]), body: text });
    this.toast(text, { duration: 5000, error: kind === 'died' });
  }

  /** 飼育員が足りていれば自動でエサやり */
  _husbandry() {
    const staffed = this.ops.staff.keeper >= this.ops.required.keeper;
    for (const t of this.manager.tanks.filter(hasLife)) {
      if (staffed && isHungry(t) && this.economy.spend(feedCost(t))) feed(t);
    }
  }

  /** 月が変わったら特集イベントを始め、メールで知らせる */
  _month() {
    if (!this.monthly.ensure()) return;
    const t = this.monthly.theme;
    this.mail.add({ key: `monthly:${this.state.monthly.key}`, kind: 'monthly', title: tr('今月の特集「{0}」が始まりました', [t.name]), body: tr('{0}。特集の生き物を展示すると来館者が増えます。イベントタブでミッションに挑戦しましょう。', [t.text]) });
  }

  /** 今のセクションの目標（全部済んだら undefined） */
  get currentGoal() {
    return GOALS.find((g) => !this.state.goals.includes(g.id));
  }

  get goalReady() {
    return !!this.currentGoal?.done(this.stats());
  }

  _renderGoal(s) {
    const g = this.currentGoal;
    const d = this.dailyInfo();
    const prog = g?.progress?.(s);
    const key = `${g ? `${g.id}:${g.done(s)}:${prog ?? ''}` : 'none'}|${d ? `${d.done}/${d.total}/${d.ready}` : ''}`;
    this.goalEl.hidden = !g && !d;
    if (key === this._goalKey) return;
    this._goalKey = key;
    const daily = d ? `<small class="goal-daily ${d.ready ? 'ready' : ''}">${tr('デイリー {0}/{1}', [d.done, d.total])}${d.ready ? tr(' ・ 報酬を受け取れます') : ''}</small>` : '';
    if (!g) {
      this.goalEl.innerHTML = `<b>${tr('ミッション')}</b>${daily}`;
      return;
    }
    const ready = g.done(s);
    const inCh = GOALS.filter((x) => x.chapter === g.chapter);
    const head = tr('第{0}章 {1} {2}/{3}', [g.chapter, CHAPTERS[g.chapter - 1], inCh.indexOf(g) + 1, inCh.length]);
    const bar = prog && !ready ? `<small class="goal-prog">${prog[0]} / ${prog[1]}</small>` : '';
    // 目標の中身だけを出す（報酬の額や「タップで進め方」は出さない。受け取った物は獲得アイテム一覧で見せる）
    this.goalEl.innerHTML = `<small>${head}</small><b>${g.text}</b>${bar}${ready ? `<button class="primary">${tr('達成！受け取る')}</button>` : ''}${daily}`;
  }

  /** 今の目標の報酬を受け取る。id：画面に出ていた目標（続けて押して次の目標まで受け取らないように） */
  claimGoal(id = this.currentGoal?.id) {
    const g = this.currentGoal;
    if (!g || g.id !== id || !g.done(this.stats())) return;
    this.state.goals.push(g.id);
    this.economy.earn(g.reward);
    const gem = EARN.goal[g.chapter] ?? 0;
    if (gem) this.wallet?.grant(gem, tr('目標達成'));
    gain([{ kind: 'coin', n: g.reward }]); // ダイヤは wallet の 'granted' から同じ一覧に入る
    this._goalKey = null;
  }

  // ---- 閉じていた間の収入 ------------------------------------------------------

  /**
   * 前回の保存からの経過時間ぶんの収入を計算し、受け取り待ちとして state に残す（メールには出さない）。
   * 起動後の「おかえりなさい、館長」（src/ui/welcomeBack.js）で受け取る。受け取らずに閉じた分は次の分に足す
   */
  settleOffline(savedAt, visitorMult) {
    const away = (Date.now() - Date.parse(savedAt)) / 1000;
    if (!(away >= 300)) return;
    const maxH = this.offlineHours();
    const secs = Math.min(away, maxH * 3600);
    const visitors = Math.round(this.manager.totalAppeal() * this.economy.stage.visitorFactor * visitorMult);
    const income = visitors * INCOME_PER_VISITOR * secs * OFFLINE_RATE;
    const wages = (this.ops.wages + this.extraCostPerSec()) * secs * OFFLINE_RATE; // 環境保護区の差し引きの維持費も
    const net = Math.max(0, Math.floor(income - wages));
    const prev = this.state.offline;
    this.state.offline = {
      away: Math.floor(away) + (prev?.away ?? 0),
      visitors,
      income: Math.floor(income) + (prev?.income ?? 0),
      wages: Math.floor(wages) + (prev?.wages ?? 0),
      net: net + (prev?.net ?? 0),
      capped: away > maxH * 3600 ? maxH : prev?.capped ?? 0,
    };
  }

  /** 受け取り待ちの留守中の収入を取り出す（取り出したら消える） */
  takeOffline() {
    const r = this.state.offline;
    this.state.offline = null;
    return r;
  }

  // ---- 保存 ------------------------------------------------------------------

  toJSON() {
    return { ...this.state, backyard: this.backyard.toJSON(), mail: this.mail.toJSON() };
  }

  /** 読み込み。旧データの「開店済み店舗」は設置待ちの在庫に変換する */
  fromJSON(data, { own, oldShops = 0 } = {}) {
    const { backyard, mail, ...rest } = data ?? {};
    Object.assign(this.state, emptyState(), rest);
    this.backyard.fromJSON(backyard);
    this.mail.fromJSON(own ? mail : null); // 訪問先のメールは読まない
    this._goalKey = null;
    if (!own) return;
    for (const t of this.manager.tanks) for (const id of Object.keys(t.userData.creatures ?? {})) this.expeditions.markSeen(id);
    this.ops.shops = this.stats().shops;
  }
}
