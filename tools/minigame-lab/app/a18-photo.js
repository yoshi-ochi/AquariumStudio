import { sea, circ, txt, rr, clamp, weed, rock, coral, ease } from '../kit/draw.js';
import { nameOf } from '../data/species.js';

/** 決定的シャッター：枠を動かし、指を離した瞬間に撮る。お題・大きさ・まん中・向きで採点 */
const CAST = [
  { id: 'kakure', w: 62, v: 52 }, { id: 'nanyouhagi', w: 68, v: 62 }, { id: 'aoumigame', w: 104, v: 38 }, { id: 'tsunodashi', w: 62, v: 48 }, { id: 'mola', w: 84, v: 26 }, { id: 'manta', w: 150, v: 66 }, { id: 'harisenbon', w: 70, v: 36 }, { id: 'kiirohagi', w: 60, v: 58 }, { id: 'jinbei', w: 210, v: 34 }, { id: 'napoleon', w: 104, v: 36 },
];
const FW = 214, FH = 164;
export default {
  id: 'a18', name: '決定的シャッター', stars: [500, 850, 1150], bgm: 'calm', simLimit: 200,
  sprites: CAST.map((c) => c.id),
  how: ['画面を押すと<b>カメラの枠</b>が出る。動かしてねらう', '<b>指を離した瞬間</b>にシャッター。フィルムは8枚', '<b>お題の生き物</b>をはみ出さず、まん中に入れると高得点'],
  create(g) {
    const top = 118, bot = g.H - 40, fish = []; let film = 8, goal = null, cam = null, shot = null, best = 0, album = [], goalT = 0;
    const add = (def, first) => { const d = g.rnd() < 0.5 ? 1 : -1; fish.push({ ...def, d, x: first ? g.rand(40, 350) : d > 0 ? -def.w : 390 + def.w, y: g.rand(top + 60, bot - 70), ph: g.rand(6), sp: g.rand(0.8, 1.25), turn: g.rand(3, 9) }); };
    const bag = () => g.pick(CAST.slice(0, 8 - film + 4 > 10 ? 10 : 12 - film));
    for (let i = 0; i < 9; i++) add(CAST[i % 6], true);
    const newGoal = () => { const n = 8 - film, ids = g.shuffle([...new Set(fish.map((f) => f.id))]), a = ids[0] ?? 'kakure'; const kind = n < 2 ? 0 : n < 5 ? g.int(0, 1) : g.int(1, 2); goal = kind === 0 ? { need: { [a]: 1 } } : kind === 1 ? { need: { [a]: 1, [ids[1] ?? 'nanyouhagi']: 1 } } : { need: { [g.pick(['kakure', 'nanyouhagi', 'kiirohagi'])]: 2 } }; for (const [id, k] of Object.entries(goal.need)) for (let i = fish.filter((f) => f.id === id).length; i < k + 1; i++) add(CAST.find((q) => q.id === id)); goalT = 0; };
    newGoal();
    const box = (f) => { const h = f.w * g.ratio(f.id); return [f.x - f.w / 2, f.y - h / 2, f.x + f.w / 2, f.y + h / 2]; };
    const judge = (x, y) => {
      const L = x - FW / 2, T = y - FH / 2, R = L + FW, B = T + FH, inn = [], cut = []; for (const f of fish) { const [a, b, c, d] = box(f), ix = Math.max(0, Math.min(R, c) - Math.max(L, a)), iy = Math.max(0, Math.min(B, d) - Math.max(T, b)), k = ix * iy / ((c - a) * (d - b)); const full = f.w > FW ? 0.55 : 0.86; if (k > full) inn.push(f); else if (k > 0.12) cut.push(f); }
      const got = {}, subj = []; for (const f of inn) { got[f.id] = (got[f.id] ?? 0) + 1; if (goal.need[f.id] && got[f.id] <= goal.need[f.id]) subj.push(f); } const want = Object.values(goal.need).reduce((a, b) => a + b, 0), hit = subj.length, rows = [];
      let p = Math.round(80 * hit / want); rows.push([`お題 ${hit}/${want}`, p]); if (hit === want) { const mx = subj.reduce((a, f) => a + f.x, 0) / hit, my = subj.reduce((a, f) => a + f.y, 0) / hit, off = Math.hypot((mx - x) / FW, (my - y) / FH), c = Math.round(50 * clamp(1 - off * 2.6, 0, 1)); rows.push(['まん中', c]); p += c; const face = hit < 2 ? 1 : subj.every((f) => f.d === subj[0].d) ? 1 : 0; if (hit >= 2 && face) { rows.push(['向きがそろった', 25]); p += 25; } const extra = Math.min(3, inn.length - hit); if (extra > 0) { rows.push([`にぎやか +${extra}匹`, extra * 10]); p += extra * 10; } if (!cut.length) { rows.push(['見切れなし', 20]); p += 20; } }
      return { p, rows, fish: [...inn, ...cut].map((f) => ({ ...f, x: f.x - x, y: f.y - y })), perfect: p >= 150 };
    };
    const picture = (c, s, x, y, w) => { const k = w / FW; c.save(); c.translate(x, y); c.scale(k, k); c.beginPath(); c.rect(-FW / 2, -FH / 2, FW, FH); c.clip(); c.fillStyle = '#3ca9cb'; c.fillRect(-FW / 2, -FH / 2, FW, FH); c.fillStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-80 + i * 80, -FH / 2); c.lineTo(-46 + i * 80, -FH / 2); c.lineTo(-100 + i * 80, FH / 2); c.lineTo(-140 + i * 80, FH / 2); c.fill(); } for (const f of s.fish) g.spr(c, f.id, f.x, f.y, f.w, { flip: f.d < 0 }); c.restore(); };
    return {
      update(dt) {
        goalT += dt; if (shot) { shot.t += dt; if (shot.t > 1.75) { shot = null; if (film <= 0) { g.finish({ note: `最高の1枚 ${best}点` }, 0.4); return; } newGoal(); } return; }
        for (const f of fish) { f.x += f.d * f.v * f.sp * dt; f.y += Math.sin(g.t * 0.9 + f.ph) * 16 * dt; f.turn -= dt; if (f.turn < 0 && f.x > 60 && f.x < 330) { f.turn = g.rand(4, 9); if (g.rnd() < 0.4) f.d *= -1; } if ((f.d > 0 && f.x > 400 + f.w) || (f.d < 0 && f.x < -10 - f.w)) f.gone = true; }
        for (let i = fish.length - 1; i >= 0; i--) if (fish[i].gone) fish.splice(i, 1); while (fish.length < 9) { const need = Object.keys(goal.need).find((id) => !fish.some((f) => f.id === id)); add(need ? CAST.find((q) => q.id === need) : bag()); }
        if (goalT > 14 && !cam) newGoal();
      },
      draw(c) {
        sea(c, g, { top: '#5cc6dc', bottom: '#11608f', floorH: 60 }); rock(c, 60, g.H - 40, 150, 90, 2); coral(c, 330, g.H - 44, 92, '#f08aa0', 6); coral(c, 280, g.H - 40, 54, '#ffb25e', 2); weed(c, 130, g.H - 40, 110, g.t); weed(c, 368, g.H - 36, 140, g.t, '#37a06a', 2);
        for (const f of [...fish].sort((a, b) => b.w - a.w)) g.spr(c, f.id, f.x, f.y, f.w, { flip: f.d < 0, rot: Math.sin(g.t * 2 + f.ph) * 0.04 });
        if (cam) { const L = cam.x - FW / 2, T = cam.y - FH / 2; c.fillStyle = 'rgba(4,24,38,.46)'; c.fillRect(-20, -20, g.W + 40, T + 20); c.fillRect(-20, T + FH, g.W + 40, g.H); c.fillRect(-20, T, L + 20, FH); c.fillRect(L + FW, T, g.W, FH); rr(c, L, T, FW, FH, 4, null, '#fff', 3); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; for (const k of [1, 2]) { c.beginPath(); c.moveTo(L + FW * k / 3, T); c.lineTo(L + FW * k / 3, T + FH); c.moveTo(L, T + FH * k / 3); c.lineTo(L + FW, T + FH * k / 3); c.stroke(); } const j = judge(cam.x, cam.y); for (const f of j.fish) if (goal.need[f.id]) { const h = f.w * g.ratio(f.id); rr(c, cam.x + f.x - f.w / 2 - 4, cam.y + f.y - h / 2 - 4, f.w + 8, h + 8, 6, null, '#ffe27a', 2.5); } circ(c, L + FW - 14, T + 14, 6, Math.sin(g.t * 8) > 0 ? '#ff5a46' : 'rgba(255,90,70,.3)'); }
        rr(c, 12, 56, 366, 54, 16, '#0d3a52'); txt(c, 'お題', 40, 84, { size: 15, base: 'middle', color: '#9fd8e8' }); const list = Object.entries(goal.need); list.forEach(([id, n], i) => { const x = list.length === 1 ? 210 : 144 + i * 152; g.spr(c, id, x - 48, 83, 0, { h: Math.min(40, 58 * g.ratio(id)) }); txt(c, `${nameOf[id].replace('オニイトマキエイ', 'マンタ')}${n > 1 ? ` ×${n}` : ''}`, x + 30, 84, { size: 14, base: 'middle', maxW: 88 }); });
        rr(c, 268, 9, 112, 38, 19, 'rgba(6,34,52,.62)'); txt(c, `あと ${film}枚`, 324, 29, { size: 17, base: 'middle' });
        if (shot) { const k = ease.back(clamp((shot.t - 0.12) / 0.3, 0, 1)); if (shot.t > 0.12) { c.fillStyle = 'rgba(4,24,38,.6)'; c.fillRect(-20, -20, g.W + 40, g.H + 40); c.save(); c.translate(195, g.H * 0.42); c.rotate(-0.04); c.scale(k, k); rr(c, -150, -140, 300, 320, 6, '#fff'); picture(c, shot, 0, -30, 276); shot.rows.forEach(([n, p], i) => { if (shot.t > 0.35 + i * 0.13) { txt(c, n, -128, 96 + i * 19, { size: 14, color: '#0d3a52', align: 'left', base: 'middle' }); txt(c, `+${p}`, 24, 96 + i * 19, { size: 14, color: '#0d3a52', align: 'right', base: 'middle' }); } }); if (shot.t > 0.8) { txt(c, `${shot.p}`, 92, 120, { size: 44, color: shot.perfect ? '#e0572c' : '#1c5b80', base: 'middle', weight: 800 }); if (shot.perfect) txt(c, '決定的！', 92, 154, { size: 16, color: '#e0572c', base: 'middle', weight: 800 }); } c.restore(); } }
        if (!g.touched) txt(c, '押さえて動かし、離して撮る', 195, g.H * 0.55, { size: 21, stroke: 'rgba(6,34,52,.85)', sw: 6 });
      },
      over(c) { album.sort((a, b) => b.p - a.p).slice(0, 3).forEach((s, i) => { if (!g.over) return; const x = 75 + i * 120; rr(c, x - 54, 130, 108, 96, 4, '#fff'); picture(c, s, x, 174, 98); }); },
      down(p) { if (!shot) cam = { x: p.x, y: p.y - 46 }; },
      move(p) { if (cam) { cam.x = clamp(p.x, FW / 2 - 40, 430 - FW / 2); cam.y = clamp(p.y - 46, top + 20, g.H - FH / 2 + 20); } },
      up() { if (!cam || shot) return; const r = judge(cam.x, cam.y); film--; shot = { ...r, t: 0 }; cam = null; best = Math.max(best, r.p); album.push(r); g.score += r.p; g.sfx.play('shutter'); g.fx.flash('#fff', 0.3, 0.95); g.after(0.8, () => g.sfx.play(r.perfect ? 'great' : r.p > 60 ? 'good' : 'no')); },
      wt: 0,
      bot(skill, dt) {
        if (shot) { this.wt = 0; return; } this.wt += dt; const ids = Object.keys(goal.need), sub = []; for (const id of ids) sub.push(...fish.filter((f) => f.id === id && f.x > 40 && f.x < 350).slice(0, goal.need[id])); if (!sub.length) return; const mx = sub.reduce((a, f) => a + f.x, 0) / sub.length, my = sub.reduce((a, f) => a + f.y, 0) / sub.length;
        if (!g.ptr) { if (this.wt < 0.8) return; g.pointer('down', 195, 420); } const e = (1 - skill) * 40; const k = Math.min(1, dt * (2 + 8 * skill)); g.pointer('move', g.ptr.x + (mx + Math.sin(g.t * 3) * e - g.ptr.x) * k, g.ptr.y + (my + 46 + Math.cos(g.t * 2) * e - g.ptr.y) * k); const j = judge(cam.x, cam.y); if (j.p > 60 + 90 * skill || this.wt > 3.5 + skill * 4) g.pointer('up', g.ptr.x, g.ptr.y);
      },
    };
  },
};
