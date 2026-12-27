import { sea, circ, txt, rr, clamp, rock, coral, line } from '../kit/draw.js';

/** クマノミの度胸だめし：押している間は外でエサを食べ、離すと隠れる。隠れて初めて点になる */
export default {
  id: 'a14', name: 'クマノミの度胸だめし', time: 60, stars: [2500, 6000, 11000], bgm: 'deep',
  sprites: ['kakure', 'dokuutsubo', 'aoumigame', 'isoginchakuebi', 'hanahige'],
  how: ['<b>押している間</b>、外に出てエサを食べる', '<b>離すとかくれて</b>、ためた点が自分のものになる', '長く出るほど倍率が上がる。<b>ほら穴の目が光ったら</b>すぐ離す'],
  create(g) {
    const hx = 96, hy = g.H * 0.64, cave = { x: 318, y: g.H * 0.46 }; let out = 0, bank = 0, mult = 1, lives = 3, food = [], state = 'calm', st = 0, plan = 2.4, kind = 'eel', stun = 0, eel = 0, eatN = 0, outT = 0, safe = 0, fake = 0, bub = 0;
    const isOut = () => out > 0.35;
    const hold = () => !!g.ptr && !stun;
    return {
      update(dt) {
        const lv = clamp(g.t / 55, 0, 1); stun = Math.max(0, stun - dt); safe = Math.max(0, safe - dt);
        const H = hold(); out += ((H ? 1 : 0) - out) * Math.min(1, dt * (H ? 7 : 13));
        if (isOut()) {
          outT += dt; mult = 1 + Math.min(8, Math.floor(outT / 0.8) * 0.8); bub -= dt;
          if (bub <= 0) { bub = 0.17; food.push({ x: 400, y: hy - 60 + g.rand(-70, 60), v: g.rand(190, 260) }); }
          for (const f of food) { const cx = hx + 90 * out, cy = hy - 52; if (!f.e && Math.abs(f.x - cx) < 40) { f.y += (cy - f.y) * Math.min(1, dt * 14); if (Math.abs(f.x - cx) < 18) { f.e = true; eatN++; bank += Math.round(10 * mult); g.sfx.play('eat', { pitch: Math.min(14, eatN % 24) }); g.fx.burst(cx + 16, cy, { n: 3, color: '#ffe27a', speed: 60, size: 3 }); } } }
        } else if (outT > 0 && !H) { if (bank > 0) { g.add(bank, hx + 40, hy - 90, { color: '#ffe27a', size: bank > 300 ? 36 : 27 }); g.sfx.play(bank > 300 ? 'up' : 'coin'); if (state === 'dash' || (state === 'warn' && kind === 'eel' && st > 0.25)) { const n = Math.round(bank * 0.5); g.add(n); g.fx.pop(`ギリギリ！ +${n}`, 195, hy - 150, { color: '#ff9a5a', size: 28 }); g.fx.shake(4); } } bank = 0; outT = 0; mult = 1; eatN = 0; }
        for (const f of food) f.x -= f.v * dt; food = food.filter((f) => !f.e && f.x > -20);
        st += dt;
        if (state === 'calm' && st > plan) { state = 'warn'; st = 0; const r = g.rnd(); kind = r < 0.22 + lv * 0.12 && g.t > 8 ? 'shrimp' : 'eel'; this.wt = (kind === 'eel' ? g.rand(0.44, 0.9) - lv * 0.2 : 0.9); g.sfx.play('no'); }
        else if (state === 'warn' && st > this.wt) { st = 0; if (kind === 'eel') { state = 'dash'; g.sfx.play('whoosh'); } else { state = 'fake'; g.sfx.play('bubble'); } }
        else if (state === 'dash') { eel = Math.min(1, eel + dt * 5.5); if (eel > 0.72 && isOut() && !stun) { stun = 1.5; lives--; g.fx.flash('#e0503c', 0.3, 0.5); g.fx.shake(14, 0.4); g.sfx.play('hit'); g.fx.pop(bank ? `-${bank}` : 'いたっ', hx + 60, hy - 100, { color: '#ff8d7a', size: 30 }); bank = 0; outT = 0; mult = 1; if (lives <= 0) { g.finish({ head: 'つかまった！', fail: true }); return; } } if (st > 0.75) { state = 'back'; st = 0; } } else if (state === 'back') { eel = Math.max(0, eel - dt * 1.7); if (eel <= 0) { state = 'calm'; st = 0; plan = g.rand(1.4, 6 - lv * 1.4); } } else if (state === 'fake') { fake = Math.min(1, fake + dt * 1.4); if (st > 1.4) { state = 'calm'; st = 0; fake = 0; plan = g.rand(1.4, 3.6); } }
      },
      timeUp() { if (bank) g.add(bank); g.finish(); },
      wt: 1,
      draw(c) {
        const tense = state === 'warn' || state === 'dash'; sea(c, g, { top: '#3f9fc4', mid: '#1d6d9c', bottom: '#0c3a5e', floorH: 86, floor: '#c9b98c' });
        rock(c, 372, g.H - 40, 330, g.H * 0.48, 11, [84, 92, 112]); rock(c, 250, g.H - 30, 130, 80, 4, [96, 104, 122]);
        c.fillStyle = '#121c2c'; c.beginPath(); c.ellipse(cave.x, cave.y, 54, 46, -0.1, 0, 7); c.fill(); c.strokeStyle = '#5a6478'; c.lineWidth = 6; c.stroke();
        if (tense || state === 'fake') { const b = state === 'warn' ? 0.6 + 0.4 * Math.sin(g.t * 30) : 1; for (const dx of [-15, 15]) { circ(c, cave.x + dx - 6, cave.y - 4, 10, `rgba(255,224,102,${(b * 0.35).toFixed(2)})`); circ(c, cave.x + dx - 6, cave.y - 4, 6, '#ffe066'); circ(c, cave.x + dx - 8, cave.y - 4, 2.6, '#301a00'); } }
        if (state === 'warn') txt(c, '!', cave.x + 2, cave.y - 58, { size: 52, color: '#ff6a4c', stroke: '#fff', sw: 7, base: 'middle', weight: 800 });
        if (state === 'fake') { g.spr(c, 'isoginchakuebi', cave.x - 60 * fake, cave.y + 40 * fake, 74, { flip: true }); if (fake > 0.5) txt(c, 'エビでした', cave.x - 40, cave.y - 62, { size: 18, stroke: 'rgba(6,34,52,.8)' }); }
        if (eel > 0) { const k = eel; c.save(); c.beginPath(); c.rect(-20, 0, cave.x + 30, g.H); c.clip(); g.spr(c, 'dokuutsubo', cave.x + 130 - 236 * k, cave.y + (hy - 60 - cave.y) * k * 0.8, 300, { flip: true, rot: -0.28 * k, tilt: -0.2 }); c.restore(); }
        for (const f of food) { circ(c, f.x, f.y, 9, 'rgba(255,240,160,.25)'); circ(c, f.x, f.y, 4.5, '#ffeea0'); }
        const sway = (i) => Math.sin(g.t * 1.6 + i * 0.7) * 7, base = hy + 58;
        for (let i = 0; i < 13; i++) { const x = hx - 78 + i * 13; line(c, [[hx + (i - 6) * 7, base], [x + sway(i) * 0.4, hy + 4], [x + sway(i), hy - 38 - (i % 3) * 7]], '#a35ec0', 12); }
        const bob = Math.sin(g.t * 6) * 3, fx = hx + 90 * out - (stun ? 30 : 0), fy = hy - 14 - 38 * out + bob; g.spr(c, 'kakure', fx, fy, 78, { rot: stun ? g.t * 9 : -0.05, sx: 1 });
        for (let i = 0; i < 12; i++) { const x = hx - 72 + i * 13; line(c, [[hx + (i - 5.5) * 7, base + 4], [x + sway(i + 4) * 0.4, hy + 18], [x + sway(i + 4), hy - 12 - (i % 3) * 8]], i % 2 ? '#c987e0' : '#b873d4', 13); circ(c, x + sway(i + 4), hy - 14 - (i % 3) * 8, 8, '#f0c8ff'); }
        rock(c, hx, base + 44, 190, 54, 9, [120, 104, 96]); coral(c, 210, g.H - 50, 56, '#ffb25e', 3);
        if (bank > 0) { rr(c, fx - 52, fy - 88, 104, 44, 14, 'rgba(6,34,52,.78)'); txt(c, `${bank}`, fx, fy - 71, { size: 23, base: 'middle', color: '#ffe27a', weight: 800 }); txt(c, `×${mult.toFixed(1)}`, fx, fy - 52, { size: 13, base: 'middle' }); }
        rr(c, 172, 9, 84, 38, 19, 'rgba(6,34,52,.62)'); for (let i = 0; i < 3; i++) { c.globalAlpha = i < lives ? 1 : 0.25; g.spr(c, 'kakure', 192 + i * 22, 28, 20); } c.globalAlpha = 1;
        const hot = hold(); rr(c, 60, g.H - 66, 270, 48, 18, hot ? '#ffd44f' : 'rgba(6,34,52,.7)'); txt(c, hot ? '食べてる…離すとかくれる' : '押して外に出る', 195, g.H - 41, { size: 18, base: 'middle', color: hot ? '#3a2300' : '#fff', weight: 800 });
      },
      bot(skill) { const react = 0.62 - 0.42 * skill, danger = state === 'dash' || (state === 'warn' && st > react), want = !danger && state !== 'back' && !(outT > 2.2 + 5 * skill); if (stun) { if (g.ptr) g.pointer('up', 195, 600); return; } if (want !== !!g.ptr) { if (want && out > 0.05) return; g.pointer(want ? 'down' : 'up', 195, 600); } },
      note: () => `残${lives}`,
    };
  },
};
