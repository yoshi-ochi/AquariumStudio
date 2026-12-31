import { sea, weed, rock, coral, circ, rr, txt, clamp, dist } from '../kit/draw.js';

/** ガラスみがき：コケをこすり落とす。スポンジは汚れると落ちにくくなり、バケツですすぐ */
const CS = 15, COLS = 26, X0 = 0, Y0 = 60;
const SCENE = [
  { fish: ['kakure', 'nanyouhagi', 'kiirohagi'], sea: { top: '#69d0de', bottom: '#127099' } },
  { fish: ['aoumigame', 'tsunodashi', 'hatatate'], sea: { top: '#4cb6e0', bottom: '#0f4d8a' } },
  { fish: ['jinbei', 'maiwashi', 'manta'], sea: { top: '#3a9fd0', bottom: '#0a3768' } },
  { fish: ['mizukurage', 'takokurage', 'akakurage'], sea: { top: '#3c4fa6', bottom: '#141a52', floor: null } },
  { fish: ['napoleon', 'madaraotobi', 'tsumaguro'], sea: { top: '#58c6cf', bottom: '#0d5d7a' } },
];
export default {
  id: 'a02', name: 'ガラスみがき', time: 45, stars: [9000, 20000, 29000], bgm: 'happy',
  sprites: [...new Set(SCENE.flatMap((s) => s.fish))],
  how: ['指で<b>ごしごしこすって</b>コケを落とす', 'ピンクの<b>かたい汚れ</b>は何度もこする', 'スポンジが黒くなったら、右下の<b>バケツ</b>ですすぐ'],
  create(g) {
    const rows = Math.floor((g.H - 96 - Y0) / CS), yEnd = Y0 + rows * CS;
    let cells, layer, total, left, pane = -1, dirt = 0, sp = null, shine = 0, streak = 0;
    const bucket = { x: 338, y: g.H - 50 };
    const pals = [0, 1, 2].map((i) => ({ x: 90 + i * 100, y: 200 + i * 110, dir: 1 }));
    const next = () => {
      pane++; layer = g.env.layer(g.W, yEnd - Y0); cells = []; total = 0;
      const blobs = Array.from({ length: 5 + pane * 2 }, () => [g.rand(COLS), g.rand(rows), g.rand(4, 7.5)]), hard = Array.from({ length: Math.min(9, 2 + pane * 2) }, () => [g.rand(2, COLS - 2), g.rand(2, rows - 2), g.rand(1.4, 2.4)]);
      for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) {
        const thick = blobs.reduce((m, [bx, by, r]) => Math.max(m, 1 - Math.hypot(x - bx, y - by) / r), 0), h = hard.some(([bx, by, r]) => Math.hypot(x - bx, y - by) < r);
        const v = h ? 3.4 : 0.55 + thick * 0.9; cells.push({ v, max: v, h, done: false }); total++;
        const c = layer.ctx, px = x * CS + CS / 2, py = y * CS + CS / 2;
        for (let i = 0; i < 2; i++) circ(c, px + g.rand(-5, 5), py + g.rand(-5, 5), g.rand(9, 14), h ? g.pick(['rgba(214,112,150,.75)', 'rgba(190,84,128,.7)']) : `rgba(${g.pick(['62,122,52', '88,142,58', '46,104,58'])},${(0.4 + thick * 0.32).toFixed(2)})`);
      }
      left = total;
    };
    next();
    const wipe = (x0, y0, x1, y1) => {
      const len = dist(x0, y0, x1, y1), n = Math.max(1, Math.ceil(len / 8)), power = 1 - dirt * 0.8, R = 31;
      for (let i = 1; i <= n; i++) {
        const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, f = (len / n) / 30 * power * 1.7;
        const cx0 = Math.floor((x - R) / CS), cx1 = Math.floor((x + R) / CS), cy0 = Math.floor((y - Y0 - R) / CS), cy1 = Math.floor((y - Y0 + R) / CS);
        for (let cy = Math.max(0, cy0); cy <= Math.min(rows - 1, cy1); cy++) for (let cx = Math.max(0, cx0); cx <= Math.min(COLS - 1, cx1); cx++) {
          const q = cells[cy * COLS + cx], px = cx * CS + CS / 2, py = cy * CS + CS / 2 + Y0, d = dist(px, py, x, y);
          if (q.done || d > R) continue;
          q.v -= f * (1.25 - d / R * 0.6);
          const c = layer.ctx; c.globalCompositeOperation = 'destination-out'; circ(c, px, py - Y0, CS * 0.95, `rgba(0,0,0,${clamp(f / q.max * 0.85, 0, 1).toFixed(3)})`);
          if (q.v <= 0) { q.done = true; left--; dirt = Math.min(1, dirt + (q.h ? 0.008 : 0.0032)); g.add(q.h ? 12 : 4); circ(c, px, py - Y0, CS * 1.15, '#000'); if (g.rnd() < 0.12) g.fx.burst(px, py, { n: 2, kind: 'bubble', color: '#fff', speed: 40, size: 5 }); }
          c.globalCompositeOperation = 'source-over';
        }
      }
      if (len > 12 && g.rnd() < 0.3) g.sfx.play(dirt > 0.75 ? 'no' : 'squeak');
      if (left / total < 0.03) {
        const n2 = 300 + pane * 150; g.add(n2); g.bonusTime(6); shine = 1; g.sfx.play('up'); g.fx.banner('ぴかぴか！', { sub: `きれいボーナス +${n2}　時間も追加`, life: 1.1 }); streak++; next();
      }
    };
    return {
      update(dt) {
        shine = Math.max(0, shine - dt * 1.4);
        pals.forEach((p, i) => { const tx = sp ? sp.x + (i - 1) * 74 : 195 + Math.sin(g.t * 0.5 + i * 2) * 140, ty = clamp(sp ? sp.y + 50 + (i % 2) * 60 : 260 + i * 90 + Math.cos(g.t * 0.6 + i) * 60, 130, yEnd - 60); p.x += (tx - p.x) * dt * 0.9; p.y += (ty - p.y) * dt * 0.9; if (Math.abs(tx - p.x) > 14) p.dir += (Math.sign(tx - p.x) - p.dir) * Math.min(1, dt * 5); });
      },
      draw(c) {
        const sc = SCENE[pane % SCENE.length];
        sea(c, g, { floorH: 150, ...sc.sea });
        if (sc.sea.floor !== null) { rock(c, 70, yEnd - 20, 150, 90, 4); coral(c, 320, yEnd - 16, 90, '#f08aa0', 3); weed(c, 150, yEnd - 14, 110, g.t); }
        pals.forEach((p, i) => { const id = sc.fish[i], w = { jinbei: 190, manta: 150, aoumigame: 110, napoleon: 130, tsumaguro: 150, madaraotobi: 130, mizukurage: 84, takokurage: 70, akakurage: 66 }[id] ?? 74; g.spr(c, id, p.x, p.y + Math.sin(g.t * 2 + i) * 4, w, { flip: p.dir < 0, sx: Math.max(0.25, Math.abs(p.dir)) }); });
        if (layer.canvas) c.drawImage(layer.canvas, X0, Y0, g.W, yEnd - Y0);
        c.save(); c.globalAlpha = 0.12; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(40, Y0); c.lineTo(120, Y0); c.lineTo(20, yEnd); c.lineTo(-60, yEnd); c.fill(); c.beginPath(); c.moveTo(150, Y0); c.lineTo(175, Y0); c.lineTo(75, yEnd); c.lineTo(50, yEnd); c.fill(); c.restore();
        if (shine > 0) { c.globalAlpha = shine * 0.7; c.fillStyle = '#fff'; const x = (1 - shine) * 700 - 200; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 90, 0); c.lineTo(x - 60, g.H); c.lineTo(x - 150, g.H); c.fill(); c.globalAlpha = 1; }
        c.fillStyle = '#23465a'; c.fillRect(-20, 0, g.W + 40, Y0 - 2); c.fillRect(-20, yEnd, g.W + 40, 120); c.fillStyle = '#35607a'; c.fillRect(-20, yEnd, g.W + 40, 6); c.fillRect(-20, Y0 - 8, g.W + 40, 6);
        rr(c, 16, g.H - 66, 214, 40, 14, '#17364a'); txt(c, 'スポンジ', 28, g.H - 46, { size: 13, align: 'left', base: 'middle', color: '#cfeaf3' }); rr(c, 92, g.H - 52, 124, 12, 6, '#0b2434'); rr(c, 92, g.H - 52, 124 * (1 - dirt), 12, 6, dirt > 0.7 ? '#e0653c' : '#7fe0a8');
        const wob = dirt > 0.7 ? Math.sin(g.t * 14) * 3 : 0;
        c.fillStyle = '#4c9fd6'; c.beginPath(); c.moveTo(bucket.x - 32 + wob, bucket.y - 26); c.lineTo(bucket.x + 32 + wob, bucket.y - 26); c.lineTo(bucket.x + 25, bucket.y + 28); c.lineTo(bucket.x - 25, bucket.y + 28); c.fill(); c.fillStyle = '#bfeefa'; c.beginPath(); c.ellipse(bucket.x + wob, bucket.y - 26, 32, 8, 0, 0, 7); c.fill(); txt(c, 'すすぐ', bucket.x, bucket.y + 8, { size: 14, base: 'middle' });
        if (sp) { const col = `rgb(${Math.round(255 - dirt * 150)},${Math.round(212 - dirt * 110)},${Math.round(79 - dirt * 20)})`; c.save(); c.translate(sp.x, sp.y); c.rotate(clamp(sp.vx * 0.02, -0.4, 0.4)); rr(c, -30, -21, 60, 42, 10, col); rr(c, -30, 9, 60, 12, 5, '#3f8f5a'); for (const [x, y] of [[-16, -8], [4, -2], [16, -11], [-4, -14]]) circ(c, x, y, 3.4, 'rgba(120,80,0,.25)'); c.restore(); }
        rr(c, 170, 14, 90, 28, 14, 'rgba(6,34,52,.62)'); txt(c, `${pane + 1}枚目 ${Math.round((1 - left / total) * 100)}%`, 215, 29, { size: 14, base: 'middle' });
        if (!g.touched) { txt(c, '指でこすってみがく', 195, g.H * 0.45, { size: 22, stroke: 'rgba(6,34,52,.85)', sw: 6 }); }
      },
      down(p) { sp = { x: p.x, y: p.y, vx: 0 }; this.move(p); },
      move(p) {
        if (!sp) return;
        const x0 = sp.x, y0 = sp.y; sp.vx = p.x - x0; sp.x = p.x; sp.y = p.y;
        if (p.y > yEnd - 6 && p.x > 270) { if (dirt > 0.05) { dirt = 0; g.sfx.play('splash'); g.fx.splash(bucket.x, bucket.y - 26, 0.8); } return; }
        if (p.y < yEnd + 20) wipe(x0, y0, p.x, p.y);
      },
      up() { sp = null; },
      ph: 0, bx: 20, dirY: 1, by: Y0 + 10,
      bot(skill, dt) {
        if (!g.ptr) { g.pointer('down', 30, Y0 + 20); this.bt = 0; }
        if (dirt > 0.75) { g.pointer('move', 338, g.H - 50); g.pointer('move', 195, yEnd - 60); return; }
        // 残っている所へ寄せながら左右にこする
        this.pick = (this.pick ?? 0) - dt;
        if (this.pick <= 0 || !this.goal || this.goal.done) { let m = null, bd = 1e9; for (let i = 0; i < cells.length; i += 1) if (!cells[i].done) { const x = (i % COLS) * CS, y = Math.floor(i / COLS) * CS + Y0, d = dist(x, y, g.ptr.x, g.ptr.y); if (d < bd) { bd = d; m = cells[i]; this.gx = x; this.gy = y; } } this.goal = m; this.pick = 0.25; }
        this.ph += dt * (9 + 8 * skill); const v = (350 + 950 * skill) * dt, tx = this.gx + Math.sin(this.ph) * 60, ty = this.gy + Math.cos(this.ph * 0.7) * 26, d = Math.max(1, dist(tx, ty, g.ptr.x, g.ptr.y)), k = Math.min(1, v / d);
        g.pointer('move', clamp(g.ptr.x + (tx - g.ptr.x) * k, 5, 385), clamp(g.ptr.y + (ty - g.ptr.y) * k, Y0, yEnd - 8));
      },
      note: () => `${streak}枚`,
    };
  },
};
