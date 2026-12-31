import { circ, txt, rr, clamp, grad } from '../kit/draw.js';

/** ろ過パイプ：タップで管を回し、ポンプから水槽まで水を通す。つながった所は水が見える */
const D = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 上右下左
const SHAPES = { I: [0, 2], L: [0, 1], T: [0, 1, 3], X: [0, 1, 2, 3] };
const FISH = ['kakure', 'nanyouhagi', 'hakofugu', 'flameangel', 'mizukurage', 'tatsu', 'harisenbon', 'aoumigame', 'madako', 'tsunodashi'];
export default {
  id: 'a09', name: 'ろ過パイプ', time: 75, stars: [1000, 5000, 15000], bgm: 'puzzle',
  sprites: FISH,
  how: ['管を<b>タップして回す</b>', '左上の<b>ポンプ</b>から右下の<b>水槽</b>まで水をつなぐ', '早く直すほど高得点。直すたびに<b>時間が増える</b>'],
  create(g) {
    let lv = 0, n, m, cell, grid, ox, oy, wet, flow = -1, t0 = 0, taps = 0, trouble = 0;
    const open = (p) => SHAPES[p.s].map((d) => (d + p.r) % 4);
    const calc = () => { wet = new Map(); const q = [[0, 0, 0]]; if (!open(grid[0][0]).includes(0)) return; wet.set(0, 0); while (q.length) { const [x, y, k] = q.shift(); for (const d of open(grid[y][x])) { const X = x + D[d][0], Y = y + D[d][1]; if (X < 0 || Y < 0 || X >= n || Y >= m || wet.has(Y * n + X) || !open(grid[Y][X]).includes((d + 2) % 4)) continue; wet.set(Y * n + X, k + 1); q.push([X, Y, k + 1]); } } };
    const linked = () => wet.has(n * m - 1) && open(grid[m - 1][n - 1]).includes(2);
    const next = () => {
      lv++; n = Math.min(6, 3 + Math.floor((lv + 1) / 3)); m = Math.min(7, 3 + Math.floor((lv + 2) / 2));
      // 左上から右下までの道を作り、道の形に合う管を置く
      let path; do { const seen = new Set(['0,0']); path = [[0, 0]]; for (;;) { const [x, y] = path[path.length - 1]; if (x === n - 1 && y === m - 1) break; const c = g.shuffle([0, 1, 2, 3]).map((d) => [x + D[d][0], y + D[d][1]]).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < m && !seen.has(`${a},${b}`)); if (!c.length) { path = null; break; } seen.add(`${c[0]}`); path.push(c[0]); } } while (!path || path.length < (n + m) * 1.1);
      grid = Array.from({ length: m }, () => Array.from({ length: n }, () => ({ s: g.pick(['I', 'L', 'L', 'T', 'I']), r: g.int(0, 3), a: 0 })));
      path.forEach(([x, y], i) => { const dir = (to) => (to ? D.findIndex(([a, b]) => a === to[0] - x && b === to[1] - y) : null), a = i ? dir(path[i - 1]) : 0, b = i < path.length - 1 ? dir(path[i + 1]) : 2; grid[y][x].s = (a + 2) % 4 === b ? 'I' : 'L'; if (g.rnd() < 0.15) grid[y][x].s = 'T'; });
      do { for (const row of grid) for (const p of row) p.r = g.int(0, 3); calc(); } while (linked());
      cell = Math.min(66, (g.W - 36) / n, (g.H - 262) / m); ox = (g.W - cell * n) / 2; oy = 136 + (g.H - 262 - cell * m) / 2; flow = -1; t0 = g.t; taps = 0;
    };
    next();
    const pipe = (c, p, x, y, on, k) => {
      const h = cell / 2, w = cell * 0.36; c.save(); c.translate(x, y); c.rotate(p.a * Math.PI / 2 + p.r * Math.PI / 2);
      for (const [col, ww] of [['#5b7787', w + 6], ['#9fb8c5', w], [on ? '#36b8e6' : '#2c4453', w * 0.56]]) { c.strokeStyle = col; c.lineWidth = ww; c.lineCap = 'butt'; c.lineJoin = 'round'; c.beginPath(); if (p.s === 'I') { c.moveTo(0, -h); c.lineTo(0, h); } else if (p.s === 'L') { c.moveTo(0, -h); c.quadraticCurveTo(0, 0, h, 0); } else { c.moveTo(0, -h); c.lineTo(0, 0); c.moveTo(-h, 0); c.lineTo(h, 0); } c.stroke(); }
      if (on) { c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 2.5; c.setLineDash([5, 13]); c.lineDashOffset = -g.t * 40 + k * 3; c.beginPath(); if (p.s === 'I') { c.moveTo(0, -h); c.lineTo(0, h); } else if (p.s === 'L') { c.moveTo(0, -h); c.quadraticCurveTo(0, 0, h, 0); } else { c.moveTo(-h, 0); c.lineTo(h, 0); } c.stroke(); c.setLineDash([]); }
      c.restore();
    };
    return {
      update(dt) { for (const row of grid) for (const p of row) p.a += (0 - p.a) * Math.min(1, dt * 20); if (flow >= 0) { flow += dt; if (flow > 1.15) next(); } trouble = clamp((g.t - t0) / 26, 0, 1); },
      get pauseClock() { return flow >= 0; },
      draw(c) {
        c.fillStyle = grad(c, 0, g.H, ['#2b5a70', '#15323f']); c.fillRect(-20, -20, g.W + 40, g.H + 40); c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 2; for (let y = 60; y < g.H; y += 34) { c.beginPath(); c.moveTo(0, y); c.lineTo(g.W, y); c.stroke(); }
        rr(c, ox - 10, oy - 10, cell * n + 20, cell * m + 20, 14, '#1b3e4e', '#3f6b7f', 3);
        // ポンプと水槽
        const px = ox + cell / 2, qx = ox + (n - 0.5) * cell, ty = g.H - 96, on = flow >= 0, tube = (x, y0, y1, wetIn) => { for (const [col, w] of [['#5b7787', cell * 0.36 + 6], ['#9fb8c5', cell * 0.36], [wetIn ? '#36b8e6' : '#2c4453', cell * 0.2]]) { c.fillStyle = col; c.fillRect(x - w / 2, y0, w, y1 - y0); } };
        tube(px, 100, oy, true); tube(qx, oy + m * cell, ty + 14, on);
        rr(c, clamp(px - 46, 10, 200), 60, 92, 44, 12, '#f0a52a'); txt(c, 'ポンプ', clamp(px, 56, 246), 83 + Math.sin(g.t * 20) * 0.8, { size: 17, base: 'middle', color: '#3a2300', weight: 800 });
        const clean = on ? clamp(flow / 0.7, 0, 1) : 0, mur = 0.35 + trouble * 0.5;
        rr(c, 120, ty, 250, 86, 10, '#dff3f8'); rr(c, 126, ty + 10, 238, 70, 6, `rgb(${Math.round(120 - 60 * clean)},${Math.round(150 + 50 * clean)},${Math.round(110 + 110 * clean)})`); const id = FISH[(lv - 1) % FISH.length]; g.spr(c, id, 245 + Math.sin(g.t * (on ? 3 : 0.8)) * 70, ty + 46 - (on ? Math.abs(Math.sin(g.t * 8)) * 8 : 0), 0, { h: 48, flip: Math.cos(g.t * (on ? 3 : 0.8)) < 0 }); rr(c, 126, ty + 10, 238, 70, 6, `rgba(92,104,44,${(mur * (1 - clean) * 0.6).toFixed(2)})`);
        txt(c, on ? 'きれいになった！' : trouble > 0.6 ? '水がにごってきた…' : '水がこないよ', 62, ty + 44, { size: 14, base: 'middle', maxW: 104 });
        for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const cx = ox + (x + 0.5) * cell, cy = oy + (y + 0.5) * cell; rr(c, cx - cell / 2 + 1.5, cy - cell / 2 + 1.5, cell - 3, cell - 3, 7, '#234b5d'); const k = wet.get(y * n + x); pipe(c, grid[y][x], cx, cy, k !== undefined, k ?? 0); }
        rr(c, 170, 12, 90, 32, 16, 'rgba(6,34,52,.62)'); txt(c, `${lv}か所目`, 215, 29, { size: 15, base: 'middle' });
        if (!g.touched) txt(c, 'タップで管が回る', 268, 90, { size: 18, color: '#ffe27a' });
      },
      down(p) {
        if (flow >= 0) return; const x = Math.floor((p.x - ox) / cell), y = Math.floor((p.y - oy) / cell); if (x < 0 || y < 0 || x >= n || y >= m) return;
        const q = grid[y][x]; q.r = (q.r + 1) % 4; q.a -= 1; taps++; const was = wet.size; calc(); g.sfx.play('wood', { pitch: wet.size > was ? 5 : 0 }); if (wet.size > was) g.fx.ring(ox + (x + 0.5) * cell, oy + (y + 0.5) * cell, { r: cell * 0.8, color: '#7fe0f0' });
        if (linked()) { const s = g.t - t0, par = 4 + n * m * 0.55, pts = Math.round((120 + lv * 25 + 160 * clamp(1 - s / (par * 2.4), 0, 1)) / 10) * 10; flow = 0; g.add(pts, 195, oy - 26, { color: '#ffe27a', size: 32 }); g.bonusTime(3 + Math.floor(n * m / 12), 320, 80); g.sfx.play('up'); g.sfx.play('splash'); g.fx.burst(245, g.H - 60, { n: 24, kind: 'bubble', color: '#fff', speed: 120, size: 6 }); }
      },
      cool: 0,
      bot(skill, dt) {
        if (flow >= 0) { this.plan = null; return; } this.cool -= dt; if (this.cool > 0) return; this.cool = 0.62 - 0.4 * skill;
        if (!this.plan || this.lv !== lv) { this.lv = lv; this.plan = this.solve(); this.cool = 2.6 - 2 * skill; return; }
        if (g.rnd() > 0.45 + 0.55 * skill) { g.tap(ox + g.rand(n) * cell, oy + g.rand(m) * cell); return; }
        const s = this.plan.find(([x, y, a, b]) => { const o = open(grid[y][x]); return !(o.includes(a) && o.includes(b)); }); if (s) g.tap(ox + (s[0] + 0.5) * cell, oy + (s[1] + 0.5) * cell);
      },
      solve() { // 形だけを見て、通れる道を探す（自動プレイ用）
        const can = (p, a, b) => (p.s === 'T' || p.s === 'X' ? true : p.s === 'I' ? (a + 2) % 4 === b : (a + b) % 2 === 1); let steps = 0;
        const go = (x, y, from, seen) => { if (steps++ > 60000) return null; const p = grid[y][x]; for (const d of [2, 1, 0, 3]) { if (d === from || !can(p, from, d)) continue; if (x === n - 1 && y === m - 1 && d === 2) return [[x, y, from, d]]; const X = x + D[d][0], Y = y + D[d][1]; if (X < 0 || Y < 0 || X >= n || Y >= m || seen.has(Y * n + X)) continue; seen.add(Y * n + X); const r = go(X, Y, (d + 2) % 4, seen); if (r) return [[x, y, from, d], ...r]; seen.delete(Y * n + X); } return null; };
        return go(0, 0, 0, new Set([0])) ?? [];
      },
      note: () => `${lv - 1}か所`,
    };
  },
};
