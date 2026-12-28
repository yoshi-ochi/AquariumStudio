import { FOES, BOSSES, FOE_MAX } from '../data/foes.js';
import { RATES } from '../data/depth.js';

export function spawnFoe(w, kind, a = w.rng.angle(), R = 300 + w.viewH * 0.12) {
  const f = FOES[kind], z = w.deep, hp = f.hp * (1 + w.T / 110) * (1 + RATES.hp * z);
  w.foes.push({ n: w.nid++, kind, spr: f.spr, w: f.w, r: f.w * 0.32, hp, max: hp, sp: f.sp * w.rng.range(0.9, 1.12) * (1 + w.T / 900), dmg: f.dmg * (1 + RATES.dmg * z), xp: f.xp * (1 + RATES.xp * z), pt: Math.round((4 + f.xp * 3) * (1 + RATES.score * z)), x: w.x + Math.cos(a) * R, y: w.y + Math.sin(a) * R * 1.35, hit: 0, slow: 0, flip: false });
}
function spawnBoss(w) {
  const b = BOSSES[w.bossN++], a = w.rng.angle();
  const f = { n: w.nid++, kind: 'boss', boss: w.bossN, name: b.name, spr: b.spr, w: b.w, r: b.w * 0.3, hp: b.hp, max: b.hp, sp: b.sp, dmg: b.dmg, xp: 0, x: w.x + Math.cos(a) * 330, y: w.y + Math.sin(a) * 420, hit: 0, slow: 0, flip: false };
  w.foes.push(f);
  w.on('boss', f);
}
/** いまの分（m）と深さに合わせて、出す種を決める */
function kindAt(w, m) {
  const r = w.rng.next();
  if (r < 0.5 - m * 0.1) return 'shrimp';
  if (r < 0.86 - m * 0.06 || m < 0.6) return m < 0.35 ? 'shrimp' : 'hatchet';
  if (r < 0.95 - m * 0.04 || m < 1.4) return 'jelly';
  if (r < 0.99 - m * 0.02 || m < 2.2) return 'gulper';
  return 'bug';
}
export function spawnTick(w, dt) {
  const m = w.T / 60, { rng } = w;
  w.nextSpawn -= dt;
  if (w.nextSpawn <= 0 && w.foes.length < FOE_MAX) {
    const n = 1 + Math.floor(m * 1.5 + rng.next());
    for (let i = 0; i < n; i++) spawnFoe(w, kindAt(w, Math.max(0, m + w.deep * RATES.mix)));
    w.nextSpawn = Math.max(0.3, 0.72 - m * 0.12);
    // エビの群れが一方から押し寄せる
    if (rng.next() < 0.03 + m * 0.012) { const a = rng.angle(); for (let i = 0; i < 9 + m * 4; i++) spawnFoe(w, 'shrimp', a + rng.range(-0.35, 0.35), 330 + rng.range(0, 60)); }
    // まわりを丸く囲む
    if (w.T > 40 && rng.next() < 0.008) for (let i = 0; i < 22; i++) spawnFoe(w, 'hatchet', i / 22 * Math.PI * 2, 330);
  }
  if (w.bossN < BOSSES.length && w.T > BOSSES[w.bossN].at) spawnBoss(w);
}
