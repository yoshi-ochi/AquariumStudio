import { sea, circ, txt, rr, clamp } from '../kit/draw.js';

/** 真珠さがし：数字は、まわり8マスにいるウニの数。ウニをよけて貝を全部あける */
const NUM = ['', '#2f86d6', '#2f9a5c', '#e0573c', '#7a4bd0', '#b23a2c', '#1f8f98', '#333', '#777'];
export default {
  id: 'a17', name: '真珠さがし', time: 100, stars: [1500, 4500, 8000], bgm: 'puzzle',
  sprites: ['magaki', 'gangaze', 'paipuuni', 'rakko'],
  how: ['貝をタップしてあける。<b>数字は、まわり8マスのウニの数</b>', 'ウニだと思う所は<b>長押し</b>（または旗ボタン）で印', '<b>ラッコの手助け</b>は1面に1回。ウニは3回で終わり'],
  create(g) {
    let lv = 0, W, H, cs, ox, oy, map, first, flagMode = false, lives = 3, clear = 0, help = 1, press = null, opened = 0, anim = [];
    const at = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? map[y * W + x] : null);
    const around = (q) => { const o = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i || j) { const k = at(q.x + i, q.y + j); if (k) o.push(k); } return o; };
    const setup = () => { lv++; W = Math.min(7, 5 + Math.floor(lv / 2)); H = Math.min(9, 5 + Math.floor(lv * 0.75)); cs = Math.min(64, (g.W - 20) / W, (g.H - 196) / H); ox = (g.W - W * cs) / 2; oy = 66 + (g.H - 196 - H * cs) / 2; map = Array.from({ length: W * H }, (_, i) => ({ x: i % W, y: Math.floor(i / W), uni: false, open: false, flag: false, pearl: false, t: 0 })); first = true; help = 1; clear = 0; };
    setup();
    const plant = (q) => { first = false; const safe = new Set([q, ...around(q)]), n = Math.round(W * H * Math.min(0.2, 0.12 + lv * 0.013)); g.shuffle(map.filter((k) => !safe.has(k))).slice(0, n).forEach((k) => { k.uni = true; }); map.forEach((k) => { k.n = around(k).filter((a) => a.uni).length; }); g.shuffle(map.filter((k) => !k.uni && k !== q)).slice(0, 2 + Math.floor(lv / 2)).forEach((k) => { k.pearl = true; }); };
    const open = (q0, auto) => {
      if (!q0 || q0.open || (q0.flag && !auto) || clear) return; if (first) plant(q0);
      if (q0.uni) { q0.open = true; q0.t = 0.001; lives--; g.fx.shake(10); g.fx.flash('#e0503c', 0.25, 0.4); g.sfx.play('hit'); g.fx.pop('いたっ！', cx(q0), cy(q0) - 20, { color: '#ff8d7a', size: 28 }); if (lives <= 0) { map.forEach((k) => { if (k.uni) { k.open = true; k.t = 0.001; } }); g.finish({ fail: true, head: 'ウニだらけ…' }); } return done(); }
      const q = [q0], seen = new Set(q); let k = 0; while (q.length) { const m = q.shift(); m.open = true; m.flag = false; m.t = -k++ * 0.022; opened++; let n = 6 + m.n * 3; if (m.pearl) { n += 80; anim.push({ x: cx(m), y: cy(m), t: m.t }); g.after(Math.max(0, -m.t), () => { g.sfx.play('coin'); g.fx.burst(cx(m), cy(m), { n: 10, color: ['#fff', '#ffe9f2'], speed: 130 }); }); } g.add(n); if (m.n === 0) for (const a of around(m)) if (!a.open && !a.uni && !seen.has(a)) { seen.add(a); q.push(a); } } g.sfx.play(k > 4 ? 'great' : 'pop', { pitch: q0.n * 2 }); done();
    };
    const done = () => { if (g.over || !map.every((k) => k.open || k.uni)) return; clear = 0.001; const n = 200 + lv * 80; g.add(n, 195, oy + H * cs / 2, { color: '#ffe27a', size: 36 }); g.bonusTime(16, 320, 80); g.fx.banner('ぜんぶあけた！', { color: '#ffe27a', life: 1.1 }); g.sfx.play('up'); };
    const flag = (q) => { if (!q || q.open) return; q.flag = !q.flag; g.sfx.play('wood', { pitch: q.flag ? 5 : 0 }); };
    const cx = (q) => ox + (q.x + 0.5) * cs, cy = (q) => oy + (q.y + 0.5) * cs, cell = (x, y) => at(Math.floor((x - ox) / cs), Math.floor((y - oy) / cs));
    const otter = () => { if (!help || first || clear) return; const q = g.shuffle(map.filter((k) => !k.uni && !k.open)).sort((a, b) => (around(b).some((k) => k.open) ? 1 : 0) - (around(a).some((k) => k.open) ? 1 : 0))[0]; if (!q) return; help = 0; g.fx.pop('ここは安全！', cx(q), cy(q) - 30, { color: '#ffe27a', size: 20 }); g.fx.ring(cx(q), cy(q), { r: 60, color: '#ffe27a' }); open(q, true); };
    return {
      update(dt) { for (const q of map) if (q.open) q.t += dt; for (const a of anim) a.t += dt; anim = anim.filter((a) => a.t < 0.8); if (clear && (clear += dt) > 1.3) setup(); if (press && !press.did && g.t - press.t > 0.36) { press.did = true; flag(press.q); g.fx.ring(cx(press.q), cy(press.q), { r: 40 }); } },
      after(dt) { for (const q of map) if (q.open) q.t += dt; },
      get pauseClock() { return clear > 0; },
      draw(c) {
        sea(c, g, { top: '#4fb4cc', bottom: '#0f4c70', floorH: 120, rays: 0.1 });
        rr(c, ox - 8, oy - 8, W * cs + 16, H * cs + 16, 16, 'rgba(236,217,166,.92)');
        for (const q of map) {
          const x = cx(q), y = cy(q), s = cs - 4, k = clamp(q.t / 0.16, 0, 1);
          if (q.open && q.t > 0) { rr(c, x - s / 2, y - s / 2, s, s, 9, q.uni ? '#f3b3a4' : '#d3bd84'); if (q.uni) g.spr(c, q.x % 2 ? 'gangaze' : 'paipuuni', x, y, s * 0.86 * k); else { if (q.pearl) { circ(c, x, y, s * 0.36, 'rgba(255,255,255,.4)'); circ(c, x - s * 0.02, y - s * 0.02, s * 0.29 * k, '#fff3f7', '#e8c8d6', 2); circ(c, x - s * 0.1, y - s * 0.1, s * 0.08 * k, '#fff'); } if (q.n) txt(c, q.n, x + (q.pearl ? s * 0.26 : 0), y + 2 + (q.pearl ? s * 0.24 : 0), { size: s * (q.pearl ? 0.42 : 0.56), color: NUM[q.n], base: 'middle', weight: 800, stroke: '#efe0b4', sw: 4 }); } } else { const pr = press?.q === q ? 3 : 0; rr(c, x - s / 2, y - s / 2 + 3, s, s - 1, 9, '#3a7d94'); rr(c, x - s / 2, y - s / 2 + pr, s, s - 3, 9, (q.x + q.y) % 2 ? '#8fd3e2' : '#a2deea'); g.spr(c, 'magaki', x, y + pr, s * 0.8); if (q.flag) { c.fillStyle = '#4a3420'; c.fillRect(x - 2, y - s * 0.36, 3.5, s * 0.68); c.fillStyle = '#e8452e'; c.beginPath(); c.moveTo(x + 1, y - s * 0.36); c.lineTo(x + s * 0.34, y - s * 0.2); c.lineTo(x + 1, y - s * 0.03); c.fill(); } }
        }
        for (const a of anim) if (a.t > 0) txt(c, '真珠 +80', a.x, a.y - 24 - a.t * 40, { size: 17, color: '#fff', stroke: '#a3476b', sw: 5 });
        const y = g.H - 74, uni = first ? '？' : Math.max(0, map.filter((k) => k.uni).length - map.filter((k) => k.flag || (k.uni && k.open)).length);
        g.btn(c, { x: 12, y, w: 112, h: 56, id: 'flag', label: flagMode ? '旗を立てる' : 'あける', sub: 'きりかえ', color: flagMode ? '#ff9a86' : '#d7e8f0', size: 15 }, () => { flagMode = !flagMode; }); g.btn(c, { x: 266, y, w: 112, h: 56, id: 'help', label: 'ラッコ', sub: help ? '安全な貝を1つ' : 'つかった', dx: 14, size: 15, off: !help || first, icon: (k, a, b, w, h) => g.spr(k, 'rakko', a + 22, b + h / 2, 38) }, otter);
        rr(c, 134, y, 122, 56, 14, 'rgba(6,34,52,.75)'); g.spr(c, 'gangaze', 158, y + 28, 34); txt(c, `のこり ${uni}`, 214, y + 19, { size: 14, base: 'middle' }); for (let i = 0; i < 3; i++) circ(c, 192 + i * 20, y + 40, 6.5, i < lives ? '#ff8fae' : 'rgba(255,255,255,.2)'); rr(c, 170, 12, 90, 32, 16, 'rgba(6,34,52,.62)'); txt(c, `${lv}面`, 215, 29, { size: 15, base: 'middle' });
        if (first && lv === 1) txt(c, 'まず1つタップ（最初は安全）', 195, oy - 22 > 60 ? oy - 22 : 70, { size: 18, stroke: 'rgba(6,34,52,.8)' });
      },
      down(p) { const q = cell(p.x, p.y); press = q && !q.open ? { q, t: g.t } : null; },
      up(p) { const k = press; press = null; if (!k || k.did || cell(p.x, p.y) !== k.q) return; if (flagMode && !first) flag(k.q); else open(k.q); },
      cool: 0,
      bot(skill, dt) {
        this.cool -= dt; if (this.cool > 0 || clear) return; this.cool = 1.5 - 1.05 * skill; const tap = (q) => g.tap(cx(q), cy(q)); if (first) return tap(map[Math.floor(map.length / 2)]);
        const mine = new Set(), safe = new Set(); for (let r = 0; r < 4; r++) for (const q of map) if (q.open && !q.uni) { const a = around(q).filter((k) => !k.open || k.uni), un = a.filter((k) => !mine.has(k) && !(k.uni && k.open)), left = q.n - (a.length - un.length); if (left === un.length) un.forEach((k) => mine.add(k)); else if (left === 0) un.forEach((k) => safe.add(k)); }
        const s = [...safe].filter((k) => !k.open && !mine.has(k)); if (s.length && g.rnd() < 0.6 + skill * 0.4) return tap(g.pick(s)); if (help && g.rnd() < skill) return g.press('help'); const r = map.filter((k) => !k.open && !mine.has(k)); if (r.length) tap(g.pick(r));
      },
      note: () => `${lv}面 残${lives}`,
    };
  },
};
