/**
 * Day 40 のリール「ふしぎなクラゲ」（台本は docs/sns/reel-41.md）。展示水槽（幅 150cm）。大きさは実物の比ではない。回の文は exhibitDays.json。
 * 使い方：const { createReel } = await import('/tools/reel/reel41.js'); createReel().capture('d40/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import { sandy } from './exhibitLayouts.js';
import DAYS from './exhibitDays.json';

export { DURATION };

export function createReel({ cover = false } = {}) {
  return createExhibit({
    coverMode: cover,
    dims: { w: 150, h: 110, d: 70 },
    objects: sandy(1.5, 0.7, { seed: 35, rocks: ['rock50_dark', 'rock30_dark'], n: 2 }),
    bg: { top: '#050f24', bottom: '#010308', glow: [40, 90, 200] },
    back: ['#0a2a58', '#010510'],
    wall: ['#12305a', '#020409'],
    dim: 0.8,
    lines: DAYS['40'].lines,
    subjects: [
      { id: 'benikurage', sc: 12, at: [-0.35, 0.4, -0.05], vel: [0, 0, 0], bob: 0.02, n: 240, spread: 0.25, size: 0.035, shot: { mode: 'out', frame: 0.35, gap: 0.3, side: 0.25, camUp: 0, drift: 0.2 } },
      { id: 'owankurage', sc: 2, at: [-0.05, 0.5, -0.15], vel: [0, 0, 0], bob: 0.02, n: 240, spread: 0.36, size: 0.035, shot: { mode: 'in', frame: 0.78, dist: 0.60, az: 0.4, sweep: -0.3, el: 0.1 } },
      { id: 'echizenkurage', sc: 0.275, at: [0.25, 0.5, -0.05], vel: [0, 0, 0], bob: 0.02, n: 360, spread: 0.66, size: 0.05, shot: { mode: 'out', frame: 0.77, gap: 0.4, side: -0.25, camUp: 0, drift: 0.2 } },
    ],
    wide: { z: 3.0, fov: 52, x0: -0.28, x1: 0.2, dz: 0.5 },
    cover: { z: 3.2, fov: 46, ty: 0.85 },
  });
}
