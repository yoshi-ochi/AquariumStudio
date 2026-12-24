import * as D from './data.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * 次にすることを1つ選ぶ（矢印と一言の案内。通しの確認の自動プレイも同じ決まりで動く）。
 * 戻り値 { x, z, why }。why は main.js の案内の文の id
 */
export function nextGoal(s) {
  const near = (list) => list.reduce((b, o) => (!b || dist(o, s.p) < dist(b, s.p) ? o : b), null);
  const at = (o, why) => (o ? { x: o.x, z: o.z, why, o } : null);
  const pools = s.pools.slice(0, s.poolCount);
  const sick = pools.filter((q) => q.animal?.state === 'pool');
  const need = sick.reduce((n, q) => n + D.ANIMALS[q.animal.kind].kits - q.animal.kits, 0);
  const kits = s.stack.filter((k) => k === 'kit').length;
  const mats = s.stack.length - kits;
  const open = pools.find((q) => !q.animal);
  const inBase = s.p.z > -3;

  // 払える強化：安い順。海域を開くのを先にする
  const pads = s.pads.filter((u) => s.costOf(u) != null && s.coins + (s.paid[u.id] ?? 0) >= s.costOf(u));
  const gate = pads.find((u) => u.id === 'gate');
  if (gate && !s.towed) return at(gate, 'gate');
  if (inBase || s.coins > 400) {
    // 沖が開くまでは、高い強化より先に海域のコインを貯める
    const pad = pads.filter((u) => u.id !== 'gate' && (s.lv.gate || s.costOf(u) <= 90)).sort((a, b) => s.costOf(a) - s.costOf(b))[0];
    if (pad) return at(pad, 'pad');
    if (s.till >= 10 && !s.lv.staff) return at(D.TILL, 'till');
  }
  if (s.towed && open) return at(open, 'admit');
  if (kits && sick.length) return at(near(sick), 'treat');
  if (need && s.bench.kits > 0 && (inBase || s.bench.kits >= need) && s.lv.staff < 2) return at(D.BENCH, 'kit');
  if (mats && (s.full || (inBase && !s.bench.kits) || (need > s.bench.kits + s.bench.mats && mats >= need))) return at(D.BENCH, 'craft');
  if (need && inBase && s.bench.mats > 0 && s.lv.staff < 2) return at(D.BENCH, 'kit');
  if (s.lv.gate && s.boss.alive && s.lv.cutter >= 2 && s.lv.staff >= 1) return at(s.boss, 'boss');
  if (!s.towed && (open || !need)) {
    const free = s.animals.filter((a) => a.state === 'free');
    const net = s.animals.filter((a) => a.state === 'net' && a.wait <= 0 && (a.zone === s.lv.gate || s.lv.cutter < 2));
    const a = near(free) ?? near(net);
    if (a) return at(a, 'free');
  }
  return at(near(s.targets.filter((o) => o.hp > 0)), 'cut');
}
