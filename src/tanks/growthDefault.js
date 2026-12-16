import { normalizeFlora } from '../flora/floraBuilder.js';
import { defaultDriftwoodParts } from './interiorBuilder.js';

/**
 * 置いたときのまま手を加えていない成長データか。そうなら保存しない（tankManager.js の dumpInterior）。
 * 読み込むと、成長データの無い物は定義と seed から同じ形になる（サンゴ・海藻は floraBuilder.js の normalizeFlora、
 * 流木は interiorBuilder.js の defaultDriftwoodParts）。以前のセーブ（既定値も書いてある）はそのまま読める。
 */
const round = (v) => Math.round(v * 1000) / 1000;
const FLORA = new Map(); // 定義の id → 既定の { p, s }
const WOOD = new Map(); // `${id}|${seed}` → 既定の枝（丸めたもの）
const WOOD_MAX = 2000;

function floraDefault(def) {
  let d = FLORA.get(def.id);
  if (!d) FLORA.set(def.id, (d = normalizeFlora(def, undefined).growth));
  return d;
}

function woodDefault(def, seed) {
  const key = `${def.id}|${seed}`;
  let d = WOOD.get(key);
  if (!d) {
    if (WOOD.size >= WOOD_MAX) WOOD.clear();
    d = defaultDriftwoodParts(seed, def).map((p) => ({ pts: p.pts.map((q) => q.map(round)), r: round(p.r) }));
    WOOD.set(key, d);
  }
  return d;
}

export function isDefaultGrowth(def, seed, g) {
  if (!g) return true;
  if (def.flora) {
    const d = floraDefault(def);
    if (!Array.isArray(g.p) || g.p.length !== d.p.length || round(g.s) !== round(d.s)) return false;
    if (Object.keys(g).some((k) => k !== 'p' && k !== 's')) return false;
    for (let i = 0; i < d.p.length; i++) if (g.p[i] !== d.p[i]) return false;
    return true;
  }
  if (def.growth === 'driftwood') {
    if (!Array.isArray(g.parts) || Object.keys(g).length !== 1) return false;
    const d = woodDefault(def, seed);
    if (g.parts.length !== d.length) return false;
    return g.parts.every((p, i) => round(p.r) === d[i].r && p.pts.length === d[i].pts.length && p.pts.every((q, j) => q.length === 3 && q.every((v, k) => round(v) === d[i].pts[j][k])));
  }
  return false;
}
