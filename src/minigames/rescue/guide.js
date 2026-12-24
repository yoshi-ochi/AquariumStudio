import * as D from './data.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * 次にすることを1つ選ぶ（矢印と一言の案内。通しの確認の自動プレイも同じ決まりで動く）。
 * 戻り値 { x, z, why }。why は labels.js の goalText の id
 */
export function nextGoal(s) {
  const near = (list) => list.reduce((b, o) => (!b || dist(o, s.p) < dist(b, s.p) ? o : b), null);
  const at = (o, why) => (o ? { x: o.x, z: o.z, why, o } : null);
  const tow = s.towed.length;
  const towFull = tow >= D.towOf(s.lv.rope);
  if (s.aboard) {
    const pads = D.UPGRADES.filter((u) => s.costOf(u) && s.coins + s.pile + (s.paid[u.id] ?? 0) >= s.costOf(u));
    const pad = pads.sort((a, b) => s.costOf(a) - s.costOf(b))[0];
    if (pad) return at(pad, 'pad');
  } else if (s.bag >= s.cap * 0.95 || (towFull && s.bag > s.cap * 0.5)) return at({ x: s.p.x * 0.5, z: 0.6 }, 'home');
  if (s.boss) return at(s.boss, 'boss');
  const net = near(s.animals.filter((a) => (a.state === 'net' || a.state === 'free') && !a.old));
  const cut = near(s.targets.filter((o) => o.hp > 0 && !o.old));
  if (net && !towFull && dist(net, s.p) < 9) return at(net, 'free');
  return at(cut ?? net, 'cut') ?? { x: 0, z: -10, why: 'cut' };
}
