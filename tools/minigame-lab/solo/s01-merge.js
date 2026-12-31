import { sea, circ, txt, rr, clamp, line } from '../kit/draw.js';
import { Balls } from '../kit/balls.js';
import { veil, saver, fitW, bar } from '../kit/ui.js';
import { nameOf } from '../data/species.js';

/** まるうお：同じ魚をくっつけて大きくする。いちばん大きいジンベエザメ2匹で海へ帰る */
const LV = [['clione', 14, '#ffd9e2'], ['hotaruika', 20, '#c9d8ff'], ['kakure', 27, '#ffe0b8'], ['nanyouhagi', 34, '#fff3a6'], ['harisenbon', 42, '#e4d6b4'], ['mendako', 51, '#ffc2b0'], ['gomafuazarashi', 61, '#d5e6ee'], ['aoumigame', 73, '#c4e8bd'], ['mola', 86, '#b9d9ef'], ['manta', 101, '#a9b9e6'], ['jinbei', 117, '#8fc6ee']];
const SHORT = { clione: 'クリオネ', manta: 'マンタ' };
export default {
  id: 's01', name: 'まるうお', stars: [8000, 18000, 30000], bgm: 'happy', simLimit: 400,
  sprites: LV.map((l) => l[0]),
  how: ['指でねらって離すと、魚が落ちる', '<b>同じ魚どうし</b>がふれると合体して大きくなる', '赤い線をこえて積もると終わり。困ったら<b>ゆらす・逃がす</b>'],
  create(g) {
    const save = saver(g, 's01', { made: {}, best: {}, plays: 0 }), k = Math.min(1, (g.H - 226) / 534), top = 172, floor = g.H - 62, L = 20, R = 370, rad = (n) => LV[n][1] * k;
    const w = new Balls({ L, R, floor, g: 1500 }); let mode = null, cur = 0, nxt = 1, x = 195, wait = 0, combo = 0, comboT = 0, shake = 1, free = 1, aim = null, danger = 0, best = 0, merges = [], drops = 0, pageT = 0;
    const roll = () => { const r = g.rnd(); return r < 0.3 ? 0 : r < 0.56 ? 1 : r < 0.78 ? 2 : r < 0.93 ? 3 : 4; };
    const begin = (m) => { mode = m; save.d.plays++; save(); g.timeLeft = m === 'time' ? 120 : Infinity; g.timeMax = 120; cur = roll(); nxt = roll(); g.touched = false; };
    w.hit = (a, b) => { if (a.lv === b.lv && !a.gone && !b.gone && a.t > 0.06 && b.t > 0.06) { a.gone = b.gone = true; merges.push([a, b]); } };
    const drop = () => { if (wait > 0 || !mode) return; const r = rad(cur); w.add({ lv: cur, r, x: clamp(x, L + r + 1, R - r - 1), y: top - 34 }); g.sfx.play('bubble', { pitch: 10 - cur * 2 }); cur = nxt; nxt = roll(); wait = 0.52; drops++; };
    const merge = (a, b) => {
      w.remove(a); w.remove(b); const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, n = a.lv + 1; combo++; comboT = 1; const p = (n * (n + 1)) / 2 * 4, bonus = combo > 1 ? Math.round(p * 0.3 * (combo - 1)) : 0;
      if (n >= LV.length) { g.add(1000, mx, my, { size: 44, color: '#ffe27a' }); g.fx.banner('2匹そろって大海原へ！', { color: '#ffe27a' }); g.fx.splash(mx, my, 3); g.sfx.play('up'); return; }
      w.add({ lv: n, r: rad(n), x: mx, y: my, vy: (a.vy + b.vy) / 4, a: a.a, grow: true }); g.add(p + bonus, mx, my, { size: 18 + n * 2, color: combo > 1 ? '#ffe27a' : '#fff' }); g.fx.burst(mx, my, { n: 8 + n * 2, color: [LV[n][2], '#fff'], speed: 120 + n * 22, size: 4 + n * 0.6 }); g.fx.ring(mx, my, { r: rad(n) * 1.5, color: LV[n][2] }); g.sfx.play(n > 6 ? 'great' : 'pop', { pitch: n + combo * 2 }); if (n > 6) g.fx.shake(n);
      if (combo === 3 || combo === 5 || combo === 8) g.fx.pop(`${combo}れんさ`, 195, top + 60, { size: 30, color: '#ffe27a' });
      const fresh = !save.d.made[n]; save.d.made[n] = (save.d.made[n] ?? 0) + 1; if (n > best) { best = n; if (n === 7) { shake++; free++; g.fx.pop('ゆらす・逃がす ＋1', 195, 130, { color: '#ffe27a', size: 20 }); } } if (fresh && n > 3) g.fx.banner(`${SHORT[LV[n][0]] ?? nameOf[LV[n][0]]} はじめて！`, { life: 1.1 }); save();
    };
    const end = () => { const m = mode, o = save.d.best[m] ?? 0; if (g.score > o) { save.d.best[m] = g.score; save(); } g.finish({ note: `いちばん大きい魚：${SHORT[LV[best][0]] ?? nameOf[LV[best][0]]}` }); };
    const ball = (c, b, r = b.r) => { const [id, , col] = LV[b.lv]; c.save(); c.translate(b.x, b.y); circ(c, 0, 0, r, col); circ(c, 0, 0, r - 1.2, null, 'rgba(20,70,110,.34)', Math.max(1.6, r * 0.05)); c.rotate(b.a ?? 0); g.spr(c, id, 0, 0, fitW(g, id, r * 1.78, r * 1.4)); c.restore(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = Math.max(1.5, r * 0.09); c.beginPath(); c.arc(b.x, b.y, r * 0.8, -2.5, -1.75); c.stroke(); };
    return {
      get mode() { return mode; },
      update(dt) {
        pageT += dt; if (!mode) return; wait -= dt; comboT -= dt; if (comboT <= 0) combo = 0; w.step(dt); const m = merges; merges = []; for (const [a, b] of m) merge(a, b);
        let bad = false; for (const b of w.list) if (b.t > 1 && b.y - b.r < top) { b.warn = (b.warn ?? 0) + dt; if (b.warn > 0.6) bad = true; } else b.warn = 0; danger = bad ? danger + dt : Math.max(0, danger - dt * 2);
        if (danger > 1.8) { g.fx.shake(14); end(); }
      },
      timeUp: () => end(),
      draw(c) {
        sea(c, g, { top: '#8fdced', mid: '#4bb3d6', bottom: '#1c6ea3', floorH: 44, bubbles: 10 });
        if (!mode) return menu(c);
        rr(c, L - 8, top - 6, R - L + 16, floor - top + 14, 18, 'rgba(240,252,255,.28)', 'rgba(255,255,255,.85)', 5); c.fillStyle = 'rgba(240,252,255,.0)';
        const hot = danger > 0 || w.list.some((b) => b.t > 1 && b.y - b.r < top + 50); line(c, [[L, top], [R, top]], hot ? `rgba(232,72,48,${0.6 + 0.4 * Math.sin(g.t * 9)})` : 'rgba(232,72,48,.35)', 3, { dash: [9, 8] });
        const r = rad(cur), px = clamp(x, L + r + 1, R - r - 1); if (!g.over) { if (aim) line(c, [[px, top - 30], [px, floor]], 'rgba(255,255,255,.4)', 2, { dash: [4, 8] }); c.globalAlpha = wait > 0.2 ? 0.45 : 1; ball(c, { lv: cur, x: px, y: top - 36 - Math.max(0, r - 34) * 0.3 }, r); c.globalAlpha = 1; }
        for (const b of w.list) ball(c, b);
        rr(c, 296, 54, 84, 60, 14, 'rgba(6,34,52,.55)'); txt(c, 'つぎ', 316, 76, { size: 12 }); ball(c, { lv: nxt, x: 346, y: 86 }, Math.min(22, rad(nxt)));
        g.btn(c, { x: 12, y: g.H - 52, w: 116, h: 42, id: 'shake', label: `ゆらす ×${shake}`, size: 15, color: '#ffd9a0', off: !shake }, () => { if (!shake) return; shake--; g.sfx.play('boom'); g.fx.shake(16); for (const b of w.list) { b.vx += g.rand(-420, 420); b.vy -= g.rand(260, 620); } });
        g.btn(c, { x: 136, y: g.H - 52, w: 128, h: 42, id: 'free', label: `小魚を逃がす ×${free}`, size: 13, color: '#bfe8f5', off: !free || !w.list.some((b) => b.lv < 3) }, () => { if (!free) return; free--; for (const b of w.list.filter((q) => q.lv < 3)) { g.fx.burst(b.x, b.y, { n: 6, color: '#fff', speed: 120 }); w.remove(b); } g.sfx.play('whoosh'); });
        g.btn(c, { x: 272, y: g.H - 52, w: 106, h: 42, id: 'quit', label: 'ここで終える', size: 13, color: '#d7e8f0', off: drops < 5 }, end);
        if (!g.touched) txt(c, 'ねらって、離すと落ちる', 195, top + 90, { size: 22, stroke: 'rgba(6,34,52,.8)', sw: 6 });
        if (danger > 0.4) txt(c, 'あふれる！', 195, top + 44, { size: 24, color: '#ff8d7a', stroke: '#5a1a10', sw: 6 });
      },
      down(p) { if (!mode) return; aim = p; x = p.x; }, move(p) { if (mode && aim) x = p.x; }, up(p) { if (!mode || !aim) return; aim = null; x = p.x; drop(); },
      bot(skill, dt) {
        if (!mode) { if (pageT > 0.4) g.press('m-free'); return; } this.c = (this.c ?? 0) - dt; if (this.c > 0 || wait > 0) return; this.c = 0.5 - 0.3 * skill; if (danger > 0.6 && g.rnd() < skill && (g.press('free') || g.press('shake'))) return;
        let bx = g.rand(40, 350); if (g.rnd() < 0.25 + 0.75 * skill) { const clear = (b) => w.list.every((q) => q === b || q.y > b.y || Math.abs(q.x - b.x) > q.r + rad(cur) * 0.6), same = w.list.filter((b) => b.lv === cur && clear(b)).sort((a, b) => a.y - b.y)[0]; if (same) bx = same.x; else { let bv = -1; for (let i = 0; i < 12; i++) { const q = 40 + i * 28, hgt = Math.min(floor, ...w.list.filter((b) => Math.abs(b.x - q) < b.r + rad(cur) * 0.7).map((b) => b.y - b.r)), near = w.list.some((b) => b.lv === cur + 1 && Math.abs(b.x - q) < b.r + 20) ? 60 : 0; if (hgt + near > bv) { bv = hgt + near; bx = q; } } } } g.tap(bx, 300);
      },
      note: () => `最大${LV[best][0]}`,
    };
    function menu(c) {
      veil(c, g, 0.12); txt(c, 'まるうお', 195, 124, { size: 52, weight: 800, stroke: '#14506f', sw: 10 }); for (const [n, a, b, r] of [[2, 62, 196, 27], [4, 124, 188, 38], [6, 208, 178, 52], [8, 318, 180, 62]]) ball(c, { lv: n, x: a, y: b + Math.sin(g.t * 2 + n) * 4, a: Math.sin(g.t + n) * 0.12 }, r);
      const y = 262; g.btn(c, { x: 40, y, w: 310, h: 66, id: 'm-free', label: 'じっくり', sub: `あふれるまで　最高 ${(save.d.best.free ?? 0).toLocaleString()}`, size: 21 }, () => begin('free')); g.btn(c, { x: 40, y: y + 80, w: 310, h: 62, id: 'm-time', label: '2分アタック', sub: `時間いっぱい　最高 ${(save.d.best.time ?? 0).toLocaleString()}`, size: 19, color: '#ffb29a' }, () => begin('time'));
      rr(c, 20, y + 160, 350, 188, 20, 'rgba(6,34,52,.62)'); const got = LV.filter((_, i) => i < 1 || save.d.made[i]).length; txt(c, `そだてた魚 ${got} / ${LV.length}`, 40, y + 188, { size: 15, align: 'left' }); bar(c, 220, y + 178, 130, 9, got / LV.length, '#7fe0f0'); LV.forEach((l, i) => { const px = 50 + (i % 6) * 58, py = y + 236 + Math.floor(i / 6) * 68, on = i < 1 || save.d.made[i]; circ(c, px, py, 25, on ? l[2] : 'rgba(255,255,255,.12)'); if (on) g.spr(c, l[0], px, py, fitW(g, l[0], 42, 34)); else txt(c, '?', px, py + 1, { size: 20, base: 'middle', color: 'rgba(255,255,255,.4)' }); if (save.d.made[i]) txt(c, save.d.made[i], px, py + 37, { size: 11, base: 'middle' }); });
    }
  },
};
