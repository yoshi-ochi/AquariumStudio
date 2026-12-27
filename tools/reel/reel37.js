/**
 * Day 36 のリール「深海の光る魚」（台本は docs/sns/reel-37.md）。展示水槽（幅 200cm）。大きさは実物の比ではない。回の文は exhibitDays.json。
 * 使い方：const { createReel } = await import('/tools/reel/reel37.js'); createReel().capture('d36/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import { sandy } from './exhibitLayouts.js';
import DAYS from './exhibitDays.json';

export { DURATION };

export function createReel({ cover = false } = {}) {
  return createExhibit({
    coverMode: cover,
    dims: { w: 200, h: 100, d: 110 },
    objects: sandy(2.0, 1.1, { seed: 31, rocks: ['rock50_dark', 'rock30_dark'], n: 2 }),
    bg: { top: '#050f24', bottom: '#010308', glow: [40, 90, 200] },
    back: ['#0a2a58', '#010510'],
    wall: ['#12305a', '#020409'],
    dim: 0.6,
    lines: DAYS['36'].lines,
    subjects: [
      { id: 'houraieso', sc: 1, at: [-0.6, 0.45, -0.1], vel: [0.05, 0, 0], bob: 0.02, n: 240, spread: 0.36, size: 0.035, shot: { mode: 'out', frame: 0.72, gap: 0.3, side: 0.25, camUp: 0, drift: 0.2 } },
      { id: 'mitsumatayariuo', sc: 1, at: [-0.3, 0.4, -0.3], vel: [0.05, 0, 0], bob: 0.02, n: 240, spread: 0.48, size: 0.035, shot: { mode: 'in', frame: 1.04, dist: 0.80, az: 0.4, sweep: -0.3, el: 0.1 } },
      { id: 'chochin', sc: 1, at: [-0.1, 0.5, -0.1], vel: [0.03, 0, 0], bob: 0.02, n: 240, spread: 0.48, size: 0.035, shot: { mode: 'out', frame: 0.96, gap: 0.3, side: -0.25, camUp: 0, drift: 0.2 } },
    ],
    wide: { z: 3.8, fov: 52, x0: -0.48, x1: 0.2, dz: 0.5 },
    cover: { z: 4.0, fov: 46, ty: 0.80 },
  });
}
