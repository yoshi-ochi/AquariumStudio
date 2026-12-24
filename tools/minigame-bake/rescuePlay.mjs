/**
 * レスキュー号を、画面なしで3分通す（つり合いの確認）。
 *   node tools/minigame-bake/rescuePlay.mjs [人の腕前 0.5〜1] [回数]
 * 案内（guide.js）のとおりに動く。腕前は、進む速さと、次の行き先を決めるまでの間に効く。
 */
import { RescueSim } from '../../src/minigames/rescue/sim.js';
import { nextGoal } from '../../src/minigames/rescue/guide.js';

const skill = Number(process.argv[2] ?? 1);
const runs = Number(process.argv[3] ?? 1);
const DT = 1 / 60;
const scores = [];
for (let r = 0; r < runs; r++) {
  const s = new RescueSim(1000 + r);
  const log = [];
  const ups = [];
  let rush = 0;
  let goal = null;
  let think = 0;
  while (s.time > 0) {
    if ((think -= DT) <= 0) { goal = nextGoal(s); think = 0.12 + (1 - skill) * 0.9; }
    const dx = goal.x - s.p.x;
    const dz = goal.z - s.p.z;
    const d = Math.hypot(dx, dz);
    const stop = goal.why === 'boss' ? 3.5 : 0.2;
    s.step(DT, d < stop ? { x: 0, z: 0 } : { x: (dx / d) * skill, z: (dz / d) * skill });
    for (const e of s.events) {
      const at = 180 - s.time;
      if (e.type === 'up') ups.push(at);
      if (e.type === 'rush') rush++;
      if (e.type === 'sail') log.push(`${at.toFixed(0)}s 海${e.area + 1}`);
      if (e.type === 'boss') log.push(`${at.toFixed(0)}s BOSS`);
    }
    s.events.length = 0;
    if (![s.p.x, s.p.z, s.coins, s.pile, s.score].every(Number.isFinite) || s.coins < 0 || s.bag > s.cap) throw new Error('状態が壊れた');
  }
  scores.push(s.score);
  if (r === 0) console.log(`腕前 ${skill}：${log.join(' / ')}\n  強化 ${ups.length} 回（はじめ ${ups.slice(0, 8).map((v) => v.toFixed(0)).join('・')} 秒、いちばん長い間 ${Math.max(...ups.map((v, i) => v - (ups[i - 1] ?? 0))).toFixed(0)} 秒）　ラッシュ ${rush} 回　${JSON.stringify(s.stats)}　Lv ${JSON.stringify(s.lv)}　残り ${s.coins}`);
}
scores.sort((a, b) => a - b);
console.log(`腕前 ${skill}：${runs} 回　最低 ${scores[0]}　中央 ${scores[runs >> 1]}　最高 ${scores.at(-1)}`);
