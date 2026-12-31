/** 掘れる砂と水の粒（s06 で使う）。砂は 5px のます目、水は半径 R の丸い粒 */
export const CS = 5, GW = 78, GH = 100, R = 4.6;
export const AIR = 0, SAND = 1, ROCK = 2, DRAIN = 3, GATE = 4;
export class Water {
  constructor() { this.cell = new Uint8Array(GW * GH).fill(SAND); this.p = []; this.lost = 0; }
  rect(x, y, w, h, v) { for (let j = Math.floor(y / CS); j < Math.ceil((y + h) / CS); j++) for (let i = Math.floor(x / CS); i < Math.ceil((x + w) / CS); i++) if (i >= 0 && j >= 0 && i < GW && j < GH) this.cell[j * GW + i] = v; }
  bar(x0, y0, x1, y1, t, v) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3); for (let k = 0; k <= n; k++) this.disc(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, t / 2, v, true); }
  /** 円の中の砂を v にする。変わったますの数を返す */
  disc(x, y, r, v, all = false) { let n = 0; for (let j = Math.floor((y - r) / CS); j <= (y + r) / CS; j++) for (let i = Math.floor((x - r) / CS); i <= (x + r) / CS; i++) { if (i < 0 || j < 0 || i >= GW || j >= GH) continue; const k = j * GW + i, a = (i + 0.5) * CS - x, b = (j + 0.5) * CS - y; if (a * a + b * b > r * r || (!all && this.cell[k] !== SAND)) continue; if (this.cell[k] !== v) { this.cell[k] = v; n++; } } return n; }
  fill(x, y, w, h) { const d = R * 1.95; for (let b = y + h - R; b > y + R; b -= d) for (let a = x + R + 1; a < x + w - R; a += d) this.p.push({ x: a, y: b, vx: 0, vy: 0, ox: a, oy: b }); }
  step(dt) {
    const S = 3, h = dt / S, P = this.p, D = R * 2, G = 10, cols = Math.ceil(390 / G) + 2;
    for (let s = 0; s < S; s++) {
      for (const p of P) { p.vy += 900 * h; p.ox = p.x; p.oy = p.y; p.x += p.vx * h; p.y += p.vy * h; }
      for (let it = 0; it < 2; it++) {
        const grid = new Map(); for (let i = 0; i < P.length; i++) { const p = P[i], k = Math.floor(p.y / G) * cols + Math.floor(p.x / G) + 1, l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]); }
        for (const [k, l] of grid) for (const o of [0, 1, cols - 1, cols, cols + 1]) { const m = o ? grid.get(k + o) : l; if (!m) continue; for (let a = 0; a < l.length; a++) for (let b = o ? 0 : a + 1; b < m.length; b++) { const p = P[l[a]], q = P[m[b]]; let dx = q.x - p.x, dy = q.y - p.y; const d2 = dx * dx + dy * dy; if (d2 >= D * D) continue; const d = Math.sqrt(d2) || 0.01, c = (D - d) * 0.45 / d; if (Math.abs(dx) < 0.02) dx = (l[a] & 1 ? 1 : -1) * 0.4; p.x -= dx * c; p.y -= dy * c; q.x += dx * c; q.y += dy * c; } }
        for (const p of P) this.wall(p);
      }
      for (const p of P) { p.vx = lim((p.x - p.ox) / h * 0.997); p.vy = lim((p.y - p.oy) / h * 0.997); }
    }
    const n = P.length; this.p = P.filter((p) => !p.gone && p.y < GH * CS - 1); this.lost += n - this.p.length;
  }
  wall(p) {
    if (p.x < R) p.x = R; if (p.x > 390 - R) p.x = 390 - R; const i0 = Math.floor((p.x - R) / CS), i1 = Math.floor((p.x + R) / CS), j0 = Math.floor((p.y - R) / CS), j1 = Math.floor((p.y + R) / CS);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { if (i < 0 || j < 0 || i >= GW || j >= GH) continue; const v = this.cell[j * GW + i]; if (!v) continue; const L = i * CS, T = j * CS, cx = Math.max(L, Math.min(p.x, L + CS)), cy = Math.max(T, Math.min(p.y, T + CS)), dx = p.x - cx, dy = p.y - cy, d2 = dx * dx + dy * dy; if (d2 >= R * R) continue; if (v === DRAIN) { p.gone = true; return; } if (d2 > 1e-6) { const d = Math.sqrt(d2), k = (R - d) / d; p.x += dx * k; p.y += dy * k; } else { const u = p.oy - p.y, w = p.ox - p.x, m = Math.hypot(u, w) || 1; p.x += w / m * 2; p.y += u / m * 2 - 0.2; } }
  }
}
const lim = (v) => Math.max(-620, Math.min(620, v));
