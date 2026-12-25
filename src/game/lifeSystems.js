import { INCOME_PER_VISITOR } from '../management/stageData.js';
import { CREATURES, DISCOVERY_REWARD, RARITY_NAME, getCreature } from '../expedition/creatureData.js';
import { feed, feedCost, isHungry, hasLife, setCareFacilities } from '../expedition/husbandry.js';
import { Backyard } from '../building/backyard.js';
import { researchBonus } from '../building/backyardData.js';
import { setCleanIntervalBoost } from '../tanks/tankCleaning.js';
import { BackyardView } from '../building/buildingViews.js';
import { BreedView } from '../breeding/breedView.js';
import { CARE_GAP } from '../breeding/breedData.js';
import { tankLabel } from '../tanks/tankLabel.js';
import { Crowd } from '../visitors/crowd.js';
import { CareView, EventView, ZukanView } from './lifeViews.js';
import { fmtLeft, jobSeconds } from '../management/buildTimes.js';
import { EVENTS, GOALS, OFFLINE_MAX_HOURS, OFFLINE_RATE } from './gameData.js';
import { goalStats } from './goalStats.js';
import { EARN } from '../management/walletData.js';
import { Mailbox } from './mailbox.js';
import { Monthly } from './monthly.js';
import { coinText } from '../ui/currency.js';
import { gain } from '../ui/rewardReveal.js';
import { icon } from '../ui/icons.js';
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
    this.backyard.breeding.births.addEventListener('born', (e) => this._babyMail(e.detail));
    expeditions.addEventListener('discovered', (e) => this._rewardDiscovery(e.detail));
    this.panels = {
      backyard: { title: tr('バックヤード'), live: true, view: new BackyardView({ backyard: this.backyard, expeditions, economy }) },
      breed: { title: tr('繁殖施設'), live: true, view: new BreedView({ backyard: this.backyard, manager, expeditions, previews, items, wallet, toast }) },
      care: { title: tr('飼育'), live: true, view: new CareView({ manager, economy, toast, onFed: () => {
        this.state.flags.fed = true;
        this.mail.count('feeds');
      } }) },
      zukan: { title: tr('生き物図鑑'), view: new ZukanView({ expeditions, manager, previews, economy, state: this.state, toast, wallet, backyard: this.backyard }) },
      event: { title: tr('イベント'), live: true, view: new EventView({ economy, items, state: this.state, monthly: this.monthly, previews, getStats: () => this.stats(), toast, onStart: () => { this.state.flags.event = true; this.state.flags.events = (this.state.flags.events ?? 0) + 1; this.monthly.countEvent(); } }) },
    };
    this.dailyInfo = () => null; // デイリーミッションの数 { done, total, ready }（main.js が差し込む）
    goalEl.addEventListener('click', () => this.onGoalTap?.()); // ミッションの画面（main.js）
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

  /** 世話のできるカプセルがあればメールで知らせる。カプセルごとではなく1通だけにし、世話が済んだら閉じる */
  _breedMail(now = Date.now()) {
    const br = this.backyard.breeding;
    // カプセルに入れた直後の世話は知らせない（その場でできる）
    const n = br.careable(now).filter((uid) => now - Math.max(br.jobs[uid].last, br.jobs[uid].begin) >= CARE_GAP * 1000).length;
    const open = this.mail.items.find((m) => m.kind === 'breedCare' && !m.done);
    if (open && !br.careable(now).length) this.mail.finish(open.id, tr('世話をしました'));
    if (open || !n) return;
    for (const m of this.mail.items.filter((x) => x.kind === 'breedCare')) this.mail.remove(m.id);
    this.mail.add({ key: `breedCare:${now}`, kind: 'breedCare', title: tr('繁殖施設で世話ができます'), body: tr('育成カプセルの赤ちゃんが世話を待っています。タップすると繁殖施設を開きます。'), actionable: true });
  }

  /** 展示水槽で赤ちゃんが生まれた：メールをタップするとその水槽を映す（mailView.js） */
  _babyMail({ uid, id, seed }) {
    const tank = this.manager.objects.get(uid);
    const name = getCreature(id)?.name ?? '';
    this.mail.add({ key: `baby:${uid}:${seed}`, kind: 'baby', title: tr('{0}の水槽で赤ちゃんが生まれました', [name]), body: tr('{0}で生まれました。タップして水槽を見に行き、「稚魚を回収」を押すと繁殖施設で育てられます。', [tankLabel(this.manager, tank)]), data: { uid, id, seed }, actionable: true });
    this.toast(tr('{0}の水槽で赤ちゃんが生まれました', [name]), { duration: 5000 });
  }

  /** 繁殖の結果をメールで知らせる */
  _breedResult({ id, text }) {
    this.mail.add({ kind: 'breedResult', title: tr('{0}の赤ちゃんが育ちました', [getCreature(id)?.name ?? '']), body: text });
    this.toast(text, { duration: 5000 });
  }

  /** 長い工事が終わった：メールで知らせる（builder.js の onLongDone） */
  buildDone(job) {
    this.mail.add({ key: `build:${job.kind}:${job.id}:${job.start}`, kind: 'build', title: tr('{0}の工事が完了しました', [job.label]), body: tr('{0}の工事が終わり、使えるようになりました。', [fmtLeft(jobSeconds(job))]) });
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

  /**
   * 左上のミッションのボタン：デイリーが残っていれば「デイリー 3/6」、全部達成したら今の目標を
   * 「章-章の中の番号 (進み)」で出す（第5章の4つ目で 3/4 なら「5-4 (3/4)」）。受け取れる報酬があれば赤い点
   */
  _renderGoal(s) {
    const g = this.currentGoal;
    const d = this.dailyInfo();
    this.goalEl.hidden = !g && !d;
    const goal = g && (!d || d.done >= d.total);
    let text = d ? tr('デイリー {0}/{1}', [d.done, d.total]) : '';
    if (goal) {
      const [have, need] = g.progress?.(s) ?? [g.done(s) ? 1 : 0, 1]; // 数えない目標は 0/1
      text = `${g.chapter}-${GOALS.filter((x) => x.chapter === g.chapter).indexOf(g) + 1} (${have}/${need})`;
    }
    const ready = !!d?.ready || !!g?.done(s);
    const label = [tr('ミッション'), text, goal && g.text, ready && tr('受け取れます')].filter(Boolean).join(' ');
    if (label === this._goalKey) return;
    this._goalKey = label;
    this.goalEl.setAttribute('aria-label', label);
    this.goalEl.innerHTML = `${icon('checklist', 20)}<b>${text}</b>${ready ? '<i class="ms-dot"></i>' : ''}`;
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
    const { visitors, income, wages, net } = this.offlineSums(secs, visitorMult);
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

  /** 留守の secs 秒ぶんの来館者・入館料・賃金・差し引き（いまの館のようすで計算） */
  offlineSums(secs, visitorMult) {
    const visitors = Math.round(this.manager.totalAppeal() * this.economy.stage.visitorFactor * visitorMult);
    const income = visitors * INCOME_PER_VISITOR * secs * OFFLINE_RATE;
    const wages = (this.ops.wages + this.extraCostPerSec()) * secs * OFFLINE_RATE; // 環境保護区の差し引きの維持費も
    return { visitors, income, wages, net: Math.max(0, Math.floor(income - wages)) };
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
