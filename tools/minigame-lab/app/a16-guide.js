import { circ, txt, rr, clamp, dist, line } from '../kit/draw.js';

/** 館内ガイド：来館者から見たい水槽まで線を引いて案内する。ぶつかると不満。3回で終わり */
const TANK = [{ id: 'jinbei', col: '#3f8fe0', w: 84 }, { id: 'emperorpenguin', col: '#f0a52a', h: 54 }, { id: 'mizukurage', col: '#b06fe0', h: 52 }, { id: 'kakure', col: '#e8574a', w: 58 }];
const SKIN = ['#f6d3b0', '#e8b98e', '#c98f62'], HAIR = ['#3a2a22', '#5b3b24', '#22262e', '#8a5a34'];
export default {
  id: 'a16', name: '館内ガイド', stars: [600, 1500, 2800], bgm: 'happy', simLimit: 200,
  sprites: TANK.map((t) => t.id),
  how: ['来館者を指で押さえ、<b>同じ色の水槽</b>まで線を引く', '引いた線のとおりに歩く。何人でも同時に案内できる', '<b>ぶつかると不満</b>。3回で終わり'],
  create(g) {
    const top = 62, pos = [[70, top + 70], [320, top + 70], [70, g.H - 84], [320, g.H - 84]], doors = [[-20, g.H * 0.42], [410, g.H * 0.42], [195, g.H + 20], [-20, g.H * 0.6], [410, g.H * 0.6], [195, top - 14]], men = []; let sel = null, next = 0.2, bad = 0, done = 0, streak = 0, streakT = 0; const cheer = [0, 0, 0, 0];
    const spawn = () => { const d = g.shuffle(doors).find(([x, y]) => men.every((m) => dist(m.x, m.y, x, y) > 90)); if (!d) return; const [x, y] = d, k = g.int(0, 3); men.push({ x, y, k, path: [], v: g.rand(34, 44) + Math.min(24, g.t * 0.22), dx: Math.sign(195 - x) || 0, dy: Math.sign(g.H / 2 - y) * (x > 0 && x < 390 ? 1 : 0), ph: g.rand(6), skin: g.pick(SKIN), hair: g.pick(HAIR), kid: g.rnd() < 0.35, inT: 0, wait: 0, ok: false }); };
    const hitTank = (x, y) => pos.findIndex(([a, b]) => Math.abs(x - a) < 62 && Math.abs(y - b) < 50);
    return {
      update(dt) {
        next -= dt; if (next <= 0 && men.length < 11) { spawn(); next = Math.max(1.15, 3.3 - g.t * 0.021); }
        streakT -= dt; if (streakT <= 0) streak = 0; for (let i = 0; i < 4; i++) cheer[i] = Math.max(0, cheer[i] - dt);
        for (const m of men) {
          m.inT += dt; if (m.hurt > 0) { m.hurt -= dt; continue; }
          if (m.path.length) { const [tx, ty] = m.path[0], d = dist(m.x, m.y, tx, ty); if (d < 5) m.path.shift(); else { m.dx = (tx - m.x) / d; m.dy = (ty - m.y) / d; } }
          m.x += m.dx * m.v * dt; m.y += m.dy * m.v * dt;
          if (!m.path.length && m.inT > 1.4) { if (m.x < 20 || m.x > 370) { m.dx = -Math.sign(m.x - 195); m.x = clamp(m.x, 20, 370); } if (m.y < top + 14 || m.y > g.H - 20) { m.dy = -Math.sign(m.y - g.H / 2); m.y = clamp(m.y, top + 14, g.H - 20); } }
          const t = hitTank(m.x, m.y); if (t >= 0) { if (t === m.k) { m.ok = true; done++; streak++; streakT = 3; cheer[t] = 0.8; const n = 50 + Math.min(streak - 1, 6) * 15; g.add(n, pos[t][0], pos[t][1] - 50, { color: '#ffe27a' }); if (streak > 1) g.fx.pop(`${streak}人つづけて`, pos[t][0], pos[t][1] - 76, { size: 16, color: '#fff' }); g.sfx.play('good', { pitch: Math.min(12, streak * 2) }); if (sel === m) sel = null; } else if (!m.path.length || hitTank(...m.path[m.path.length - 1]) !== m.k) { m.path = []; const [a, b] = pos[t], d = dist(m.x, m.y, a, b) || 1; m.dx = (m.x - a) / d; m.dy = (m.y - b) / d; } }
        }
        for (let i = 0; i < men.length; i++) for (let j = i + 1; j < men.length; j++) { const a = men[i], b = men[j]; if (a.ok || b.ok || a.hurt > 0 || b.hurt > 0 || a.inT < 0.9 || b.inT < 0.9) continue; const d = dist(a.x, a.y, b.x, b.y); a.near = d < 52 ? 0.2 : a.near; b.near = d < 52 ? 0.2 : b.near; if (d < 23) { bad++; a.hurt = b.hurt = 1; a.out = b.out = true; g.sfx.play('bad'); g.fx.shake(9); g.fx.pop('ごっつん！', (a.x + b.x) / 2, (a.y + b.y) / 2 - 30, { color: '#ff8d7a', size: 28 }); streak = 0; if (sel === a || sel === b) sel = null; if (bad >= 3) { g.finish({ head: `${done}人を案内`, note: 'ぶつかったお客さまが帰ってしまった' }); return; } } }
        for (const m of men) m.near = Math.max(0, (m.near ?? 0) - dt);
        for (let i = men.length - 1; i >= 0; i--) if (men[i].ok || (men[i].out && men[i].hurt <= 0)) men.splice(i, 1);
      },
      draw(c) {
        c.fillStyle = '#e9e2d2'; c.fillRect(-20, -20, g.W + 40, g.H + 40); for (let y = top; y < g.H; y += 44) for (let x = 0; x < 400; x += 44) if (((x + y - top) / 44) % 2 < 1) { c.fillStyle = '#e1d8c4'; c.fillRect(x, y, 44, 44); } rr(c, 128, top + 24, 134, g.H - top - 48, 30, null, 'rgba(33,120,160,.22)', 5); c.fillStyle = '#d7e8ee'; for (const [x, y] of doors) if (y > top) rr(c, clamp(x, -6, 380) - 4, y - 26, x > 0 && x < 390 ? 60 : 20, 52, 6, '#bcd7e0');
        c.fillStyle = '#23465a'; c.fillRect(-20, -20, g.W + 40, top + 18);
        TANK.forEach((t, i) => { const [x, y] = pos[i], j = cheer[i] > 0 ? Math.sin(cheer[i] * 24) * 4 : 0; rr(c, x - 60, y - 46 + j, 120, 92, 14, t.col); rr(c, x - 53, y - 39 + j, 106, 78, 9, '#8fd8ec'); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - 53, y - 34 + j, 106, 3); g.spr(c, t.id, x + Math.sin(g.t * 0.9 + i) * 9, y + j + Math.sin(g.t * 2 + i) * 3, t.w ?? 0, { h: t.h }); });
        for (const m of men) if (m.path.length) line(c, [[m.x, m.y], ...m.path], TANK[m.k].col, m === sel ? 6 : 4, { dash: [2, 10] });
        for (const m of [...men].sort((a, b) => a.y - b.y)) person(c, m);
        rr(c, 268, 9, 112, 38, 19, 'rgba(6,34,52,.62)'); for (let i = 0; i < 3; i++) { circ(c, 296 + i * 28, 28, 10, i < 3 - bad ? '#7fe0a8' : '#c8412f'); line(c, i < 3 - bad ? [[291 + i * 28, 30], [296 + i * 28, 33], [301 + i * 28, 30]] : [[291 + i * 28, 33], [296 + i * 28, 30], [301 + i * 28, 33]], '#0d3a52', 2); } rr(c, 170, 12, 90, 32, 16, 'rgba(6,34,52,.62)'); txt(c, `${done}人`, 215, 29, { size: 16, base: 'middle' });
        if (!g.touched && men[0]) { const m = men[0]; circ(c, m.x, m.y - 8, 30 + Math.sin(g.t * 6) * 4, null, '#1c5b80', 4); txt(c, '押さえて、同じ色の水槽まで線を引く', 195, g.H * 0.5 + 70, { size: 18, color: '#1c5b80', weight: 800 }); }
        function person(k, m) { const s = m.kid ? 0.92 : 1.12, col = TANK[m.k].col, step = Math.sin(g.t * 10 + m.ph) * 4 * (m.hurt > 0 ? 0 : 1); k.save(); k.translate(m.x + (m.hurt > 0 ? Math.sin(m.hurt * 50) * 4 : 0), m.y); if (m.near > 0) circ(k, 0, -4, 28, 'rgba(232,80,60,.28)'); if (m === sel) circ(k, 0, -4, 27, null, '#1c5b80', 3); k.scale(s, s); circ(k, -5, 13 + step * 0.4, 4.4, '#39424c'); circ(k, 5, 13 - step * 0.4, 4.4, '#39424c'); rr(k, -11, -7, 22, 21, 8, col); circ(k, 0, -15, 10.5, m.skin); k.fillStyle = m.hair; k.beginPath(); k.arc(0, -17, 11, Math.PI * 0.95, Math.PI * 2.05); k.fill(); const e = clamp(m.dx * 3, -3, 3); circ(k, -3.6 + e, -13, 1.5, '#222'); circ(k, 3.6 + e, -13, 1.5, '#222'); if (m.kid) { line(k, [[11, 0], [15, -34]], '#8a979e', 1.4); circ(k, 15, -42, 9, col, '#fff', 2); } k.restore(); }
      },
      down(p) { sel = men.filter((m) => !m.ok && !(m.hurt > 0) && dist(m.x, m.y - 6, p.x, p.y) < 40).sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y))[0] ?? null; if (sel) { sel.path = []; g.sfx.play('tap'); } },
      move(p) { if (!sel) return; const l = sel.path[sel.path.length - 1] ?? [sel.x, sel.y]; if (dist(l[0], l[1], p.x, p.y) > 11) sel.path.push([p.x, p.y]); const t = hitTank(p.x, p.y); if (t === sel.k) { sel.path.push(pos[t]); g.sfx.play('pop'); sel = null; } },
      up() { sel = null; },
      cool: 0,
      bot(skill, dt) {
        this.cool -= dt; if (this.cool > 0) return; const m = men.find((q) => !q.path.length && q.inT > 0.6 && !(q.hurt > 0)); if (!m) return; this.cool = 1.5 - 1.0 * skill;
        // 進む線どうしがぶつからない曲がり方を選ぶ（上手いほど候補を多く試す）
        const [tx, ty] = pos[m.k]; let best = null, bv = -1; for (let i = 0; i < 1 + Math.round(skill * 14); i++) { const cx = i ? 195 + g.rand(-110, 110) : (m.x + tx) / 2, cy = i ? g.H / 2 + g.rand(-170, 170) : (m.y + ty) / 2, P = []; for (let k = 1; k <= 12; k++) { const u = k / 12; P.push([(1 - u) ** 2 * m.x + 2 * u * (1 - u) * cx + u * u * tx, (1 - u) ** 2 * m.y + 2 * u * (1 - u) * cy + u * u * ty]); } if (P.some(([x, y]) => { const h = hitTank(x, y); return h >= 0 && h !== m.k; })) continue; let near = 200, cum = 0, prev = [m.x, m.y]; for (const q of P) { cum += dist(...prev, ...q); prev = q; const time = cum / m.v; for (const o of men) if (o !== m) { let rest = time * o.v, x = o.x, y = o.y; for (const w of o.path) { const d = dist(x, y, w[0], w[1]); if (d > rest) { x += (w[0] - x) * rest / d; y += (w[1] - y) * rest / d; rest = 0; break; } rest -= d; [x, y] = w; } if (rest && !o.path.length) { x += o.dx * rest; y += o.dy * rest; } near = Math.min(near, dist(x, y, q[0], q[1])); } } if (near > bv) { bv = near; best = P; } }
        if (!best) return; g.pointer('down', m.x, m.y - 6); for (const [x, y] of best) g.pointer('move', x, y); g.pointer('up', tx, ty);
      },
      note: () => `${done}人`,
    };
  },
};
