import { sea, weed, rock, coral, circ, rr, txt, line, clamp, dist } from '../kit/draw.js';

/** 給餌タイム：欲しがっているエサを選び、その子の上に落とす */
const FOOD = [
  { key: 'krill', name: 'オキアミ', color: '#ff9d86' },
  { key: 'shell', name: 'アサリ', color: '#e8d3a4' },
  { key: 'weed', name: '海藻', color: '#7ed08a' },
];
const FISH = [ // 食性は実際の好みに合わせる
  { id: 'kakure', w: 72, food: 0 }, { id: 'nanyouhagi', w: 81, food: 2 }, { id: 'ishidai', w: 90, food: 1 }, { id: 'hatatate', w: 70, food: 0 },
  { id: 'aoumigame', w: 121, food: 2 }, { id: 'harisenbon', w: 93, food: 1 }, { id: 'kiirohagi', w: 72, food: 2 }, { id: 'madai', w: 102, food: 0 }, { id: 'nekozame', w: 121, food: 1 },
];
function foodIcon(g, c, k, x, y, s = 1) {
  if (k === 0) g.spr(c, 'krill', x, y, 50 * s);
  else if (k === 1) g.spr(c, 'asari', x, y, 36 * s);
  else { c.save(); c.translate(x, y); c.scale(s * 1.25, s * 1.25); for (const [a, h] of [[-0.5, 15], [0, 20], [0.5, 15]]) line(c, [[0, 9], [Math.sin(a) * h * 0.6, -h * 0.3], [Math.sin(a) * h, 9 - h]], '#3fa860', 5); c.restore(); }
}

export default {
  id: 'a01', name: '給餌タイム', time: 60, stars: [4000, 8000, 10500], bgm: 'happy',
  sprites: [...FISH.map((f) => f.id), 'krill', 'asari'],
  how: ['ふきだしの<b>食べたいエサ</b>を、下のボタンで選ぶ', 'その子の<b>真上あたりをタップ</b>してエサを落とす', '食べ残しが底にたまると<b>水がよごれて</b>得点が下がる'],
  create(g) {
    const top = 84, floor = g.H - 138;
    const fish = [], bits = [];
    let sel = 0, dirt = 0, combo = 0, calls = 0, nextCall = 0.8, served = 0;
    const order = g.shuffle(FISH);
    const addFish = () => { const f = order[fish.length]; if (f) fish.push({ ...f, x: g.rand(60, 330), y: g.rand(top + 60, floor - 70), tx: g.rand(60, 330), ty: g.rand(top + 60, floor - 60), dir: 1, want: 0, ask: null, happy: 0, sad: 0, ph: g.rand(6) }); };
    for (let i = 0; i < 4; i++) addFish();
    const level = () => g.t / 60;
    const drop = (x) => { if (bits.length > 14) return; bits.push({ x: clamp(x, 24, 366), y: top + 4, k: sel, vy: 70, ph: g.rand(6), rest: 0 }); g.sfx.play('bubble'); g.fx.burst(x, top, { n: 5, color: '#fff', speed: 60, up: 40, grav: 300, size: 3 }); };
    return {
      update(dt) {
        if (fish.length < 4 + Math.floor(g.t / 9)) addFish();
        nextCall -= dt;
        const idle = fish.filter((f) => f.ask === null && f.happy <= 0);
        if (nextCall <= 0 && idle.length) { const f = g.pick(idle); f.ask = f.food; f.max = f.want = 8.5 - 4.6 * level(); nextCall = g.rand(1.4, 2.1) - 1.25 * level(); calls++; g.sfx.play('tap'); }
        for (const f of fish) {
          f.happy -= dt; f.sad -= dt;
          let goal = null, best = 170;
          if (f.ask !== null) {
            f.want -= dt;
            for (const b of bits) if (b.k === f.ask) { const d = Math.abs(b.x - f.x) + Math.abs(b.y - f.y) * 0.5; if (d < best) { best = d; goal = b; } }
            if (f.want <= 0) { f.ask = null; f.sad = 1.6; combo = 0; g.fx.pop('しょんぼり', f.x, f.y - 30, { color: '#cfe0ea', size: 18 }); g.sfx.play('bad'); }
          }
          if (dist(f.x, f.y, f.tx, f.ty) < 18) { f.tx = g.rand(50, 340); f.ty = g.rand(top + 56, floor - 50); }
          const [tx, ty, v] = goal ? [goal.x, goal.y, 210] : [f.tx, f.ty, f.ask !== null ? 26 : 44];
          const d = Math.max(1, dist(f.x, f.y, tx, ty));
          f.x += (tx - f.x) / d * v * dt; f.y += (ty - f.y) / d * v * dt;
          for (const o of fish) if (o !== f) { const e = dist(f.x, f.y, o.x, o.y); if (e < 58 && e > 0.1) { f.x += (f.x - o.x) / e * 46 * dt; f.y += (f.y - o.y) / e * 46 * dt; } }
          if (Math.abs(tx - f.x) > 5) f.dir += ((tx > f.x ? 1 : -1) - f.dir) * Math.min(1, dt * 9);
          if (goal && dist(f.x, f.y, goal.x, goal.y) < 26) {
            bits.splice(bits.indexOf(goal), 1);
            const quick = f.want / f.max; combo++; served++;
            const n = Math.round((60 + 60 * quick + Math.min(combo, 12) * 8) * (1 - dirt * 0.6) / 5) * 5;
            f.ask = null; f.happy = 1.4; g.add(n, f.x, f.y - 34, { color: quick > 0.6 ? '#ffe27a' : '#fff' });
            if (combo % 5 === 0) g.fx.pop(`${combo}連続！`, f.x, f.y - 64, { color: '#ffe27a', size: 26 });
            g.sfx.play('eat', { pitch: Math.min(12, combo) }); g.fx.burst(f.x, f.y, { n: 8, color: ['#ffd44f', '#ff9db0'], speed: 90 });
          }
        }
        for (const b of bits) { if (b.y < floor) { b.y += b.vy * dt; b.x += Math.sin(g.t * 3 + b.ph) * 14 * dt; } else b.rest += dt; }
        for (const b of bits.filter((q) => q.rest > 1.2)) { bits.splice(bits.indexOf(b), 1); dirt = Math.min(1, dirt + 0.17); combo = 0; g.fx.pop('食べ残し', b.x, b.y - 10, { color: '#c9b56a', size: 17 }); g.sfx.play('no'); g.fx.burst(b.x, b.y, { n: 12, color: '#8d8a4a', speed: 50, life: 1.4, size: 9 }); }
        dirt = Math.max(0, dirt - dt * 0.018);
      },
      draw(c) {
        sea(c, g, { top: '#69d0de', bottom: '#127099', floorH: g.H - floor, floor: '#ead9ad' });
        rock(c, 58, floor + 14, 130, 74, 3); coral(c, 334, floor + 12, 84, '#f08aa0', 2); coral(c, 292, floor + 14, 54, '#ffb25e', 5); weed(c, 108, floor + 14, 92, g.t); weed(c, 366, floor + 16, 120, g.t, '#37a06a', 2);
        c.fillStyle = '#bfe9f2'; c.fillRect(-20, 0, g.W + 40, top); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(-20, top - 3, g.W + 40, 3);
        for (const f of fish) {
          const sc = Math.sign(f.dir) || 1, bob = Math.sin(g.t * 3 + f.ph) * 3, hop = f.happy > 0 ? Math.abs(Math.sin(f.happy * 9)) * 9 : 0;
          g.spr(c, f.id, f.x, f.y + bob - hop, f.w, { sx: Math.max(0.2, Math.abs(f.dir)), flip: sc < 0, rot: f.sad > 0 ? 0.3 : 0 });
        }
        for (const b of bits) { c.globalAlpha = 1 - b.rest * 0.6; foodIcon(g, c, b.k, b.x, b.y, 0.8); c.globalAlpha = 1; }
        for (const f of fish) if (f.ask !== null) {
          const y = Math.max(top + 24, f.y - 46), k = f.want / f.max, x = clamp(f.x + 26, 30, 360), hot = k < 0.3 && Math.sin(g.t * 16) > 0;
          circ(c, x, y, 27, hot ? '#ffd9d0' : '#fff'); circ(c, x - 19, y + 25, 5, '#fff');
          foodIcon(g, c, f.ask, x, y, 0.82);
          c.beginPath(); c.arc(x, y, 25, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(k, 0, 1)); c.strokeStyle = k > 0.5 ? '#3fb67a' : k > 0.28 ? '#f0a52a' : '#e0503c'; c.lineWidth = 4; c.stroke();
        }
        if (dirt > 0.02) { c.fillStyle = `rgba(112,108,40,${(dirt * 0.5).toFixed(3)})`; c.fillRect(-20, top, g.W + 40, g.H); }
        c.fillStyle = '#0d3a52'; c.fillRect(-20, g.H - 104, g.W + 40, 130);
        FOOD.forEach((f, i) => { const x = 12 + i * 124; g.btn(c, { x, y: g.H - 92 + (sel === i ? -6 : 0), w: 118, h: 70, id: `f${i}`, color: sel === i ? '#ffd44f' : '#d7e8f0', icon: () => foodIcon(g, c, i, x + 59, g.H - 68 + (sel === i ? -6 : 0), 1.05) }, () => { sel = i; }); txt(c, f.name, x + 59, g.H - 32 + (sel === i ? -6 : 0), { size: 14, color: '#123246' }); });
        rr(c, 172, 14, 84, 28, 14, 'rgba(6,34,52,.62)'); txt(c, '水のよごれ', 214, 24, { size: 13, base: 'middle' }); rr(c, 182, 31, 64, 6, 3, 'rgba(255,255,255,.25)'); if (dirt > 0.03) rr(c, 182, 31, 64 * dirt, 6, 3, '#d3b64a');
        if (!g.touched) { txt(c, 'ふきだしのエサを選んで、水面をタップ', 195, floor + 24, { size: 16, stroke: 'rgba(6,34,52,.8)' }); }
      },
      down(p) { if (p.y < g.H - 108) drop(p.x); },
      cool: 0,
      bot(skill, dt) {
        this.cool -= dt; if (this.cool > 0) return;
        this.cool = 1.25 - 0.85 * skill;
        const f = fish.filter((q) => q.ask !== null && !bits.some((b) => b.k === q.ask && Math.abs(b.x - q.x) < 90)).sort((a, b) => a.want - b.want)[0];
        if (!f) return;
        g.press(`f${g.rnd() < 0.72 + skill * 0.28 ? f.ask : g.int(0, 2)}`); g.tap(f.x + g.rand(-1, 1) * 120 * (1 - skill), top + 60);
      },
      note: () => `給餌${served}/${calls}`,
    };
  },
};
