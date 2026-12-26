/**
 * Day 23 のリール「ほりの中の爬虫類：ヒョウモントカゲモドキ・ケヅメリクガメ・イリエワニ」（台本は docs/sns/reel-24.md）。展示水槽（幅 200cm）。大きさは実物の比ではない。
 * 使い方：const { createReel } = await import('/tools/reel/reel24.js'); createReel().capture('d23/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import DAYS from './exhibitDays.json';
import { rocky } from './exhibitLayouts.js';

export { DURATION };

export function createReel({ cover = false } = {}) {
  const dims = { w: 200, h: 90, d: 110 };
  return createExhibit({
    coverMode: cover,
    dims,
    objects: rocky(2.0, 1.1, { seed: 8, rocks: ['rock50_brown', 'rock30_brown', 'rock30'], flora: [['tosaka', -0.7, 1.0, 4], ['junceella', 0.75, 1.0, 5]] }),
    bg: { top: '#3a2a12', bottom: '#0d0803', glow: [230, 170, 90] },
    back: ['#b07a3c', '#3a240c'],
    wall: ['#a06a2c', '#0c0804'],
    dim: 0.5,
    lines: DAYS['23'].lines,
    subjects: [
      { id: 'leopa', sc: 1.7, at: [-0.3, 0.03, 0.05], vel: [0.03, 0, 0], bob: 0, n: 240, spread: 0.4, size: 0.04, shot: { mode: 'in', frame: 0.5, dist: 0.5, az: 0.4, sweep: -0.3, el: 0.12 } },
      { id: 'kezume', sc: 0.6, at: [-0.5, 0.05, 0.15], vel: [0.025, 0, 0], bob: 0, n: 280, spread: 0.5, size: 0.04, shot: { mode: 'out', frame: 0.6, gap: 0.35, side: 0.3, camUp: 0.05, drift: 0.2 } },
      { id: 'saltwatercroc', sc: 0.1, at: [0.25, 0.06, -0.05], vel: [0.03, 0, 0], bob: 0, n: 300, spread: 0.6, size: 0.05, shot: { mode: 'out', frame: 0.8, gap: 0.4, side: -0.3, camUp: 0.05, drift: 0.2 } },
    ],
    wide: { z: 3.4, fov: 54, x0: -0.5, x1: 0.2, dz: 0.5 },
    cover: { z: 3.5, fov: 46, ty: 0.6 },
  });
}
