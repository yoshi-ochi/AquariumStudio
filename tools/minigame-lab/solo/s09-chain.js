import { sea, circ, txt, rr, clamp, line, dist } from '../kit/draw.js';
import { Balls } from '../kit/balls.js';
import { veil, saver, fitW, bar, coins } from '../kit/ui.js';

/** つなげて回遊：同じ魚を3匹以上なぞってつなぐ。相棒のわざと、大群タイムで伸ばす */
const PAL = {
  kakure: { name: 'カクレクマノミ', col: '#ffcf9e', cost: 0, skill: 'まん中の魚をまとめて送り出す', use: 11 }, nanyouhagi: { name: 'ナンヨウハギ', col: '#fff0a0', cost: 0, skill: '相棒の魚が8匹ふえる', use: 10 }, harisenbon: { name: 'ハリセンボン', col: '#e9dcb8', cost: 300, skill: 'はじけて3か所をまとめて消す', use: 13 }, aoumigame: { name: 'アオウミガメ', col: '#c4e8bd', cost: 600, skill: '時間が6秒のびる', use: 14 }, mizukurage: { name: 'ミズクラゲ', col: '#d9ccff', cost: 900, skill: '5秒のあいだ、違う魚もつながる', use: 15 }, bandou: { name: 'バンドウイルカ', col: '#b5d6f2', cost: 1500, skill: '横1列を泳ぎぬけて消す', use: 13 }, jinbei: { name: 'ジンベエザメ', col: '#8fc6ee', cost: 3000, skill: '下半分をひと飲みにする', use: 20 },
};
const KEYS = Object.keys(PAL);
export default {
  id: 's09', name: 'つなげて回遊', stars: [8000, 30000, 60000], bgm: 'rush', time: 60,
  sprites: [...KEYS, 'fuusen', 'tsunodashi'],
  how: ['同じ魚を<b>3匹以上なぞって</b>つなぐ', '長くつなぐほど高得点。<b>7匹で泡ばくだん</b>', '相棒の魚を消すと<b>わざ</b>がたまる。コインで相棒をふやす'],
  create(g) {
    const save = saver(g, 's09', { coin: 0, own: { kakure: 1, nanyouhagi: 1 }, pal: 'kakure', best: 0 }), L = 8, R = 382, top = 128, floor = g.H - 92, RD = 27, w = new Balls({ L, R, floor, g: 1300, it: 3 }); let on = false, kinds = [], chain = [], charge = 0, fever = 0, ft = 0, combo = 0, comboT = 0, wild = 0, ate = 0, maxC = 0, fxs = [], busy = 0, menuT = 0;
    const need = () => PAL[save.d.pal].use, goal = Math.min(48, Math.floor((floor - top) * (R - L) / 3300));
    const start = () => { on = true; g.timeLeft = 60; kinds = [save.d.pal, ...g.shuffle([...KEYS, 'fuusen', 'tsunodashi'].filter((k) => k !== save.d.pal)).slice(0, 4)]; for (let i = 0; i < goal; i++) drop(-i * 14); };
    const drop = (y = g.rand(-60, 0), k = g.pick(kinds)) => w.add({ k, r: RD, x: g.rand(L + 30, R - 30), y: top - 30 + y, a: 0 });
    const colOf = (k) => PAL[k]?.col ?? (k === 'fuusen' ? '#ffc4d3' : '#f1f1e4');
    const clear = (list, x, y, tag) => {
      const fish = list.filter((b) => b.k !== 'bomb'), n = fish.length; if (!list.length) return; for (const b of list) { w.remove(b); fxs.push({ k: b.k, x: b.x, y: b.y, t: 0, d: g.rnd() < 0.5 ? -1 : 1 }); g.fx.burst(b.x, b.y, { n: 4, color: '#fff', speed: 110 }); } ate += n; combo++; comboT = 2.6; maxC = Math.max(maxC, tag ? 0 : n);
      const p = Math.round((n * 6 + Math.max(0, n - 2) ** 2 * 6) * (1 + Math.min(combo - 1, 30) * 0.06) * (ft > 0 ? 3 : 1)); g.add(p, x, y - 20, { size: Math.min(46, 20 + n * 2.4), color: n >= 7 ? '#ffe27a' : '#fff' }); if (!tag) charge = Math.min(need(), charge + fish.filter((b) => b.k === save.d.pal).length); if (ft <= 0) { fever += n / 34; if (fever >= 1) { ft = 7; fever = 0; g.fx.banner('大群タイム！', { color: '#ffe27a', sub: '点が3倍' }); g.sfx.play('up'); g.timeLeft += 3; } }
      if (n >= 7) { g.fx.shake(6); if (!tag) w.add({ k: 'bomb', r: RD, x, y, a: 0, grow: true }); if (n >= 10) g.fx.pop(`${n}匹の大群！`, 195, top + 60, { size: 32, color: '#ffe27a' }); } g.sfx.play(n > 6 ? 'great' : 'good', { pitch: Math.min(14, combo) });
    };
    const boom = (b, r = 92) => { g.fx.ring(b.x, b.y, { r: r * 1.3 }); g.fx.shake(9); g.sfx.play('boom'); clear(w.list.filter((q) => q === b || dist(q.x, q.y, b.x, b.y) < r), b.x, b.y, 'bomb'); };
    const cast = () => {
      if (charge < need() || g.over) return; charge = 0; const p = save.d.pal, my = (top + floor) / 2; g.fx.flash('#fff', 0.3, 0.6); g.fx.banner(PAL[p].skill, { life: 1 }); g.sfx.play('up'); busy = 0.3;
      if (p === 'kakure') clear(w.list.filter((b) => dist(b.x, b.y, 195, my + 60) < 112), 195, my, 'skill'); else if (p === 'nanyouhagi') g.shuffle(w.list.filter((b) => b.k !== p && b.k !== 'bomb')).slice(0, 8).forEach((b) => { b.k = p; g.fx.ring(b.x, b.y, { r: 40 }); }); else if (p === 'harisenbon') [0, 0.18, 0.36].forEach((t) => g.after(t, () => { const b = g.pick(w.list); if (b) boom(b, 74); })); else if (p === 'aoumigame') { g.timeLeft += 6; g.fx.pop('+6秒', 324, 80, { color: '#ffe27a', size: 26 }); } else if (p === 'mizukurage') wild = 5; else if (p === 'bandou') { const y = floor - 130; fxs.push({ k: 'bandou', x: -90, y, t: 0, run: true }); clear(w.list.filter((b) => Math.abs(b.y - y) < 50), 195, y, 'skill'); } else { fxs.push({ k: 'jinbei', x: -160, y: floor - 90, t: 0, run: true, big: true }); clear(w.list.filter((b) => b.y > floor - (floor - top) * 0.42), 195, floor - 120, 'skill'); }
    };
    const can = (a, b) => (wild > 0 || a.k === b.k) && b.k !== 'bomb' && dist(a.x, a.y, b.x, b.y) < a.r + b.r + 30;
    const at = (x, y) => w.list.filter((b) => b.y > top - 20).map((b) => [b, dist(b.x, b.y, x, y)]).filter(([b, d]) => d < b.r + 5).sort((a, b) => a[1] - b[1])[0]?.[0];
    const over = () => { chain = []; const c = Math.floor(g.score / 60); save.d.coin += c; if (g.score > save.d.best) save.d.best = g.score; save(); g.finish({ note: `コイン +${c}（もっている ${save.d.coin}）　最長 ${maxC}匹` }); };
    const ball = (c, b, r = b.r) => { if (b.k === 'bomb') { circ(c, b.x, b.y, r, '#28506b', '#fff', 3); circ(c, b.x, b.y, r * 0.55, `hsl(${g.t * 200 % 360} 80% 70%)`); circ(c, b.x - r * 0.3, b.y - r * 0.35, r * 0.18, '#fff'); return; } circ(c, b.x, b.y, r, colOf(b.k), 'rgba(20,70,110,.3)', 2); g.spr(c, b.k, b.x, b.y, fitW(g, b.k, r * 1.85, r * 1.45), { rot: clamp(b.a ?? 0, -0.5, 0.5) }); };
    return {
      get pauseClock() { return !on; }, timeUp: () => over(),
      update(dt) {
        menuT += dt; for (const f of fxs) { f.t += dt; if (f.run) f.x += 900 * dt; else { f.x += f.d * (120 + 700 * f.t) * dt; f.y -= 160 * dt; } } fxs = fxs.filter((f) => f.t < (f.run ? 0.8 : 0.7)); if (!on) return;
        busy -= dt; comboT -= dt; wild = Math.max(0, wild - dt); if (comboT <= 0) combo = 0; if (ft > 0) ft -= dt; w.step(dt); if (w.list.length < goal && busy <= 0) { drop(); busy = 0.035; } for (const b of w.list) { b.a *= 0.97; if (b.t > 3 && b.y < top - 40) b.y = top; }
      },
      draw(c) {
        const f = ft > 0; sea(c, g, { top: f ? '#ffb56b' : '#64cbe2', mid: f ? '#e0648a' : '#2b94c2', bottom: f ? '#5b3b9a' : '#124c78', floorH: 0.1, rays: 0.16 });
        if (!on) return menu(c); rr(c, L - 4, top - 14, R - L + 8, floor - top + 18, 18, 'rgba(6,34,52,.28)');
        for (const b of w.list) if (b.y > top - 34) { const dim = chain.length && !chain.includes(b) && !can(chain[chain.length - 1], b); c.globalAlpha = dim ? 0.55 : 1; ball(c, b); } c.globalAlpha = 1;
        if (chain.length) { line(c, chain.map((b) => [b.x, b.y]), '#fff', 9); line(c, chain.map((b) => [b.x, b.y]), '#ffd44f', 5); for (const b of chain) circ(c, b.x, b.y, b.r + 3, null, '#fff', 4); const e = chain[chain.length - 1]; circ(c, e.x, e.y - 50, 23, chain.length > 6 ? '#ff7f5c' : '#0d3a52', '#fff', 3); txt(c, chain.length, e.x, e.y - 49, { size: 23, base: 'middle', weight: 800 }); }
        for (const q of fxs) { const big = q.run ? (q.big ? 270 : 170) : 0; c.globalAlpha = q.run ? 1 : 1 - q.t / 0.7; if (q.k !== 'bomb') g.spr(c, q.k, q.x, q.y, big || fitW(g, q.k, 46, 38), { flip: q.d < 0 }); c.globalAlpha = 1; }
        rr(c, 10, 56, 370, 50, 16, 'rgba(6,34,52,.55)'); txt(c, f ? `大群タイム ${ft.toFixed(1)}` : '大群ゲージ', 24, 76, { size: 13, align: 'left' }); bar(c, 24, 86, 232, 11, f ? ft / 7 : fever, f ? '#ffd44f' : '#7fe0f0'); if (combo > 1) { txt(c, `${combo}コンボ`, 318, 76, { size: 18, color: '#ffe27a' }); bar(c, 270, 88, 96, 7, comboT / 2.6, '#ffe27a'); }
        const full = charge >= need(), y = g.H - 80; g.btn(c, { x: 12, y, w: 366, h: 64, id: 'skill', label: full ? 'わざを使う' : `${PAL[save.d.pal].name} ${charge} / ${need()}`, sub: PAL[save.d.pal].skill, dx: 28, size: 17, color: full ? (Math.sin(g.t * 9) > 0 ? '#ffe27a' : '#ffc24f') : '#bcdcea' }, cast); circ(c, 48, y + 31, 26, colOf(save.d.pal)); g.spr(c, save.d.pal, 48, y + 31, fitW(g, save.d.pal, 46, 38)); c.strokeStyle = '#e8672e'; c.lineWidth = 5; c.beginPath(); c.arc(48, y + 31, 28, -1.57, -1.57 + 6.28 * charge / need()); c.stroke();
        if (wild > 0) txt(c, `ぜんぶつながる ${wild.toFixed(1)}`, 195, top + 30, { size: 22, color: '#fff', stroke: '#5a3a9a', sw: 6 }); if (!g.touched) txt(c, '同じ魚をなぞってつなぐ', 195, top + 70, { size: 23, stroke: 'rgba(6,34,52,.85)', sw: 6 });
      },
      down(p) { if (!on) return; const b = at(p.x, p.y); if (!b) return; if (b.k === 'bomb') return boom(b); chain = [b]; g.sfx.play('tap'); },
      move(p) { if (!chain.length) return; chain = chain.filter((b) => w.list.includes(b)); if (!chain.length) return; const b = at(p.x, p.y); if (!b) return; const n = chain.length; if (n > 1 && b === chain[n - 2]) { chain.pop(); return; } if (!chain.includes(b) && can(chain[n - 1], b)) { chain.push(b); g.sfx.play('pop', { pitch: Math.min(16, n * 1.5) }); } },
      up() { const l = chain.filter((b) => w.list.includes(b)); chain = []; if (l.length >= 3) clear(l, l[l.length - 1].x, l[l.length - 1].y); else if (l.length) g.sfx.play('no'); },
      cool: 0,
      bot(skill, dt) {
        if (!on) { if (menuT > 0.4) g.press('go'); return; } this.cool -= dt; if (this.cool > 0) return; this.cool = 1.7 - 1.15 * skill; if (charge >= need() && g.press('skill')) return; const bomb = w.list.find((b) => b.k === 'bomb'); if (bomb && g.rnd() < 0.4) return g.tap(bomb.x, bomb.y);
        let best = []; for (let i = 0; i < 4 + skill * 26; i++) { const b = g.pick(w.list); if (!b || b.k === 'bomb' || b.y < top) continue; const l = [b]; for (;;) { const e = l[l.length - 1], nx = w.list.filter((q) => !l.includes(q) && q.y > top && can(e, q)).sort((a, q) => dist(a.x, a.y, e.x, e.y) - dist(q.x, q.y, e.x, e.y))[0]; if (!nx || l.length > 4 + skill * 9) break; l.push(nx); } if (l.length > best.length) best = l; } if (best.length < 3) return; g.pointer('down', best[0].x, best[0].y); for (const b of best.slice(1)) g.pointer('move', b.x, b.y); const e = best[best.length - 1]; g.pointer('up', e.x, e.y);
      },
      note: () => `${ate}匹 最長${maxC}`,
    };
    function menu(c) {
      veil(c, g, 0.15); txt(c, 'つなげて回遊', 195, 112, { size: 38, weight: 800, stroke: '#14506f', sw: 9 }); coins(c, save.d.coin, 372, 142, { align: 'right' }); txt(c, `最高 ${save.d.best.toLocaleString()}点`, 20, 147, { size: 14, align: 'left' });
      const ch = Math.min(58, (g.H - 282) / 7); KEYS.forEach((k, i) => { const p = PAL[k], y = 164 + i * (ch + 4), own = save.d.own[k], sel = save.d.pal === k, ok = save.d.coin >= p.cost; g.btn(c, { x: 16, y, w: 358, h: ch - 4, id: `pal-${k}`, label: '', color: sel ? '#ffd44f' : own ? '#e6f4f8' : ok ? '#b9d9c4' : '#8fabb8', r: 12 }, () => { if (own) save.d.pal = k; else if (ok) { save.d.coin -= p.cost; save.d.own[k] = 1; save.d.pal = k; g.sfx.play('up'); g.fx.burst(195, y + 20, { n: 24, color: ['#ffe27a', '#fff'], speed: 260 }); } else g.sfx.play('no'); save(); }); circ(c, 50, y + ch / 2 - 2, ch * 0.4, p.col); g.spr(c, k, 50, y + ch / 2 - 2, fitW(g, k, ch * 0.74, ch * 0.6)); txt(c, p.name, 84, y + ch / 2 - 5, { size: 15, color: '#123246', align: 'left', weight: 800 }); txt(c, p.skill, 84, y + ch / 2 + 13, { size: 12, color: '#2c5468', align: 'left' }); if (sel) txt(c, '相棒', 350, y + ch / 2 - 2, { size: 14, color: '#8a4b00', base: 'middle' }); else if (!own) coins(c, p.cost, 366, y + ch / 2 - 2, { size: 14, align: 'right', color: '#123246' }); });
      g.btn(c, { x: 60, y: g.H - 76, w: 270, h: 58, id: 'go', label: '60秒スタート', size: 22, color: '#ff9a7a' }, start);
    }
  },
};
