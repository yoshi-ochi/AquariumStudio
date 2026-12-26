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
    grade: { bri: 1.2, con: 1.1, sat: 1.35, vig: 0.5 },
    shots: [
      // 水槽のあいだの通路だけを歩く（輪の円柱は半径 6.5m に8本、10F の円柱は四隅 8m）
      { d: 9, on: at(11), cam: walk([4.6, 11.1, [0, 1.9, 0]], [1.88, 4.53, [0, 2, 0]]), fade: [0, 0.6] },
      { d: 9, on: at(11), cam: walk([-10.9, 12, [-13.3, 1.5, 5.6]], [-10.3, 4.9, [-13.6, 1.4, 4.4]]), fade: [0.6, 0.6] },
      { d: 9, on: at(10), cam: walk([1, 11.8, [0, 2.6, 0]], [1, 4.9, [0, 2.9, 0]]), fade: [0.6, 0.6] },
      { d: 9, on: at(10), cam: walk([5.2, 0, [1.5, 3, -2]], [3, -5.4, [0, 3.2, 0]]), fade: [0.6, 0.6] },
      { d: 9, on: at(11), cam: walk([1.9, 4.4, [0, 2.35, 0]], [-1.7, 4.4, [0, 2.45, 0]]), fade: [0.6, 0] },
    ],
    lines: [],
  },
];
