/** 作品ではない、動きと見た目の確認用（開発用）。/probe/90・91・92 で見る */
import { makeTank } from '../sets.js';
import { breathe, dolly, follow, nearGlass } from '../kit.js';
import { riverBank } from './scapes.js';
import { reefSlope } from '../../reel/xTanks.js';

const swim = (m, f) => m.pose.b * 100 + nearGlass(m, f);
const herp = (id) => ({ d: 9, set: id, make: () => follow({ id, pick: nearGlass, rel: false, front: true, d: [1.8, 1.5], az: [-15, 15], el: 6, fov: 46 }) });
const shore = (id, n) => makeTank({ spec: 'mammal', look: { sand: { on: true, type: 'gravel', depth: 0.05 }, light: { on: true, type: 'pendant', color: '#fff4e0', intensity: 1.6 } }, creatures: { [id]: n }, water: 'cold', layout: riverBank, clear: false, room: { hemi: 1.9, key: 1.6 } });

export const CHECK = [
  {
    id: '90-herps', pre: 20, lines: [],
    sets: () => ({ ookawauso: shore('ookawauso', 3), saltwatercroc: shore('saltwatercroc', 2), amerikabiibaa: shore('amerikabiibaa', 2) }),
    shots: [{ d: 18, set: 'ookawauso', make: () => follow({ id: 'ookawauso', pick: swim, rel: false, front: true, d: [2.4, 2], az: [-15, 15], el: 2, fov: 50 }) }, herp('saltwatercroc'), herp('amerikabiibaa'), { ...herp('ookawauso'), d: 9 }],
  },
  {
    id: '91-surface', pre: 8, lines: [],
    sets: () => ({ a: makeTank({ spec: { shape: 'box', w: 400, h: 150, d: 200 }, look: { sand: { on: true, type: 'coral', depth: 0.08 }, light: { on: true, type: 'pendant', color: '#eaf4ff', intensity: 1 } }, creatures: { kiirohagi: 12, nanyouhagi: 6 }, layout: reefSlope, haze: 1 }) }),
    shots: [
      { d: 15, cam: breathe(dolly({ p: [0, 2.6, 3.4], t: [0, 1, 0], fov: 50 }, { p: [1, 2.2, 3], t: [0, 1, 0], fov: 50 })) },
      { d: 15, cam: breathe(dolly({ p: [0, 1.5, 3.6], t: [0, 0.9, 0], fov: 50 }, { p: [1.5, 1.0, 3], t: [0, 0.8, 0], fov: 50 })) },
      { d: 15, cam: breathe(dolly({ p: [0, 0.7, 2.6], t: [0, 1, 0], fov: 60 }, { p: [0, 0.5, 0.6], t: [0, 1.4, -0.6], fov: 70 })) },
    ],
  },
];
