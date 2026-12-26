import { mulberry32 } from '../tanks/random.js';
import { piecesOf, fishToNext, maxFish, legacyXpToFish } from './growth.js';
import { getCreature, getDestination, CATCH_WEIGHT, travelPlan, inSeason } from './creatureData.js';
import { allot } from './catchLimit.js';
import { catchPool } from './slugMode.js';
import { isKind, totalOf, tidyKinds, dropKinds } from '../breeding/variantKinds.js';

/**
 * 採取遠征の進行と、捕まえた生物の在庫。
 * 帰還時刻と成果の乱数 seed は出発時に確定する（再読み込みで成果が変わらない）。
 */
/** 調査隊の追加：1隊目の費用（隊を増やすごとに倍数で上がる）と上限 */
const TEAM_COST = 300000;
const MAX_EXTRA_TEAMS = 6;

export class Expeditions extends EventTarget {
  constructor() {
    super();
    this.trips = [];
    this.extraTeams = 0;
    this.creatures = {};
    this.seen = {}; // 図鑑：これまでに手に入れた数
    this.xp = {}; // 成長：魚種ごとに成長に使った匹数（累計）
    this.getCapacity = () => Infinity;
    this.released = []; // 満杯で放流した生き物（直前の受け取り分）
    this.refused = []; // 受取拒否で放流した生き物（直前の受け取り分）
    this.refuse = new Set(); // 受取拒否にした種（育成が終わっている間だけ効く）
    this.variants = {}; // 色違いの数 { 種id: { 種類: 匹数 } }（在庫の数の内数）
    this.lastVariants = null; // 直前の take で一緒に減った色違い { 種類: 匹数 }
    this.getBonusTeams = () => 0; // 課金の調査隊（永久解放・館長パス）。main.js が wallet につなぐ
  }

  /** 在庫の生き物が使っている保持枠 */
  get usedSlots() {
    return Object.entries(this.creatures).reduce((s, [id, n]) => s + (getCreature(id)?.slots ?? 0) * n, 0);
  }

  seenCount(id) {
    return this.seen[id] ?? 0;
  }

  /** 図鑑に載せる（捕獲数は増やさない） */
  markSeen(id) {
    this.seen[id] = Math.max(1, this.seenCount(id));
  }

  /** 新しく手に入れた生物を在庫に加える */
  discover(id) {
    const fresh = this.seenCount(id) === 0;
    this.seen[id] = this.seenCount(id) + 1;
    this.give(id);
    if (fresh) this._newSpecies([id]);
  }

  /** まとめて手に入れた生物（{ 種: 数 }）を在庫に加える。知らせは1回だけ（合同調査は一度に数千匹になることがある） */
  discoverMany(counts) {
    const fresh = Object.keys(counts).filter((id) => this.seenCount(id) === 0);
    for (const [id, n] of Object.entries(counts)) {
      this.seen[id] = this.seenCount(id) + n;
      this.creatures[id] = this.count(id) + n;
    }
    this._emit();
    this._newSpecies(fresh);
  }

  /**
   * 合同調査の成果（{ 種: 数 }）を受け取る。受取拒否の種は在庫に入れずに放流する（図鑑の数は増える）。
   * { kept, refused }（どちらも { 種: 数 }）を返す
   */
  receiveMany(counts) {
    const kept = {};
    const refused = {};
    for (const [id, n] of Object.entries(counts)) (this.refuses(id) ? refused : kept)[id] = n;
    for (const [id, n] of Object.entries(refused)) this.seen[id] = this.seenCount(id) + n;
    this.discoverMany(kept);
    this._arrived(Object.keys(kept));
    return { kept, refused };
  }

  /** 採取遠征・合同調査で在庫に入った種を知らせる（受取拒否の案内。ui/refusePrompt.js） */
  _arrived(ids) {
    if (ids.length) this.dispatchEvent(new CustomEvent('arrived', { detail: [...new Set(ids)] }));
  }

  /** 届いたらすぐ放流する種か（受取拒否は、育成が終わった種にだけ効く） */
  refuses(id) {
    return this.refuse.has(id) && this.isMaxed(id);
  }

  /** 受取拒否を入れる・外す（育成が終わっていない種には入れられない） */
  setRefuse(ids, on) {
    for (const id of [ids].flat()) {
      if (!on) this.refuse.delete(id);
      else if (this.isMaxed(id)) this.refuse.add(id);
    }
    this._emit();
  }

  /** 初めて図鑑に載った魚種を知らせる（新種発見の報酬。lifeSystems が受け取る） */
  _newSpecies(ids) {
    if (ids.length) this.dispatchEvent(new CustomEvent('discovered', { detail: ids }));
  }

  count(id) {
    return this.creatures[id] ?? 0;
  }

  /** 同時に出せる調査隊の数（レベルと同数＋追加した隊＋課金の隊） */
  teamLimit(stageLevel) {
    return stageLevel + this.extraTeams + this.getBonusTeams();
  }

  /** 次の調査隊を追加する費用。上限なら null */
  get nextTeamCost() {
    return this.extraTeams < MAX_EXTRA_TEAMS ? TEAM_COST * (this.extraTeams + 1) : null;
  }

  addTeam() {
    this.extraTeams++;
    this._emit();
  }

  canDepart(stageLevel) {
    return this.trips.length < this.teamLimit(stageLevel);
  }

  /** mode：'normal'（ウミウシ以外）｜'slug'（ウミウシだけ。slugMode.js） */
  depart(dest, seconds = dest.seconds, method = null, now = Date.now(), mode = 'normal') {
    this.trips.push({ dest: dest.id, method, doneAt: now + seconds * 1000, seed: Math.floor(Math.random() * 2 ** 31), ...(mode === 'slug' && { mode }) });
    this._emit();
  }

  /** 立地を移したとき、航海中の隊の残り時間を新しい距離に合わせる（帰還済みの隊はそのまま） */
  rescaleTrips(from, to, now = Date.now()) {
    for (const t of this.trips) {
      if (this.isDone(t, now)) continue;
      const d = getDestination(t.dest);
      const ratio = travelPlan(d, to).seconds / travelPlan(d, from).seconds;
      t.doneAt = now + Math.round((t.doneAt - now) * ratio);
    }
    this._emit();
  }

  isDone(trip, now = Date.now()) {
    return trip.doneAt <= now;
  }

  /** 帰還した隊の成果（受け取る前に見せる。seed で決まっているので受け取りと同じ結果） */
  preview(index) {
    const trip = this.trips[index];
    return trip ? rollCatch(trip) : [];
  }

  /** 加速：帰還までの時間を sec 縮める（成果の季節は出発時の予定のまま） */
  boost(index, sec) {
    const trip = this.trips[index];
    if (!trip) return;
    trip.rollAt ??= trip.doneAt;
    trip.doneAt -= sec * 1000;
    this._emit();
  }

  /** 隊（trips）を順に受け取ると、保持枠が足りずに放流になる数（claim と同じ決まり）。受取拒否の分は数えない */
  releaseCount(trips, multOf = () => 1) {
    const seen = new Set();
    let used = this.usedSlots;
    let out = 0;
    for (const trip of trips) {
      for (const id of rollCatch(trip)) {
        for (let k = 0; k < multOf(trip); k++) {
          const isNew = this.seenCount(id) === 0 && !seen.has(id);
          seen.add(id);
          if (this.refuses(id)) continue;
          const slots = getCreature(id).slots;
          if (!isNew && used + slots > this.getCapacity()) out++;
          else used += slots;
        }
      }
    }
    return out;
  }

  /** 帰還した隊の成果を受け取り、捕まえた生物の id 一覧を返す。mult：採取倍のアイテム（成果の数を2倍・4倍） */
  claim(index, now = Date.now(), mult = 1) {
    const trip = this.trips[index];
    if (!trip || !this.isDone(trip, now)) return [];
    const caught = rollCatch(trip).flatMap((id) => Array(Math.max(1, mult | 0)).fill(id));
    this.trips.splice(index, 1);
    this.released = [];
    this.refused = [];
    const kept = [];
    const fresh = [];
    for (const id of caught) {
      const isNew = this.seenCount(id) === 0;
      if (isNew) fresh.push(id);
      this.seen[id] = this.seenCount(id) + 1; // 放流しても図鑑には載る
      if (this.refuses(id)) {
        this.refused.push(id);
        continue;
      }
      // 新種は保持枠が満杯でも1匹目を持ち帰る（図鑑に載ったのに在庫が無い、を防ぐ）
      if (!isNew && this.usedSlots + getCreature(id).slots > this.getCapacity()) {
        this.released.push(id);
        continue;
      }
      this.creatures[id] = this.count(id) + 1;
      kept.push(id);
    }
    this.dispatchEvent(new CustomEvent('claimed', { detail: caught }));
    this._newSpecies(fresh);
    this._arrived(kept);
    this._emit();
    return kept;
  }

  take(id, n = 1) {
    if (this.count(id) < n) return false;
    this.creatures[id] -= n;
    this.lastVariants = this._clampVariants(id); // ふつうの個体から先に使い、足りない分だけ色違いが減る
    this._emit();
    return true;
  }

  // ---- 色違い（在庫の数の内数。種類は src/breeding/variantKinds.js） ----------------

  /** { 種類: 匹数 }（持っている種類だけ） */
  variantsOf(id) {
    return { ...this.variants[id] };
  }

  variantTotal(id) {
    return totalOf(this.variants[id]);
  }

  /** 色違いを n 匹ぶん記録する（在庫の数はすでに増えていること） */
  addVariant(id, kind, n = 1) {
    if (!(n > 0) || !isKind(id, kind)) return;
    const v = this.variantsOf(id);
    v[kind] = (v[kind] ?? 0) + n;
    this.variants[id] = v;
    this._clampVariants(id);
    this._emit();
  }

  /** 色違いをまとめて記録する。moved = { 種類: 匹数 } */
  addVariants(id, moved) {
    for (const [k, n] of Object.entries(moved ?? {})) this.addVariant(id, k, n);
  }

  /** 色違いを n 匹取り出す（水槽へ展示するとき） */
  takeVariant(id, kind, n = 1) {
    const v = this.variantsOf(id);
    if (!(v[kind] >= n) || this.count(id) < n) return false;
    v[kind] -= n;
    this.variants[id] = v;
    this.creatures[id] -= n;
    this._clampVariants(id);
    this._emit();
    return true;
  }

  /** 在庫の数を超えた色違いを減らし、0匹の種類を消す。減った分 { 種類: 匹数 } を返す */
  _clampVariants(id) {
    const v = tidyKinds(id, this.variants[id]);
    const gone = dropKinds(v, totalOf(v) - this.count(id));
    if (Object.keys(v).length) this.variants[id] = v;
    else delete this.variants[id];
    return gone;
  }

  /** 魚種の成長：埋まったピースの数（0〜48） */
  pieces(id) {
    return piecesOf(this.xp[id] ?? 0);
  }

  /**
   * 成長に使える匹数。展示中の魚は使わない。
   * 展示していない魚種は、在庫に最低1匹残す（全部使うと手元からいなくなるため）
   */
  usable(id, shown = 0) {
    // 色違いは成長に使わない
    return Math.max(0, this.count(id) - this.variantTotal(id) - (shown > 0 ? 0 : 1));
  }

  /** 使える在庫で次のピースを埋められるか（図鑑の通知バッジ） */
  canLevelUp(id, shown = 0) {
    const n = this.usable(id, shown);
    return n > 0 && n >= fishToNext(this.xp[id] ?? 0);
  }

  /** 全部のピースを埋め終えたか */
  isMaxed(id) {
    return (this.xp[id] ?? 0) >= maxFish();
  }

  /** 在庫の同じ魚種 n 匹を成長に使う（全部埋まる分まで）。{ from, to, used } を返す（使えなければ null） */
  grow(id, n = 1, shown = 0) {
    const room = maxFish() - (this.xp[id] ?? 0);
    n = Math.min(n, room);
    if (n < 1 || this.usable(id, shown) < n) return null;
    const from = this.pieces(id);
    this.creatures[id] -= n;
    this._clampVariants(id);
    this.xp[id] = (this.xp[id] ?? 0) + n;
    this._emit();
    return { from, to: this.pieces(id), used: n };
  }

  give(id, n = 1) {
    this.creatures[id] = this.count(id) + n;
    this._emit();
  }

  toJSON() {
    return { extraTeams: this.extraTeams, trips: this.trips.map((t) => ({ ...t })), creatures: { ...this.creatures }, seen: { ...this.seen }, xp: { ...this.xp }, xpv: 4, variants: structuredClone(this.variants), refuse: [...this.refuse] };
  }

  fromJSON(data) {
    this.extraTeams = data?.extraTeams ?? 0;
    this.trips = Array.isArray(data?.trips) ? data.trips.filter((t) => getDestination(t.dest)).map((t) => ({ ...t })) : [];
    // 削除した魚種（総称だった種など）は捨てる
    const known = (o) => Object.fromEntries(Object.entries(o ?? {}).filter(([id]) => getCreature(id)));
    this.creatures = known(data?.creatures);
    this.seen = known(data?.seen);
    this.xp = known(data?.xp);
    this.variants = known(data?.variants);
    this.refuse = new Set((Array.isArray(data?.refuse) ? data.refuse : []).filter((id) => getCreature(id)));
    for (const id of Object.keys(this.variants)) this._clampVariants(id);
    // xpv 4・2 は使った匹数。版なし・xpv 3 は経験値なので、旧版の1匹の経験値で割って匹数に直す
    if (data?.xpv !== 4 && data?.xpv !== 2) for (const id of Object.keys(this.xp)) this.xp[id] = legacyXpToFish(id, this.xp[id]);
    for (const [id, n] of Object.entries(this.creatures)) if (n > 0) this.markSeen(id);
    this._emit();
  }

  _emit() {
    this.dispatchEvent(new Event('change'));
  }
}

/** 2〜4匹をレア度の重みで抽選 */
export function rollCatch(trip) {
  const rand = mulberry32(trip.seed);
  // 通常の隊はウミウシ以外、ウミウシモードの隊はウミウシだけ（捕れる種が無ければ採取地の全種）
  const dest = getDestination(trip.dest);
  const byMode = catchPool(dest, trip.mode).filter((id) => getCreature(id));
  const pool0 = byMode.length ? byMode : dest.pool.filter((id) => getCreature(id));
  // 季節外の生き物は捕れない（全部が季節外なら季節を問わない）
  const fresh = pool0.filter((id) => inSeason(getCreature(id), trip.rollAt ?? trip.doneAt));
  const all = fresh.length ? fresh : pool0;
  const byMethod = trip.method && allot(dest.id, pool0).find((m) => m.id === trip.method)?.catches;
  const usable = byMethod ? all.filter((id) => byMethod.includes(id)) : all;
  const pool = (usable.length ? usable : all).map(getCreature);
  const total = pool.reduce((s, c) => s + CATCH_WEIGHT[c.rarity], 0);
  const n = 2 + Math.floor(rand() * 3);
  return Array.from({ length: n }, () => {
    let r = rand() * total;
    for (const c of pool) {
      r -= CATCH_WEIGHT[c.rarity];
      if (r < 0) return c.id;
    }
    return pool[0].id;
  });
}
