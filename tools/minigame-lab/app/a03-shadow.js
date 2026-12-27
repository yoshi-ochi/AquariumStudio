import { sea, rr, txt, circ, ease, clamp } from '../kit/draw.js';
import { SPECIES, nameOf } from '../data/species.js';

/** かげ絵ずかん：影を見て名前を当てる。続けて当てるほど、まぎらわしい選択肢になる */
const EASY = 'kakure mola hammer aoumigame madako tatsu mizukurage manta emperorpenguin rakko shachi jinbei zuwai harisenbon chinanago hirame iseebi hotategai tsunodashi ryugu kabutogani angelfish shiomaneki utsubo gangaze bandou'.split(' ');
const HARD = 'chochin mendako seela demenigisu nokogiri leafysea weedysea napoleon hanahige monhanashako furisodeebi hanamino bashou daiou clione takaashi ogusoku fukurounagi mitsukurizame rabuka hakofugu kouika oumugai tobiuo tachiuo akaei madaraotobi hatatate herayagara aoigai mimiika honegai suijigai sazae okayadokari alligatorgar arapaima oosanshouuo pelican adelie gomafuazarashi jugon shiroiruka zatoukujira makkoukujira shironagasu osagame kamitsukigame tsubame ankou torafugu tamakai dangouo aohitode moulinrouge fuuraicho kanmuribudai katsuonoeboshi hanadensha murasakiumikocho konpeito aomino'.split(' ');
const by = Object.fromEntries(SPECIES.map((s) => [s.id, s]));
const lenText = (m) => (m >= 1 ? `全長 ${m}m` : m >= 0.01 ? `全長 ${Math.round(m * 1000) / 10}cm` : `全長 ${m * 1000}mm`);
export default {
  id: 'a03', name: 'かげ絵ずかん', time: 45, stars: [900, 2000, 3300], bgm: 'puzzle',
  sprites: [...EASY, ...HARD],
  how: ['<b>影の形</b>だけを見て、生き物の名前を選ぶ', '早く当てるほど高得点。<b>連続正解</b>で倍率アップ', 'まちがえると<b>3秒</b>へる'],
  create(g) {
    let deck = [...g.shuffle(EASY).slice(0, 9), ...g.shuffle(HARD)], q = null, combo = 0, right = 0, seen = 0;
    const next = () => {
      const id = deck.shift() ?? g.pick(HARD), s = by[id], n = seen++;
      const pool = [...EASY, ...HARD].filter((x) => x !== id && nameOf[x]);
      const near = pool.filter((x) => by[x].group.split('.')[0] === s.group.split('.')[0]);
      const wrong = [...g.shuffle(near).slice(0, n < 4 ? 1 : 3), ...g.shuffle(pool)].filter((x, i, a) => a.indexOf(x) === i).slice(0, 3);
      q = { id, s, opts: g.shuffle([id, ...wrong]), t: 0, ans: null, zoom: n > 5 && n % 3 === 0 };
    };
    next();
    const choose = (id) => {
      if (q.ans) return;
      q.ans = id; q.at = 0; const ok = id === q.id;
      if (ok) { combo++; right++; const n = Math.round((100 + 100 * clamp(1 - q.t / 5, 0, 1)) * (1 + Math.min(combo - 1, 8) * 0.12) / 10) * 10; g.add(n, 195, 150, { color: '#ffe27a', size: 30 }); g.sfx.play('good', { pitch: Math.min(combo, 10) }); g.fx.burst(195, 250, { n: 22, color: ['#ffd44f', '#fff', '#7fe0f0'], speed: 220 }); if (combo % 5 === 0) { g.bonusTime(4, 320, 80); g.sfx.play('up'); } } else { combo = 0; g.timeLeft = Math.max(0.1, g.timeLeft - 3); g.sfx.play('bad'); g.fx.shake(7); g.fx.pop('-3秒', 320, 80, { color: '#ff8d7a' }); }
      g.after(ok ? 0.75 : 1.25, next);
    };
    return {
      update(dt) { q.t += dt; if (q.ans) q.at += dt; },
      draw(c) {
        sea(c, g, { top: '#2b7fa8', bottom: '#0a2f55', floor: null, bubbles: 10 });
        const cy = 236, R = 148;
        circ(c, 195, cy, R + 8, '#0b3350'); circ(c, 195, cy, R, '#cfeef7');
        c.save(); c.beginPath(); c.arc(195, cy, R, 0, 7); c.clip();
        for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(60 + i * 62, 60); c.lineTo(90 + i * 62, 60); c.lineTo(30 + i * 62, 420); c.lineTo(-20 + i * 62, 420); c.fill(); }
        const r = g.ratio(q.id), w = Math.min(216, 200 / r), k = ease.back(clamp(q.t / 0.28, 0, 1)), z = q.zoom && !q.ans ? 1.8 : 1;
        const show = q.ans ? clamp(q.at / 0.18, 0, 1) : 0, y = cy + Math.sin(g.t * 2) * 5;
        if (show < 1) g.spr(c, q.id, 195 + (q.zoom && !q.ans ? Math.sin(g.t * 0.9) * 60 : 0), y, w * k * z, { sil: '#0b3a5c' });
        if (show > 0) g.spr(c, q.id, 195, y, w * (1 + 0.08 * Math.sin(Math.min(1, q.at * 4) * Math.PI)), { alpha: show });
        c.restore();
        if (q.ans) { const ok = q.ans === q.id; rr(c, 60, cy + R - 30, 270, 52, 16, ok ? '#1f8a5f' : '#a8412f'); txt(c, q.s.name, 195, cy + R - 11, { size: 19, base: 'middle', maxW: 250, weight: 800 }); txt(c, lenText(q.s.len), 195, cy + R + 10, { size: 13, base: 'middle' }); } else if (q.zoom) txt(c, '大きすぎて一部しか見えない！', 195, cy - R - 16, { size: 14, color: '#ffe27a' });
        if (combo > 1) txt(c, `${combo}連続 ×${(1 + Math.min(combo - 1, 8) * 0.12).toFixed(2)}`, 214, 34, { size: 15, color: '#ffe27a', weight: 800, maxW: 92 });
        const y0 = cy + R + 38, h = Math.min(70, (g.H - y0 - 16) / 4 - 9);
        q.opts.forEach((id, i) => { const y1 = y0 + i * (h + 9); const col = !q.ans ? '#f3fbfe' : id === q.id ? '#6fdc9c' : id === q.ans ? '#ff9a86' : '#9db7c4'; g.btn(c, { x: 22, y: y1, w: 346, h, id: `o${i}`, label: nameOf[id], color: col, size: 20 }, () => choose(id)); });
      },
      bot(skill) { if (q.ans || q.t < 2.7 - 1.7 * skill) return; const k = g.rnd() < 0.35 + 0.63 * skill ? q.opts.indexOf(q.id) : g.int(0, 3); g.press(`o${k}`); },
      note: () => `正解${right}/${seen}`,
    };
  },
};
