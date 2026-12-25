/**
 * レスキュー号を、画面なしで3分通す（つり合いの確認）。
 *   node tools/minigame-bake/rescuePlay.mjs [人の腕前 0〜1] [回数]
 * 腕前：1 ならいつもいちばん増える所へ動く。低いほど、決めるのが遅く、行き先を間違える。
 */
import { RescueSim } from '../../src/minigames/rescue/sim.js';
import { bestX } from '../../src/minigames/rescue/guide.js';
import { EDGE, TIME } from '../../src/minigames/rescue/data.js';

const skill = Number(process.argv[2] ?? 1);
const runs = Number(process.argv[3] ?? 1);
const DT = 1 / 60;
const scores = [];
for (let r = 0; r < runs; r++) {
  const s = new RescueSim(1000 + r);
  const log = [];
  let goal = 0;
  let think = 0;
  let bad = 0;
  let wins = 0;
  let last = 0;
  let quiet = 0;
  while (s.time > 0) {
    if ((think -= DT) <= 0) {
      goal = Math.random() < skill ? bestX(s) : (Math.random() * 2 - 1) * EDGE;
      think = 0.1 + (1 - skill) * 0.6;
    }
    const d = goal - s.want;
    s.step(DT, { dx: Math.sign(d) * Math.min(Math.abs(d), 14 * DT) });
    const at = TIME - s.time;
    for (const e of s.events) {
      if (e.type === 'hit') { quiet = Math.max(quiet, at - last); last = at; if (!e.good) bad++; }
      if (e.type === 'boss') { log.push(`${at.toFixed(0)}s ${Math.floor(s.power)}${e.good ? '○' : '×'}`); wins += e.good; }
      if (e.type === 'level') log.push(`Lv${e.level + 1}`);
    }
    s.events.length = 0;
    if (![s.x, s.power, s.travel].every(Number.isFinite) || s.power < 1) throw new Error('状態が壊れた');
  }
  scores.push(Math.floor(s.power));
  if (r === 0) console.log(`腕前 ${skill}：${log.join(' ')}\n  赤に当たった ${bad} 回　漁網 ${wins} 勝　何も当たらない間 最長 ${quiet.toFixed(1)} 秒　${JSON.stringify(s.stats)}`);
}
scores.sort((a, b) => a - b);
console.log(`腕前 ${skill}：${runs} 回　最低 ${scores[0]}　中央 ${scores[runs >> 1]}　最高 ${scores.at(-1)}`);
