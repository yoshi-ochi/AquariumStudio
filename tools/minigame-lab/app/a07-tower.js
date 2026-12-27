import { grad, circ, txt, rr, clamp, lerp } from '../kit/draw.js';

/** 水槽タワー：左右に動く水槽を、下の水槽に重ねて落とす。はみ出した分は切れて水がこぼれる */
const TH = 54, IN = ['kakure', 'nanyouhagi', 'kiirohagi', 'flameangel', 'rurisuzume', 'hakofugu', 'dangouo', 'mizukurage', 'tatsu', 'harisenbon', 'kingyohana', 'fuusen'];
const WATER = ['#58c4dc', '#4aa9e0', '#5cd0b8', '#6fb4f0', '#79cfe8'];
export default {
  id: 'a07', name: '水槽タワー', stars: [600, 1500, 3000], bgm: 'puzzle', simLimit: 240,
  sprites: [...IN, 'jinbei', 'tobiuo'],
  how: ['左右に動く水槽を、<b>タップで落とす</b>', 'はみ出した分は<b>切れて細くなる</b>', '<b>ぴったり</b>を続けると、水槽が少し広がる'],
  create(g) {
    const base = g.H - 96, st = [{ x: 195, w: 176, y: 0, col: WATER[0], fish: ['kakure'], ph: 0 }], bits = [];
    let cam = 0, mv = null, perfect = 0, sway = 0, bestP = 0, idle = 0;
    const fishFor = (w) => Array.from({ length: clamp(Math.floor(w / 52), 1, 3) }, () => g.pick(IN));
    const spawn = () => { const n = st.length, t = st[n - 1], v = Math.min(460, 128 + n * 7); mv = { w: t.w, dir: g.rnd() < 0.5 ? 1 : -1, v, n, col: WATER[n % 5], fish: fishFor(t.w), drop: 0, ph: g.rand(6) }; mv.x = mv.dir > 0 ? -t.w / 2 + 10 : g.W + t.w / 2 - 10; };
    spawn();
    const Y = (n) => base - n * TH + cam;
    const tank = (c, x, y, w, col, fish, ph, h = TH) => {
      if (w < 2) return;
      rr(c, x - w / 2, y - h, w, h - 2, Math.min(6, w / 2), '#eaf9fd'); rr(c, x - w / 2 + 3, y - h + 9, w - 6, h - 15, 3, col); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - w / 2 + 3, y - h + 9, Math.max(0, w - 6), 2.5);
      c.save(); c.beginPath(); c.rect(x - w / 2 + 3, y - h + 5, Math.max(0, w - 6), h - 10); c.clip(); c.fillStyle = '#ecd9a6'; c.fillRect(x - w / 2, y - 12, w, 8);
      fish.forEach((id, i) => { const span = Math.max(4, w - 46), k = Math.sin(g.t * (0.8 + i * 0.23) + ph + i * 2); g.spr(c, id, x + k * span / 2, y - 27 + Math.sin(g.t * 2 + i) * 3, 0, { h: 27, flip: Math.cos(g.t * (0.8 + i * 0.23) + ph + i * 2) < 0 }); });
      c.restore(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - w / 2 + 6, y - h + 12, 3, h - 24);
      rr(c, x - w / 2, y - h, w, 6, 3, '#2a5c78'); rr(c, x - w / 2, y - 6, w, 5, 2.5, '#2a5c78');
    };
    return {
      update(dt) {
        idle += dt; sway *= 1 - dt * 3;
        const goal = Math.max(0, (st.length - 4) * TH); cam += (goal - cam) * Math.min(1, dt * 5);
        for (const b of bits) { b.vy += 900 * dt; b.y += b.vy * dt; b.x += b.vx * dt; b.r += b.vr * dt; }
        while (bits.length && bits[0].y > g.H + 200) bits.shift();
        if (!mv) return;
        if (!mv.drop) { mv.x += mv.dir * mv.v * dt; if (mv.x > g.W - 30 && mv.dir > 0) mv.dir = -1; if (mv.x < 30 && mv.dir < 0) mv.dir = 1; if (idle > 12) this.drop(); return; }
        mv.drop += dt * 7;
        if (mv.drop < 1) return;
        const t = st[st.length - 1], off = mv.x - t.x, over = Math.abs(off), y = Y(st.length);
        if (over >= t.w - 3) { bits.push({ x: mv.x, y, w: mv.w, col: mv.col, fish: [], vx: Math.sign(off) * 70, vy: 0, r: 0, vr: Math.sign(off) * 1.6 }); mv = null; g.sfx.play('splash'); g.fx.shake(10, 0.4); g.finish({ head: `${st.length - 1}階まで！`, note: `ぴったり最高 ${bestP}連続` }, 1.6); return; }
        if (over < 6) {
          perfect++; bestP = Math.max(bestP, perfect); const grow = perfect >= 3 ? 12 : 0, w = Math.min(176, t.w + grow);
          st.push({ x: t.x, w, col: mv.col, fish: mv.fish, ph: mv.ph }); const n = 60 + Math.min(perfect, 10) * 15; g.add(n, t.x, y - 74, { color: '#ffe27a', size: 28 }); g.fx.pop(perfect > 1 ? `ぴったり ×${perfect}` : 'ぴったり！', t.x, y - 104, { color: '#ffe27a', size: 20 }); g.sfx.play('good', { pitch: Math.min(perfect * 2, 14) }); g.fx.ring(t.x, y - 26, { r: 120, color: '#ffe27a' });
        } else {
          perfect = 0; const w = t.w - over, x = t.x + off / 2, cw = over, cx = off > 0 ? x + w / 2 + cw / 2 : x - w / 2 - cw / 2;
          st.push({ x, w, col: mv.col, fish: mv.fish.slice(0, clamp(Math.floor(w / 52), 1, 3)), ph: mv.ph }); bits.push({ x: cx, y, w: cw, col: mv.col, fish: [], vx: Math.sign(off) * 90, vy: -80, r: 0, vr: Math.sign(off) * 3 }); g.add(30, x, y - 74); g.sfx.play('hit'); g.sfx.play('splash'); g.fx.splash(cx, y - 20, 0.9); g.fx.shake(3); sway = off * 0.02;
          if (w < 40) g.fx.pop('あぶない！', x, y - 104, { color: '#ff9a86', size: 18 });
        }
        if ((st.length - 1) % 10 === 0) { g.add(150); g.fx.banner(`${st.length - 1}階！`, { sub: '+150', life: 0.9 }); g.sfx.play('up'); }
        spawn(); idle = 0;
      },
      drop() { if (mv && !mv.drop) { mv.drop = 0.001; g.sfx.play('whoosh'); } },
      down() { this.drop(); },
      draw(c) {
        const h = cam / 2600, mix = (a, b) => { const k = clamp(h, 0, 1); return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join()})`; };
        c.fillStyle = grad(c, 0, g.H, [mix([92, 186, 224], [16, 22, 62]), mix([214, 240, 244], [92, 88, 160])]); c.fillRect(-20, -20, g.W + 40, g.H + 40);
        if (h > 0.5) for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,255,255,${(0.4 + 0.4 * Math.sin(g.t * 2 + i)) * clamp((h - 0.5) * 2, 0, 1)})`; c.fillRect((i * 97) % 390, (i * 61) % (g.H - 100), 2, 2); }
        for (let i = 0; i < 7; i++) { const q = ((i * 131 + g.t * (6 + i)) % 520) - 80, yy = ((i * 173 + cam * 0.4) % (g.H + 200)) - 60; for (const [dx, r] of [[0, 17], [22, 25], [48, 18]]) circ(c, q + dx, yy, r, 'rgba(255,255,255,.42)'); }
        const gy = base + cam;
        if (gy < g.H + 60) { c.fillStyle = '#74b77c'; c.fillRect(-20, gy + 26, g.W + 40, 200); c.fillStyle = '#5a9c69'; for (let i = 0; i < 9; i++) circ(c, i * 52, gy + 30, 22, '#5a9c69'); rr(c, 60, gy, 270, 40, 8, '#f3f7f8'); rr(c, 60, gy, 270, 9, 4, '#1c5b80'); txt(c, 'アクスタ水族館', 195, gy + 29, { size: 15, color: '#1c5b80' }); }
        for (const b of bits) { c.save(); c.translate(b.x, b.y - TH / 2); c.rotate(b.r); tank(c, 0, TH / 2, b.w, b.col, b.fish, 0); c.restore(); }
        st.forEach((s, i) => { const y = Y(i); if (y > -20 && y < g.H + 80) tank(c, s.x + Math.sin(g.t * 5) * sway * i * 0.15, y, s.w, s.col, s.fish, s.ph); });
        const top = st[st.length - 1];
        if (mv) { const y = Y(st.length), lift = mv.drop ? 60 * (1 - mv.drop ** 2) : 60; if (!mv.drop) { c.setLineDash([5, 7]); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(mv.x - mv.w / 2, y - 60); c.lineTo(mv.x - mv.w / 2, y); c.moveTo(mv.x + mv.w / 2, y - 60); c.lineTo(mv.x + mv.w / 2, y); c.stroke(); c.setLineDash([]); c.strokeStyle = '#2a5c78'; c.lineWidth = 3; c.beginPath(); c.moveTo(mv.x, -10); c.lineTo(mv.x, y - 60 - TH); c.stroke(); } tank(c, mv.x, y - Math.max(0, lift), mv.w, mv.col, mv.fish, mv.ph); }
        rr(c, 268, 9, 112, 38, 19, 'rgba(6,34,52,.62)'); txt(c, `${st.length - 1}階`, 324, 29, { size: 20, base: 'middle', weight: 800 });
        if (!g.touched) txt(c, 'タップで落とす', 195, Y(1) - 150, { size: 24, stroke: 'rgba(6,34,52,.8)', sw: 6 }); void top;
      },
      bot(skill, dt) { if (!mv || mv.drop) { this.err = null; return; } const t = st[st.length - 1]; if (this.err == null) this.err = (g.rnd() + g.rnd() - 1) * (0.085 * (1 - skill) + 0.018) * mv.v * 1.6; const d = mv.x - t.x - this.err; if (Math.abs(d) < mv.v * dt * 1.1) g.tap(195, 400); },
      note: () => `${st.length - 1}階`,
    };
  },
};
