import { sea, circ, txt, rr, clamp, dist, line, rock, weed } from '../kit/draw.js';

/** イワシトルネード：群れを指で導く。はぐれた子を仲間にし、突進するマグロをかわす */
export default {
  id: 'a08', name: 'イワシトルネード', time: 60, stars: [3000, 6000, 8000], bgm: 'rush',
  sprites: ['maiwashi', 'kuromaguro', 'bashou', 'bandou'],
  how: ['指で<b>ひっぱるように</b>群れを導く', '光るプランクトンを食べ、<b>はぐれイワシ</b>を仲間にする', '<b>赤い線</b>はマグロの突進の合図。群れごとよける'],
  create(g) {
    const top = 56, fish = [], food = [], stray = [], hunters = []; let tx = 195, ty = g.H * 0.55, nextF = 0, nextS = 2.5, nextH = 5.5, eaten = 0, lost = 0, chain = 0, chainT = 0, spin = 0;
    const add = (x, y) => { const a = g.rand(6.28); fish.push({ x, y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, k: g.rand(0.8, 1.2) }); };
    for (let i = 0; i < 34; i++) add(195 + g.rand(-60, 60), g.H * 0.55 + g.rand(-60, 60));
    const grid = new Map(), key = (x, y) => (Math.floor(x / 26) + 40) * 1000 + Math.floor(y / 26) + 40;
    return {
      update(dt) {
        const lv = g.t / 60;
        grid.clear(); for (const f of fish) { const k = key(f.x, f.y); (grid.get(k) ?? grid.set(k, []).get(k)).push(f); }
        const p = g.ptr; if (p) { tx = p.x; ty = p.y - 26; }
        spin += dt;
        for (const f of fish) {
          let ax = 0, ay = 0, vx = 0, vy = 0, n = 0;
          for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const cell = grid.get(key(f.x + i * 26, f.y + j * 26)); if (cell) for (const o of cell) { if (o === f || n > 9) continue; const dx = f.x - o.x, dy = f.y - o.y, d = Math.hypot(dx, dy) || 1; if (d < 17) { ax += dx / d * (17 - d) * 32; ay += dy / d * (17 - d) * 32; } if (d < 34) { vx += o.vx; vy += o.vy; n++; } } }
          if (n) { ax += (vx / n - f.vx) * 2.2; ay += (vy / n - f.vy) * 2.2; }
          const dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy) || 1, R = 24 + Math.sqrt(fish.length) * 4.4, pull = d > R ? 640 : 110;
          ax += dx / d * pull - dy / d * (d < R * 1.9 ? 330 : 40); ay += dy / d * pull + dx / d * (d < R * 1.9 ? 330 : 40);
          for (const h of hunters) if (h.go) { const hx = f.x - h.x, hy = f.y - h.y, hd = Math.hypot(hx, hy) || 1; if (hd < 72) { ax += hx / hd * 1300; ay += hy / hd * 1300; } }
          f.vx += ax * dt; f.vy += ay * dt; const v = Math.hypot(f.vx, f.vy) || 1, m = clamp(v, 70, 265 * f.k) / v; f.vx *= m; f.vy *= m; f.x += f.vx * dt; f.y += f.vy * dt;
          if (f.y < top) { f.y = top; f.vy = Math.abs(f.vy); } if (f.y > g.H - 40) { f.y = g.H - 40; f.vy = -Math.abs(f.vy); } f.x = clamp(f.x, 6, 384);
        }
        // プランクトン
        nextF -= dt; chainT -= dt; if (chainT <= 0) chain = 0;
        if (nextF <= 0 && food.length < 26) { let x, y, tr = 0; do { x = g.rand(46, 344); y = g.rand(top + 50, g.H - 100); } while (dist(x, y, tx, ty) < 170 && tr++ < 20); const n = 5 + g.int(0, 3); for (let i = 0; i < n; i++) food.push({ x: x + g.rand(-34, 34), y: y + g.rand(-34, 34), t: 0, gold: i === 0 && g.rnd() < 0.25 }); nextF = 1.15; }
        for (const q of food) { q.t += dt; for (const f of fish) if (Math.abs(f.x - q.x) < 13 && Math.abs(f.y - q.y) < 13) { q.eat = true; break; } }
        for (const q of food) if (q.eat) { chain++; chainT = 1; eaten++; const n = (q.gold ? 60 : 2) + Math.floor(fish.length / 4) + Math.min(chain, 20); g.add(n, q.x, q.y - 12, { size: q.gold ? 26 : 16, color: q.gold ? '#ffe27a' : '#e4fbff' }); g.sfx.play(q.gold ? 'coin' : 'eat', { pitch: Math.min(chain, 14) }); }
        for (let i = food.length - 1; i >= 0; i--) if (food[i].eat || food[i].t > 14) food.splice(i, 1);
        // はぐれイワシ
        nextS -= dt; if (nextS <= 0) { stray.push({ x: g.rnd() < 0.5 ? -24 : 414, y: g.rand(top + 60, g.H - 120), n: g.int(4, 8), ph: g.rand(6), t: 0 }); const s = stray[stray.length - 1]; s.dir = s.x < 0 ? 1 : -1; nextS = g.rand(3.6, 5.4); }
        for (const s of stray) { s.t += dt; s.x += s.dir * 40 * dt; s.y += Math.sin(g.t * 2 + s.ph) * 12 * dt; if (fish.some((f) => dist(f.x, f.y, s.x, s.y) < 32)) { s.got = true; for (let i = 0; i < s.n && fish.length < 110; i++) add(s.x + g.rand(-14, 14), s.y + g.rand(-14, 14)); g.add(s.n * 12, s.x, s.y - 26, { color: '#9ff0c0' }); g.fx.pop(`仲間 +${s.n}`, s.x, s.y - 52, { color: '#9ff0c0', size: 19 }); g.sfx.play('good'); g.fx.ring(s.x, s.y, { color: '#9ff0c0' }); } }
        for (let i = stray.length - 1; i >= 0; i--) if (stray[i].got || Math.abs(stray[i].x - 195) > 240) stray.splice(i, 1);
        // ハンター：予告 → 突進
        nextH -= dt; if (nextH <= 0) { const n = lv > 0.55 && g.rnd() < 0.5 ? 2 : 1; for (let i = 0; i < n; i++) { const side = g.int(0, 2), sx = side === 0 ? -70 : side === 1 ? 460 : g.rand(40, 350), sy = side === 2 ? g.H + 70 : g.rand(130, g.H - 90), cx = fish.reduce((a, f) => a + f.x, 0) / Math.max(1, fish.length), cy = fish.reduce((a, f) => a + f.y, 0) / Math.max(1, fish.length), a = Math.atan2(cy + g.rand(-30, 30) - sy, cx + g.rand(-30, 30) - sx); hunters.push({ x: sx, y: sy, a, t: -i * 0.45, warn: 1.25 - lv * 0.45, go: false, bite: 0, id: lv > 0.5 && g.rnd() < 0.4 ? 'bashou' : 'kuromaguro' }); } g.sfx.play('no'); nextH = g.rand(4.4, 5.6) - lv * 2.2; }
        for (const h of hunters) {
          h.t += dt; if (!h.go && h.t > h.warn) { h.go = true; g.sfx.play('whoosh'); }
          if (h.go) { h.x += Math.cos(h.a) * 640 * dt; h.y += Math.sin(h.a) * 640 * dt; for (let i = fish.length - 1; i >= 0 && h.bite < 12; i--) if (dist(fish[i].x, fish[i].y, h.x + Math.cos(h.a) * 34, h.y + Math.sin(h.a) * 34) < 23) { g.fx.burst(fish[i].x, fish[i].y, { n: 5, color: ['#dfe8f0', '#9fb6c8'], speed: 120 }); fish.splice(i, 1); h.bite++; lost++; g.sfx.play('hit'); } }
          if (h.t > h.warn + 2) { h.end = true; if (h.bite > 0) { g.fx.pop(`-${h.bite}匹`, clamp(h.x, 60, 330), clamp(h.y, 120, g.H - 100), { color: '#ff8d7a' }); chain = 0; } else if (fish.length && g.touched) { g.add(60, tx, ty - 40, { color: '#ffe27a' }); g.fx.pop('かわした！', tx, ty - 66, { color: '#ffe27a', size: 20 }); g.sfx.play('great'); } }
        }
        for (let i = hunters.length - 1; i >= 0; i--) if (hunters[i].end) hunters.splice(i, 1);
        if (!fish.length) g.finish({ fail: true, head: '群れがいなくなった…' });
      },
      timeUp() { const b = fish.length * 10; g.add(b); g.fx.pop(`生きのこり ${fish.length}匹 +${b}`, 195, g.H * 0.52, { color: '#ffe27a', size: 26, life: 1.6 }); g.finish({ note: `群れ ${fish.length}匹 ・ プランクトン ${eaten}こ` }, 1.8); },
      draw(c) {
        sea(c, g, { top: '#49b4dc', mid: '#1c74ae', bottom: '#0b3566', floorH: 30, floor: '#3f7f98', far: 'rgba(6,40,78,.4)' }); rock(c, 40, g.H - 14, 120, 60, 8, [52, 84, 108]); weed(c, 360, g.H - 10, 90, g.t, '#247a68');
        for (const q of food) { const r = (q.gold ? 7 : 4) * clamp(q.t * 4, 0, 1) * (1 + Math.sin(g.t * 6 + q.x) * 0.15); circ(c, q.x, q.y, r * 2.1, q.gold ? 'rgba(255,212,79,.25)' : 'rgba(190,255,220,.2)'); circ(c, q.x, q.y, r, q.gold ? '#ffd44f' : '#d6ffe4'); }
        for (const h of hunters) if (!h.go && h.t > 0) { const k = h.t / h.warn, a = 0.25 + 0.35 * Math.abs(Math.sin(g.t * 14)); c.save(); c.translate(h.x, h.y); c.rotate(h.a); c.fillStyle = `rgba(255,86,60,${(a * (0.5 + k * 0.5)).toFixed(2)})`; c.fillRect(0, -20 * k, 1100, 40 * k); c.restore(); txt(c, '!', clamp(h.x + Math.cos(h.a) * 100, 24, 366), clamp(h.y + Math.sin(h.a) * 100, 90, g.H - 40), { size: 44, color: '#ff6a4c', stroke: '#fff', sw: 6, base: 'middle', weight: 800 }); }
        for (const s of stray) for (let i = 0; i < s.n; i++) g.spr(c, 'maiwashi', s.x - s.dir * (i % 3) * 15 + 8, s.y + (Math.floor(i / 3) - 0.8) * 13 + Math.sin(g.t * 5 + i) * 2, 24, { flip: s.dir < 0 });
        for (const s of stray) circ(c, s.x, s.y, 32 + Math.sin(g.t * 5) * 3, null, 'rgba(159,240,192,.6)', 2);
        if (g.ptr) circ(c, tx, ty, 10 + Math.sin(g.t * 8) * 2, null, 'rgba(255,255,255,.5)', 2);
        for (const f of fish) { const fl = f.vx < 0; g.spr(c, 'maiwashi', f.x, f.y, 25 * f.k, { flip: fl, rot: Math.atan2(f.vy, Math.abs(f.vx)) }); }
        for (const h of hunters) if (h.go) { const fl = Math.cos(h.a) < 0; g.spr(c, h.id, h.x, h.y, h.id === 'bashou' ? 150 : 128, { flip: fl, rot: Math.atan2(Math.sin(h.a), Math.abs(Math.cos(h.a))) + Math.sin(g.t * 30) * 0.05 }); }
        rr(c, 170, 12, 90, 32, 16, 'rgba(6,34,52,.62)'); g.spr(c, 'maiwashi', 192, 28, 30); txt(c, `${fish.length}`, 232, 29, { size: 18, base: 'middle', weight: 800 });
        if (!g.touched) { txt(c, '指で群れをひっぱる', 195, g.H - 70, { size: 22, stroke: 'rgba(6,34,52,.8)', sw: 6 }); line(c, [[150, g.H - 54], [240, g.H - 54]], 'rgba(255,255,255,.7)', 4); }
      },
      bot(skill, dt) {
        this.k = (this.k ?? 0) - dt; if (!g.ptr) g.pointer('down', 195, 420);
        const danger = hunters.find((h) => h.t < h.warn + 0.8 && h.t > 0.15 + (1 - skill) * 0.9);
        let X, Y;
        if (danger && g.rnd() < 0.3 + skill) { const nx = -Math.sin(danger.a), ny = Math.cos(danger.a), s = (tx - danger.x) * nx + (ty - danger.y) * ny > 0 ? 1 : -1; let qx = tx + nx * s * 130, qy = ty + ny * s * 130; if (qx < 40 || qx > 350 || qy < 100 || qy > g.H - 80) { qx = tx - nx * s * 150; qy = ty - ny * s * 150; } X = qx; Y = qy + 26; } else { const t = [...stray.map((s) => ({ x: s.x, y: s.y, w: 0.5 })), ...food.map((f) => ({ x: f.x, y: f.y, w: f.gold ? 0.6 : 1 }))].filter((q) => q.x > 20 && q.x < 370).sort((a, b) => dist(a.x, a.y, tx, ty) * a.w - dist(b.x, b.y, tx, ty) * b.w)[0]; if (!t) return; X = t.x; Y = t.y + 26; }
        const d = dist(X, Y, g.ptr.x, g.ptr.y) || 1, v = Math.min(1, (160 + 330 * skill) * dt / d); g.pointer('move', clamp(g.ptr.x + (X - g.ptr.x) * v, 10, 380), clamp(g.ptr.y + (Y - g.ptr.y) * v, 90, g.H - 20));
      },
      note: () => `残${fish.length} 失${lost}`,
    };
  },
};
