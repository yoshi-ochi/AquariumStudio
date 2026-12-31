import { sea, circ, txt, rr, clamp, line, dist } from '../kit/draw.js';

/** 海ごみスラッシュ：なぞってごみを回収。1本のなぞりで多く取るほど高得点。網にからまったウミガメは何度もなぞって助ける */
const JUNK = {
  bottle: (c) => { rr(c, -13, -24, 26, 56, 8, '#cfeef7', '#7fb3c4', 2.5); rr(c, -6, -35, 12, 12, 3, '#3a7fc4'); rr(c, -13, -4, 26, 17, 0, '#ef6a4f'); }, can: (c) => { rr(c, -17, -26, 34, 52, 6, '#e2453a', '#8f2a24', 2.5); rr(c, -17, -26, 34, 8, 4, '#e6edf0'); circ(c, 0, 3, 9, '#ffd9a0'); }, bag: (c) => { rr(c, -23, -14, 46, 46, 12, 'rgba(255,255,255,.92)', '#aebfc8', 2.5); line(c, [[-15, -13], [-16, -33], [-6, -33], [-5, -13]], '#d5e0e5', 5); line(c, [[15, -13], [16, -33], [6, -33], [5, -13]], '#d5e0e5', 5); }, straw: (c) => { rr(c, -4, -34, 8, 68, 3, '#fff'); for (let i = 0; i < 6; i++) { c.fillStyle = '#ef6a8f'; c.fillRect(-4, -31 + i * 11, 8, 5); } }, tire: (c) => { circ(c, 0, 0, 29, '#2c343b'); circ(c, 0, 0, 21, null, '#49545d', 4); circ(c, 0, 0, 12, '#5aa9c4'); }, cup: (c) => { c.fillStyle = '#f7f3ea'; c.beginPath(); c.moveTo(-18, -22); c.lineTo(18, -22); c.lineTo(12, 28); c.lineTo(-12, 28); c.fill(); rr(c, -21, -29, 42, 9, 4, '#5a3b28'); c.fillStyle = '#3fa07a'; c.fillRect(-15, -6, 30, 14); },
};
const NAMES = Object.keys(JUNK), LIFE = [['aoumigame', 88], ['mizukurage', 62], ['tatsu', 40], ['mola', 78], ['harisenbon', 66]];
export default {
  id: 'a20', name: '海ごみスラッシュ', time: 60, stars: [2000, 5500, 8000], bgm: 'rush',
  sprites: LIFE.map((l) => l[0]),
  how: ['飛び出す<b>ごみをなぞって</b>回収する', '<b>1本のなぞり</b>でまとめて取るほど高得点', '生き物には<b>さわらない</b>。網にからまったカメは、何度もなぞって助ける'],
  create(g) {
    const items = [], trail = [], halves = []; let next = 0.5, run = 0, runXY = [195, 300], runT = 0, hit = 0, got = 0, net = null, netAt = 18, clean = 0;
    const toss = (kind) => { const x = g.rand(60, 330), H = g.H, vy = -g.rand(0.86, 1.06) * Math.sqrt(2 * 520 * (H * 0.72)), vx = (195 - x) * g.rand(0.1, 0.7) + g.rand(-40, 40), life = kind === 'life'; const l = life ? g.pick(LIFE) : null; items.push({ life, id: life ? l[0] : g.pick(NAMES), w: life ? l[1] : 0, x, y: H + 40, vx, vy, r: life ? 34 : 34, rot: g.rand(6), vr: life ? 0 : g.rand(-3, 3), t: 0 }); g.sfx.play('bubble'); };
    const wave = () => { const lv = g.t / 60, n = 2 + g.int(0, 1 + Math.floor(lv * 4)); for (let i = 0; i < n; i++) g.after(i * g.rand(0.04, 0.2), () => toss()); if (g.t > 5 && g.rnd() < 0.3 + lv * 0.35) g.after(g.rand(0, 0.3), () => toss('life')); next = g.rand(1, 1.35) - lv * 0.4 + n * 0.09; };
    const endRun = () => { if (run >= 3) { const n = run * run * 12; g.add(n); g.fx.pop(`${run}こ いっぺん！ +${n}`, runXY[0], runXY[1] - 50, { color: '#ffe27a', size: 28 }); g.sfx.play('great', { pitch: run }); } run = 0; };
    const cut = (x0, y0, x1, y1) => {
      const L = dist(x0, y0, x1, y1); if (L < 2) return; const near = (q, r) => { const u = clamp(((q.x - x0) * (x1 - x0) + (q.y - y0) * (y1 - y0)) / (L * L), 0, 1); return dist(q.x, q.y, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u) < r; };
      if (net && !net.free && near(net, 62)) { net.acc += L; if (net.acc > 90) { net.acc = 0; net.hp--; g.sfx.play('hit', { pitch: 8 - net.hp }); g.fx.burst(net.x, net.y, { n: 10, kind: 'bit', color: ['#6fae7a', '#a4d4a4'], speed: 170, size: 7 }); g.fx.shake(3); if (net.hp <= 0) { net.free = 0.001; g.add(400, net.x, net.y - 60, { color: '#ffe27a', size: 38 }); g.fx.pop('助けた！', net.x, net.y - 104, { color: '#fff', size: 30 }); g.sfx.play('up'); g.fx.ring(net.x, net.y, { r: 130, color: '#ffe27a' }); g.slow(0.4); } } }
      for (const q of items) if (!q.cut && near(q, q.r)) { q.cut = true; if (q.life) { run = 0; hit++; g.add(-250, q.x, q.y - 40, { size: 30 }); g.fx.shake(12); g.fx.flash('#e0503c', 0.25, 0.4); g.sfx.play('bad'); q.vy = -180; q.sad = true; } else { run++; runT = 0.32; got++; runXY = [q.x, q.y]; clean = Math.min(1, clean + 0.012); g.add(20 + run * 10, q.x, q.y - 26, { size: 20 }); g.sfx.play('pop', { pitch: Math.min(14, run * 2) }); g.fx.burst(q.x, q.y, { n: 10, color: ['#fff', '#aeeaf7'], speed: 190 }); const a = Math.atan2(y1 - y0, x1 - x0); for (const s of [-1, 1]) halves.push({ id: q.id, s, a: a - q.rot, x: q.x, y: q.y, rot: q.rot, vx: q.vx + Math.sin(a) * -s * 90, vy: Math.min(q.vy, 0) * 0.4 + Math.cos(a) * s * 90, vr: s * 5, t: 0 }); if (run === 3) g.freeze(0.05); } }
    };
    return {
      update(dt) {
        next -= dt; if (next <= 0) { if (g.t > netAt && !net) { net = { x: g.rnd() < 0.5 ? -70 : 460, y: g.H * 0.4, hp: 5, acc: 0, t: 0 }; netAt = g.t + 19; next = 2.2; g.fx.pop('カメが網に！ なぞって助けて', 195, 120, { color: '#ffe27a', size: 21, life: 1.8, vy: -6 }); } else wave(); }
        runT -= dt; if (runT <= 0 && run) endRun(); clean = Math.max(0, clean - dt * 0.004);
        if (net) { net.t += dt; if (net.free) { net.free += dt; net.y -= 200 * dt * net.free; net.x += 60 * dt; if (net.y < -90) net = null; } else { net.x += (195 + Math.sin(net.t) * 40 - net.x) * Math.min(1, dt * 1.6); if (net.t > 8) { net.y += 160 * dt; if (net.y > g.H + 80) net = null; } } }
        for (const q of items) { q.t += dt; q.vy += 520 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt; if (q.y > g.H + 90 && q.vy > 0) q.dead = true; } for (let i = items.length - 1; i >= 0; i--) if (items[i].dead || (items[i].cut && !items[i].life)) items.splice(i, 1);
        for (const h of halves) { h.t += dt; h.vy += 620 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += h.vr * dt; } while (halves.length && halves[0].t > 1.2) halves.shift(); for (const p of trail) p[2] -= dt * 5; while (trail.length && trail[0][2] <= 0) trail.shift();
      },
      draw(c) {
        sea(c, g, { top: '#4ab8d2', mid: '#1f83ae', bottom: '#0e4668', rays: 0.16 });
        if (net) { const a = net.free || 0; g.spr(c, 'aoumigame', net.x, net.y, 150, { rot: a ? -0.6 : Math.sin(g.t * 5) * 0.1 }); if (!a) { c.save(); c.translate(net.x, net.y); c.strokeStyle = 'rgba(96,168,108,.95)'; c.lineWidth = 3; const k = net.hp; c.beginPath(); for (let i = -k; i <= k; i++) { c.moveTo(i * 15 - 26, -54); c.lineTo(i * 15 + 26, 54); c.moveTo(i * 15 + 26, -54); c.lineTo(i * 15 - 26, 54); } c.stroke(); c.restore(); rr(c, net.x - 46, net.y + 66, 92, 10, 5, 'rgba(6,34,52,.6)'); rr(c, net.x - 46, net.y + 66, 92 * net.hp / 5, 10, 5, '#7fd49a'); } }
        for (const q of items) { if (q.life) { const f = q.vx < 0; if (!q.cut) circ(c, q.x, q.y, 42, 'rgba(255,255,255,.18)', 'rgba(255,255,255,.6)', 2); g.spr(c, q.id, q.x, q.y, q.w, { flip: f, alpha: q.sad ? 0.6 : 1, rot: q.sad ? g.t * 12 : Math.sin(q.t * 6) * 0.12 }); } else { c.save(); c.translate(q.x, q.y); c.rotate(q.rot); c.scale(1.12, 1.12); JUNK[q.id](c); c.restore(); } }
        for (const h of halves) { c.save(); c.globalAlpha = clamp(1.6 - h.t * 1.6, 0, 1); c.translate(h.x, h.y); c.rotate(h.rot); c.save(); c.rotate(h.a); c.beginPath(); c.rect(-70, h.s > 0 ? 0 : -70, 140, 70); c.clip(); c.rotate(-h.a); c.scale(1.12, 1.12); JUNK[h.id](c); c.restore(); c.restore(); }
        if (trail.length > 1) for (let i = 1; i < trail.length; i++) { const [x0, y0] = trail[i - 1], [x1, y1, k] = trail[i]; line(c, [[x0, y0], [x1, y1]], 'rgba(160,236,255,.55)', 18 * k); line(c, [[x0, y0], [x1, y1]], '#fff', 8 * k); }
        if (run > 1) txt(c, `${run}こ`, 214, 34, { size: 20, color: '#ffe27a', weight: 800 }); if (!g.touched) txt(c, 'ごみをすばやくなぞる', 195, g.H * 0.72, { size: 23, stroke: 'rgba(6,34,52,.85)', sw: 6 });
      },
      down(p) { trail.length = 0; trail.push([p.x, p.y, 1]); }, move(p) { cut(p.x - p.dx, p.y - p.dy, p.x, p.y); trail.push([p.x, p.y, 1]); if (trail.length > 24) trail.shift(); if (Math.hypot(p.dx, p.dy) > 40 && g.rnd() < 0.3) g.sfx.play('whoosh'); }, up() { endRun(); },
      cool: 0,
      bot(skill, dt) { this.cool -= dt; if (this.cool > 0) return; if (net && !net.free && net.x > 120 && net.x < 270) { g.swipe(net.x - 60, net.y, net.x + 60, net.y); this.cool = 0.45 - 0.25 * skill; return; } const l = items.filter((q) => !q.life && !q.cut && q.y < g.H * 0.8).sort((a, b) => a.x - b.x); if (!l.length || (skill > 0.6 && l.length < 3 && !l.some((q) => q.vy > -60))) return; this.cool = 0.75 - 0.45 * skill; const P = [[l[0].x - 40, l[0].y], ...l.map((q) => [q.x, q.y]), [l[l.length - 1].x + 40, l[l.length - 1].y]]; g.pointer('down', ...P[0]); for (const [x, y] of skill > 0.5 ? P : P.slice(0, 3)) g.pointer('move', x + g.rand(-1, 1) * 40 * (1 - skill), y); g.pointer('up', ...P[P.length - 1]); },
      note: () => `回収${got} 接触${hit}`,
    };
  },
};
