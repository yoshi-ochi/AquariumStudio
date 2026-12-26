/**
 * Day 30 のリール「サメの仲間」（台本は docs/sns/reel-31.md）。展示水槽（幅 280cm）。大きさは実物の比ではない。回の文は exhibitDays.json。
 * 使い方：const { createReel } = await import('/tools/reel/reel31.js'); createReel().capture('d30/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import { sandy } from './exhibitLayouts.js';
import DAYS from './exhibitDays.json';

export { DURATION };

export function createReel({ cover = false } = {}) {
  return createExhibit({
    coverMode: cover,
    dims: { w: 280, h: 130, d: 150 },
    objects: sandy(2.8, 1.5, { seed: 25, rocks: ['rock100', 'rock50_dark'], n: 3 }),
    bg: { top: '#06183a', bottom: '#01040c', glow: [50, 110, 230] },
    back: ['#0e4f92', '#03142c'],
    wall: ['#16407a', '#02050a'],
    dim: 0.5,
    lines: DAYS['30'].lines,
    subjects: [
      { id: 'hohojirozame', sc: 0.16, at: [-1, 0.55, -0.1], vel: [0.1, 0, 0], bob: 0.02, n: 360, spread: 0.80, size: 0.05, shot: { mode: 'out', frame: 1.12, gap: 0.4, side: 0.25, camUp: 0, drift: 0.2 } },
      { id: 'shirowani', sc: 0.24, at: [-0.5, 0.4, -0.3], vel: [0.09, 0, 0], bob: 0.02, n: 360, spread: 0.72, size: 0.05, shot: { mode: 'in', frame: 0.9, dist: 0.65, az: 0.4, sweep: -0.3, el: 0.1 } },
      { id: 'torafuzame', sc: 0.22, at: [0, 0.08, 0.45], vel: [0.03, 0, 0], bob: 0, n: 360, spread: 0.66, size: 0.05, shot: { mode: 'out', frame: 0.77, gap: 0.4, side: -0.25, camUp: 0.08, drift: 0.2 } },
    ],
    wide: { z: 5.0, fov: 52, x0: -0.80, x1: 0.2, dz: 0.5 },
    cover: { z: 5.2, fov: 46, ty: 0.95 },
  });
}
