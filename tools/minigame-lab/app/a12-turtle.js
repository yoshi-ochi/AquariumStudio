import { circ, txt, rr, clamp, line, ease } from '../kit/draw.js';

/** 子ガメ、海へ：1歩ずつ進む。カニ・自動車・鳥の影をよけ、海まで。3匹まで挑戦できる */
const N = 7, S = 390 / N;
export default {
  id: 'a12', name: '子ガメ、海へ', stars: [200, 800, 2200], bgm: 'happy', simLimit: 180,
  sprites: ['akaumigame', 'shiomaneki', 'yurikamome', 'okayadokari'],
  how: ['<b>タップで1歩前へ</b>。左右や後ろは<b>その向きにはらう</b>', 'カニ・バギー・<b>鳥の影</b>をよけて、海まで進む', 'とまっていると鳥にねらわれる。<b>3匹</b>で終わり'],
  create(g) {
    let rows, len, stage = 0, col = 3, row = 0, px = 3, py = 0, hop = 1, face = 0, lives = 3, cam = 0, dead = 0, win = 0, idle = 0, best = 0, bird = null, shells = 0;
    const lane = (i) => {
      const lv = stage + i / 40, r = g.rnd(), prev = rows[i - 1]?.k;
      if (i < 2 || i % 6 === 0) return { k: 'sand', rocks: i > 1 ? pickRocks(1) : [] };
      if (r < 0.34 || (prev === 'road' && r < 0.5)) return { k: 'sand', rocks: pickRocks(g.int(1, 3)), shell: g.rnd() < 0.4 ? g.int(0, 6) : -1 };
      const d = g.rnd() < 0.5 ? 1 : -1;
      if (r < 0.76) return { k: 'crab', d, v: g.rand(0.8, 1.3 + lv * 0.35), gap: g.rand(3.2, 4.6) - Math.min(1, lv * 0.2), off: g.rand(9), w: 0.62 };
      return { k: 'road', d, v: g.rand(2.2, 2.9 + lv * 0.45), gap: g.rand(6.2, 8.4) - Math.min(1.6, lv * 0.3), off: g.rand(9), w: 1.35 };
    };
    const pickRocks = (n) => g.shuffle([0, 1, 2, 3, 4, 5, 6]).slice(0, n);
    const build = () => { stage++; len = 16 + stage * 4; rows = []; for (let i = 0; i < len; i++) rows.push(lane(i)); for (let i = 1; i < len; i++) if (rows[i].rocks && rows[i - 1].rocks) rows[i].rocks = rows[i].rocks.filter((c) => !rows[i - 1].rocks.includes(c)).slice(0, 2); respawn(); best = 0; };
    const respawn = () => { col = 3; row = 0; px = 3; py = 0; hop = 1; idle = 0; bird = null; cam = 0; if (rows[0].rocks) rows[0].rocks = []; };
    build();
    /** その列の動くものの位置（マス） */
    const movers = (l) => { const span = Math.ceil(12 / l.gap) * l.gap, out = []; for (let k = 0; k * l.gap < span; k++) out.push(((((k * l.gap + l.off + l.d * l.v * g.t) % span) + span) % span) - 2.5); return out; };
    const Y = (r) => g.H - 150 - (r - cam) * S, X = (k) => (k + 0.5) * S;
    const go = (dc, dr) => {
      if (dead || win) return; const nc = col + dc, nr = row + dr; face = dc < 0 ? -1 : dc > 0 ? 1 : dr < 0 ? 2 : 0;
      if (nc < 0 || nc >= N || nr < 0 || rows[nr]?.rocks?.includes(nc)) { g.sfx.play('no'); g.fx.burst(X(nc < 0 ? 0 : nc >= N ? 6 : nc), Y(nr), { n: 4, color: '#d9c18a', speed: 50 }); return; }
      col = nc; row = nr; hop = 0; idle = 0; g.sfx.play('tap', { pitch: row % 8 }); g.fx.burst(X(px), Y(py) + 12, { n: 4, color: '#d9c18a', speed: 50, size: 4 });
      if (row > best) { best = row; g.add(10); }
      const l = rows[row]; if (l?.shell === col) { l.shell = -1; shells++; g.add(50, X(col), Y(row) - 20, { color: '#ffe27a' }); g.sfx.play('coin'); }
      if (row >= len) { win = 0.001; const n = 200 + stage * 100; g.add(n, X(col), Y(row) - 30, { color: '#ffe27a', size: 34 }); g.fx.banner('海についた！', { sub: `+${n}　つぎの浜へ` }); g.sfx.play('up'); g.sfx.play('splash'); g.fx.splash(X(col), Y(row), 1.4); }
    };
    const die = (why) => { if (dead || win) return; dead = 0.001; lives--; g.fx.shake(9); g.sfx.play('bad'); g.fx.burst(X(col), Y(row), { n: 14, color: ['#d9c18a', '#fff'], speed: 160 }); g.fx.pop(why, X(col), Y(row) - 40, { color: '#ffb09f', size: 20 }); };
    return {
      update(dt) {
        hop = Math.min(1, hop + dt * 8.5); px += (col - px) * Math.min(1, dt * 20); py += (row - py) * Math.min(1, dt * 20);
        cam += (Math.max(0, row - 1.6) - cam) * Math.min(1, dt * 5);
        if (dead) { dead += dt; if (dead > 1) { dead = 0; if (lives <= 0) { g.finish({ head: `${stage}つめの浜まで`, note: `貝がら ${shells}こ` }); return; } respawn(); best = 0; } return; }
        if (win) { win += dt; if (win > 1.3) { win = 0; build(); } return; }
        const l = rows[row]; if (l && l.v) for (const m of movers(l)) if (Math.abs(m - px) < l.w * 0.5 + 0.26) { die(l.k === 'crab' ? 'カニにはさまれた' : 'バギーにぶつかった'); break; }
        idle += dt; if (!bird && idle > 3.2 - Math.min(1.2, stage * 0.25)) bird = { t: 0, x: col, y: row }; if (bird) { bird.t += dt; if (bird.t < 0.75) { bird.x += (col - bird.x) * Math.min(1, dt * 4); bird.y += (row - bird.y) * Math.min(1, dt * 4); } if (bird.t > 1.25 && !bird.hit) { bird.hit = true; g.sfx.play('whoosh'); if (Math.abs(bird.x - col) < 0.7 && Math.abs(bird.y - row) < 0.7) die('鳥にさらわれた'); } if (bird.t > 2) { bird = null; idle = 0.8; } }
      },
      draw(c) {
        c.fillStyle = '#efdca8'; c.fillRect(-20, -20, g.W + 40, g.H + 40);
        for (let r = Math.floor(cam) - 3; r < cam + 14; r++) {
          const y = Y(r), l = rows[r];
          if (r >= len) { const k = Math.min(1, (r - len) / 5), wv = Math.sin(g.t * 1.6) * 7; c.fillStyle = `rgb(${Math.round(96 - 70 * k)},${Math.round(204 - 70 * k)},${Math.round(220 - 40 * k)})`; if (r === len) c.fillRect(-20, y - S / 2 - 9 + wv, g.W + 40, S + 10); else c.fillRect(-20, y - S / 2 - 1, g.W + 40, S + 2); if (r === len) { c.fillStyle = '#fff'; for (let x = -10; x < 400; x += 26) circ(c, x, y + S / 2 + wv, 14, '#fff'); } continue; }
          c.fillStyle = !l ? '#dcc68c' : l.k === 'road' ? '#cbb27a' : r % 2 ? '#f0deac' : '#ead59d'; c.fillRect(-20, y - S / 2, g.W + 40, S + 1);
          if (l?.k === 'road') { for (const q of [-14, 10]) { c.fillStyle = 'rgba(120,90,46,.28)'; for (let x = -20; x < 410; x += 15) c.fillRect(x, y + q, 9, 6); } }
          if (l?.rocks) for (const k of l.rocks) { const x = X(k); c.fillStyle = '#7f8a92'; c.beginPath(); c.moveTo(x - 23, y + 17); c.lineTo(x - 17, y - 11); c.lineTo(x + 2, y - 22); c.lineTo(x + 20, y - 7); c.lineTo(x + 24, y + 17); c.fill(); c.fillStyle = '#a7b2b9'; c.beginPath(); c.moveTo(x - 17, y - 11); c.lineTo(x + 2, y - 22); c.lineTo(x + 3, y + 3); c.lineTo(x - 23, y + 17); c.fill(); }
          if (l?.shell >= 0) { const x = X(l.shell); circ(c, x, y, 17 + Math.sin(g.t * 5) * 2, 'rgba(255,226,122,.4)'); c.fillStyle = '#f58ba0'; c.beginPath(); c.moveTo(x, y + 11); for (let i = 0; i <= 6; i++) { const a = Math.PI + i / 6 * Math.PI; c.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13 + 3); } c.fill(); for (let i = 1; i < 6; i++) { const a = Math.PI + i / 6 * Math.PI; line(c, [[x, y + 9], [x + Math.cos(a) * 11, y + Math.sin(a) * 11 + 3]], '#ffd3da', 1.6); } }
        }
        for (let r = Math.floor(cam) - 3; r < cam + 14; r++) { const l = rows[r]; if (!l?.v) continue; for (const m of movers(l)) { const x = X(m), y = Y(r); if (l.k === 'crab') g.spr(c, 'shiomaneki', x, y + Math.abs(Math.sin(g.t * 14 + m)) * -4, 48, { flip: l.d < 0 }); else { c.save(); c.translate(x, y); c.scale(l.d, 1); circ(c, -24, 12, 11, '#2a2f33'); circ(c, 24, 12, 11, '#2a2f33'); circ(c, -24, 12, 4, '#9aa5ab'); circ(c, 24, 12, 4, '#9aa5ab'); rr(c, -38, -9, 76, 20, 7, '#e2543a'); rr(c, -16, -25, 30, 18, 5, '#bfe6f2', '#7d2a1a', 3); rr(c, 32, -4, 7, 7, 3, '#ffe27a'); c.restore(); if (g.rnd() < 0.06) g.fx.burst(x - l.d * 38, y + 14, { n: 2, color: '#d9c18a', speed: 40, life: 0.4 }); } } }
        if (!(win > 0.5)) { const h = Math.sin(hop * Math.PI) * 13, rot = face === -1 ? -Math.PI / 2 : face === 1 ? Math.PI / 2 : face === 2 ? Math.PI : 0, x = X(px), y = Y(py); c.fillStyle = 'rgba(90,66,30,.22)'; c.beginPath(); c.ellipse(x, y + 14, 18, 7, 0, 0, 7); c.fill(); if (dead) c.globalAlpha = Math.max(0, 1 - dead * 1.2); c.save(); c.translate(x, y - h); c.rotate(rot); turtle(c, Math.sin(hop * Math.PI * 2)); c.restore(); c.globalAlpha = 1; }
        if (bird) { const k = clamp(bird.t / 1.25, 0, 1), x = X(bird.x), y = Y(bird.y); c.fillStyle = `rgba(60,40,20,${(0.16 + 0.24 * k).toFixed(2)})`; c.beginPath(); c.ellipse(x, y + 6, 58 - 32 * k, 24 - 10 * k, 0, 0, 7); c.fill(); const by = bird.t < 1.25 ? y - 520 * (1 - ease.inOut(k)) - 20 : y - 20 - (bird.t - 1.25) * 700; g.spr(c, 'yurikamome', x + (1 - k) * 90, by, 92, { flip: true }); if (Math.sin(g.t * 20) > 0 && bird.t < 1.25) txt(c, '!', x + 26, y - 24, { size: 30, color: '#e0503c', stroke: '#fff', sw: 5, weight: 800 }); }
        rr(c, 170, 9, 210, 38, 19, 'rgba(6,34,52,.62)'); for (let i = 0; i < 3; i++) { c.save(); c.translate(192 + i * 26, 28); c.scale(0.5, 0.5); c.globalAlpha = i < lives ? 1 : 0.25; turtle(c, 0); c.restore(); } rr(c, 268, 25, 98, 7, 3.5, 'rgba(255,255,255,.2)'); rr(c, 268, 25, Math.max(4, 98 * row / len), 7, 3.5, '#7fe0f0');
        if (!g.touched) txt(c, 'タップで前へ・はらって左右へ', 195, g.H - 60, { size: 20, stroke: 'rgba(6,34,52,.85)', sw: 6 });
        function turtle(k, s) { k.fillStyle = '#6d5a3c'; for (const [a, b, r] of [[-15, -9, -0.7], [15, -9, 0.7], [-12, 12, 0.6], [12, 12, -0.6]]) { k.save(); k.translate(a, b); k.rotate(r + s * 0.5 * Math.sign(a)); k.beginPath(); k.ellipse(0, 0, 11, 5, 0, 0, 7); k.fill(); k.restore(); } circ(k, 0, -19, 8, '#8a7450'); circ(k, -4, -22, 1.8, '#1d1a14'); circ(k, 4, -22, 1.8, '#1d1a14'); k.fillStyle = '#4e6b43'; k.beginPath(); k.ellipse(0, 0, 15, 18, 0, 0, 7); k.fill(); k.fillStyle = '#7f9c5c'; for (const [a, b, r] of [[0, -8, 5], [-7, 0, 4.5], [7, 0, 4.5], [0, 7, 5.4]]) circ(k, a, b, r, '#7f9c5c'); }
      },
      up(p) { const dx = p.x - p.sx, dy = p.y - p.sy; if (Math.hypot(dx, dy) < 22) go(0, 1); else if (Math.abs(dx) > Math.abs(dy)) go(Math.sign(dx), 0); else go(0, dy < 0 ? 1 : -1); },
      cool: 0,
      bot(skill, dt) {
        this.cool -= dt; if (this.cool > 0 || dead || win) return; const safe = (r, k, look) => { const l = rows[r]; if (r >= len) return true; if (!l || k < 0 || k >= N || l.rocks?.includes(k)) return false; if (!l.v) return true; return movers(l).every((m) => { const a = m - k, b = a + l.d * l.v * look; return Math.min(Math.abs(a), Math.abs(b)) > l.w * 0.5 + 0.34 && Math.sign(a) === Math.sign(b); }); };
        const blind = g.rnd() > 0.8 + 0.195 * skill; this.cool = 0.3 - 0.14 * skill;
        const look = this.cool + 0.25; if (blind || safe(row + 1, col, look)) g.tap(195, 500); else if (!safe(row, col, look) || rows[row + 1]?.rocks?.includes(col) || bird) { for (const d of g.shuffle([-1, 1])) if (safe(row, col + d, look)) { g.swipe(195, 500, 195 + d * 60, 500); return; } if (safe(row - 1, col, look)) g.swipe(195, 500, 195, 570); }
      },
      note: () => `浜${stage}`,
    };
  },
};
