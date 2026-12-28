/**
 * 当たり判定の区画分け。敵を区画ごとの一覧に入れ、近くの区画だけを調べる。
 * 毎コマ作り直すので、配列を作らず、番号のつながり（head → next → next …）で持つ。
 * 大きい主は区画に入れず、毎回調べる（数が少ないので速い）。
 */
const CELL = 64, SIZE = 1024, CAP = 1024;
const slot = (i, j) => (Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) & (SIZE - 1);
export class Grid {
  constructor(maxR = 30) {
    this.maxR = maxR; this.list = []; this.big = [];
    this.head = new Int32Array(SIZE).fill(-1); this.next = new Int32Array(CAP); this.cx = new Int32Array(CAP); this.cy = new Int32Array(CAP);
  }
  rebuild(list) {
    this.list = list; this.head.fill(-1); this.big.length = 0;
    for (let n = 0; n < list.length && n < CAP; n++) {
      const f = list[n];
      if (f.dead) continue;
      if (f.boss) { this.big.push(f); continue; }
      const i = Math.floor(f.x / CELL), j = Math.floor(f.y / CELL), s = slot(i, j);
      this.cx[n] = i; this.cy[n] = j; this.next[n] = this.head[s]; this.head[s] = n;
    }
  }
  /** (x, y) から r 以内（敵の半径 × edge を足す）にいる生きた敵ごとに fn(敵, 距離)。fn が true を返したら打ち切る */
  each(x, y, r, edge, fn) {
    for (const f of this.big) if (!f.dead) { const d = Math.hypot(f.x - x, f.y - y); if (d < r + f.r * edge && fn(f, d)) return; }
    const m = r + this.maxR * edge;
    const x0 = Math.floor((x - m) / CELL), x1 = Math.floor((x + m) / CELL), y0 = Math.floor((y - m) / CELL), y1 = Math.floor((y + m) / CELL);
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) for (let n = this.head[slot(i, j)]; n >= 0; n = this.next[n]) {
      if (this.cx[n] !== i || this.cy[n] !== j) continue;
      const f = this.list[n], a = f.x - x, b = f.y - y, q = r + f.r * edge, d2 = a * a + b * b;
      if (!f.dead && d2 < q * q && fn(f, Math.sqrt(d2))) return;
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
