import { grad, circ, txt, rr, clamp } from '../kit/draw.js';

/** クジラのうた：鳴いた順をおぼえて返す。段が進むと5頭目・6頭目が加わる */
const WHALE = [
  { id: 'zatoukujira', name: 'ザトウ', n: 57, to: 64, col: '#66c7ff', w: 160 }, { id: 'shironagasu', name: 'シロナガス', n: 45, to: 43, col: '#8f9dff', w: 172 }, { id: 'shiroiruka', name: 'シロイルカ', n: 76, to: 81, col: '#ffffff', w: 130 },
  { id: 'makkoukujira', name: 'マッコウ', n: 52, to: 52, col: '#ffb27a', w: 160 }, { id: 'shachi', name: 'シャチ', n: 69, to: 74, col: '#ff8fae', w: 130 }, { id: 'bandou', name: 'バンドウイルカ', n: 84, to: 88, col: '#8ef0c0', w: 118 },
];
export default {
  id: 'a15', name: 'クジラのうた', stars: [400, 1100, 2200], bgm: null, simLimit: 300,
  sprites: WHALE.map((w) => w.id),
  how: ['クジラたちが<b>順番に歌う</b>のを聞く', '<b>同じ順番</b>にタップして歌を返す', '1曲ごとに1音のびる。<b>3回まちがえる</b>と終わり'],
  create(g) {
    let n = 4, song = [], phase = 'listen', idx = -1, tm = 0.9, lives = 3, round = 0, pos = [], glow = [], inT = 0, rev = false; const rip = [];
    const layout = () => { const cols = 2, rows = Math.ceil(n / 2), y0 = 208, h = (g.H - y0 - 60) / rows; pos = Array.from({ length: n }, (_, i) => ({ x: 104 + (i % cols) * 182, y: y0 + (Math.floor(i / cols) + 0.5) * h })); glow = Array(n).fill(0); };
    layout();
    const sing = (i, good = true) => { const w = WHALE[i]; g.sfx.note(w.n, 0.55, 'sine', 0.34, good ? w.to : w.n - 7); g.sfx.note(w.n + 12, 0.4, 'triangle', 0.07, w.to + 12); glow[i] = 1; for (let k = 0; k < 3; k++) rip.push({ ...pos[i], t: -k * 0.13, col: w.col }); };
    const next = (same) => { if (!same) { round++; if (round === 5 || round === 9) { n = Math.min(6, n + 1); layout(); g.fx.banner('仲間がふえた！', { life: 1 }); } const want = 2 + round; while (song.length < want) { const k = g.int(0, n - 1); if (song.length > 1 && song[song.length - 1] === k && song[song.length - 2] === k) continue; song.push(k); } rev = round > 5 && round % 3 === 0; if (round % 4 === 0) song = song.map(() => g.int(0, n - 1)); } phase = 'listen'; idx = -1; tm = 0.95; };
    next();
    const want = () => (rev ? song[song.length - 1 - idx] : song[idx]);
    return {
      update(dt) {
        for (let i = 0; i < n; i++) glow[i] = Math.max(0, glow[i] - dt * 2.1); for (const r of rip) r.t += dt; while (rip.length && rip[0].t > 1.2) rip.shift(); tm -= dt; inT += dt;
        if (phase === 'listen' && tm <= 0) { idx++; if (idx >= song.length) { phase = 'sing'; idx = 0; inT = 0; g.sfx.play('tick'); } else { sing(song[idx]); tm = Math.max(0.34, 0.64 - round * 0.025); } } else if (phase === 'wait' && tm <= 0) next(); else if (phase === 'retry' && tm <= 0) next(true); else if (phase === 'sing' && inT > 9) this.miss();
      },
      miss() { lives--; g.fx.shake(8); g.sfx.play('bad'); if (lives <= 0) { g.finish({ head: `${song.length}音の歌まで`, note: `${round - 1}曲をおぼえた` }); return; } g.fx.banner('もう一度きいて', { life: 0.9 }); phase = 'retry'; tm = 1; },
      draw(c) {
        c.fillStyle = grad(c, 0, g.H, ['#1c5a92', '#0c2c5c', '#071736']); c.fillRect(-20, -20, g.W + 40, g.H + 40);
        for (let i = 0; i < 46; i++) { const a = 0.15 + 0.3 * Math.abs(Math.sin(g.t * 0.7 + i)); circ(c, (i * 83 + Math.sin(g.t * 0.2 + i) * 14) % 400, (i * 127 + g.t * 5) % (g.H + 20), 1 + (i % 3) * 0.8, `rgba(190,230,255,${a.toFixed(2)})`); }
        c.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(40 + i * 100, 0); c.lineTo(80 + i * 100, 0); c.lineTo(i * 100 - 30, g.H); c.lineTo(i * 100 - 130, g.H); c.fill(); }
        for (const r of rip) if (r.t > 0) circ(c, r.x, r.y, 50 + r.t * 120, null, r.col + Math.round(clamp(1 - r.t / 1.1, 0, 1) * 150).toString(16).padStart(2, '0'), 4);
        for (let i = 0; i < n; i++) { const p = pos[i], w = WHALE[i], k = glow[i]; if (k > 0) circ(c, p.x, p.y, 82, w.col + Math.round(k * 90).toString(16).padStart(2, '0')); circ(c, p.x, p.y, 78, 'rgba(255,255,255,.05)', w.col + (phase === 'sing' ? 'cc' : '55'), 3); g.spr(c, w.id, p.x, p.y + Math.sin(g.t * 1.4 + i) * 4 - 4, w.w * (n > 4 ? 0.9 : 1) * (1 + k * 0.12), { rot: k * -0.12 }); txt(c, w.name, p.x, p.y + 58, { size: 14, color: w.col, base: 'middle' }); }
        const lis = phase !== 'sing'; rr(c, 36, 62, 318, 92, 20, lis ? 'rgba(12,40,80,.9)' : '#ffd44f'); txt(c, phase === 'wait' ? 'きれいな歌！' : lis ? 'きいて、おぼえて' : rev ? '逆の順番で返して！' : 'おなじ順番で返して', 195, 88, { size: 20, base: 'middle', color: lis ? '#fff' : '#3a2300', weight: 800 });
        const m = song.length, gap = Math.min(26, 280 / m); for (let i = 0; i < m; i++) { const on = phase === 'listen' ? i <= idx : phase === 'sing' ? i < idx : true; circ(c, 195 + (i - (m - 1) / 2) * gap, 126, Math.min(9, gap * 0.4), on ? (lis ? '#7fe0f0' : '#c2541e') : lis ? 'rgba(255,255,255,.2)' : 'rgba(90,50,0,.25)'); }
        if (phase === 'sing' && inT > 5) txt(c, `${Math.ceil(9 - inT)}`, 336, 88, { size: 20, base: 'middle', color: '#c2341e', weight: 800 });
        rr(c, 268, 9, 112, 38, 19, 'rgba(6,34,52,.62)'); for (let i = 0; i < 3; i++) circ(c, 296 + i * 28, 28, 8, i < lives ? '#ff8fae' : 'rgba(255,255,255,.2)');
      },
      down(p) {
        if (phase !== 'sing') return; const i = pos.findIndex((q) => Math.hypot(q.x - p.x, q.y - p.y) < 84); if (i < 0) return;
        if (i === want()) { sing(i); idx++; g.add(10 + round * 3, pos[i].x, pos[i].y - 70, { size: 20 }); inT = 0; if (idx >= song.length) { const b = 40 + round * 20 + (rev ? 60 : 0); g.add(b, 195, 190, { color: '#ffe27a', size: 30 }); phase = 'wait'; tm = 0.95; g.after(0.35, () => g.sfx.play('great')); g.fx.burst(195, 126, { n: 20, color: ['#ffd44f', '#7fe0f0', '#fff'], speed: 200 }); } } else { sing(i, false); this.miss(); }
      },
      cool: 0,
      bot(skill, dt) { this.cool -= dt; if (phase !== 'sing' || this.cool > 0) return; this.cool = 0.5 - 0.2 * skill; const err = Math.max(0, song.length - (3 + skill * 7)) * 0.05 + 0.02 * (1 - skill), k = g.rnd() < err ? g.int(0, n - 1) : want(); g.tap(pos[k].x, pos[k].y); },
      note: () => `${round}曲目`,
    };
  },
};
