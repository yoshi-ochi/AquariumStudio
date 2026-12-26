/**
 * 図鑑の分類（src/expedition/speciesGroups.js）の確認：npm run species:groups
 *   小分類ごとの種を並べ、属の表に無く体形などの既定で入った種に * を付ける（表に足すかを人が見て決める）。
 *   --guess  * の付いた種だけを出す
 *   --planned  モデル待ちの種も含める
 */
import { CREATURES } from '../src/expedition/creatureData.js';
import { PLANNED } from '../src/expedition/speciesRoster.js';
import { GROUPS, groupInfo } from '../src/expedition/speciesGroups.js';

const has = (f) => process.argv.includes(f);
const list = CREATURES.filter((c) => !c.retired);
if (has('--planned')) list.push(...PLANNED.filter((p) => !CREATURES.some((c) => c.id === p.id)));
const rows = list.map((c) => ({ c, ...groupInfo(c) }));
const known = new Set(GROUPS.flatMap((g) => g.subs.map((s) => s.key)));
const lost = rows.filter((r) => !known.has(r.key));
for (const g of GROUPS) {
  const n = rows.filter((r) => r.key.startsWith(`${g.key}.`)).length;
  console.log(`\n■ ${g.name} ${n}`);
  for (const s of g.subs) {
    const own = rows.filter((r) => r.key === s.key);
    const show = has('--guess') ? own.filter((r) => r.by !== 'genus') : own;
    if (own.length) console.log(`  ${s.name} ${own.length}: ${show.map((r) => `${r.by === 'genus' ? '' : '*'}${r.c.name}`).join(', ')}`);
  }
}
if (lost.length) {
  console.error(`行き先の無い種: ${lost.map((r) => r.c.name).join(', ')}`);
  process.exitCode = 1;
}
