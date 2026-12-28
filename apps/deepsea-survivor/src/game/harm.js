import { GOAL, BOSSES } from '../data/foes.js';

const GEM_MAX = 160;
function dropGem(w, x, y, xp) {
  w.gems.push({ x, y, xp });
  // 多すぎるときは、いちばん古い光を次の光にまとめる（量は減らない）
  if (w.gems.length > GEM_MAX) { const q = w.gems.shift(); w.gems[0].xp += q.xp; }
}
/** 敵に v の攻撃。(kx, ky) の向きに push だけ押す */
export function harm(w, f, v, kx = 0, ky = 0, push = 0) {
  if (f.dead) return;
  f.hp -= v; f.hit = 0.12;
  if (!f.boss) { f.x += kx * push; f.y += ky * push; }
  w.on('hurt', f, v);
  if (f.hp > 0) return;
  f.dead = true; w.kills++;
  w.score += f.boss ? 500 * f.boss : 4 + f.xp * 3;
  if (!f.boss) { dropGem(w, f.x, f.y, f.xp); w.on('kill', f); return; }
  w.coin += 30 * f.boss;
  for (let i = 0; i < 16; i++) dropGem(w, f.x + w.rng.range(-60, 60), f.y + w.rng.range(-60, 60), 6);
  w.on('bossDown', f);
  if (f.boss === BOSSES.length && w.T >= GOAL) w.finish(true);
}
