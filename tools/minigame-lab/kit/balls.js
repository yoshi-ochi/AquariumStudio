/** 丸い物どうしがぶつかって積もる、かんたんな物理（s01・s09 で使う）。位置を押し戻す方式なので、重なっても破綻しない */
export class Balls {
  constructor(o) { Object.assign(this, { L: 0, R: 390, floor: 700, g: 1500, list: [], sub: 4, it: 3, drag: 0.996, hit: null }, o); }
  add(b) { const n = { vx: 0, vy: 0, a: 0, va: 0, t: 0, ...b, tr: b.r, r: b.grow ? b.r * 0.55 : b.r }; this.list.push(n); return n; }
  step(dt) {
    const h = dt / this.sub, L = this.list;
    for (const b of L) { b.t += dt; if (b.r < b.tr) b.r = Math.min(b.tr, b.r + b.tr * dt * 5); }
    for (let s = 0; s < this.sub; s++) {
      for (const b of L) { b.vy += this.g * h; if (b.t < 4 || s === 0) b.vx += Math.sin(b.t * 91 + b.tr + b.y * 7.3) * 5; b.ox = b.x; b.oy = b.y; b.x += b.vx * h; b.y += b.vy * h; }
      L.sort((p, q) => p.x - p.r - (q.x - q.r));
      for (let k = 0; k < this.it; k++) {
        for (let i = 0; i < L.length; i++) {
          const a = L[i];
          for (let j = i + 1; j < L.length; j++) {
            const b = L[j]; if (b.x - b.r > a.x + a.r + 4) break;
            const dx = b.x - a.x, dy = b.y - a.y, R = a.r + b.r, d2 = dx * dx + dy * dy;
            if (d2 >= R * R) continue;
            const d = Math.sqrt(d2) || 0.01, nx = dx / d, ny = dy / d, ma = a.r * a.r, mb = b.r * b.r, p = (R - d) * 0.9;
            a.x -= nx * p * mb / (ma + mb); a.y -= ny * p * mb / (ma + mb); b.x += nx * p * ma / (ma + mb); b.y += ny * p * ma / (ma + mb);
            if (k === 0) { // こすれて回る
              const tv = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx, q = tv * 0.02; a.vx += q * -ny; a.vy += q * nx; b.vx -= q * -ny; b.vy -= q * nx; a.va += tv / a.r * 0.03; b.va += tv / b.r * 0.03; if (this.hit) this.hit(a, b);
            }
          }
          if (a.x < this.L + a.r) { a.x = this.L + a.r; a.va += -a.vy / a.r * 0.02; } if (a.x > this.R - a.r) { a.x = this.R - a.r; a.va += a.vy / a.r * 0.02; }
          if (a.y > this.floor - a.r) { a.y = this.floor - a.r; a.ox += (a.x - a.ox) * 0.06; a.va += (a.vx / a.r - a.va) * 0.12; }
        }
      }
      for (const b of L) { b.vx = lim((b.x - b.ox) / h * this.drag); b.vy = lim((b.y - b.oy) / h * this.drag); b.va = Math.max(-12, Math.min(12, b.va * 0.992)); b.a += b.va * h; }
    }
  }
  remove(b) { const i = this.list.indexOf(b); if (i >= 0) this.list.splice(i, 1); }
}
const lim = (v) => Math.max(-1100, Math.min(1100, v));
