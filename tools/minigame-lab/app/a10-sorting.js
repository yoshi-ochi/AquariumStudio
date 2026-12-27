import { grad, circ, txt, rr, clamp, line } from '../kit/draw.js';
import { nameOf } from '../data/species.js';

/** 淡水？海水？：左が川・湖、右が海。途中から混ざるゴミは上へはらう */
const FRESH = 'ayu amago yamame iwana oikawa kawamutsu miyakotanago kamuruchi biwakoonamazu arapaima arowana piranha redtail angelfish oscar bluegill largemouth snakehead megaloncatfish alligatorgar lakesturgeon oosanshouuo ishigame americazarigani amazondolphin blindcave tairikubaratanago polkadot'.split(' ');
const SEA = 'kakure nanyouhagi maiwashi katsuo madai jinbei hammer mola tatsu hirame kinmedai buri maaji ishidai torafugu madako iseebi zuwai utsubo aoumigame manta tsunodashi hanahige napoleon shiroiruka surume mizukurage tachiuo'.split(' ');
const TRASH = [['ペットボトル', (c) => { rr(c, -17, -34, 34, 74, 10, '#bfe6f2', '#6fa9bd', 3); rr(c, -8, -48, 16, 15, 4, '#3a7fc4'); rr(c, -17, -8, 34, 22, 0, '#e8574a'); }], ['空き缶', (c) => { rr(c, -22, -34, 44, 68, 7, '#d8483e', '#8f2a24', 3); rr(c, -22, -34, 44, 9, 4, '#dfe6ea'); rr(c, -22, 25, 44, 9, 4, '#dfe6ea'); }], ['ビニール袋', (c) => { rr(c, -30, -22, 60, 62, 14, 'rgba(255,255,255,.88)', '#b8c8d0', 3); line(c, [[-20, -20], [-22, -46], [-9, -46], [-7, -20]], '#d5e0e5', 7); line(c, [[20, -20], [22, -46], [9, -46], [7, -20]], '#d5e0e5', 7); }]];
export default {
  id: 'a10', name: '淡水？海水？', time: 45, stars: [1600, 6500, 18000], bgm: 'rush',
  sprites: [...FRESH, ...SEA],
  how: ['<b>左へはらう</b>＝川や湖の魚、<b>右へはらう</b>＝海の魚', '途中からまざる<b>ごみは上へ</b>はらう', '連続で当てるほど点が増える。まちがいは<b>2秒</b>へる'],
  create(g) {
    let q = null, combo = 0, done = 0, right = 0, fly = [], tip = null; const mid = g.H * 0.5, splash = [0, 0];
    const f = g.shuffle(FRESH), s = g.shuffle(SEA);
    const next = () => { const r = g.rnd(), trash = done > 7 && r < 0.2, kind = trash ? 2 : g.rnd() < 0.5 ? 0 : 1, id = trash ? g.int(0, 2) : (kind ? s : f)[Math.floor(done / 1.3) % (kind ? s : f).length]; q = { kind, id, x: 0, y: 0, t: 0 }; if (!trash) (kind ? s : f).push((kind ? s : f).splice(Math.floor(done / 1.3) % (kind ? s : f).length, 1)[0]); };
    next();
    const send = (dir) => { // 0 左 1 右 2 上
      if (!q) return; const ok = dir === q.kind; done++;
      fly.push({ ...q, dir, ok, ft: 0 });
      if (ok) { combo++; right++; const n = Math.round((60 + 40 * clamp(1 - q.t / 2.2, 0, 1)) * (1 + Math.min(combo - 1, 15) * 0.07) / 5) * 5; g.add(n, 195 + (dir === 0 ? -110 : dir === 1 ? 110 : 0), dir === 2 ? 150 : mid - 90, { color: '#ffe27a' }); g.sfx.play(dir === 2 ? 'whoosh' : 'splash'); g.sfx.play('tap', { pitch: Math.min(combo, 14) }); if (dir < 2) splash[dir] = 1; if (combo % 10 === 0) { g.bonusTime(4, 320, 80); g.fx.banner(`${combo}連続！`, { color: '#ffe27a', life: 0.7 }); g.sfx.play('up'); } } else { combo = 0; g.timeLeft = Math.max(0.1, g.timeLeft - 2); g.fx.pop('-2秒', 320, 80, { color: '#ff8d7a' }); g.sfx.play('bad'); g.fx.shake(7); tip = { t: 2, text: q.kind === 2 ? 'ごみは上へ！' : `${nameOf[q.id]}は${q.kind ? '海' : '川・湖'}の生き物` }; }
      next();
    };
    const item = (c, k, x, y, rot, s2 = 1) => { c.save(); c.translate(x, y); c.rotate(rot); c.scale(s2, s2); if (k.kind === 2) TRASH[k.id][1](c); else { const r = g.ratio(k.id); g.spr(c, k.id, 0, 0, Math.min(188, 150 / r)); } c.restore(); };
    return {
      update(dt) { q.t += dt; if (!g.ptr) { q.x *= 1 - Math.min(1, dt * 12); q.y *= 1 - Math.min(1, dt * 12); } for (const k of fly) k.ft += dt * 3.4; fly = fly.filter((k) => k.ft < 1); splash[0] = Math.max(0, splash[0] - dt * 3); splash[1] = Math.max(0, splash[1] - dt * 3); if (tip && (tip.t -= dt) <= 0) tip = null; },
      draw(c) {
        c.fillStyle = '#e9f0ea'; c.fillRect(-20, -20, g.W + 40, g.H + 40); c.fillStyle = '#d5e2dd'; for (let y = 60; y < g.H; y += 46) for (let x = (y / 46 % 2) * 46 - 40; x < g.W + 20; x += 92) c.fillRect(x, y, 46, 46);
        const ty = g.H * 0.68, tank = (x, w, a, b, name, k, on) => { const j = Math.sin(splash[k] * 20) * splash[k] * 5; rr(c, x, ty - 20 + j, w, g.H - ty + 60, 16, '#f4fbfd', '#2a5c78', 5); c.save(); c.beginPath(); c.rect(x + 5, ty, w - 10, g.H - ty + 40); c.clip(); c.fillStyle = grad(c, ty, g.H, [a, b]); c.fillRect(x, ty + 6, w, g.H); c.fillStyle = 'rgba(255,255,255,.5)'; for (let q2 = x; q2 < x + w; q2 += 20) { c.beginPath(); c.arc(q2 + 10, ty + 8 + Math.sin(g.t * 3 + q2) * (2 + splash[k] * 7), 11, Math.PI, 0); c.fill(); } c.restore(); if (on) rr(c, x, ty - 20, w, g.H - ty + 60, 16, 'rgba(255,212,79,.25)', '#ffd44f', 6); txt(c, name, x + w / 2, g.H - 62, { size: 26, weight: 800 }); };
        const L = q.x < -46, R = q.x > 46, U = q.y < -56 && Math.abs(q.x) < 60; tank(8, 180, '#8ccf9f', '#3b8a63', '川・湖', 0, L); tank(202, 180, '#4bb4e0', '#175a9c', '海', 1, R);
        txt(c, '左へ', 98, g.H - 32, { size: 15 }); txt(c, '右へ', 292, g.H - 32, { size: 15 });
        if (done > 6) { rr(c, 145, 62, 100, 58, 12, U ? '#ffd44f' : '#7a8b93'); txt(c, 'ごみ箱', 195, 84, { size: 16, base: 'middle', color: U ? '#3a2300' : '#fff' }); txt(c, '上へ', 195, 105, { size: 13, base: 'middle', color: U ? '#3a2300' : '#fff' }); }
        for (const k of fly) { const e = k.ft, x = k.dir === 0 ? -97 * e : k.dir === 1 ? 97 * e : 0, y = k.dir === 2 ? -(mid - 90) * e : -120 * Math.sin(e * Math.PI) * 0.7 + (ty + 50 - mid) * e * e; c.globalAlpha = 1 - e * e; item(c, k, 195 + k.x * (1 - e) + x, mid - 40 + y, (k.dir === 0 ? -1 : k.dir === 1 ? 1 : 0) * e * 1.2, 1 - 0.45 * e); c.globalAlpha = 1; }
        const pop = clamp(q.t / 0.16, 0, 1); circ(c, 195 + q.x, mid - 44 + q.y, 112 * pop, 'rgba(255,255,255,.75)', '#fff', 5); item(c, q, 195 + q.x, mid - 44 + q.y, q.x * 0.003, pop);
        if (q.kind < 2) { rr(c, 85, mid + 62, 220, 34, 12, 'rgba(6,34,52,.78)'); txt(c, nameOf[q.id], 195, mid + 80, { size: 17, base: 'middle', maxW: 205 }); }
        if (combo > 1) txt(c, `${combo}連続`, 214, 34, { size: 17, color: '#d2641e', weight: 800 });
        if (tip) { rr(c, 30, 134, 330, 40, 12, '#a8412f'); txt(c, tip.text, 195, 155, { size: 17, base: 'middle', maxW: 310 }); }
        if (!g.touched) { txt(c, '左右へはらう', 195, mid - 172, { size: 21, color: '#1c5b80', weight: 800 }); }
      },
      move(p) { q.x = p.x - p.sx; q.y = p.y - p.sy; },
      up(p) { const dx = p.x - p.sx, dy = p.y - p.sy; if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 0.8) send(dx < 0 ? 0 : 1); else if (dy < -50) send(2); },
      bot(skill) { if (q.t < 1.5 - 1.05 * skill) return; const d = g.rnd() < 0.66 + 0.33 * skill ? q.kind : g.int(0, 1); g.swipe(195, mid, 195 + [-110, 110, 0][d], mid + (d === 2 ? -140 : 0)); },
      note: () => `${right}/${done}`,
    };
  },
};
