/**
 * Day 37 のリール「ペンギンの仲間」（台本は docs/sns/reel-38.md）。展示水槽（幅 260cm）。大きさは実物の比ではない。回の文は exhibitDays.json。
 * 使い方：const { createReel } = await import('/tools/reel/reel38.js'); createReel().capture('d37/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import { rocky } from './exhibitLayouts.js';
import DAYS from './exhibitDays.json';

export { DURATION };

export function createReel({ cover = false } = {}) {
  return createExhibit({
    coverMode: cover,
    dims: { w: 260, h: 110, d: 130 },
    objects: rocky(2.6, 1.3, { seed: 32, rocks: ['rock100_gray', 'rock50_gray', 'rock30_gray'] }),
    bg: { top: '#1c4a68', bottom: '#050f1a', glow: [170, 220, 255] },
    back: ['#6fc4e8', '#0e3c5c'],
    wall: ['#6aa6c4', '#06101a'],
    dim: 0.5,
    lines: DAYS['37'].lines,
    subjects: [
      { id: 'emperorpenguin', sc: 0.5, at: [-0.9, 0.45, -0.1], vel: [0.09, 0, 0], bob: 0.02, n: 360, spread: 0.72, size: 0.05, shot: { mode: 'out', frame: 0.84, gap: 0.4, side: 0.25, camUp: 0, drift: 0.2 } },
      { id: 'kingpenguin', sc: 0.526, at: [-0.6, 0.4, -0.3], vel: [0.09, 0, 0], bob: 0.02, n: 360, spread: 0.60, size: 0.05, shot: { mode: 'in', frame: 0.75, dist: 0.65, az: 0.4, sweep: -0.3, el: 0.1 } },
      { id: 'humboldt', sc: 0.615, at: [-0.2, 0.45, -0.1], vel: [0.1, 0, 0], bob: 0.02, n: 240, spread: 0.48, size: 0.035, shot: { mode: 'out', frame: 0.96, gap: 0.3, side: -0.25, camUp: 0, drift: 0.2 } },
    ],
    wide: { z: 4.7, fov: 52, x0: -0.72, x1: 0.2, dz: 0.5 },
    cover: { z: 4.9, fov: 46, ty: 0.85 },
  });
}
