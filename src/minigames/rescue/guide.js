import * as D from './data.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** 次にすること。画面の矢印の案内と、自動プレイ（つり合いの確認）の両方で使う */
export function nextGoal(sim) {
  const p = sim.p;
  if (sim.boss && (sim.boss.z > D.STOVE.z - sim.warm - 7 || sim.bag >= sim.cap)) return { why: 'boss', x: sim.boss.x, z: sim.boss.z };
  const pads = sim.shown.slice().sort((a, b) => a.left - b.left);
  const pad = pads.find((u) => u.left <= sim.coins);
  if (pad) return { why: 'pad', id: pad.id, x: pad.x, z: pad.z };
  const need = pads[0]?.left ?? Infinity;
  const home = p.z > D.STOVE.z - 2;
  if (sim.cash > 0 && (sim.cash + sim.coins >= need || (home && !sim.bag && !sim.stock && sim.cash > need * 0.3))) return { why: 'cash', ...D.CASH };
  // 渡せば次の強化に届くときは、少し待ってでも受け取る
  if (home && !sim.bag && sim.stock > 0 && sim.cash + sim.coins + sim.stock * sim.price >= need) return { why: 'cash', ...D.CASH };
  if (sim.full || (sim.bag && (home || sim.coins + sim.cash + (sim.bag + sim.stock) * sim.price >= need * 1.05))) return { why: 'shop', x: D.SHOP.x, z: D.SHOP.z - 1.6 };
  let best = null;
  let top = Infinity;
  for (const c of sim.crabs) {
    const d = dist(c, p) - (c.big ? 2 : 0) + dist(c, D.STOVE) * 0.15;
    if (d < top) { top = d; best = c; }
  }
  for (const d of sim.drops) if (dist(d, p) * 0.8 < top) { top = dist(d, p) * 0.8; best = d; }
  return { why: 'hunt', x: best?.x ?? 0, z: best?.z ?? -10 };
}
