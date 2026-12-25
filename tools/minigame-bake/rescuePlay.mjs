/**
 * ペンギンキャンプを、画面なしで3分通す（つり合いの確認）。
 *   node tools/minigame-bake/rescuePlay.mjs [人の腕前 0.5〜1] [回数]
 * 案内（guide.js）のとおりに動く。腕前は、進む速さと、次の行き先を決めるまでの間に効く。
 */
import { CampSim } from '../../src/minigames/rescue/sim.js';
import { nextGoal } from '../../src/minigames/rescue/guide.js';
import { TIME } from '../../src/minigames/rescue/data.js';

const skill = Number(process.argv[2] ?? 1);
const runs = Number(process.argv[3] ?? 1);
const DT = 1 / 60;
const scores = [];
for (let r = 0; r < runs; r++) {
  const s = new CampSim(1000 + r);
  const ups = [];
  const raid = [];
  const use = {};
  let goal = null;
  let think = 0;
  while (s.time > 0) {
    if ((think -= DT) <= 0) { goal = nextGoal(s); think = 0.1 + (1 - skill) * 0.9; }
    use[goal.why] = (use[goal.why] ?? 0) + DT;
    const dx = goal.x - s.p.x;
    const dz = goal.z - s.p.z;
    const d = Math.hypot(dx, dz);
    const stop = goal.why === 'boss' ? 3 : goal.why === 'hunt' ? 1.2 : 0.3;
    s.step(DT, d < stop ? { x: 0, z: 0 } : { x: (dx / d) * skill, z: (dz / d) * skill });
    for (const e of s.events) {
      const at = TIME - s.time;
      if (e.type === 'up') ups.push([at, e.id]);
      if (e.type === 'raid') raid.push(`${at.toFixed(0)}s 襲来`);
      if (e.type === 'bossdown') raid.push(`${at.toFixed(0)}s 撃退`);
      if (e.type === 'smash') raid.push(`${at.toFixed(0)}s 負け`);
    }
    s.events.length = 0;
    if (![s.p.x, s.p.z, s.coins, s.cash, s.stock, s.earned].every(Number.isFinite) || s.coins < 0 || s.bag > s.cap) throw new Error('状態が壊れた');
  }
  scores.push(Math.round(s.earned));
  if (r === 0) console.log(`腕前 ${skill}：強化 ${ups.length} 回 ${ups.map(([a, id]) => `${a.toFixed(0)}${id}`).join(' ')}\n  間の最長 ${Math.max(...ups.map(([a], i) => a - (ups[i - 1]?.[0] ?? 0))).toFixed(0)} 秒　${raid.join(' ')}　${JSON.stringify(s.stats)}　使った秒 ${Object.entries(use).map(([k, v]) => `${k}${v.toFixed(0)}`).join(' ')}　残 肉${s.stock.toFixed(0)} コイン${s.coins}`);
}
scores.sort((a, b) => a - b);
console.log(`腕前 ${skill}：${runs} 回　最低 ${scores[0]}　中央 ${scores[runs >> 1]}　最高 ${scores.at(-1)}`);
