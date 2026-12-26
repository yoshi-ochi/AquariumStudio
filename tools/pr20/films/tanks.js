/** 大きな水槽で撮る回（開発用） */
import { makeTank } from '../sets.js';
import { breathe, cue, dolly, follow, nearGlass, orbit, watch } from '../kit.js';
import { amazonBank, reefSlope, tunnelBanks } from '../../reel/xTanks.js';
import { abyss } from './scapes.js';

const BLUE = { back: { color: '#1a6fd0', alpha: 1 }, left: { color: '#1c78dc', alpha: 1 }, right: { color: '#1c78dc', alpha: 1 } };
const BIG = [-19, 19, 4.2, 9, -6, 15]; // 40m 水槽。岩の斜面より上に置き、手前はガラスの外（観覧側）まで下がれる
const BLACK = { back: { color: '#010206', alpha: 1 }, sand: { on: false }, caustics: false, frame: false };

const deepTank = (creatures) => makeTank({ spec: { shape: 'box', w: 600, h: 400, d: 300 }, black: true, look: { back: { color: '#01040c', alpha: 1 }, left: { color: '#01040c', alpha: 1 }, right: { color: '#01040c', alpha: 1 }, sand: { on: true, type: 'black', depth: 0.05 }, caustics: false, light: { on: true, type: 'rim', color: '#2f5fc0', intensity: 0.8 } }, creatures, layout: abyss, room: { hemi: 0.18, key: 0.15, floor: null } });

/** トンネルの中を 0.8m/秒で歩く。a・b：見る向き（始め・終わり） */
const tunnelWalk = (z, a, b) => breathe(dolly({ p: [0, 1.5, z], t: [a[0], 1.5 + a[1], z + a[2]], fov: 74 }, { p: [0, 1.5, z - 7.2], t: [b[0], 1.5 + b[1], z - 7.2 + b[2]], fov: 74 }, 'lin'));

export const TANKS = [
  {
    id: '03-jinbei', pre: 15,
    sets: () => ({ a: makeTank({ spec: { shape: 'box', w: 4000, h: 1000, d: 2000 }, look: { ...BLUE, sand: { on: true, type: 'coral', depth: 0.1 }, light: { on: true, type: 'rim', color: '#8fc6ff', intensity: 3.8 } }, creatures: { jinbei: 2, manta: 2, gingame: 60, madaraotobi: 6, hammer: 4, kiirohagi: 14 }, layout: reefSlope }) }),
    grade: { con: 1.2, sat: 1.45 },
    shots: [
      { d: 8, make: () => breathe(watch({ id: 'jinbei', p: [[-3, 1.6, 15.5], [2, 1.6, 13.6]], fov: 64, lag: 1.5 })) },
      { d: 8, make: () => follow({ id: 'jinbei', pick: nearGlass, d: [9, 7.5], az: [35, 60], el: -4, fov: 58, front: true, fill: 1.5, keep: BIG }) },
      { d: 11, on: (s) => cue(s, 'jinbei', 1, 'stand'), make: () => follow({ id: 'jinbei', i: 1, d: [11, 9.5], az: [80, 55], el: -4, fov: 58, front: true, fill: 1.3, keep: BIG }) },
      { d: 7, make: () => follow({ id: 'jinbei', pick: nearGlass, d: 7, az: [10, 30], el: 0, fov: 56, front: true, fill: 1.9, keep: BIG }) },
      { d: 11, make: () => breathe(watch({ id: 'jinbei', p: [[2, 1.6, 13], [-2, 1.6, 16]], fov: 66, home: [0, 5, 0], mix: 0.7 })) },
    ],
    lines: [],
  },
  {
    id: '04-jelly', pre: 25,
    sets: () => ({
      a: makeTank({ spec: { shape: 'box', w: 400, h: 400, d: 220 }, black: true, look: { ...BLACK, left: { color: '#010206', alpha: 1 }, right: { color: '#010206', alpha: 1 }, light: { on: false } }, creatures: { mizukurage: 46 }, room: { hemi: 0.5, key: 0.5, floor: null } }),
      b: makeTank({ spec: { shape: 'box', w: 400, h: 400, d: 220 }, black: true, look: { ...BLACK, left: { color: '#010206', alpha: 1 }, right: { color: '#010206', alpha: 1 }, light: { on: false } }, creatures: { seanettle: 9, akakurage: 8 }, room: { hemi: 0.5, key: 0.5, floor: null } }),
      c: makeTank({ spec: { shape: 'box', w: 300, h: 300, d: 180 }, black: true, look: { ...BLACK, left: { color: '#010206', alpha: 1 }, right: { color: '#010206', alpha: 1 }, light: { on: false } }, creatures: { hanagasakurage: 4, takokurage: 12, bluejelly: 12 }, room: { hemi: 0.5, key: 0.5, floor: null } }),
    }),
    grade: { con: 1.12, sat: 1.3, vig: 0.55 },
    shots: [
      { d: 9, set: 'a', cam: orbit({ c: [0, 2, 0], r: [3.6, 3], az: [-10, 10], fov: 46, e: 'lin' }), fade: [0, 0.8] },
      { d: 9, set: 'b', cam: orbit({ c: [0, 2.1, 0], r: [2.6, 2.2], az: [12, -8], fov: 48, e: 'lin' }), fade: [0.8, 0.8] },
      { d: 9, set: 'c', cam: orbit({ c: [0, 1.6, 0], r: [2, 1.7], az: [-12, 8], fov: 46, e: 'lin' }), fade: [0.8, 0.8] },
      { d: 9, set: 'b', make: () => follow({ id: 'seanettle', i: 2, d: [1.1, 1.5], az: [20, 0], el: -12, rel: false, fov: 46, lag: 1.2 }), fade: [0.8, 0.8] },
      { d: 9, set: 'a', make: () => follow({ id: 'mizukurage', i: 5, d: [0.7, 2.6], az: [-20, 0], el: 6, rel: false, fov: 46, lag: 1 }), fade: [0.8, 0] },
    ],
    lines: [],
  },
  {
    id: '05-deep', pre: 25,
    sets: () => ({ a: deepTank({ chochin: 3, mendako: 7, demenigisu: 6, houraieso: 3, daiougusoku: 4 }), b: deepTank({ vampire: 4, ryugu: 1, houraieso: 3, demenigisu: 3 }) }),
    grade: { bri: 1.0, con: 1.2, sat: 1.25, vig: 0.7 },
    shots: [
      { d: 9, set: 'a', make: () => follow({ id: 'chochin', d: [0.6, 1.1], az: [20, 40], el: 6, fov: 42, rel: true }) },
      { d: 9, set: 'a', make: () => follow({ id: 'mendako', d: 0.6, az: [10, 40], el: 5, fov: 40, rel: false }) },
      { d: 9, set: 'b', make: () => follow({ id: 'vampire', d: 0.9, az: [-20, 20], el: -5, fov: 42, rel: false }) },
      { d: 9, set: 'b', make: () => follow({ id: 'ryugu', d: 3.4, az: [-10, 20], el: 0, up: 0.35, fov: 50, rel: false }) },
      { d: 9, set: 'a', make: () => follow({ id: 'demenigisu', d: [0.4, 0.8], az: [40, 70], el: 8, fov: 42 }) },
    ],
    lines: [],
  },
  {
    id: '10-tunnel', pre: 15,
    sets: () => ({ a: makeTank({ spec: { shape: 'tunnel', w: 1400, h: 600, d: 2400, r: 160 }, look: { left: BLUE.left, right: BLUE.right, sand: { on: true, type: 'coral', depth: 0.08 }, light: { on: true, type: 'tube', color: '#7fd0ff', intensity: 2.4 } }, creatures: { madaraotobi: 8, manta: 2, aoumigame: 4, gingame: 56, tsumaguro: 4, kiirohagi: 14, kingyohana: 26, napoleon: 1, shirowani: 2 }, layout: tunnelBanks, room: { hemi: 1.5, key: 1.3, bg: 0x0a3f86, size: [14, 24] } }) }),
    grade: { con: 1.2, sat: 1.4 },
    // 1回の歩きを、向きの違う5つのカットに分ける（出口の暗がりを正面に入れない）
    shots: [
      { d: 9, cam: tunnelWalk(12.5, [1.6, 1.5, -4], [-1.2, 1.7, -4]) },
      { d: 9, make: () => breathe(watch({ id: 'madaraotobi', i: 2, p: [[0, 1.5, 5], [0, 1.5, -2]], fov: 70, lag: 1.2, home: [0, 4, -4], mix: 0.75 })) },
      { d: 9, make: () => breathe(watch({ id: 'manta', i: 'near', p: [[0, 1.5, 2.5], [0, 1.5, -2.5]], fov: 72, lag: 1.4 })) },
      { d: 9, make: () => breathe(watch({ id: 'aoumigame', i: 'near', p: [[0, 1.5, -2], [0, 1.5, -2.8]], fov: 56, lag: 1.4 })) },
      { d: 9, cam: tunnelWalk(9, [-2, 1.2, -4], [0.6, 1.9, -4]) },
    ],
    lines: [],
  },
  {
    id: '14-amazon', pre: 15,
    sets: () => ({ a: makeTank({ spec: { shape: 'box', w: 800, h: 250, d: 250 }, look: { back: { color: '#101d10', alpha: 1 }, left: { color: '#1c2c15', alpha: 1 }, right: { color: '#1c2c15', alpha: 1 }, bottom: { color: '#2b2014', alpha: 1 }, sand: { on: true, type: 'soil', depth: 0.06 }, light: { on: true, type: 'pendant', color: '#ffe0a8', intensity: 1.4 } }, creatures: { arapaima: 2, redtail: 2, arowana: 4, polkadot: 3, piranha: 26, oscar: 5, angelfish: 12 }, layout: amazonBank }) }),
    grade: { con: 1.2, sat: 1.3 },
    shots: [
      { d: 9, cam: breathe(dolly({ p: [-3, 1.5, 3.2], t: [-1.5, 1.2, 0], fov: 60 }, { p: [1, 1.5, 3], t: [1, 1.2, 0], fov: 60 }, 'lin')) },
      { d: 9, make: () => follow({ id: 'arapaima', d: [3.2, 2.5], az: [-20, 10], el: 0, fov: 58, rel: false }) },
      { d: 9, on: (s) => cue(s, 'arapaima', 1, 'breathe'), make: () => follow({ id: 'arapaima', i: 1, d: 2.9, az: [15, 0], el: -3, fov: 58, rel: false }) },
      { d: 9, make: () => follow({ id: 'piranha', d: [2.4, 1.5], az: [-15, 15], el: 2, fov: 52, rel: false }) },
      { d: 9, cam: breathe(dolly({ p: [2.6, 1.5, 2.6], t: [1.4, 1.2, 0], fov: 62 }, { p: [-2, 1.5, 3.2], t: [-1, 1.2, 0], fov: 62 }, 'lin')) },
    ],
    lines: [],
  },
];
