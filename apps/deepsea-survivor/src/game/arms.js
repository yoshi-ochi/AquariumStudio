import { ARMS } from '../data/powers.js';
import { harm } from './harm.js';

/** 攻撃ごとの撃ち方。撃てたら true（撃てないときは待ち時間を使わない） */
const FIRE = {
  shot(w, l, d) {
    const t = w.grid.nearest(w.x, w.y, d.range, d.aims(l));
    if (!t.length) return false;
    for (let i = 0; i < d.count(l); i++) {
      const f = t[i % t.length], a = Math.atan2(f.y - w.y, f.x - w.x) + (i >= t.length ? w.rng.range(-0.24, 0.24) : 0);
      w.shots.push({ x: w.x, y: w.y, vx: Math.cos(a), vy: Math.sin(a), dmg: d.dmg(l), t: d.life, pierce: d.pierce(l), hits: [] });
    }
    return true;
  },
  glow(w, l, d) {
    w.grid.each(w.x, w.y, d.radius(l), 1, (f, r) => { harm(w, f, w.power(d.dmg(l)), (f.x - w.x) / (r || 1), (f.y - w.y) / (r || 1), 5); });
    return true;
  },
  bolt(w, l, d) {
    let f = w.grid.nearest(w.x, w.y, d.range, 1)[0];
    if (!f) return false;
    const seen = [], pts = [[w.x, w.y]];
    for (let i = 0; i < d.chain(l) && f; i++) {
      seen.push(f.n); pts.push([f.x, f.y]);
      harm(w, f, w.power(d.dmg(l)));
      f = w.grid.nearest(f.x, f.y, d.hop, 1, seen)[0];
    }
    w.bolts.push({ pts, t: 0.22 });
    return true;
  },
  ink(w, l, d) { w.inks.push({ x: w.x, y: w.y, r: d.radius(l), t: d.life(l), dmg: d.dmg(l), wait: 0 }); return true; },
  wave(w, l, d) {
    const base = Math.atan2(w.dy, w.dx);
    for (let i = 0; i < d.count(l); i++) w.waves.push({ x: w.x, y: w.y, a: base + (i ? (i % 2 ? 1 : -1) * 0.6 * Math.ceil(i / 2) : 0), r: 12, t: d.life, dmg: d.dmg(l), hits: [] });
    return true;
  },
};
/** まわるトゲの位置（描画でも使う） */
export function orbs(w) {
  const l = w.arms.orb;
  if (!l) return [];
  const d = ARMS.orb, n = d.count(l), R = d.radius(l);
  return Array.from({ length: n }, (_, i) => { const a = w.T * d.spin + i * Math.PI * 2 / n; return { a, x: w.x + Math.cos(a) * R, y: w.y + Math.sin(a) * R }; });
}
export function fireAll(w, dt) {
  for (const [k, l] of Object.entries(w.arms)) {
    if (k === 'orb') continue;
    w.cd[k] = (w.cd[k] ?? 0) - dt;
    if (w.cd[k] > 0) continue;
    if (FIRE[k](w, l, ARMS[k])) { w.cd[k] = ARMS[k].wait * w.rate; w.on('fire', k); }
  }
  for (const o of orbs(w)) w.grid.each(o.x, o.y, 18, 1, (f) => {
    if ((f.orbAt ?? 0) >= w.T) return;
    f.orbAt = w.T + ARMS.orb.wait;
    harm(w, f, w.power(ARMS.orb.dmg(w.arms.orb)), Math.cos(o.a), Math.sin(o.a), 14);
  });
}
