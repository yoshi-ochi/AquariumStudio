/** 小さめの水槽で撮る回（開発用） */
import { makeTank } from '../sets.js';
import { breathe, dolly, follow, inView, motions, nearGlass, orbit } from '../kit.js';
import { anemoneHill, coldRocks, gardenEels, riverBank, weedForest } from './scapes.js';
import { buildUp } from './timelapse.js';

const REEF_LIGHT = { on: true, type: 'pendant', color: '#eaf4ff', intensity: 1.0 };
const BLUE = { back: { color: '#0b4f96', alpha: 1 } };
const DARK = { back: { color: '#010206', alpha: 1 }, left: { color: '#010206', alpha: 1 }, right: { color: '#010206', alpha: 1 }, sand: { on: false }, caustics: false, light: { on: false } };
const scare = (s, id) => {
  const m = motions(s, id)[0];
  if (m?.col) m.col.scareT = 0;
};

/** 陸を歩いている個体／潜って泳いでいる個体（手前のガラスに近い順） */
const ashore = (m, f) => (f.position.y > 1.3 ? 100 : 0) + (inView(f, 0, 16, 1.6) ? 50 : 0) + nearGlass(m, f);
const diving = (m, f) => m.pose.b * 100 + (inView(f, 0, 2, 2) ? 60 : 0) + nearGlass(m, f);
const LAND = [-2.3, 2.3, 1.62, 3.4, -1.8, 6];
const POOL = [-2.3, 2.3, 0.25, 1.2, -1.8, 6];

export const SMALL = [
  {
    id: '07-chinanago', pre: 40,
    sets: () => ({ a: makeTank({ spec: { shape: 'box', w: 240, h: 90, d: 110 }, look: { ...BLUE, sand: { on: true, type: 'coral', depth: 0.14 }, light: REEF_LIGHT }, creatures: { chinanago: 62, nishikianago: 26, yashahaze: 2 }, layout: gardenEels }) }),
    exp: 0.9,
    grade: { con: 1.1, sat: 1.3 },
    shots: [
      { d: 9, cam: breathe(dolly({ p: [-0.6, 0.5, 1.7], t: [-0.2, 0.36, 0], fov: 42 }, { p: [0.1, 0.46, 1.25], t: [0, 0.34, 0], fov: 42 }, 'lin')) },
      { d: 9, each: (s, u, lt) => lt > 3 && !s.scared && ((s.scared = 1), scare(s, 'chinanago'), scare(s, 'nishikianago')), cam: breathe(dolly({ p: [0.1, 0.44, 1.2], t: [0, 0.33, 0], fov: 42 }, { p: [0, 0.4, 0.85], t: [0, 0.31, 0], fov: 42 }, 'lin')) },
      { d: 9, skip: 6, cam: breathe(dolly({ p: [-0.75, 0.24, 0.5], t: [0, 0.3, -0.05], fov: 46 }, { p: [-0.4, 0.27, 0.5], t: [0.2, 0.3, -0.05], fov: 46 }, 'lin')) },
      { d: 9, make: () => follow({ id: 'nishikianago', i: 4, d: [0.75, 0.55], az: [-15, 15], el: 10, up: 0.05, fov: 40, rel: false }) },
      { d: 9, cam: breathe(dolly({ p: [0.5, 0.36, 0.95], t: [0, 0.32, 0], fov: 46 }, { p: [-0.4, 0.5, 1.75], t: [-0.1, 0.36, 0], fov: 42 }, 'lin')) },
    ],
    lines: [],
  },
  buildUp,
  {
    id: '13-kakure', pre: 20,
    sets: () => ({ a: makeTank({ spec: { shape: 'box', w: 180, h: 70, d: 90 }, look: { ...BLUE, sand: { on: true, type: 'coral', depth: 0.05 }, light: REEF_LIGHT }, creatures: { kakure: 6, rurisuzume: 8, akanehanagoi: 10, nanyouhagi: 2, kiirohagi: 2, otohime: 2 }, layout: anemoneHill }) }),
    exp: 0.88,
    grade: { con: 1.1, sat: 1.3 },
    shots: [
      { d: 9, cam: breathe(dolly({ p: [-0.15, 0.55, 1.35], t: [0, 0.3, 0], fov: 40 }, { p: [0.05, 0.5, 0.85], t: [0, 0.29, 0], fov: 40 }, 'lin'), 0.004) },
      { d: 9, exp: 0.7, make: () => follow({ id: 'kakure', d: [0.42, 0.34], az: [-15, 20], el: 18, fov: 40, rel: false }) },
      { d: 9, exp: 0.76, make: () => follow({ id: 'kakure', i: 2, d: [0.36, 0.3], az: [30, 0], el: 14, fov: 42, rel: false }) },
      { d: 9, cam: breathe(orbit({ c: [0, 0.3, 0], r: 0.62, az: [-35, 35], y: [0.26, 0.2], fov: 42 }), 0.004) },
      { d: 9, cam: breathe(dolly({ p: [0.1, 0.5, 0.7], t: [0, 0.3, 0], fov: 40 }, { p: [-0.15, 0.55, 1.75], t: [0, 0.3, 0], fov: 42 }), 0.004) },
    ],
    lines: [],
  },
  {
    id: '15-clione', pre: 30,
    sets: () => ({
      a: makeTank({ spec: { shape: 'box', w: 60, h: 60, d: 40 }, black: true, look: DARK, water: 'cold', creatures: { clione: 34 }, room: { hemi: 0.6, key: 0.6, floor: null } }),
      b: makeTank({ spec: { shape: 'box', w: 90, h: 45, d: 45 }, look: { back: { color: '#2b7f92', alpha: 1 }, sand: { on: true, type: 'gravel', depth: 0.04 }, light: REEF_LIGHT }, water: 'cold', creatures: { fuusen: 12 }, layout: coldRocks, room: { hemi: 1.6 } }),
    }),
    grade: { con: 1.1, sat: 1.25 },
    shots: [
      { d: 9, set: 'a', cam: orbit({ c: [0, 0.39, 0], r: [0.52, 0.36], az: [-10, 10], fov: 36, e: 'lin' }) },
      { d: 9, set: 'a', make: () => follow({ id: 'clione', i: 3, d: [0.11, 0.09], az: [-20, 30], el: 8, fov: 40, rel: false, lag: 5 }) },
      { d: 9, set: 'b', make: () => follow({ id: 'fuusen', pick: nearGlass, d: [0.3, 0.2], az: [25, 45], el: 12, fov: 38, front: true }) },
      { d: 9, set: 'b', make: () => follow({ id: 'fuusen', i: 4, d: [0.26, 0.2], az: [30, 0], el: 16, fov: 40, rel: false }) },
      { d: 9, set: 'a', make: () => follow({ id: 'clione', i: 8, d: [0.1, 0.24], az: [20, -10], el: 8, fov: 40, rel: false, lag: 4 }) },
    ],
    lines: [],
  },
  {
    id: '16-kakurenbo', pre: 20,
    sets: () => ({ a: makeTank({ spec: { shape: 'box', w: 180, h: 100, d: 100 }, look: { back: { color: '#12525a', alpha: 1 }, sand: { on: true, type: 'fine', depth: 0.05 }, light: REEF_LIGHT }, creatures: { leafysea: 4, weedysea: 3, kamisoriuo: 5, tatsu: 6 }, layout: weedForest, room: { hemi: 1.7, ground: 0x6f8a86 } }) }),
    grade: { con: 1.08, sat: 1.25 },
    shots: [
      { d: 9, cam: breathe(dolly({ p: [-0.4, 0.55, 1.75], t: [-0.1, 0.45, 0], fov: 42 }, { p: [0.1, 0.55, 1.4], t: [0, 0.45, 0], fov: 42 }, 'lin'), 0.004) },
      { d: 9, make: () => follow({ id: 'leafysea', pick: nearGlass, d: [0.95, 0.6], az: [-15, 10], el: 6, fov: 42, rel: false }) },
      { d: 9, make: () => follow({ id: 'kamisoriuo', pick: nearGlass, d: [0.6, 0.38], az: [20, 0], el: 8, fov: 42, rel: false }) },
      { d: 9, make: () => follow({ id: 'tatsu', pick: nearGlass, d: [0.5, 0.3], az: [-10, 15], el: 14, fov: 40, rel: false }) },
      { d: 9, make: () => follow({ id: 'weedysea', pick: nearGlass, d: [0.7, 1.3], az: [15, -5], el: 6, fov: 42, rel: false }) },
    ],
    lines: [],
  },
  {
    id: '19-kawauso', pre: 30,
    sets: () => ({ a: makeTank({ spec: 'mammal', look: { back: { color: '#2f5a49', alpha: 1 }, left: { color: '#2f5a49', alpha: 1 }, right: { color: '#2f5a49', alpha: 1 }, sand: { on: true, type: 'gravel', depth: 0.05 }, light: { ...REEF_LIGHT, intensity: 1.6, color: '#fff4e0' } }, creatures: { kotsumekawauso: 6 }, water: 'cold', layout: riverBank, clear: false, room: { hemi: 1.9, ground: 0x7d8f80, key: 1.6, bg: 0x0a1612 } }) }),
    grade: { con: 1.08, sat: 1.25 },
    shots: [
      { d: 9, make: () => follow({ id: 'kotsumekawauso', pick: ashore, rel: false, keep: LAND, d: [1.8, 1.45], az: [-18, 18], el: 30, fov: 44 }) },
      { d: 5.4, make: () => follow({ id: 'kotsumekawauso', pick: diving, rel: false, keep: POOL, d: [2.4, 1.9], az: [15, -10], el: 2, fov: 46 }) },
      { d: 3.6, make: () => follow({ id: 'kotsumekawauso', pick: diving, rel: false, keep: POOL, d: [1.7, 1.5], az: [-20, -8], el: 4, fov: 44 }) },
      { d: 9, make: () => follow({ id: 'kotsumekawauso', pick: ashore, rel: false, keep: LAND, d: 1.45, az: [-12, -34], el: 30, fov: 44 }) },
      { d: 9, cam: breathe(dolly({ p: [-0.7, 2.95, 4.3], t: [1.05, 1.2, 0], fov: 48 }, { p: [0.7, 2.85, 3.7], t: [1.4, 1.2, 0], fov: 48 }, 'lin')) },
      { d: 9, make: () => follow({ id: 'kotsumekawauso', pick: diving, rel: false, keep: POOL, d: [1.9, 3], az: [-12, 12], el: 0, fov: 46 }) },
    ],
    lines: [],
  },
];
