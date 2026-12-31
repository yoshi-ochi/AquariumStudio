import { sea, weed, rock, circ, txt, rr, clamp, dist, ease } from '../kit/draw.js';
import { nameOf } from '../data/species.js';

/** ひとりだけ違う：似た種の中に1匹だけ別の種。段が進むほど数が増え、似てくる */
const PAIRS = [ // 前ほど見分けやすい
  ['nanyouhagi', 'kiirohagi'], ['kakure', 'hamakumanomi'], ['maiwashi', 'kinmedai'], ['chinanago', 'nishikianago'], ['hatatate', 'tsunodashi'], ['aoumiushi', 'senhime'],
  ['kakure', 'kumanomi'], ['madai', 'kinmedai'], ['amago', 'iwana'], ['zuwai', 'taraba'], ['deba', 'rurisuzume'], ['emperorpenguin', 'adelie'], ['mizukurage', 'kitamizukurage'], ['hohojirozame', 'tsumaguro'],
  ['hatatate', 'murehatatate'], ['aoumigame', 'akaumigame'], ['yamame', 'amago'], ['kakure', 'perculaclown'], ['maaji', 'maiwashi'], ['bandou', 'hashinagairuka'], ['katsuo', 'kuromaguro'], ['chouhan', 'seguro'], ['kingpenguin', 'emperorpenguin'], ['masaba', 'maaji'],
];
export default {
  id: 'a04', name: 'ひとりだけ違う', time: 45, stars: [1200, 3000, 4800], bgm: 'puzzle',
  sprites: [...new Set(PAIRS.flat())],
  how: ['群れの中に<b>1匹だけ別の種</b>がまぎれている', '見つけて<b>タップ</b>。見つけるたびに時間が少し増える', '後半は<b>そっくりな種</b>や、<b>逆を向いた子</b>も'],
  create(g) {
    let lv = 0, list = [], q = null, wait = 0, combo = 0, hint = 0;
    const early = g.shuffle(PAIRS.slice(0, 6)), mid = g.shuffle(PAIRS.slice(6, 14)), late = g.shuffle(PAIRS.slice(14));
    const next = () => {
      lv++;
      const flipMode = lv > 4 && lv % 4 === 0;
      const [a, b] = (lv <= 4 ? early : lv <= 10 ? mid : late)[(lv - 1) % (lv <= 4 ? 6 : lv <= 10 ? 8 : 10)], sw = g.rnd() < 0.5;
      const base = sw ? b : a, odd = flipMode ? base : sw ? a : b;
      const cols = Math.min(6, 3 + Math.floor(lv / 3)), top = 78, h = g.H - top - 20, tall = g.ratio(base) > 1.2;
      const cw = (g.W - 16) / cols, ch = Math.max(cw * (tall ? 1.35 : 0.8), 44), rows = Math.min(Math.floor(h / ch), 3 + Math.floor(lv / 2)), oddAt = g.int(0, cols * rows - 1), y0 = top + (h - rows * ch) / 2;
      list = Array.from({ length: cols * rows }, (_, i) => ({ id: i === oddAt ? odd : base, odd: i === oddAt, x: 8 + (i % cols + 0.5) * cw + g.rand(-1, 1) * cw * 0.08, y: y0 + (Math.floor(i / cols) + 0.5) * ch + g.rand(-1, 1) * ch * 0.08, ph: g.rand(6), flip: flipMode && i === oddAt, w: tall ? Math.min(cw * 0.7, ch * 0.86 / g.ratio(base)) : Math.min(cw * 0.88, ch * 0.94 / g.ratio(base)), r: Math.min(cw, ch) * 0.5, ch, bad: 0 }));
      q = { t: 0, base, odd, flipMode, found: false }; hint = 0;
    };
    next();
    return {
      update(dt) { if (q.found) { wait -= dt; if (wait <= 0) next(); return; } q.t += dt; for (const f of list) f.bad = Math.max(0, f.bad - dt); if (q.t > 9) hint = Math.min(1, hint + dt * 0.4); },
      draw(c) {
        const hue = [['#69d0de', '#127099'], ['#5cc0e6', '#13558f'], ['#4aa7d8', '#143f7c'], ['#4a7fc4', '#1a2a66']][Math.min(3, Math.floor(lv / 5))];
        sea(c, g, { top: hue[0], bottom: hue[1], floorH: 34 }); weed(c, 20, g.H - 18, 80, g.t); rock(c, 352, g.H - 14, 90, 40, 6);
        const inT = clamp(q.t / 0.35, 0, 1);
        for (const f of list) {
          const dx = q.found && !f.odd ? (0.7 - wait) * 900 : 0, x = f.x - (1 - ease.out(inT)) * 420 + dx, y = f.y + Math.sin(g.t * 2.4 + f.ph) * 4;
          if (q.found && f.odd) { circ(c, x, y, f.r * 1.5, 'rgba(255,212,79,.35)', '#ffd44f', 4); g.spr(c, f.id, x, y, f.w * 1.35, { flip: f.flip }); } else g.spr(c, f.id, x + (f.bad > 0 ? Math.sin(f.bad * 60) * 5 : 0), y, f.w, { flip: f.flip, rot: Math.sin(g.t * 3 + f.ph) * 0.05 });
          if (f.odd && hint > 0 && !q.found) circ(c, x, y, f.r * (1.5 + Math.sin(g.t * 5) * 0.1), null, `rgba(255,226,122,${(hint * 0.6).toFixed(2)})`, 4);
        }
        rr(c, 170, 12, 90, 32, 16, 'rgba(6,34,52,.62)'); txt(c, `${lv}問目`, 215, 29, { size: 15, base: 'middle' });
        if (q.found) { rr(c, 50, g.H - 74, 290, 48, 16, 'rgba(6,34,52,.82)'); txt(c, q.flipMode ? '向きが逆！' : `${nameOf[q.odd]}`, 195, g.H - 49, { size: 19, color: '#ffe27a', base: 'middle', maxW: 270 }); }
      },
      down(p) {
        if (q.found || q.t < 0.2) return;
        const f = list.reduce((m, k) => (!m || dist(k.x, k.y, p.x, p.y) < dist(m.x, m.y, p.x, p.y) ? k : m), null);
        if (!f || dist(f.x, f.y, p.x, p.y) > f.r * 1.7 + 12) return;
        if (f.odd) { q.found = true; wait = 0.7; combo++; const n = Math.round((90 + 130 * clamp(1 - q.t / 6, 0, 1) + Math.min(combo, 10) * 12) / 10) * 10; g.add(n, f.x, f.y - 40, { color: '#ffe27a', size: 28 }); g.bonusTime(1.5); g.sfx.play('great', { pitch: Math.min(combo, 10) }); g.fx.burst(f.x, f.y, { n: 18, color: ['#ffd44f', '#fff'], speed: 200 }); } else { combo = 0; f.bad = 0.4; g.timeLeft = Math.max(0.1, g.timeLeft - 2); g.fx.pop('-2秒', p.x, p.y - 20, { color: '#ff8d7a' }); g.sfx.play('bad'); g.fx.shake(5); }
      },
      bot(skill) { if (q.found) return; const need = (0.6 + list.length * 0.05 + (lv > 10 ? 1.5 : 0)) * (2.4 - 1.7 * skill); if (q.t < need) return; if (g.rnd() < 0.02 + 0.2 * skill) { const f = list.find((k) => k.odd); g.tap(f.x, f.y); } else if (g.rnd() < 0.01) { const f = g.pick(list); g.tap(f.x, f.y); } },
      note: () => `${lv}問`,
    };
  },
};
