import { getCreature } from '../expedition/creatureData.js';
import { speciesAppeal } from '../expedition/growth.js';

/**
 * 屋外の生け簀（100m × 100m）。水族館レベル5で解放し、5m 格子で自由に区画を切って生き物を展示する。
 * 区画はそれぞれ1つの展示（水槽と同じく生き物を入れる）。将来ザトウクジラなどの大型種も入れられる広さ。
 * state = { unlocked, seq, sections: [{ id, x0, z0, x1, z1, creatures: { id: 匹数 } }] }（x/z はマス番号、両端を含む）
 */
export const PEN = {
  size: 100, // m
  cell: 5, // m（区画の格子）
  depth: 10, // m（水深）
  unlockLevel: 5,
  unlockCost: 30000000,
  cellCost: 60000, // 1マス（5m×5m）の網と浮き桟橋の費用
  slotsPerM2: 1, // 収容枠（水槽の収容枠と同じ単位）
};
export const PEN_N = PEN.size / PEN.cell; // 20 マス

const inside = (s, i, j) => i >= s.x0 && i <= s.x1 && j >= s.z0 && j <= s.z1;
export const sectionCells = (s) => (s.x1 - s.x0 + 1) * (s.z1 - s.z0 + 1);
export const sectionSize = (s) => ({ w: (s.x1 - s.x0 + 1) * PEN.cell, d: (s.z1 - s.z0 + 1) * PEN.cell });

export class SeaPen extends EventTarget {
  constructor() {
    super();
    this.state = SeaPen.emptyState();
  }

  static emptyState() {
    return { unlocked: false, seq: 0, sections: [] };
  }

  get unlocked() {
    return this.state.unlocked;
  }

  get sections() {
    return this.state.sections;
  }

  canUnlock(level) {
    return !this.unlocked && level >= PEN.unlockLevel;
  }

  unlock() {
    this.state.unlocked = true;
    this._emit();
  }

  sectionAt(i, j) {
    return this.sections.find((s) => inside(s, i, j)) ?? null;
  }

  getSection(id) {
    return this.sections.find((s) => s.id === id) ?? null;
  }

  /** 2点を対角にした長方形。範囲外・他の区画と重なるなら null（ignore の区画とは重なってよい＝形を変えるとき） */
  rectOf(a, b, ignore = null) {
    const r = { x0: Math.min(a[0], b[0]), z0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), z1: Math.max(a[1], b[1]) };
    if (r.x0 < 0 || r.z0 < 0 || r.x1 >= PEN_N || r.z1 >= PEN_N) return null;
    for (let i = r.x0; i <= r.x1; i++) {
      for (let j = r.z0; j <= r.z1; j++) {
        const s = this.sectionAt(i, j);
        if (s && s.id !== ignore) return null;
      }
    }
    return r;
  }

  /** 新しく網を張るマスの数（形を変えるときは、もとの区画と重なるマスは数えない） */
  newCells(r, editId = null) {
    const s = editId != null ? this.getSection(editId) : null;
    if (!s) return sectionCells(r);
    let n = 0;
    for (let i = r.x0; i <= r.x1; i++) for (let j = r.z0; j <= r.z1; j++) if (!inside(s, i, j)) n++;
    return n;
  }

  buildCost(r, editId = null) {
    return this.newCells(r, editId) * PEN.cellCost;
  }

  /** 区画を作る（費用は呼び出し側で払う） */
  addSection(r) {
    const s = { id: ++this.state.seq, ...r, creatures: {} };
    this.sections.push(s);
    this._emit();
    return s;
  }

  /** 区画の形を変える（広げる・狭める・移す）。中の生き物はそのまま。重なる・入りきらないなら false */
  resizeSection(id, r) {
    const s = this.getSection(id);
    if (!s || !this.rectOf([r.x0, r.z0], [r.x1, r.z1], id) || this.used(s) > this.capacity(r)) return false;
    Object.assign(s, { x0: r.x0, z0: r.z0, x1: r.x1, z1: r.z1 });
    this._emit();
    return true;
  }

  /** いくつかの区画の生き物を合わせる { id: 匹数 }（もう無い区画は飛ばす） */
  gather(ids) {
    const all = {};
    for (const sid of ids) for (const [id, n] of Object.entries(this.getSection(sid)?.creatures ?? {})) all[id] = (all[id] ?? 0) + n;
    return all;
  }

  /**
   * 再区画整備の反映：区画をまるごと plots（penPlan.js の toData）に置き換える。生き物は from の区画から引き継ぐ。
   * 引き継ぎ先の無い生き物と、工事中に増えて入りきらない生き物を返す { id: 匹数 }（呼び出し側で在庫へ戻す）
   */
  applyPlan(plots) {
    const back = {};
    const give = (id, n) => (back[id] = (back[id] ?? 0) + n);
    const taken = new Set();
    const next = [];
    for (const p of plots) {
      const from = p.from.filter((id) => this.getSection(id) && !taken.has(id));
      from.forEach((id) => taken.add(id));
      const s = { id: from[0] ?? ++this.state.seq, x0: p.x0, z0: p.z0, x1: p.x1, z1: p.z1, creatures: this.gather(from) };
      for (const [id, n] of Object.entries(s.creatures).reverse()) {
        const over = this.used(s) - this.capacity(s);
        if (over <= 0) break;
        const k = Math.min(n, Math.ceil(over / (getCreature(id)?.slots || 1)));
        give(id, k);
        if (k === n) delete s.creatures[id];
        else s.creatures[id] = n - k;
      }
      next.push(s);
    }
    const gone = this.sections.filter((s) => !taken.has(s.id)).map((s) => s.id);
    for (const [id, n] of Object.entries(this.gather(gone))) give(id, n);
    this.state.sections = next;
    this._emit();
    return back;
  }

  /** すべての区画を撤去し、中の生き物をまとめて返す { id: 匹数 } */
  removeAll() {
    const back = {};
    for (const s of this.sections) for (const [id, n] of Object.entries(s.creatures)) back[id] = (back[id] ?? 0) + n;
    this.state.sections = [];
    this._emit();
    return back;
  }

  /** 区画を撤去し、中の生き物を返す { id: 匹数 } */
  removeSection(id) {
    const s = this.getSection(id);
    if (!s) return {};
    this.state.sections = this.sections.filter((x) => x !== s);
    this._emit();
    return s.creatures;
  }

  capacity(s) {
    const { w, d } = sectionSize(s);
    return w * d * PEN.slotsPerM2;
  }

  used(s) {
    return Object.entries(s.creatures).reduce((sum, [id, n]) => sum + (getCreature(id)?.slots ?? 0) * n, 0);
  }

  /** 区画に入れられる匹数 */
  room(s, id) {
    const c = getCreature(id);
    return c ? Math.max(0, Math.floor((this.capacity(s) - this.used(s)) / c.slots)) : 0;
  }

  addCreature(s, id, n) {
    s.creatures[id] = (s.creatures[id] ?? 0) + n;
    this._emit();
  }

  takeCreature(s, id, n) {
    const have = s.creatures[id] ?? 0;
    const k = Math.min(have, n);
    if (k <= 0) return 0;
    s.creatures[id] = have - k;
    if (!s.creatures[id]) delete s.creatures[id];
    this._emit();
    return k;
  }

  /** 展示の一覧（ランキング・成長の「展示中」の判定用。水槽と同じ形 { userData: { creatures } }） */
  get exhibits() {
    return this.sections.map((s) => ({ userData: { creatures: s.creatures } }));
  }

  /** 生け簀全体の集客力。広い海を泳ぐ姿は見ごたえがあるので、水槽より2割高い */
  appeal() {
    if (!this.unlocked) return 0;
    let sum = this.sections.length ? 20 : 0;
    for (const s of this.sections) {
      for (const [id, n] of Object.entries(s.creatures)) {
        const c = getCreature(id);
        if (c && n > 0) sum += speciesAppeal(c, id, n) * 1.2;
      }
    }
    return sum;
  }

  toJSON() {
    return structuredClone(this.state);
  }

  fromJSON(data) {
    const st = { ...SeaPen.emptyState(), ...(data ?? {}) };
    st.sections = (st.sections ?? []).filter((s) => [s.x0, s.z0, s.x1, s.z1].every((v) => Number.isInteger(v) && v >= 0 && v < PEN_N));
    for (const s of st.sections) s.creatures = Object.fromEntries(Object.entries(s.creatures ?? {}).filter(([id, n]) => n > 0 && getCreature(id)));
    this.state = st;
    this._emit();
  }

  _emit() {
    this.dispatchEvent(new Event('change'));
  }
}
