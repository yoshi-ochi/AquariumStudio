/**
 * 自動プレイで、落ちないか・終わるか・腕の差が点に出るかを調べる：node dev/sim.mjs [id …] [--n=6]
 * skill 0＝何もしない／0.35＝初心者／0.7＝慣れた人／1＝上手い人
 */
import { GAMES } from '../catalog.js';
import { Stage } from '../kit/stage.js';
import { FakeCtx, fakeEnv, used } from './fake.mjs';

const args = process.argv.slice(2), ids = args.filter((a) => !a.startsWith('--'));
const N = Number(args.find((a) => a.startsWith('--n='))?.slice(4)) || 6;
let bad = 0;
for (const m of GAMES.filter((x) => !ids.length || ids.includes(x.id))) {
  let def;
  try { def = (await m.load()).default; } catch (e) { if (e.code === 'ERR_MODULE_NOT_FOUND' && !ids.length) continue; console.log(m.id, '読み込めない', e.stack); bad++; continue; }
  const rows = [], t0 = performance.now();
  used.clear();
  for (const skill of [0, 0.35, 0.7, 1]) {
    const got = [], secs = [], notes = [];
    for (let n = 0; n < N; n++) {
      const H = [660, 760, 844][n % 3], g = new Stage(def, fakeEnv(1000 + n * 77, H)), c = new FakeCtx();
      const limit = def.simLimit ?? (def.time ? def.time * 3 : 240);
      try {
        let i = 0;
        for (; g.t < limit && !g.done; i++) { if (i % 4 === 0) { c.depth = 0; g.draw(c); if (c.depth) throw new Error(`save が ${c.depth} 個残る`); } if (skill > 0 && !g.over) g.s.bot?.(skill, 1 / 60); g.step(1 / 60); if (!Number.isFinite(g.score)) throw new Error('点が数でない'); if (i > limit * 200) break; }
        g.draw(c);
        if (!g.done && !def.simLimit) { if (skill > 0 || def.time) notes.push(`${limit}秒で終わらない`); }
      } catch (e) { notes.push(e.stack.split('\n').slice(0, 4).join(' ')); bad++; }
      got.push(g.score); secs.push(g.t); if (g.s.note) notes.push(g.s.note());
    }
    got.sort((a, b) => a - b);
    const st = def.stars ?? [], mid = got[Math.floor(N / 2)];
    rows.push(`  skill ${String(skill).padEnd(4)} 点 ${got[0]}〜${mid}〜${got[N - 1]}  ★${st.filter((v) => mid >= v).length}  ${Math.round(secs.reduce((a, b) => a + b) / N)}秒 ${[...new Set(notes)].slice(0, 3).join(' / ')}`);
  }
  console.log(`${m.id} ${def.name} 目標 ${def.stars ?? '-'}（${Math.round(performance.now() - t0)}ms）\n${rows.join('\n')}`);
}
process.exitCode = bad ? 1 : 0;
