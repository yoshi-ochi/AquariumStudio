import { grad, circ, txt, rr, clamp, dist, weed } from '../kit/draw.js';

/** ラッコの貝くずし：お腹で石をはね返して貝を割る。当たる位置で角度が変わる */
const KIND = { a: { id: 'hotategai', hp: 1, pt: 20 }, b: { id: 'magaki', hp: 2, pt: 35 }, c: { id: 'sazae', hp: 3, pt: 60 }, u: { id: 'murasakiigai', hp: 1, pt: 25 } };
const MAPS = [['.aaaaa.', 'aaaaaaa', '.uuuuu.'], ['a.a.a.a', '.b.b.b.', 'a.a.a.a', '.u.u.u.'], ['bbbbbbb', 'a.....a', 'a.ccc.a', 'a.....a', 'uuuuuuu'], ['c.....c', '.b...b.', '..aca..', '.b...b.', 'c.....c'], ['abababa', 'babcbab', 'abababa', '.uuuuu.', '..ccc..']];
const ITEM = { ika: { id: 'surume', name: '石が3つに' }, uni: { id: 'murasakiumikocho', name: '' }, kai: { id: 'hoshidakara', name: 'お腹が広がる' } };
export default {
  id: 'a19', name: 'ラッコの貝くずし', stars: [1800, 4500, 7500], bgm: 'happy', simLimit: 260,
  sprites: ['rakko', 'surume', 'hoshidakara', ...Object.values(KIND).map((k) => k.id)],
  how: ['指を左右に動かして<b>ラッコ</b>を動かす', 'お腹で<b>石をはね返し</b>、貝をぜんぶ割る', '落ちてくる<b>イカは石が3つ</b>、<b>宝貝はお腹が広がる</b>'],
  create(g) {
    const py = g.H - 104; let px = 195, tx = 195, w = 104, wide = 0, balls = [], shells = [], items = [], lives = 3, stage = 0, stuck = true, combo = 0, clear = 0, squash = 0, slowT = 0;
    const build = () => { const m = MAPS[stage % MAPS.length], extra = Math.floor(stage / MAPS.length); stage++; shells = []; m.forEach((r, y) => [...r].forEach((ch, x) => { if (KIND[ch]) shells.push({ ...KIND[ch], hp: KIND[ch].hp + extra, max: KIND[ch].hp + extra, x: 33 + x * 54, y: 96 + y * 44, r: 22, hit: 0, ph: g.rand(6) }); })); reset(); };
    const reset = () => { balls = [{ x: px, y: py - 26, vx: 0, vy: 0, r: 10, tr: [] }]; stuck = true; combo = 0; };
    build();
    const speed = () => Math.min(560, 330 + stage * 22 + (g.t % 60) * 0.6);
    const launch = () => { if (!stuck) return; stuck = false; const a = -Math.PI / 2 + g.rand(-0.4, 0.4), v = speed(); balls[0].vx = Math.cos(a) * v; balls[0].vy = Math.sin(a) * v; g.sfx.play('whoosh'); };
    return {
      update(dt) {
        if (clear) { clear += dt; if (clear > 1.3) { clear = 0; build(); } return; }
        px += (tx - px) * Math.min(1, dt * 22); wide = Math.max(0, wide - dt); w += ((wide > 0 ? 156 : 104) - w) * Math.min(1, dt * 8); squash = Math.max(0, squash - dt * 5); slowT -= dt;
        if (stuck) { balls[0].x = px; balls[0].y = py - 26; } else for (const b of balls) for (let k = 0; k < 2; k++) {
          const h = dt / 2; b.x += b.vx * h; b.y += b.vy * h; if (b.x < b.r + 2) { b.x = b.r + 2; b.vx = Math.abs(b.vx); g.sfx.play('tap'); } if (b.x > 388 - b.r) { b.x = 388 - b.r; b.vx = -Math.abs(b.vx); g.sfx.play('tap'); } if (b.y < 58 + b.r) { b.y = 58 + b.r; b.vy = Math.abs(b.vy); g.sfx.play('tap'); }
          if (b.vy > 0 && b.y > py - 24 && b.y < py + 8 && Math.abs(b.x - px) < w / 2 + b.r) { const u = clamp((b.x - px) / (w / 2), -1, 1), a = -Math.PI / 2 + u * 1.05, v = speed(); b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.y = py - 25; squash = 1; combo = 0; g.sfx.play('wood'); g.fx.burst(b.x, py - 16, { n: 6, color: '#dff7ff', speed: 90, up: 40, grav: 300 }); }
          for (const s of shells) if (s.hp > 0) { const d = dist(b.x, b.y, s.x, s.y); if (d < s.r + b.r) { const nx = (b.x - s.x) / (d || 1), ny = (b.y - s.y) / (d || 1), vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; if (Math.abs(b.vy) < 70) b.vy = Math.sign(b.vy || 1) * 90; const v = speed(), m = v / Math.hypot(b.vx, b.vy); b.vx *= m; b.vy *= m; } b.x = s.x + nx * (s.r + b.r + 0.5); b.y = s.y + ny * (s.r + b.r + 0.5); s.hp--; s.hit = 0.2; combo++; g.sfx.play(s.hp ? 'hit' : 'pop', { pitch: Math.min(14, combo) });
            if (s.hp <= 0) { g.add(s.pt + Math.min(combo - 1, 20) * 5, s.x, s.y, { size: 18 + Math.min(12, combo) }); g.fx.burst(s.x, s.y, { n: 14, kind: 'bit', color: ['#f3d9c2', '#d9a58a', '#fff'], speed: 190, grav: 500, size: 8 }); if (combo === 8 || combo === 16) g.fx.pop(`${combo}連続！`, 195, py - 120, { color: '#ffe27a', size: 30 }); const r = g.rnd(); if (r < 0.1) items.push({ k: 'ika', x: s.x, y: s.y }); else if (r < 0.19) items.push({ k: 'kai', x: s.x, y: s.y }); } else g.fx.burst(s.x, s.y, { n: 5, kind: 'bit', color: '#fff', speed: 100, grav: 400, size: 5 }); break; } }
          if (k) { b.tr.push([b.x, b.y]); if (b.tr.length > 8) b.tr.shift(); }
        }
        for (const s of shells) s.hit = Math.max(0, s.hit - dt); shells = shells.filter((s) => s.hp > 0);
        for (const i of items) { i.y += 128 * dt; if (Math.abs(i.x - px) < w / 2 + 16 && Math.abs(i.y - py + 10) < 26) { i.got = true; g.sfx.play('up'); g.fx.pop(ITEM[i.k].name, px, py - 60, { color: '#ffe27a', size: 20 }); if (i.k === 'kai') wide = 12; else { const b = balls[0]; for (const a of [-0.5, 0.5]) { const v = speed(), q = Math.atan2(b.vy || -1, b.vx) + a; balls.push({ x: b.x, y: b.y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, r: 10, tr: [] }); } if (stuck) launch(); } } }
        items = items.filter((i) => !i.got && i.y < g.H + 20);
        const n = balls.length; balls = balls.filter((b) => { if (b.y > g.H - 40) { g.fx.splash(b.x, g.H - 46, 0.9); return false; } return true; }); if (balls.length < n) g.sfx.play('splash');
        if (!balls.length) { lives--; g.fx.shake(8); g.sfx.play('bad'); if (lives <= 0) { g.finish({ head: `${stage}面まで`, fail: true }); return; } reset(); }
        if (!shells.length) { clear = 0.001; items = []; const b = 200 + stage * 100; g.add(b, 195, 300, { color: '#ffe27a', size: 36 }); g.fx.banner('ぜんぶ割った！', { sub: 'つぎの面へ' }); g.sfx.play('up'); }
      },
      draw(c) {
        c.fillStyle = grad(c, 0, g.H, ['#9ad9e8', '#4cadc9', '#1c6f97']); c.fillRect(-20, -20, g.W + 40, g.H + 40); for (let i = 0; i < 7; i++) weed(c, 20 + i * 60, g.H + 6, 210 + (i * 53) % 90, g.t * 0.6, i % 2 ? 'rgba(34,96,84,.5)' : 'rgba(54,122,84,.5)', 2);
        for (const s of shells) { const y = s.y + Math.sin(g.t * 2 + s.ph) * 2, j = s.hit > 0 ? Math.sin(s.hit * 70) * 3 : 0; circ(c, s.x, y, 23, s.max > 2 ? 'rgba(255,240,200,.55)' : s.max > 1 ? 'rgba(210,232,240,.5)' : 'rgba(255,255,255,.35)'); g.spr(c, s.id, s.x + j, y, Math.min(44, 34 / g.ratio(s.id))); if (s.max > 1) for (let i = 0; i < s.hp; i++) circ(c, s.x - (s.hp - 1) * 4 + i * 8, y + 19, 3, '#ffd44f', '#7a5600', 1); }
        for (const i of items) { circ(c, i.x, i.y, 21, i.k === 'ika' ? '#ffd1c4' : '#ffe9a8', '#fff', 3); g.spr(c, ITEM[i.k].id, i.x, i.y, 32); }
        for (const b of balls) { b.tr.forEach(([x, y], i) => circ(c, x, y, b.r * i / 9, 'rgba(255,255,255,.22)')); circ(c, b.x, b.y, b.r, '#6d7782'); circ(c, b.x - 3, b.y - 3, b.r * 0.5, '#aab4bd'); }
        c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(px, py + 20, w * 0.72, 11, 0, 0, 7); c.fill(); g.spr(c, 'rakko', px, py + 2 + squash * 5, w * 1.32, { sy: 1 - squash * 0.12, tilt: -0.1, sx: 1 }); rr(c, px - w / 2, py - 17 + squash * 4, w, 7, 3.5, 'rgba(255,226,122,.85)');
        c.fillStyle = 'rgba(22,92,132,.72)'; c.beginPath(); c.moveTo(-20, g.H + 20); for (let x = -20; x <= 412; x += 12) c.lineTo(x, g.H - 62 + Math.sin(x / 30 + g.t * 2.4) * 5); c.lineTo(412, g.H + 20); c.fill();
        rr(c, 268, 9, 112, 38, 19, 'rgba(6,34,52,.62)'); for (let i = 0; i < 3; i++) circ(c, 296 + i * 28, 28, 9, i < lives ? '#aab4bd' : 'rgba(255,255,255,.15)'); rr(c, 170, 12, 90, 32, 16, 'rgba(6,34,52,.62)'); txt(c, `${stage}面`, 215, 29, { size: 15, base: 'middle' });
        if (stuck && !clear) txt(c, '動かして、離すと発射', 195, py - 90, { size: 21, stroke: 'rgba(6,34,52,.8)', sw: 6 });
      },
      down(p) { this.move(p); }, move(p) { tx = clamp(p.x, 40, 350); }, up() { launch(); },
      bot(skill, dt) { if (stuck) { g.tap(195 + g.rand(-60, 60), 600); return; } const b = [...balls].filter((q) => q.vy > 0).sort((a, q) => q.y - a.y)[0]; const goal = b ? b.x + (b.y < py - 120 ? b.vx * (py - b.y) / b.vy * (skill > 0.6 ? 1 : 0) : 0) : px; let x = goal; for (let i = 0; i < 3; i++) { if (x < 0) x = -x; if (x > 390) x = 780 - x; } this.e = (this.e ?? 0) * 0.985 + (g.rnd() - 0.5) * 9 * (1.15 - skill); const d = clamp(x + this.e * 3 - tx, -1, 1) * Math.min(Math.abs(x + this.e * 3 - tx), (150 + 520 * skill) * dt); if (!g.ptr) g.pointer('down', tx, 600); g.pointer('move', tx + d, 600); },
      note: () => `${stage}面`,
    };
  },
};
