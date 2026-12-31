import { grad, circ, txt, rr, clamp, coral, weed, ease } from '../kit/draw.js';

/** チンアナゴ点呼：お題の子だけをタップ。ウミヘビはさわらない */
const CALL = [
  { text: 'チンアナゴ', ok: ['chinanago'], color: '#fff6da' }, { text: 'ニシキアナゴ', ok: ['nishikianago'], color: '#ffc27a' }, { text: 'みんな', ok: ['chinanago', 'nishikianago'], color: '#bff0c8' },
];
export default {
  id: 'a05', name: 'チンアナゴ点呼', time: 45, stars: [1200, 3600, 7000], bgm: 'happy',
  sprites: ['chinanago', 'nishikianago', 'seguroumihebi', 'krill'],
  how: ['上に出る<b>お題の子</b>だけをタップして点呼', 'お題は<b>とちゅうで変わる</b>ので注意', '黒と黄色の<b>ウミヘビ</b>にさわると減点'],
  create(g) {
    const holes = [], y0 = 250, gap = (g.H - y0 - 40) / 3;
    for (let r = 0; r < 4; r++) for (let i = 0; i < (r % 2 ? 3 : 4); i++) holes.push({ x: (r % 2 ? 97 : 48) + i * 98, y: y0 + r * gap, up: 0, who: null, t: 0, hit: 0 });
    let call = 0, callT = 9, next = 0.3, combo = 0, flash = 1, ok = 0, miss = 0;
    const isOk = (w) => CALL[call].ok.includes(w);
    return {
      update(dt) {
        const lv = clamp(g.t / 40, 0, 1);
        callT -= dt; flash = Math.max(0, flash - dt * 1.5);
        if (callT <= 0) { call = (call + g.int(1, 2)) % 3; callT = 9 - 3.5 * lv; flash = 1; g.sfx.play('up'); g.fx.banner(`つぎは ${CALL[call].text}`, { color: CALL[call].color, life: 0.9 }); }
        next -= dt;
        if (next <= 0) {
          const free = holes.filter((h) => !h.who);
          for (let k = g.rnd() < 0.3 + lv * 0.5 ? 2 : 1; k > 0 && free.length; k--) { const h = free.splice(g.int(0, free.length - 1), 1)[0], r = g.rnd(); h.who = r < 0.13 + lv * 0.09 ? 'seguroumihebi' : r < 0.57 ? 'chinanago' : 'nishikianago'; h.t = 0; h.stay = g.rand(1.5, 2.1) - lv * 0.75; h.hit = 0; }
          next = g.rand(0.45, 0.75) - lv * 0.24;
        }
        for (const h of holes) if (h.who) {
          h.t += dt;
          if (h.hit) h.hit += dt;
          const goal = h.hit > 0.32 || h.t > h.stay ? 0 : 1; h.up += (goal - h.up) * Math.min(1, dt * (goal ? 13 : 11));
          if (!goal && h.up < 0.04) { if (!h.hit && isOk(h.who)) { miss++; if (combo > 2) g.fx.pop('のがした', h.x, h.y - 40, { size: 16, color: '#cfe0ea' }); combo = 0; } h.who = null; h.up = 0; }
        }
      },
      draw(c) {
        c.fillStyle = grad(c, 0, g.H, ['#63cfe2', '#2590bf', '#1b78a8']); c.fillRect(-20, -20, g.W + 40, g.H + 40);
        for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(255,255,255,${(0.1 + 0.05 * Math.sin(g.t + i)).toFixed(3)})`; c.beginPath(); c.moveTo(i * 90, 0); c.lineTo(i * 90 + 34, 0); c.lineTo(i * 90 - 60, 330); c.lineTo(i * 90 - 120, 330); c.fill(); }
        coral(c, 36, 202, 76, '#ef7f97', 4); weed(c, 350, 204, 90, g.t); 
        c.fillStyle = grad(c, 180, g.H, ['#f3e6bf', '#dcc58c']); c.beginPath(); c.moveTo(-20, 200); for (let x = -20; x <= 410; x += 20) c.lineTo(x, 194 + Math.sin(x / 50) * 6); c.lineTo(410, g.H + 20); c.lineTo(-20, g.H + 20); c.fill();
        for (const h of holes) {
          c.fillStyle = '#c9ae70'; c.beginPath(); c.ellipse(h.x, h.y + 3, 33, 12, 0, 0, 7); c.fill(); c.fillStyle = '#7a6233'; c.beginPath(); c.ellipse(h.x, h.y + 1, 25, 8, 0, 0, 7); c.fill();
          if (h.who) {
            const eel = h.who !== 'seguroumihebi', H = eel ? 128 : 118;
            c.save(); c.beginPath(); c.rect(h.x - 60, h.y - 170, 120, 171); c.ellipse(h.x, h.y + 1, 25, 8, 0, 0, Math.PI); c.clip();
            const sway = Math.sin(g.t * 3 + h.x) * 0.06;
            if (eel) g.spr(c, h.who, h.x + 6, h.y - H * 0.42 * h.up + (1 - h.up) * H * 0.6, 0, { h: H, rot: sway, flip: h.x > 200 }); else g.spr(c, h.who, h.x, h.y - H * 0.36 * h.up + (1 - h.up) * H * 0.7, H * 1.1, { rot: -1.25 + sway });
            c.restore();
            if (h.hit && h.hit < 0.5 && h.good) { txt(c, 'はーい', h.x, h.y - 112 - h.hit * 30, { size: 17, stroke: 'rgba(6,34,52,.8)', color: '#fff' }); }
          }
          c.fillStyle = '#d8c085'; c.beginPath(); c.ellipse(h.x, h.y + 9, 30, 6, 0, 0, 7); c.fill();
        }
        const k = 1 + flash * 0.12; c.save(); c.translate(195, 96); c.scale(k, k); rr(c, -150, -32, 300, 64, 20, '#0d3a52', CALL[call].color, 4); txt(c, '点呼するのは', -134, -13, { size: 13, align: 'left', base: 'middle', color: '#cfeaf3' }); txt(c, CALL[call].text, -10, 12, { size: 25, base: 'middle', color: CALL[call].color, weight: 800 });
        if (call !== 1) g.spr(c, 'chinanago', 112, 0, 0, { h: 48 }); if (call !== 0) g.spr(c, 'nishikianago', call === 2 ? 132 : 118, 0, 0, { h: 48 }); c.restore();
        if (combo > 2) txt(c, `${combo}連続`, 214, 34, { size: 17, color: '#ffe27a', weight: 800 });
      },
      down(p) {
        const h = holes.filter((q) => q.who && q.up > 0.3 && !q.hit && Math.abs(q.x - p.x) < 46 && p.y > q.y - 128 && p.y < q.y + 26).sort((a, b) => Math.abs(a.x - p.x) + Math.abs(a.y - 45 - p.y) - Math.abs(b.x - p.x) - Math.abs(b.y - 45 - p.y))[0];
        if (!h) { g.fx.burst(p.x, p.y, { n: 5, color: '#f3e6bf', speed: 60, size: 4 }); return; }
        h.hit = 0.001; h.good = isOk(h.who);
        if (h.good) { ok++; combo++; const n = 40 + Math.min(combo, 15) * 4 + (h.t < 0.6 ? 25 : 0); g.add(n, h.x, h.y - 96, { color: h.t < 0.6 ? '#ffe27a' : '#fff' }); g.sfx.play('pop', { pitch: Math.min(12, combo) }); g.fx.burst(h.x, h.y - 60, { n: 8, color: ['#fff', '#ffd44f'], speed: 120 }); } else { combo = 0; const n = h.who === 'seguroumihebi' ? -120 : -50; g.add(n, h.x, h.y - 90); g.sfx.play('bad'); g.fx.shake(n < -100 ? 11 : 5); if (n < -100) g.fx.flash('#e0503c', 0.25, 0.4); }
      },
      cool: 0,
      bot(skill, dt) { this.cool -= dt; if (this.cool > 0) return; const l = holes.filter((h) => h.who && h.up > 0.6 && !h.hit && h.t > 0.75 - 0.5 * skill && (isOk(h.who) || g.rnd() < 0.05 * (1 - skill))); if (l.length) { const h = g.pick(l); g.tap(h.x, h.y - 40); this.cool = 0.75 - 0.5 * skill; } },
      note: () => `点呼${ok} 逃${miss}`,
    };
  },
};
