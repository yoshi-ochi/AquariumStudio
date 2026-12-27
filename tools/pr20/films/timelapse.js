/** 立ち上げの早送り（08）：空の水槽 → 砂 → 岩 → 水 → サンゴ → 魚。ゲームの編集でできることを順に見せる */
import { makeTank } from '../sets.js';
import { breathe, clamp01, dolly } from '../kit.js';
import { reefTriangle } from './scapes.js';
import { setRockEdit } from '/src/tanks/rockLod.js';
import { applyTankLod } from '/src/tanks/tankLod.js';

const FISH = { kakure: 4, nanyouhagi: 3, kiirohagi: 4, tsunodashi: 2, deba: 20, akanehanagoi: 16, rurisuzume: 10, togecho: 2, otohime: 2 };
/** 弾むように現れる（0 → 少し大きく → 1） */
const pop = (k) => (k <= 0 ? 0.001 : k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2);
const T = { sand: 1.2, rock: [2, 11], water: [12.5, 18.5], coral: [19.5, 30], fish: [30.6, 34.5] };

/** 時刻 t（秒）の姿にする */
function stage(s, t) {
  setRockEdit(s.tank); // 岩をまとめて描かず、1個ずつ大きさを変えられるようにする
  const b = (s.build ??= (() => {
    const items = s.manager.contentsOf(s.tank).children.filter((o) => o.userData.defId);
    const isRock = (o) => /^rock/.test(o.userData.defId);
    const rocks = items.filter(isRock).sort((p, q) => p.position.y - q.position.y || p.position.x - q.position.x);
    const corals = items.filter((o) => !isRock(o)).sort((p, q) => p.position.x - q.position.x);
    return { rocks, corals, level: 0 };
  })());
  const show = (list, [a, z], len) => list.forEach((o, i) => o.scale.setScalar(pop((t - (a + ((z - a - len) * i) / Math.max(1, list.length - 1))) / len)));
  show(b.rocks, T.rock, 0.35);
  show(b.corals, T.coral, 0.7);
  const sand = s.tank.getObjectByName('sand');
  if (sand) sand.visible = t > T.sand;
  const lv = Math.round(clamp01((t - T.water[0]) / (T.water[1] - T.water[0])) * 20) / 20;
  if (lv !== b.level) s.setLevel((b.level = lv));
  if (t > T.fish[0] && !b.fish) s.stock((b.fish = FISH));
  applyTankLod(s.tank, Infinity); // 縮めて測られた物も出す
  if (b.fish) s.life().forEach((f, i) => f.scale.setScalar((f.userData.full ??= f.scale.x) * pop((t - T.fish[0] - i * 0.055) / 0.5)));
}

export const buildUp = {
  id: '08-tachiage', pre: 0.2,
  sets: () => ({ a: makeTank({ spec: { shape: 'box', w: 160, h: 115, d: 90 }, look: { back: { color: '#0b4f96', alpha: 1 }, sand: { on: true, type: 'coral', depth: 0.06 }, light: { on: true, type: 'rim', color: '#eaf4ff', intensity: 1.0 } }, layout: reefTriangle, creatures: {}, level: 0 }) }),
  grade: { con: 1.1, sat: 1.3 },
  shots: [
    { d: 12, each: (s, u, lt) => stage(s, lt), cam: dolly({ p: [-0.4, 0.78, 2.15], t: [0, 0.52, 0], fov: 44 }, { p: [-0.1, 0.66, 1.95], t: [0, 0.5, 0], fov: 44 }, 'lin') },
    { d: 7.5, each: (s, u, lt) => stage(s, 12 + lt), cam: dolly({ p: [0.4, 0.55, 1.8], t: [0, 0.52, 0], fov: 46 }, { p: [0.1, 0.55, 1.65], t: [0, 0.52, 0], fov: 46 }, 'lin') },
    { d: 11, each: (s, u, lt) => stage(s, 19.5 + lt), cam: dolly({ p: [-0.55, 0.72, 1.25], t: [-0.35, 0.52, 0], fov: 46 }, { p: [0.4, 0.6, 1.45], t: [0.15, 0.45, 0], fov: 46 }, 'lin') },
    { d: 6.5, each: (s, u, lt) => stage(s, 30.5 + lt), cam: dolly({ p: [0.1, 0.62, 1.75], t: [0, 0.5, 0], fov: 46 }, { p: [-0.15, 0.58, 1.45], t: [-0.1, 0.5, 0], fov: 46 }, 'lin') },
    { d: 8, each: (s, u, lt) => stage(s, 37 + lt), cam: breathe(dolly({ p: [-0.4, 0.62, 1.05], t: [-0.32, 0.52, 0], fov: 46 }, { p: [-0.1, 0.66, 2.05], t: [0, 0.51, 0], fov: 44 }), 0.004) },
  ],
  lines: [],
};
