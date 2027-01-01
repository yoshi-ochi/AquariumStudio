import { PEN, PEN_N, sectionCells } from './seaPen.js';

/**
 * 生け簀の再区画整備の下書き。いまの区画を写した図面の上で区切りを引き直し、まとめて1回の工事で反映する（SeaPen.applyPlan）。
 * plots = [{ from: [引き継ぐ区画の id], hue: 色の番号, x0, z0, x1, z1 }]。生き物は写さず、いつも本物の区画から数える。
 */
const overlaps = (p, r) => p.x0 <= r.x1 && p.x1 >= r.x0 && p.z0 <= r.z1 && p.z1 >= r.z0;
const covers = (r, p) => r.x0 <= p.x0 && r.x1 >= p.x1 && r.z0 <= p.z0 && r.z1 >= p.z1;
const keyOf = (s) => `${s.id}:${s.x0}:${s.z0}:${s.x1}:${s.z1}`;

/** p から r にかかった分を切り取った残り。長方形にならなければ null */
export function trimRect(p, r) {
  if (r.z0 <= p.z0 && r.z1 >= p.z1) { // 縦いっぱいにかかる：左か右が残る
    if (r.x0 <= p.x0) return { ...p, x0: r.x1 + 1 };
    if (r.x1 >= p.x1) return { ...p, x1: r.x0 - 1 };
  }
  if (r.x0 <= p.x0 && r.x1 >= p.x1) { // 横いっぱいにかかる：上か下が残る
    if (r.z0 <= p.z0) return { ...p, z0: r.z1 + 1 };
    if (r.z1 >= p.z1) return { ...p, z1: r.z0 - 1 };
  }
  return null;
}

export class PenPlan {
  constructor(pen) {
    this.pen = pen;
    this.base = pen.sections.map(keyOf).join();
    this.plots = pen.sections.map((s, hue) => ({ from: [s.id], hue, x0: s.x0, z0: s.z0, x1: s.x1, z1: s.z1 }));
    this.past = []; // 1つ戻す用
  }

  /** 下書きの間に本物の区画が変わった（撤去・工事の完成・セーブの読み込み） */
  get stale() {
    return this.pen.sections.map(keyOf).join() !== this.base;
  }

  get changed() {
    return this.plots.map((p) => keyOf({ ...p, id: p.from.join('+') })).sort().join() !== this.pen.sections.map(keyOf).sort().join();
  }

  plotAt(i, j) {
    return this.plots.find((p) => i >= p.x0 && i <= p.x1 && j >= p.z0 && j <= p.z1) ?? null;
  }

  /**
   * 2点を対角にした区画を引く。丸ごと囲んだ区画は1つにまとめ（生き物も合わせる）、一部にかかった区画は切り取る。
   * target を渡すと、その区画をここへ移す（形も変わる）。残りが長方形にならない切り取り方なら false
   */
  draw(a, b, target = null) {
    const r = { x0: Math.min(a[0], b[0]), z0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), z1: Math.max(a[1], b[1]) };
    if (r.x0 < 0 || r.z0 < 0 || r.x1 >= PEN_N || r.z1 >= PEN_N) return false;
    const from = [...(target?.from ?? [])];
    const rest = [];
    let hue = target?.hue;
    for (const p of this.plots) {
      if (p === target) continue;
      if (!overlaps(p, r)) rest.push(p);
      else if (covers(r, p)) {
        from.push(...p.from);
        hue ??= p.hue;
      } else {
        const left = trimRect(p, r);
        if (!left) return false;
        rest.push(left);
      }
    }
    if (hue === undefined) for (hue = 0; rest.some((p) => p.hue === hue);) hue++;
    this._set([...rest, { from, hue, ...r }]);
    return true;
  }

  remove(plot) {
    this._set(this.plots.filter((p) => p !== plot));
  }

  undo() {
    if (this.past.length) this.plots = this.past.pop();
  }

  _set(plots) {
    this.past.push(this.plots);
    this.plots = plots;
  }

  /** 新しく網を張るマス（引き継ぐ区画がもともと張っていたマスは数えない） */
  isNew(plot, i, j) {
    const s = this.pen.sectionAt(i, j);
    return !s || !plot.from.includes(s.id);
  }

  get newCells() {
    let n = 0;
    for (const p of this.plots) for (let i = p.x0; i <= p.x1; i++) for (let j = p.z0; j <= p.z1; j++) if (this.isNew(p, i, j)) n++;
    return n;
  }

  get cost() {
    return this.newCells * PEN.cellCost;
  }

  /** 引き継ぐ生き物 { id: 匹数 } */
  creatures(plot) {
    return this.pen.gather(plot.from);
  }

  /** 入りきらない枠の数（0なら入る） */
  over(plot) {
    return Math.max(0, this.pen.used({ creatures: this.creatures(plot) }) - this.pen.capacity(plot));
  }

  /** どの区画にも引き継がれず、在庫へ戻る生き物の数 */
  get returning() {
    const kept = new Set(this.plots.flatMap((p) => p.from));
    const gone = this.pen.sections.filter((s) => !kept.has(s.id)).map((s) => s.id);
    return Object.values(this.pen.gather(gone)).reduce((a, n) => a + n, 0);
  }

  get cells() {
    return this.plots.reduce((n, p) => n + sectionCells(p), 0);
  }

  /** 工事のデータ（セーブに入る） */
  toData() {
    return this.plots.map(({ from, x0, z0, x1, z1 }) => ({ from: [...from], x0, z0, x1, z1 }));
  }
}
