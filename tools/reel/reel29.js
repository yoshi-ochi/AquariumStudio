/**
 * Day 28 のリール「イルカの仲間」（台本は docs/sns/reel-29.md）。展示水槽（幅 300cm）。大きさは実物の比ではない。回の文は exhibitDays.json。
 * 使い方：const { createReel } = await import('/tools/reel/reel29.js'); createReel().capture('d28/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import { rocky } from './exhibitLayouts.js';
import DAYS from './exhibitDays.json';

export { DURATION };

export function createReel({ cover = false } = {}) {
  return createExhibit({
    coverMode: cover,
    dims: { w: 300, h: 140, d: 140 },
    objects: rocky(3.0, 1.4, { seed: 23, rocks: ['rock100_gray', 'rock50_gray', 'rock30_gray'] }),
    bg: { top: '#1c4a68', bottom: '#050f1a', glow: [170, 220, 255] },
    back: ['#6fc4e8', '#0e3c5c'],
    wall: ['#6aa6c4', '#06101a'],
    dim: 0.5,
    lines: DAYS['28'].lines,
    subjects: [
      { id: 'bandou', sc: 0.25, at: [-1, 0.55, -0.1], vel: [0.1, 0, 0], bob: 0.02, n: 360, spread: 0.80, size: 0.05, shot: { mode: 'out', frame: 0.98, gap: 0.4, side: 0.25, camUp: 0, drift: 0.2 } },
      { id: 'shiroiruka', sc: 0.2, at: [-0.7, 0.5, -0.3], vel: [0.1, 0, 0], bob: 0.02, n: 360, spread: 0.80, size: 0.05, shot: { mode: 'in', frame: 1.2, dist: 0.65, az: 0.4, sweep: -0.3, el: 0.1 } },
      { id: 'sunameri', sc: 0.324, at: [-0.3, 0.6, -0.1], vel: [0.09, 0, 0], bob: 0.02, n: 360, spread: 0.66, size: 0.05, shot: { mode: 'out', frame: 0.77, gap: 0.4, side: -0.25, camUp: 0, drift: 0.2 } },
    ],
    wide: { z: 5.3, fov: 52, x0: -0.80, x1: 0.2, dz: 0.5 },
    cover: { z: 5.5, fov: 46, ty: 1.00 },
  });
}
