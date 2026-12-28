import { DRAW_GRID, normalizeSpec, validPoly } from './customTanks.js';
import { polyArea } from './polyTank.js';
import { inPoly } from './polyInside.js';
import { fitCorners, inRegion, outlineOf, regionsOf, ringOf } from './shapeRegions.js';

/**
 * 水槽建造の「図形を重ねる」の中身（画面は持たない）。四角と円を重ねて、選んだ領域を1つの水槽（自由形）にする。
 * 位置と大きさは cm。アイテムの画面（ui/comboGrid.js）と館内の床（interaction/comboFloor.js）で同じものを使う。
 */
export const MAX_SHAPES = 8;
const MAX_CORNERS = 40; // 自由形の角の上限（tankClip.js の CLIP_POLY_MAX）
const MAX_SIZE = DRAW_GRID.w * DRAW_GRID.unit;
export const SIZE = { rect: [20, MAX_SIZE], circle: [30, MAX_SIZE] };
const MIN_AREA = 400; // cm²
const G = 10;
const grid = (v) => Math.round(v / G) * G;

export class ShapeCombo {
  constructor() {
    this.clear();
  }

  clear() {
    this.shapes = [];
    this.regions = [];
    this.active = null; // 大きさを変える・消す相手
    this.base = null;
    this.next = 1;
    this._out = null;
  }

  get full() {
    return this.shapes.length >= MAX_SHAPES;
  }

  /** 図形が変わったら領域を分け直す。選んだかどうかは、同じ図形の組が重なる、近い領域から引き継ぐ */
  _rebuild() {
    const old = this.base ?? this.regions;
    this.regions = this.shapes.length ? regionsOf(this.shapes) : [];
    for (const r of this.regions) {
      const key = r.ids.join();
      const from = old.filter((o) => o.ids.join() === key).sort((a, b) => Math.hypot(a.at[0] - r.at[0], a.at[1] - r.at[1]) - Math.hypot(b.at[0] - r.at[0], b.at[1] - r.at[1]))[0];
      r.on = from ? from.on : r.ids.length > 0; // 新しくできた領域は選んだ状態（図形で囲まれただけの所は除く）
    }
    this._out = null;
  }

  // ---- 図形を描く・動かす。begin から end までは、始めの選び方をもとに引き継ぐ

  begin() {
    this.base = this.regions;
  }

  end() {
    const s = this.active;
    if (s && Math.min(s.w, s.d) < SIZE[s.kind][0]) this.remove();
    this.base = null;
  }

  /** a から b へ描いた図形にする（四角は対角、円は中心から外へ） */
  draw(kind, a, b) {
    if (!this.drawing) {
      if (this.full) return false;
      this.begin();
      this.drawing = this.active = { id: this.next++, kind };
      this.shapes.push(this.active);
    }
    const s = this.active;
    if (kind === 'rect') Object.assign(s, { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, w: Math.abs(b[0] - a[0]), d: Math.abs(b[1] - a[1]) });
    else Object.assign(s, { x: a[0], z: a[1], w: grid(2 * Math.hypot(b[0] - a[0], b[1] - a[1])) });
    if (kind === 'circle') s.d = s.w;
    s.w = Math.min(s.w, MAX_SIZE);
    s.d = Math.min(s.d, MAX_SIZE);
    // 小さすぎる間は、まだ領域に入れない
    if (Math.min(s.w, s.d) >= SIZE[kind][0]) this._rebuild();
    return true;
  }

  finishDraw() {
    this.drawing = null;
    this.end();
  }

  /** 点 p にある図形（重なっていれば、選んであるもの、次に新しいもの） */
  shapeAt(p) {
    const hit = this.shapes.filter((s) => inPoly(ringOf(s), ...p));
    return hit.includes(this.active) ? this.active : (hit.at(-1) ?? null);
  }

  moveTo(x, z) {
    Object.assign(this.active, { x, z });
    this._rebuild();
  }

  resize(k, v) {
    const s = this.active;
    if (!s) return;
    const [lo, hi] = SIZE[s.kind];
    const n = Math.min(hi, Math.max(lo, grid(Number(v) || lo)));
    if (s.kind === 'circle') s.w = s.d = n;
    else s[k] = n;
    this._rebuild();
  }

  remove() {
    this.shapes = this.shapes.filter((s) => s !== this.active);
    this.active = this.shapes.at(-1) ?? null;
    this._rebuild();
  }

  // ---- 領域を選ぶ

  regionAt(p) {
    return this.regions.find((r) => !r.sliver && inRegion(r, ...p)) ?? null;
  }

  toggle(p) {
    const r = this.regionAt(p);
    if (!r) return false;
    r.on = !r.on;
    this._out = null;
    return true;
  }

  /** まとめて選ぶ：全部か、2つ以上が重なる所だけ */
  pick(overlap) {
    for (const r of this.regions) r.on = r.ids.length >= (overlap ? 2 : 1);
    this._out = null;
  }

  // ---- 水槽にする

  /** { pts（1cm 単位の角）, x, z（中心） } か { error } */
  get outline() {
    return (this._out ??= this._outline());
  }

  _outline() {
    if (!this.regions.length) return { error: 'empty' };
    const { loop, error } = outlineOf(this.regions, (r) => r.on);
    if (error) return { error };
    const fit = fitCorners(loop, MAX_CORNERS);
    if (!fit) return { error: 'many' };
    const pts = fit.map((p) => p.map(Math.round)).filter((p, i, a) => p.some((v, k) => v !== a.at(i - 1)[k]));
    const [xs, zs] = [0, 1].map((k) => pts.map((p) => p[k]));
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    if (x1 - x0 > MAX_SIZE || z1 - z0 > MAX_SIZE) return { error: 'big' };
    if (pts.length < 3 || polyArea(pts) < MIN_AREA || !validPoly({ shape: 'poly', pts })) return { error: 'thin' };
    return { pts, x: (x0 + x1) / 2, z: (z0 + z1) / 2 };
  }

  spec(h) {
    const { pts } = this.outline;
    return pts ? normalizeSpec({ shape: 'poly', fine: true, h, pts }) : null;
  }
}

/**
 * 指の動きを図形の操作に変える（床と格子で共通）。点は cm、far は「タップではなくドラッグ」か。
 * 道具 tool：rect・circle（ドラッグで描く）/ move（ドラッグで動かす）/ pick。move 以外は、タップで領域を選ぶ・外す
 */
export class ComboGesture {
  constructor(combo, snap) {
    Object.assign(this, { combo, snap, tool: 'rect', from: null, drag: null });
  }

  down(p) {
    this.from = p;
    this.drag = null;
    if (this.tool === 'move') this.combo.active = this.combo.shapeAt(p) ?? this.combo.active;
  }

  /** 図形が変わったら true。描ける数を超えたら 'full' */
  move(p, far) {
    if (!this.from || (!this.drag && !far) || this.tool === 'pick') return false;
    const c = this.combo;
    const q = p.map((v) => Math.round(v / this.snap) * this.snap);
    if (this.tool === 'move') {
      if (!this.drag) {
        const s = c.shapeAt(this.from);
        if (!s) return false;
        c.active = s;
        c.begin();
        this.drag = { x: s.x, z: s.z };
      }
      const [x, z] = [this.drag.x + grid(p[0] - this.from[0]), this.drag.z + grid(p[1] - this.from[1])];
      if (x === c.active.x && z === c.active.z) return false;
      c.moveTo(x, z);
      return true;
    }
    if (this.drag && q[0] === this.drag.last[0] && q[1] === this.drag.last[1]) return false;
    if (!this.drag && c.full) {
      this.from = null;
      return 'full';
    }
    this.drag ??= { a: this.from.map((v) => Math.round(v / this.snap) * this.snap) };
    this.drag.last = q;
    return c.draw(this.tool, this.drag.a, q);
  }

  /** 2本目の指が触れたときなど：描きかけは消し、動かしかけは元の位置へ戻す */
  cancel() {
    const { combo: c, drag } = this;
    this.from = this.drag = null;
    if (!drag) return;
    if (c.drawing) {
      c.drawing = null;
      c.remove();
    } else c.moveTo(drag.x, drag.z);
    c.end();
  }

  /** 指を離した。変わったら true */
  up(p, far) {
    const { drag, from } = this;
    this.from = this.drag = null;
    if (drag) {
      if (this.combo.drawing) this.combo.finishDraw();
      else this.combo.end();
      return true;
    }
    if (!from || far) return false;
    return this.tool === 'move' ? true : this.combo.toggle(p);
  }
}
