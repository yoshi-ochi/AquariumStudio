/** 面を選ぶゲームを、面ごとに自動プレイして難しさを見る：node dev/stages.mjs s04 '{"star":{"0":1,…}}' m- 5 */
import { GAMES } from '../catalog.js';
import { Stage } from '../kit/stage.js';
import { FakeCtx, fakeEnv } from './fake.mjs';
const [id, saved, prefix, n, runs = 4] = process.argv.slice(2), def = (await GAMES.find((g) => g.id === id).load()).default;
for (let i = 0; i < +n; i++) { const o = []; for (const skill of [0.35, 0.7, 1]) { const r = []; for (let k = 0; k < +runs; k++) { const env = fakeEnv(500 + k * 31, [660, 760, 844][k % 3]); env.store.set(id, JSON.parse(saved)); const g = new Stage(def, env), c = new FakeCtx(); g.draw(c); g.press(`${prefix}${i}`); for (let q = 0; g.t < def.simLimit && !g.done; q++) { if (q % 4 === 0) g.draw(c); if (!g.over) g.s.bot(skill, 1 / 60); g.step(1 / 60); } r.push(`${g.info.fail || !g.done ? '×' : '○'}${g.s.note()}`); } o.push(`  ${skill}: ${r.join(' | ')}`); } console.log(`${i + 1}\n${o.join('\n')}`); }
