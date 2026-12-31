import { grad, circ, txt, rr, clamp, lerp } from '../kit/draw.js';

/** マンタの大ジャンプ：うねりの下りで押して加速、上りで離して飛ぶ */
export default {
  id: 'a06', name: 'マンタの大ジャンプ', time: 50, stars: [1300, 2400, 3400], unit: 'm', bgm: 'happy', hint: true,
  sprites: ['manta', 'tobiuo', 'maiwashi'],
  how: ['画面を<b>押している間</b>、マンタが重くなる', 'うねりの<b>下り坂で押し</b>、<b>上り坂で離す</b>と大ジャンプ', '坂にそって着水すると<b>ナイス着水</b>。続けるほど速くなる'],
  create(g) {
    const pts = [[-400, 60], [-200, 0]]; let amp = 1;
    const more = () => { const [x, y] = pts[pts.length - 1], far = clamp(x / 14000, 0, 1), up = y > 0; pts.push([x + g.rand(170, 260) + far * 70, up ? -g.rand(45, 80 + far * 60) : g.rand(45, 85 + far * 65)]); void amp; };
    while (pts[pts.length - 1][0] < 3000) more();
    const seg = (x) => { let lo = 0, hi = pts.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m][0] <= x) lo = m; else hi = m; } return lo; };
    const f = (x) => { const i = seg(x), [a, ya] = pts[i], [b, yb] = pts[i + 1], k = (x - a) / (b - a); return ya + (yb - ya) * (1 - Math.cos(k * Math.PI)) / 2; };
    const df = (x) => (f(x + 1) - f(x - 1)) / 2;
    let x = 0, y = f(0), vx = 170, vy = 0, hold = false, air = false, airT = 0, peak = 0, combo = 0, zoom = 1, camY = 0, rot = 0, best = 0, nice = 0; const trail = [], stars = []; let nextStar = 500;
    return {
      update(dt) {
        while (pts[pts.length - 1][0] < x + 2600) more();
        while (nextStar < x + 1600) { const px = nextStar, h = g.rand(70, 210); for (let i = 0; i < 5; i++) stars.push({ x: px + i * 44, y: f(px + i * 44) - h - Math.sin(i / 4 * Math.PI) * 46, got: false }); nextStar += g.rand(480, 900); }
        const G = hold ? 1500 : 430;
        vy += G * dt; vx *= 1 - 0.035 * dt; x += vx * dt; y += vy * dt;
        const gy = f(x);
        if (y >= gy) {
          const s = df(x), n = Math.hypot(1, s), tx = 1 / n, ty = s / n, before = Math.hypot(vx, vy), v = vx * tx + vy * ty;
          if (air && airT > 0.35) {
            const keep = v / Math.max(1, before);
            g.sfx.play('splash'); g.fx.splash(130, sy(gy), clamp(airT, 0.5, 1.3));
            if (keep > 0.93) { combo++; nice++; const b = 20 + Math.min(combo, 10) * 6; g.add(b); g.fx.pop(combo > 1 ? `ナイス着水 ×${combo}` : 'ナイス着水！', 160, sy(gy) - 70, { color: '#ffe27a', size: 22 }); g.sfx.play('great', { pitch: Math.min(combo, 10) }); vx += 26; } else { if (combo > 2) g.fx.pop('おっと', 160, sy(gy) - 70, { size: 18 }); combo = 0; }
            if (peak > 150) { g.add(Math.round(peak / 4)); g.fx.pop(`高さ${Math.round(peak / 10)}m`, 230, sy(gy) - 110, { color: '#bff0ff', size: 20 }); }
          }
          air = false; airT = 0; peak = 0; y = gy; const vv = Math.max(v, 95); vx = vv * tx; vy = vv * ty;
        } else { if (!air) { air = true; airT = 0; } airT += dt; peak = Math.max(peak, gy - y); }
        vx = Math.min(vx, 760);
        const goalR = Math.atan2(vy, vx); rot += (goalR - rot) * Math.min(1, dt * 10);
        const m = Math.floor(x / 10); if (m > best) { g.score += m - best; best = m; }
        const h = Math.max(0, -y + 40); zoom += (clamp(1 - (h - 120) / 900, 0.55, 1) - zoom) * Math.min(1, dt * 3); camY += (Math.min(0, y * 0.55 + 40) - camY) * Math.min(1, dt * 6);
        trail.push([x, y]); if (trail.length > 26) trail.shift();
        for (const s of stars) if (!s.got && Math.hypot(s.x - x, s.y - y) < 36) { s.got = true; g.add(8); g.sfx.play('coin'); g.fx.burst(130 + (s.x - x) * zoom, sy(s.y), { n: 6, color: '#ffe27a', speed: 90 }); }
        while (stars.length && stars[0].x < x - 400) stars.shift();
        function sy(wy) { return g.H * 0.62 + (wy - camY) * zoom; }
      },
      draw(c) {
        const Y = (wy) => g.H * 0.62 + (wy - camY) * zoom, X = (wx) => 130 + (wx - x) * zoom, k = clamp(g.t / 50, 0, 1);
        const mix = (a, b) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join()})`;
        c.fillStyle = grad(c, 0, g.H * 0.75, [mix([96, 190, 226], [64, 62, 120]), mix([188, 231, 240], [246, 150, 108]), mix([246, 240, 214], [255, 214, 150])]); c.fillRect(-20, -20, g.W + 40, g.H + 40);
        circ(c, 292, lerp(120, 330, k), 40, mix([255, 246, 205], [255, 232, 170]));
        for (let i = 0; i < 6; i++) { const q = ((i * 137 - x * 0.05) % 560 + 560) % 560 - 80, yy = 110 + (i * 67) % 170; c.fillStyle = 'rgba(255,255,255,.55)'; for (const [dx, r] of [[0, 17], [20, 24], [44, 18], [60, 11]]) circ(c, q + dx, yy, r, 'rgba(255,255,255,.5)'); }
        for (const [d, col, a] of [[0.25, mix([84, 168, 196], [120, 86, 130]), 26], [0.45, mix([52, 140, 178], [86, 66, 124]), 20]]) { c.fillStyle = col; c.beginPath(); c.moveTo(-20, g.H + 20); for (let q = -20; q <= 410; q += 14) c.lineTo(q, g.H * (d < 0.3 ? 0.5 : 0.56) - camY * d + Math.sin((q + x * d) / 62) * a); c.lineTo(410, g.H + 20); c.fill(); }
        for (const s of stars) if (!s.got) { const px = X(s.x); if (px > -20 && px < 410) { circ(c, px, Y(s.y), 9 * zoom, '#ffe27a', '#fff6cf', 2); } }
        const wave = (off, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(-20, g.H + 20); for (let q = -20; q <= 412; q += 6) c.lineTo(q, Y(f(x + (q - 130) / zoom)) + off); c.lineTo(412, g.H + 20); c.fill(); };
        wave(0, '#e8fbff'); wave(7, '#2fa4c9'); wave(44, '#1f86b4'); wave(104, '#15689a'); wave(190, '#0e4d7c');
        if (vx > 330) for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(255,255,255,${clamp((vx - 330) / 900, 0, 0.4).toFixed(2)})`; const yy = Y(y) - 60 + i * 30, w = 60 + (i * 53) % 70; c.fillRect(((i * 171 - g.t * 900) % 520 + 520) % 520 - 90, yy, w, 2.5); }
        c.beginPath(); trail.forEach(([a, b], i) => (i ? c.lineTo(X(a), Y(b)) : c.moveTo(X(a), Y(b)))); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 5 * zoom; c.lineCap = 'round'; c.stroke();
        g.spr(c, 'manta', 130, Y(y) - 13 * zoom, (hold ? 92 : 100) * Math.max(0.7, zoom), { rot, sy: hold ? 0.72 : 1 + Math.sin(g.t * 9) * 0.1, tilt: -0.12 });
        rr(c, 170, 12, 90, 32, 16, 'rgba(6,34,52,.62)'); txt(c, `${Math.round(vx / 5)}km/h`, 215, 29, { size: 15, base: 'middle', color: vx > 420 ? '#ffe27a' : '#fff' });
        if (g.t < 9) { const s = df(x), down = s > 0.08; txt(c, down ? '下り坂：押す！' : '上り坂：離す', 195, g.H - 60, { size: 24, color: down ? '#ffe27a' : '#fff', stroke: 'rgba(6,34,52,.8)', sw: 6 }); }
      },
      down() { hold = true; g.sfx.play('whoosh'); }, up() { hold = false; },
      bot(skill) {
        const s = df(x + vx * (0.02 + 0.1 * (1 - skill))), gy = f(x), h = gy - y;
        const want = air && h > 26 ? (skill > 0.6 && vy > 0 && df(x + vx * 0.25) > 0.1) : s > 0.05;
        if (g.rnd() < 0.05 + skill * 0.5 && want !== !!g.ptr) g.pointer(want ? 'down' : 'up', 195, 500);
      },
      note: () => `着水${nice}`,
    };
  },
};
