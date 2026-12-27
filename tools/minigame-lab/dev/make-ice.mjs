/** ペンギンすべりの面を作る：node dev/make-ice.mjs → data/ice.js。ランダムに置いて解き、手数が目標に近いものを選ぶ */
import fs from 'node:fs';
import { parse, solve } from '../solo/ice-solver.js';
import { rngOf } from '../kit/stage.js';
const PLAN = [[5, 6, 3, 1], [5, 6, 4, 1], [6, 6, 5, 2], [6, 7, 5, 2], [6, 7, 6, 2], [6, 7, 7, 3], [6, 7, 7, 2, 2], [6, 8, 8, 3, 2], [7, 8, 8, 3, 2], [7, 8, 9, 3, 3], [7, 8, 9, 3, 0, 2], [7, 8, 10, 3, 0, 3], [7, 8, 10, 3, 2, 2], [7, 9, 11, 3, 2, 3], [7, 9, 11, 4, 2, 2], [7, 9, 12, 4, 0, 4], [8, 9, 12, 4, 3, 2], [8, 9, 13, 4, 2, 3], [8, 10, 13, 4, 2, 4], [8, 10, 14, 4, 3, 3], [8, 10, 15, 4, 2, 4], [8, 10, 16, 5, 3, 3], [8, 10, 17, 5, 2, 5], [8, 10, 18, 5, 3, 5]];
const out = [], r = rngOf(20261228), int = (n) => Math.floor(r() * n);
for (const [W, H, want, fish, snow = 0, crack = 0] of PLAN) {
  let best = null, bs = -1e9; const t0 = performance.now();
  while (performance.now() - t0 < 2300) {
    const a = Array(W * H).fill('.'), put = (ch, n) => { for (let i = 0; i < n; i++) { let k; do k = int(W * H); while (a[k] !== '.'); a[k] = ch; } };
    put('P', 1); put('G', 1); put('o', fish); put('s', snow); put('x', crack); put('#', Math.round(W * H * (0.1 + r() * 0.1)));
    const rows = Array.from({ length: H }, (_, y) => a.slice(y * W, y * W + W).join('')), L = parse(rows), s = solve(L, undefined, 5000); if (!s) continue;
    const turns = new Set(s).size, v = -Math.abs(s.length - want) * 3 + turns - (rows.join('').match(/#/g).length) * 0.12; if (v > bs) { bs = v; best = [rows, s.length]; if (s.length === want && turns === 4 && performance.now() - t0 > 700) break; }
  }
  out.push(best); console.log(out.length, best[1], '/', want);
}
fs.writeFileSync(new URL('../data/ice.js', import.meta.url), `/** ペンギンすべりの面（dev/make-ice.mjs で作り、solve() で解けることを確かめたもの）。[並び, 最短の手数] */\nexport const ICE = [\n${out.map(([rows, n]) => `  [${JSON.stringify(rows)}, ${n}],`).join('\n')}\n];\n`);
