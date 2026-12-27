import { circ, txt, rr, clamp, dist, grad, line } from '../kit/draw.js';

/** ペンギンカーリング：はじいてすべらせ、すべっている間は氷をこすると伸びる。全部で3エンド×4投 */
const RING = [[118, '#3f8fd0', 20], [82, '#f4fafc', 40], [50, '#e2543a', 70], [20, '#f4fafc', 120]];
export default {
  id: 'a13', name: 'ペンギンカーリング', stars: [160, 350, 520], bgm: 'calm', simLimit: 260,
  sprites: ['emperorpenguin', 'adelie', 'gomafuazarashi', 'maiwashi'],
  how: ['ペンギンを<b>上へはじいて</b>すべらせる', 'すべっている間に<b>氷をこする</b>と、遠くまで伸びる', '<b>3回戦×4投</b>。円の中心に近いほど高得点'],
  create(g) {
    const hx = 195, hy = 214, sx = 195, sy = g.H - 96, R = 24; let end = 0, left = 4, st = [], rocks = [], fish = [], cur = null, wait = 0, tally = null, sweepN = 0, aim = null, spin = 0;
    const setup = () => { end++; left = 4; st = []; tally = null; const n = end - 1; rocks = n ? Array.from({ length: n + 1 }, (_, i) => ({ x: 80 + g.rand(230), y: hy + 150 + i * 74 + g.rand(-14, 14), r: 28 })) : []; fish = Array.from({ length: 2 + n }, () => ({ x: g.rand(60, 330), y: g.rand(hy + 130, sy - 90), got: false })).filter((f) => rocks.every((r) => dist(r.x, r.y, f.x, f.y) > 56)); place(); };
    const place = () => { cur = { x: sx, y: sy, vx: 0, vy: 0, ready: true, id: (4 - left) % 2 ? 'adelie' : 'emperorpenguin', a: 0 }; };
    const pts = (s) => { const d = dist(s.x, s.y, hx, hy); let p = 0; for (const [r, , v] of RING) if (d < r + 6) p = v; return p; };
    setup();
    const all = () => (cur && !cur.ready ? [...st, cur] : st);
    return {
      update(dt) {
        const L = all(); let moving = false;
        for (let k = 0; k < 3; k++) { const h = dt / 3; for (const s of L) { const v = Math.hypot(s.vx, s.vy); if (v < 1) continue; const f = s === cur && sweepN > 0 ? 56 : 116, n = Math.max(0, v - f * h); s.vx *= n / v; s.vy *= n / v; s.x += s.vx * h; s.y += s.vy * h; s.a += v * h * 0.012; if (s.x < R + 8) { s.x = R + 8; s.vx = Math.abs(s.vx) * 0.7; g.sfx.play('ice'); } if (s.x > 390 - R - 8) { s.x = 390 - R - 8; s.vx = -Math.abs(s.vx) * 0.7; g.sfx.play('ice'); }
          for (const r of rocks) { const d = dist(s.x, s.y, r.x, r.y); if (d < R + r.r) { const nx = (s.x - r.x) / d, ny = (s.y - r.y) / d, vn = s.vx * nx + s.vy * ny; s.x = r.x + nx * (R + r.r); s.y = r.y + ny * (R + r.r); if (vn < 0) { s.vx -= 1.75 * vn * nx; s.vy -= 1.75 * vn * ny; g.sfx.play('hit'); g.fx.burst(s.x - nx * R, s.y - ny * R, { n: 8, color: '#fff', speed: 110 }); g.fx.shake(4); } } }
          for (const o of L) if (o !== s) { const d = dist(s.x, s.y, o.x, o.y); if (d < R * 2 && d > 0) { const nx = (o.x - s.x) / d, ny = (o.y - s.y) / d, p = (s.vx - o.vx) * nx + (s.vy - o.vy) * ny, push = (R * 2 - d) / 2; s.x -= nx * push; s.y -= ny * push; o.x += nx * push; o.y += ny * push; if (p > 0) { s.vx -= p * nx * 0.95; s.vy -= p * ny * 0.95; o.vx += p * nx * 0.95; o.vy += p * ny * 0.95; g.sfx.play('hit'); g.fx.burst((s.x + o.x) / 2, (s.y + o.y) / 2, { n: 10, color: ['#fff', '#bfe9f7'], speed: 140 }); } } } } }
        for (const s of L) if (Math.hypot(s.vx, s.vy) >= 1) moving = true;
        for (const f of fish) if (!f.got) for (const s of L) if (dist(s.x, s.y, f.x, f.y) < R + 14) { f.got = true; g.add(25, f.x, f.y - 20, { color: '#ffe27a' }); g.sfx.play('coin'); }
        sweepN = Math.max(0, sweepN - dt * 3.2); spin += dt;
        for (const s of L) if (s.y < -40) s.out = true;
        st = st.filter((s) => !s.out);
        if (cur && !cur.ready && (!moving || cur.out)) { if (!cur.out && cur.y < sy - 120) { st.push(cur); const p = pts(cur); g.fx.pop(p >= 120 ? 'ど真ん中！' : p ? `${p}点の円` : 'とどかず…', cur.x, cur.y - 46, { color: p ? '#ffe27a' : '#cfe0ea', size: 20 }); if (p >= 70) g.sfx.play('great'); } else g.fx.pop('アウト', 195, 130, { size: 22 }); cur = null; left--; wait = 0.7; }
        if (!cur && !tally) { wait -= dt; if (wait <= 0) { if (left > 0) place(); else tally = { i: 0, t: 0.2 }; } }
        if (tally) { tally.t -= dt; if (tally.t <= 0) { const s = st[tally.i++]; if (s) { const p = pts(s); s.cheer = 1; if (p) { g.add(p, s.x, s.y - 50, { color: '#ffe27a', size: 28 }); g.sfx.play('good', { pitch: tally.i * 2 }); g.fx.burst(s.x, s.y, { n: 14, color: ['#ffd44f', '#fff'], speed: 160 }); } tally.t = 0.55; } else if (tally.i > st.length + 1) { if (end >= 3) g.finish(); else { setup(); g.fx.banner(`${end}回戦`, { sub: '岩と魚がふえた', life: 1.1 }); } } else tally.t = 0.6; } }
      },
      draw(c) {
        c.fillStyle = grad(c, 0, g.H, ['#cfeaf4', '#eef9fc']); c.fillRect(-20, -20, g.W + 40, g.H + 40);
        c.strokeStyle = 'rgba(120,180,206,.25)'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(30 + i * 41, 60 + (i * 137) % 300); c.lineTo(60 + i * 38, 190 + (i * 137) % 340); c.stroke(); }
        c.fillStyle = '#8fc4dc'; c.fillRect(-20, 0, 28, g.H); c.fillRect(g.W - 8, 0, 40, g.H); c.fillStyle = '#fff'; c.fillRect(4, 0, 5, g.H); c.fillRect(g.W - 9, 0, 5, g.H);
        for (const [r, col, p] of RING) { circ(c, hx, hy, r, col); if (p < 120) txt(c, `${p}`, hx, hy + r - 9, { size: 12, color: col === '#f4fafc' ? '#6d95a8' : '#fff', base: 'middle' }); } line(c, [[hx - 118, hy], [hx + 118, hy]], 'rgba(20,60,90,.18)', 2); line(c, [[hx, hy - 118], [hx, hy + 118]], 'rgba(20,60,90,.18)', 2);
        line(c, [[8, sy - 78], [382, sy - 78]], '#e2543a', 4);
        for (const f of fish) if (!f.got) g.spr(c, 'maiwashi', f.x, f.y + Math.sin(g.t * 3 + f.x) * 2, 44);
        for (const r of rocks) { circ(c, r.x, r.y + 5, r.r, 'rgba(90,140,164,.35)'); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + r.x; c.lineTo(r.x + Math.cos(a) * r.r, r.y + Math.sin(a) * r.r); } c.fill(); c.fillStyle = '#cbe6f1'; c.beginPath(); for (let i = 0; i < 4; i++) { const a = i / 7 * 6.283 + r.x; c.lineTo(r.x + Math.cos(a) * r.r, r.y + Math.sin(a) * r.r); } c.fill(); }
        if (cur?.ready && g.ptr && aim) { const [vx, vy] = aim, v = Math.hypot(vx, vy); if (v > 40) for (let i = 1; i < 8; i++) circ(c, sx + vx / v * i * 24 * v / 420, sy + vy / v * i * 24 * v / 420, 6 - i * 0.5, `rgba(226,84,58,${0.9 - i * 0.1})`); }
        for (const s of [...st, ...(cur ? [cur] : [])].sort((a, b) => a.y - b.y)) { if (s.cheer) s.cheer = Math.max(0, s.cheer - 0.02); const v = Math.hypot(s.vx, s.vy), j = s.cheer ? Math.abs(Math.sin(s.cheer * 12)) * 12 : 0; circ(c, s.x, s.y + 4, R, 'rgba(70,120,146,.35)'); circ(c, s.x, s.y, R, '#3a7fb0'); circ(c, s.x, s.y, R - 5, '#d9eef6'); g.spr(c, s.id, s.x, s.y - 26 - j, 0, { h: s.id === 'adelie' ? 58 : 66, rot: v > 10 ? Math.sin(s.a * 6) * 0.14 : Math.sin(g.t * 2 + s.x) * 0.03, flip: Math.sin(s.a) < 0 }); }
        if (sweepN > 0 && cur && !cur.ready) for (let i = 0; i < 4; i++) circ(c, cur.x + Math.sin(g.t * 40 + i * 2) * 26, cur.y - 40 - i * 7, 5, 'rgba(255,255,255,.9)');
        rr(c, 170, 9, 210, 38, 19, 'rgba(6,34,52,.62)'); txt(c, `${end}回戦`, 210, 29, { size: 17, base: 'middle' }); for (let i = 0; i < 4; i++) circ(c, 262 + i * 28, 28, 9, i < left ? '#ffd44f' : 'rgba(255,255,255,.25)');
        if (cur?.ready && end === 1 && left === 4) txt(c, 'ペンギンを上へはじく', 195, sy - 100, { size: 21, color: '#1c5b80', weight: 800 }); if (cur && !cur.ready && end === 1 && left > 2) txt(c, '画面をこすると伸びる！', 195, sy + 30, { size: 21, color: '#1c5b80', weight: 800 });
      },
      down() { aim = null; this.path = [[g.ptr.x, g.ptr.y, g.t]]; },
      move(p) { if (cur?.ready) { this.path?.push([p.x, p.y, g.t]); aim = [(p.x - p.sx) * 4, Math.min(0, p.y - p.sy) * 4]; } else if (cur) { const d = Math.hypot(p.dx, p.dy); if (d > 3) { sweepN = Math.min(1, sweepN + d / 160); if (g.rnd() < 0.3) g.sfx.play('ice'); } } },
      up(p) { if (!cur?.ready) return; const dx = p.x - p.sx, dy = p.y - p.sy, T = Math.max(0.05, g.t - p.t0); if (dy > -24) { aim = null; return; } const d = Math.hypot(dx, dy), v = clamp(170 + d * 0.62 + d / T * 0.05, 180, 470); cur.vx = dx / d * v; cur.vy = dy / d * v; cur.ready = false; aim = null; g.sfx.play('whoosh'); g.fx.burst(sx, sy + 10, { n: 14, color: '#fff', speed: 120 }); },
      cool: 0,
      bot(skill, dt) {
        this.cool -= dt; if (cur && !cur.ready) { const v = Math.hypot(cur.vx, cur.vy), stop = v * v / 232; if (skill > 0.5 && cur.y - stop > hy + 14) { if (!g.ptr) g.pointer('down', 195, 500); g.pointer('move', 195 + (g.t * 60 % 2 < 1 ? 30 : -30), 500); } else if (g.ptr) g.pointer('up', 195, 500); return; }
        if (g.ptr) g.pointer('up', g.ptr.x, g.ptr.y); if (!cur?.ready || this.cool > 0) return; this.cool = 1; const e = 1.06 - skill, tx = hx + (g.rnd() - 0.5) * 170 * e, need = Math.sqrt(2 * 116 * (sy - hy)) * (1 + (g.rnd() - 0.5) * 0.34 * e) * (skill > 0.5 ? 0.94 : 1), a = Math.atan2(hy - sy, tx - sx), T = 0.15, d = (need - 170) / (0.62 + 0.05 / T);
        g.pointer('down', 195, sy); g.t += T; g.pointer('move', 195 + Math.cos(a) * d, sy + Math.sin(a) * d); g.pointer('up', 195 + Math.cos(a) * d, sy + Math.sin(a) * d);
      },
    };
  },
};
