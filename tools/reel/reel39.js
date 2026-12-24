/**
 * Day 38 のリール「冬のカニ」（台本は docs/sns/reel-39.md）。展示水槽（幅 180cm）。大きさは実物の比ではない。回の文は exhibitDays.json。
 * 使い方：const { createReel } = await import('/tools/reel/reel39.js'); createReel().capture('d38/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import { rocky } from './exhibitLayouts.js';
import DAYS from './exhibitDays.json';

export { DURATION };

export function createReel({ cover = false } = {}) {
  return createExhibit({
    coverMode: cover,
    dims: { w: 180, h: 90, d: 100 },
    objects: rocky(1.8, 1.0, { seed: 33, rocks: ['rock50_gray', 'rock30_gray', 'rock10_gray'] }),
    bg: { top: '#1c4a68', bottom: '#050f1a', glow: [170, 220, 255] },
    back: ['#6fc4e8', '#0e3c5c'],
    wall: ['#6aa6c4', '#06101a'],
    dim: 0.5,
    lines: DAYS['38'].lines,
    subjects: [
      { id: 'zuwai', sc: 0.875, at: [-0.5, 0.05, 0.3], vel: [0.015, 0, 0], bob: 0, n: 240, spread: 0.42, size: 0.035, shot: { mode: 'out', frame: 0.84, gap: 0.3, side: 0.25, camUp: 0.08, drift: 0.2 } },
      { id: 'taraba', sc: 0.6, at: [-0.15, 0.06, 0.3], vel: [0.012, 0, 0], bob: 0, n: 360, spread: 0.72, size: 0.05, shot: { mode: 'out', frame: 0.84, gap: 0.4, side: -0.25, camUp: 0.08, drift: 0.2 } },
      { id: 'kegani', sc: 1.25, at: [0.3, 0.04, 0.3], vel: [0.01, 0, 0], bob: 0, n: 240, spread: 0.30, size: 0.035, shot: { mode: 'out', frame: 0.6, gap: 0.3, side: -0.25, camUp: 0.08, drift: 0.2 } },
    ],
    wide: { z: 3.5, fov: 52, x0: -0.40, x1: 0.2, dz: 0.5 },
    cover: { z: 3.7, fov: 46, ty: 0.75 },
  });
}
