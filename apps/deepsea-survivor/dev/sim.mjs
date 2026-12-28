/**
 * 自動プレイで、終わるか・腕の差が出るか・勝てる割合を見る（画面なし。種ごとに並列）
 * node dev/sim.mjs [--n=24] [--hero=mendako] [--perm=0] [--plan=limit|shallow|free] [--skill=0.7]
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { World } from '../src/game/world.js';
import { Bot } from '../src/game/bot.js';
import { Rng } from '../src/core/rng.js';

export function play({ skill, seed, hero, perm = 0, plan, limit = 420 }) {
  const w = new World({ hero, seed, viewH: [694, 760, 844][seed % 3], perm: { hp: perm, pow: perm, luck: perm } });
  const bot = skill > 0 ? new Bot(skill, new Rng(seed + 9), plan) : null;
  let steps = 0, peak = 0;
  while (!w.ended && w.T < limit) {
    if (w.offers) { w.choose(bot ? bot.pick(w) : 0); continue; }
    w.step(1 / 60, bot?.steer(w, 1 / 60) ?? null);
    peak = Math.max(peak, w.foes.length);
    if (++steps % 600 === 0) for (const k of ['x', 'y', 'hp', 'xp', 'score']) if (!Number.isFinite(w[k])) throw new Error(`${k} が数でない（seed ${seed}）`);
  }
  return { won: !!w.ended?.won, timeout: !w.ended, sec: w.T, score: w.score, lv: w.lv, kills: w.kills, coins: w.ended?.coins ?? 0, bossN: w.bossN, peak, deepest: w.deepest };
}
const mid = (a) => [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)];
const q = (a, k) => [...a].sort((p, r) => p - r)[Math.floor((a.length - 1) * k)];

if (!isMainThread && workerData?.sim) parentPort.postMessage(workerData.jobs.map(play));
else if (process.argv[1]?.endsWith('sim.mjs')) {
  const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d;
  const N = Number(arg('n', 16)), hero = arg('hero', 'mendako'), perm = Number(arg('perm', 0)), t0 = performance.now(), THREADS = 6;
  const plan = arg('plan', 'limit'), skills = arg('skill') ? [Number(arg('skill'))] : [0, 0.35, 0.7, 1];
  const jobs = skills.flatMap((skill) => Array.from({ length: skill ? N : 3 }, (_, i) => ({ skill, seed: 1000 + i * 77, hero, perm, plan })));
  const parts = Array.from({ length: THREADS }, (_, i) => jobs.filter((_, j) => j % THREADS === i));
  const done = await Promise.all(parts.map((p) => new Promise((ok, ng) => new Worker(new URL(import.meta.url), { workerData: { sim: true, jobs: p } }).once('message', ok).once('error', ng))));
  const res = jobs.map((j, i) => ({ ...j, ...done[i % THREADS][Math.floor(i / THREADS)] }));
  console.log(`${hero} 強化${perm} 作戦 ${plan}（${N}回ずつ、${Math.round(performance.now() - t0)}ms）`);
  for (const skill of skills) {
    const r = res.filter((x) => x.skill === skill), s = r.map((x) => x.score);
    console.log(`  腕 ${String(skill).padEnd(4)} 勝ち ${String(Math.round(r.filter((x) => x.won).length / r.length * 100)).padStart(3)}%  秒 ${Math.round(mid(r.map((x) => x.sec)))}  点 ${q(s, 0.1)}〜${mid(s)}〜${q(s, 0.9)}  深さ ${Math.round(mid(r.map((x) => x.deepest)))}m  Lv ${mid(r.map((x) => x.lv))}  コイン ${mid(r.map((x) => x.coins))}  敵の最大 ${Math.max(...r.map((x) => x.peak))}${r.some((x) => x.timeout) ? `  時間切れ ${r.filter((x) => x.timeout).length}` : ''}`);
  }
}
