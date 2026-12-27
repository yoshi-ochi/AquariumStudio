import { grad, circ, txt, rr, clamp, line, dist, weed, rock } from '../kit/draw.js';

/** テッポウウオの的あて：引っぱって放すと水を飛ばす。落ちた虫は食べに行く */
const BUG = {
  fly: { r: 17, pt: 60, hp: 1, name: 'ハエ' }, beetle: { r: 21, pt: 140, hp: 2, name: 'カブトムシ' }, drag: { r: 20, pt: 160, hp: 1, name: 'トンボ' }, gold: { r: 15, pt: 300, hp: 1, name: 'タマムシ' }, bee: { r: 17, pt: -120, hp: 1, name: 'ハチ' },
};
function bugArt(c, k, t) {
  const wing = (x, y, rx, ry, a, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a + Math.sin(t * 40) * 0.25, 0, 7); c.fill(); };
  if (k === 'fly') { wing(-7, -9, 11, 5, -0.6, 'rgba(255,255,255,.8)'); wing(7, -9, 11, 5, 0.6, 'rgba(255,255,255,.8)'); circ(c, 0, 0, 9, '#3a4650'); circ(c, 6, -6, 5, '#c8483c'); circ(c, -5, -6, 5, '#c8483c'); }
  if (k === 'beetle') { circ(c, 0, 2, 16, '#5b3218'); circ(c, 0, -10, 9, '#40220f'); line(c, [[0, -16], [0, -27], [-6, -32]], '#40220f', 4); line(c, [[0, -27], [6, -32]], '#40220f', 4); line(c, [[0, -8], [0, 17]], '#3a1e0c', 2); }
  if (k === 'drag') { for (const s of [-1, 1]) { wing(s * 15, -4, 16, 4.5, s * 0.25, 'rgba(214,244,255,.85)'); wing(s * 14, 5, 14, 4, -s * 0.25, 'rgba(214,244,255,.85)'); } line(c, [[0, -6], [0, 24]], '#d8452e', 6); circ(c, 0, -9, 7, '#b5321f'); }
  if (k === 'gold') { c.fillStyle = '#19b27a'; c.beginPath(); c.ellipse(0, 0, 10, 16, 0, 0, 7); c.fill(); line(c, [[-4, -13], [-4, 13]], '#ffd44f', 3); line(c, [[4, -13], [4, 13]], '#ffd44f', 3); circ(c, 0, -15, 5, '#0f7a54'); }
  if (k === 'bee') { wing(-7, -11, 10, 5, -0.6, 'rgba(255,255,255,.8)'); wing(7, -11, 10, 5, 0.6, 'rgba(255,255,255,.8)'); c.fillStyle = '#ffc62e'; c.beginPath(); c.ellipse(0, 0, 14, 10, 0, 0, 7); c.fill(); c.fillStyle = '#2a2018'; c.fillRect(-4, -9.5, 4, 19); c.fillRect(4, -8.5, 4, 17); circ(c, -11, -2, 6, '#2a2018'); }
}
export default {
  id: 'a11', name: 'テッポウウオの的あて', time: 60, stars: [3000, 7000, 12000], bgm: 'happy',
  sprites: ['archerfish'],
  how: ['下へ<b>引っぱって放す</b>と、水がぴゅっと飛ぶ', '虫を落とすと食べに行く。<b>続けて当てる</b>と倍率アップ', '<b>ハチ</b>に当てると減点。カブトムシは2発'],
  create(g) {
    const wy = g.H * 0.66, GR = 760, bugs = [], shots = []; let fx = 110, tx = 110, pull = null, combo = 0, next = 0, fishA = -0.8, cool = 0, hits = 0, shotN = 0, eat = null;
    const leaves = [[70, 170, 1], [306, 150, -1], [200, 235, 1], [330, 300, -1], [60, 330, 1]].map(([x, y, d]) => ({ x, y: y * g.H / 760, d }));
    const mouth = () => [fx + 28, wy + 2];
    const add = () => {
      const r = g.rnd(), lv = g.t / 60, k = r < 0.4 - lv * 0.12 ? 'fly' : r < 0.58 ? 'beetle' : r < 0.78 ? 'drag' : r < 0.86 ? 'gold' : 'bee', free = leaves.filter((l) => !bugs.some((b) => b.leaf === l));
      if ((k === 'fly' || k === 'beetle' || k === 'gold') && free.length) { const l = g.pick(free); bugs.push({ k, leaf: l, x: l.x, y: l.y - 14, hp: BUG[k].hp, t: 0, life: k === 'gold' ? 4.5 : 11, vx: 0 }); } else if (k === 'drag' || k === 'bee') { const s = g.rnd() < 0.5 ? 1 : -1; bugs.push({ k, x: s > 0 ? -30 : 420, y: g.rand(100, wy - 130), hp: 1, t: 0, life: 99, vx: s * g.rand(46, 76 + lv * 50), ph: g.rand(6) }); }
    };
    for (let i = 0; i < 3; i++) add();
    const vel = (p) => { const dx = p.sx - p.x, dy = p.sy - p.y, d = Math.hypot(dx, dy), v = clamp(d * 7.2, 0, 980); return d < 14 ? null : [dx / d * v, Math.min(-60, dy / d * v)]; };
    return {
      update(dt) {
        cool -= dt; next -= dt; if (next <= 0 && bugs.length < 6) { add(); next = 1.25 - g.t * 0.01; }
        fx += (tx - fx) * Math.min(1, dt * 5);
        for (const b of bugs) {
          b.t += dt;
          if (b.fall !== undefined) { b.fall += 900 * dt; b.y += b.fall * dt; b.r = (b.r ?? 0) + dt * 9; if (b.y > wy) { b.dead = true; if (b.k !== 'bee') { g.fx.splash(b.x, wy, 0.8); g.sfx.play('splash'); eat = { x: b.x, t: 0 }; tx = clamp(b.x - 20, 60, 330); } } continue; }
          if (b.vx) { b.x += b.vx * dt; b.y += Math.sin(b.t * 3 + b.ph) * 26 * dt; if (b.x < -50 || b.x > 440) b.dead = true; } else if (b.t > b.life) b.dead = true;
        }
        for (const s of shots) {
          s.t += dt; s.vy += GR * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.tr.push([s.x, s.y]); if (s.tr.length > 9) s.tr.shift();
          for (const b of bugs) if (b.fall === undefined && !s.hit.has(b) && dist(s.x, s.y, b.x, b.y) < BUG[b.k].r + 9) {
            s.hit.add(b); b.hp--; b.shake = 0.3; g.fx.burst(b.x, b.y, { n: 12, color: ['#fff', '#8fdcf4'], speed: 170, grav: 400 }); hits++;
            if (b.k === 'bee') { combo = 0; g.add(-120, b.x, b.y - 24); g.sfx.play('bad'); g.fx.shake(6); b.fall = 0; } else if (b.hp <= 0) { b.fall = -120; combo++; const n = Math.round(BUG[b.k].pt * (1 + Math.min(combo - 1, 8) * 0.15) * (1 + dist(fx, wy, b.x, b.y) / 900) / 5) * 5; g.add(n, b.x, b.y - 26, { color: b.k === 'gold' ? '#ffe27a' : '#fff', size: b.k === 'gold' ? 32 : 24 }); g.sfx.play(b.k === 'gold' ? 'coin' : 'pop', { pitch: Math.min(combo * 2, 12) }); g.freeze(0.05); if (s.hit.size > 1) g.fx.pop('2枚抜き！', b.x, b.y - 56, { color: '#ffe27a' }); } else { g.sfx.play('hit'); g.fx.pop('あと1発', b.x, b.y - 26, { size: 16 }); }
          }
          if (s.y > wy && s.vy > 0) { s.dead = true; g.fx.splash(s.x, wy, 0.4); if (!s.hit.size) combo = 0; } if (s.x < -40 || s.x > 440) { s.dead = true; if (!s.hit.size) combo = 0; }
        }
        for (const l of [bugs, shots]) for (let i = l.length - 1; i >= 0; i--) if (l[i].dead) l.splice(i, 1);
        if (eat && (eat.t += dt) > 0.45) { g.sfx.play('eat'); g.fx.burst(eat.x, wy + 6, { n: 6, kind: 'bubble', color: '#fff', speed: 60 }); eat = null; g.after(0.35, () => { tx = g.rand(80, 300); }); }
        if (g.ptr && !g.ptr.b) { pull = vel(g.ptr); if (pull) fishA += (Math.atan2(pull[1], pull[0]) - fishA) * Math.min(1, dt * 16); }
      },
      draw(c) {
        c.fillStyle = grad(c, 0, wy, ['#8fd0c8', '#dff2cf']); c.fillRect(-20, -20, g.W + 40, wy + 20);
        for (const [x, s] of [[30, 1], [120, 0.7], [262, 0.8], [352, 1.1]]) { c.fillStyle = 'rgba(70,132,96,.35)'; c.fillRect(x - 9 * s, 60, 18 * s, wy); for (let i = 0; i < 4; i++) circ(c, x + (i - 1.5) * 32 * s, 92 + (i % 2) * 26, 40 * s, 'rgba(80,150,104,.32)'); }
        for (const l of leaves) { const w = l.d * 130, bx = l.d > 0 ? -20 : 410; line(c, [[bx, l.y + 26], [l.x, l.y + 8]], '#6b4a2c', 8); for (const [dx, dy, a, s] of [[0, 4, 0.1, 1], [-l.d * 44, 10, 0.3, 0.8], [l.d * 24, 14, -0.4, 0.72]]) { c.save(); c.translate(l.x + dx, l.y + dy); c.rotate(a * l.d + Math.sin(g.t * 1.4 + l.x) * 0.05); c.scale(s, s); c.fillStyle = '#3f9a55'; c.beginPath(); c.moveTo(-38, 0); c.quadraticCurveTo(0, -20, 38, 0); c.quadraticCurveTo(0, 20, -38, 0); c.fill(); line(c, [[-34, 0], [34, 0]], '#78c47e', 2); c.restore(); } void w; }
        for (const b of bugs) { c.save(); c.translate(b.x + (b.shake > 0 ? Math.sin(g.t * 80) * 4 : 0), b.y); b.shake = Math.max(0, (b.shake ?? 0) - 0.016); c.rotate(b.r ?? 0); if (b.vx < 0) c.scale(-1, 1); const a = b.leaf && b.life - b.t < 1.5 ? 0.5 + 0.5 * Math.sin(g.t * 20) : 1; c.globalAlpha = a; c.scale(1.25, 1.25); bugArt(c, b.k, g.t); c.restore(); }
        c.fillStyle = grad(c, wy, g.H, ['#3fae9c', '#13505c']); c.beginPath(); c.moveTo(-20, g.H + 20); for (let x = -20; x <= 412; x += 12) c.lineTo(x, wy + Math.sin(x / 26 + g.t * 2) * 2.6); c.lineTo(412, g.H + 20); c.fill(); c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 3; c.beginPath(); for (let x = -20; x <= 412; x += 12) c.lineTo(x, wy + Math.sin(x / 26 + g.t * 2) * 2.6); c.stroke();
        rock(c, 330, g.H + 4, 150, 80, 5, [74, 104, 92]); weed(c, 40, g.H, 130, g.t, '#4ea05c'); weed(c, 250, g.H, 80, g.t, '#3d8a58', 2);
        for (const s of shots) { s.tr.forEach(([x, y], i) => circ(c, x, y, 3 + i * 0.9, `rgba(190,240,255,${(0.25 + i / 12).toFixed(2)})`)); circ(c, s.x, s.y, 10, '#e4fbff', '#6fcdea', 3); }
        const [mx, my] = mouth(), left = Math.cos(fishA) < 0, lunge = eat ? Math.sin(eat.t * 7) * 6 : 0;
        if (pull && g.ptr) { const [vx, vy] = pull; for (let i = 1; i < 12; i++) { const t = i * 0.055, x = mx + vx * t, y = my + vy * t + GR * t * t / 2; if (y > wy + 4) break; circ(c, x, y, 5 - i * 0.28, `rgba(255,255,255,${(0.95 - i * 0.065).toFixed(2)})`); } const k = Math.hypot(vx, vy) / 980; line(c, [[g.ptr.sx, g.ptr.sy], [g.ptr.x, g.ptr.y]], 'rgba(255,255,255,.55)', 5); circ(c, g.ptr.x, g.ptr.y, 17, k > 0.95 ? '#ff9a5a' : '#ffd44f'); circ(c, g.ptr.sx, g.ptr.sy, 8, 'rgba(255,255,255,.7)'); }
        g.spr(c, 'archerfish', fx, wy + 34 - lunge, 104, { flip: left, rot: left ? -(Math.PI + fishA) * 1 : fishA * 1, tilt: -0.24 });
        if (combo > 1) txt(c, `${combo}連続`, 214, 34, { size: 17, color: '#fff', stroke: 'rgba(6,34,52,.8)', weight: 800 });
        if (!g.touched) txt(c, 'この辺をさわって、下へ引っぱる', 195, g.H - 60, { size: 19, stroke: 'rgba(6,34,52,.85)', sw: 6 });
      },
      up(p) { const v = vel(p); pull = null; if (!v || cool > 0) return; const [x, y] = mouth(); shots.push({ x, y, vx: v[0], vy: v[1], t: 0, tr: [], hit: new Set() }); cool = 0.28; shotN++; g.sfx.play('shot'); g.fx.burst(x, wy, { n: 7, color: '#dff7ff', speed: 90, up: 50, grav: 300 }); },
      cool: 0,
      bot(skill, dt) {
        this.cool -= dt; if (this.cool > 0 || cool > 0) return; const b = bugs.filter((q) => q.fall === undefined && q.k !== 'bee' && q.x > 30 && q.x < 360).sort((a, q) => BUG[q.k].pt - BUG[a.k].pt)[0]; if (!b) return; this.cool = 1.7 - 1.0 * skill;
        const [mx, my] = mouth(), T = 0.62, x = b.x + (b.vx || 0) * T, y = b.y, vx = (x - mx) / T, vy = (y - my - GR * T * T / 2) / T, v = Math.hypot(vx, vy), e = 1 + (g.rnd() - 0.5) * 0.36 * (1.08 - skill), a = Math.atan2(vy, vx) + (g.rnd() - 0.5) * 0.3 * (1.08 - skill), d = Math.min(136, v * e / 7.2);
        g.swipe(195, 480, 195 - Math.cos(a) * d, 480 - Math.sin(a) * d);
      },
      note: () => `命中${hits}/${shotN}`,
    };
  },
};
