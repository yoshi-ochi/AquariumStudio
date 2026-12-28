import { ARMS } from '../data/powers.js';
import { harm } from './harm.js';

/** 飛んでいる弾・音の輪・墨を進めて、当てる */
export function moveShots(w, dt) {
  const S = ARMS.shot, V = ARMS.wave, I = ARMS.ink;
  for (const s of w.shots) {
    s.t -= dt; s.x += s.vx * S.speed * dt; s.y += s.vy * S.speed * dt;
    w.grid.each(s.x, s.y, 9, 1, (f) => {
      if (s.hits.includes(f.n)) return false;
      harm(w, f, w.power(s.dmg), s.vx, s.vy, 8);
      s.hits.push(f.n);
      if (s.pierce-- > 0) return false;
      s.t = 0; return true;
    });
  }
  for (const v of w.waves) {
    v.t -= dt; v.r += V.grow * dt; v.x += Math.cos(v.a) * V.speed * dt; v.y += Math.sin(v.a) * V.speed * dt;
    w.grid.each(v.x, v.y, v.r, 1, (f) => { if (v.hits.includes(f.n)) return; v.hits.push(f.n); harm(w, f, w.power(v.dmg), Math.cos(v.a), Math.sin(v.a), 18); });
  }
  for (const q of w.inks) {
    q.t -= dt; q.wait -= dt;
    if (q.wait > 0) continue;
    q.wait = I.tick;
    w.grid.each(q.x, q.y, q.r, 0.6, (f) => { harm(w, f, w.power(q.dmg)); f.slow = 0.5; });
  }
  for (const b of w.bolts) b.t -= dt;
  const alive = (o) => o.t > 0;
  w.shots = w.shots.filter(alive); w.waves = w.waves.filter(alive); w.inks = w.inks.filter(alive); w.bolts = w.bolts.filter(alive);
}
