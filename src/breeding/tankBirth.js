import { getCreature } from '../expedition/creatureData.js';
import { tankHealth } from '../expedition/husbandry.js';
import { hasPair, isDeepSea } from './breedData.js';

const H = 3600 * 1000;
/** 抽選の間隔と当たる確率（館全体で、およそ2日に1回） */
export const ROLL_EVERY = 6 * H;
export const ROLL_CHANCE = 0.15;
/** 産卵・妊娠してから生まれるまで */
export const CARRY_TIME = 12 * H;
/** 幸福度がこれ以上の水槽だけ */
export const MIN_HEALTH = 0.8;
/** 同時に産卵・妊娠中と回収待ちにできる水槽の数 */
const MAX_AT_ONCE = 3;
/** 閉じていた間の抽選をさかのぼる回数（2日ぶん） */
const MAX_CATCH_UP = 8;

/**
 * 展示水槽での自然な産卵・妊娠。
 * state（breeding.state.wild）= { next: 次の抽選の時刻, tanks: { 水槽uid: { id, at: 生まれる時刻, seed } } }
 * 生まれたら 'born'、回収は breeding.adopt()。生まれた後は回収するまで消えない（水槽を撤去したときと、生まれる前に親を全部戻したときは消える）
 */
export class TankBirth extends EventTarget {
  constructor({ breeding, manager, random = Math.random }) {
    super();
    Object.assign(this, { breeding, manager, random });
  }

  get state() {
    const s = this.breeding.state;
    s.wild ??= { next: 0, tanks: {} };
    return s.wild;
  }

  /** 水槽の様子：null / { id, born（回収できる） , at, seed } */
  of(uid, now = Date.now()) {
    const w = this.state.tanks[uid];
    return w ? { ...w, born: w.at <= now } : null;
  }

  /** 自然に殖えられる種（繁殖施設で育てられる種だけ。回収できずに困らないように） */
  _candidates(now) {
    const { backyard } = this.breeding;
    const deep = backyard.breeders.some((uid) => this.breeding.isDeepTank(uid));
    const out = [];
    for (const t of this.manager.tanks) {
      if (this.state.tanks[t.userData.uid]) continue;
      const ids = Object.entries(t.userData.creatures ?? {}).filter(([id, n]) => {
        const c = getCreature(id);
        return c && hasPair(id, n) && backyard.canBreed(c) && (!isDeepSea(id) || deep);
      });
      if (ids.length && tankHealth(t, now) >= MIN_HEALTH) out.push([t.userData.uid, ids.map(([id]) => id)]);
    }
    return out;
  }

  _pick(list) {
    return list[Math.min(list.length - 1, Math.floor(this.random() * list.length))];
  }

  /** 毎秒：いなくなった親の記録を消し、時間が来たら抽選する。変わったら true */
  tick(now = Date.now()) {
    const s = this.state;
    let changed = false;
    for (const [uid, w] of Object.entries(s.tanks)) {
      const t = this.manager.objects.get(+uid);
      if (!t || (w.at > now && !(t.userData.creatures?.[w.id] > 0))) {
        delete s.tanks[uid];
        changed = true;
      } else if (w.at <= now && !w.told) {
        w.told = true;
        changed = true;
        this.dispatchEvent(new CustomEvent('born', { detail: { uid: +uid, id: w.id, seed: w.seed } }));
      }
    }
    if (!s.next) s.next = now + ROLL_EVERY;
    // 長く閉じていたら、さかのぼるのは2日ぶんまで。端末の時計が戻ったときは、次の抽選が遠くなりすぎないように
    if (now - s.next > ROLL_EVERY * MAX_CATCH_UP) s.next = now - ROLL_EVERY * (MAX_CATCH_UP - 1);
    if (s.next - now > ROLL_EVERY) s.next = now + ROLL_EVERY;
    while (s.next <= now) {
      const at = s.next;
      s.next += ROLL_EVERY;
      if (this.random() >= ROLL_CHANCE || Object.keys(s.tanks).length >= MAX_AT_ONCE) continue;
      const list = this._candidates(now);
      if (!list.length) continue;
      const [uid, ids] = this._pick(list);
      s.tanks[uid] = { id: this._pick(ids), at: at + CARRY_TIME, seed: Math.floor(this.random() * 2 ** 31) };
      changed = true;
    }
    return changed;
  }

  /** 回収した（繁殖施設のカプセルへ移した） */
  take(uid) {
    delete this.state.tanks[uid];
  }
}
