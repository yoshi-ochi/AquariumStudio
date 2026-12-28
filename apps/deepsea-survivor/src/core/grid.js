/**
 * 当たり判定の区画分け。敵を区画ごとに入れておき、近くの区画だけを調べる。
 * 大きい主（big）は区画に入れず、毎回調べる（数が少ないので速い）。
 */
const CELL = 64, OFF = 4096, ROW = 8192;
export class Grid {
  constructor() { this.cells = new Map(); this.pool = []; this.big = []; this.maxR = 30; }
  rebuild(list) {
    for (const l of this.cells.values()) { l.length = 0; this.pool.push(l); }
    this.cells.clear(); this.big.length = 0;
    for (const f of list) {
      if (f.dead) continue;
      if (f.boss) { this.big.push(f); continue; }
      const key = (Math.floor(f.x / CELL) + OFF) * ROW + Math.floor(f.y / CELL) + OFF;
      let l = this.cells.get(key);
      if (!l) this.cells.set(key, (l = this.pool.pop() ?? []));
      l.push(f);
    }
  }
  /** (x, y) から r 以内（敵の半径 × edge を足す）にいる生きた敵ごとに fn(敵, 距離)。fn が true を返したら打ち切る */
  each(x, y, r, edge, fn) {
    for (const f of this.big) if (!f.dead) { const d = Math.hypot(f.x - x, f.y - y); if (d < r + f.r * edge && fn(f, d)) return; }
    const m = r + this.maxR * edge;
    const x0 = Math.floor((x - m) / CELL), x1 = Math.floor((x + m) / CELL), y0 = Math.floor((y - m) / CELL), y1 = Math.floor((y + m) / CELL);
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) {
      const l = this.cells.get((i + OFF) * ROW + j + OFF);
      if (!l) continue;
      for (const f of l) { if (f.dead) continue; const d = Math.hypot(f.x - x, f.y - y); if (d < r + f.r * edge && fn(f, d)) return; }
    }
  }
  /** 近い順に n 匹（skip は除く敵の番号の配列） */
  nearest(x, y, r, n, skip) {
    const out = [];
    this.each(x, y, r, 0, (f, d) => {
      if (skip?.includes(f.n)) return;
      let i = out.length;
      while (i > 0 && out[i - 1][1] > d) i--;
      if (i < n) { out.splice(i, 0, [f, d]); if (out.length > n) out.pop(); }
    });
    return out.map((e) => e[0]);
  }
}
