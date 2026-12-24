/** 館内を歩いて撮る回（開発用）。見本の水族館の 11F（円柱が輪に並ぶ部屋）と 10F（直径8mの円柱） */
import { breathe, dolly } from '../kit.js';

const EYE = 1.5;
/** 部屋の真ん中を原点にした座標で書く */
const shift = (c) => (u, dt, s, lt) => {
  const v = c(u, dt, s, lt);
  const mv = ([x, y, z]) => [x + s.at.x, y, z + s.at.z];
  return { ...v, p: mv(v.p), t: mv(v.t) };
};
/** 足音に合わせた、ごくわずかな上下 */
const walk = (a, b, fov = 64) => shift(breathe(dolly({ p: [a[0], EYE, a[1]], t: a[2], fov }, { p: [b[0], EYE, b[1]], t: b[2], fov }, 'lin'), 0.012));
const at = (floor) => (s) => {
  s.go(floor);
  s.app.frame(1 / 30, performance.now() / 1000);
};

export const HALL = [
  {
    id: '09-yoru', hall: true, pre: 1,
    sets: async () => ({ a: await (await import('../hallSet.js')).makeHall() }),
    grade: { con: 1.15, sat: 1.4, vig: 0.6 },
    shots: [
      { d: 9, on: at(11), cam: walk([0, 12, [0, 1.9, 0]], [0, 4.9, [0, 2, 0]]), fade: [0, 0.6] },
      { d: 9, on: at(11), cam: walk([-11.5, 8, [-13.6, 1.5, 4]], [-11.5, 1, [-13.6, 1.5, -5]]), fade: [0.6, 0.6] },
      { d: 9, on: at(10), cam: walk([10.5, 11, [0, 2.8, 0]], [5.6, 6.2, [0, 2.9, 0]]), fade: [0.6, 0.6] },
      { d: 9, on: at(10), cam: walk([5.2, 0, [1.5, 3, -2]], [3, -5.4, [0, 3.2, 0]]), fade: [0.6, 0.6] },
      { d: 9, on: at(10), cam: walk([-6.5, -10.4, [-9, 1.7, -13]], [0.5, -10.2, [7, 1.7, -13]]), fade: [0.6, 0] },
    ],
    lines: [],
  },
];
