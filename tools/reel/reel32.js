/**
 * Day 31 のリール「にょろにょろの仲間」（台本は docs/sns/reel-32.md）。展示水槽（幅 160cm）。大きさは実物の比ではない。回の文は exhibitDays.json。
 * 使い方：const { createReel } = await import('/tools/reel/reel32.js'); createReel().capture('d31/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import { sandy } from './exhibitLayouts.js';
import DAYS from './exhibitDays.json';

export { DURATION };

export function createReel({ cover = false } = {}) {
  return createExhibit({
    coverMode: cover,
    dims: { w: 160, h: 90, d: 90 },
    objects: sandy(1.6, 0.9, { seed: 26, rocks: ['rock50', 'rock30'], n: 3 }),
    bg: { top: '#0b3a5c', bottom: '#02101e', glow: [70, 190, 255] },
    back: ['#2aa6d8', '#08304a'],
    wall: ['#2f86b0', '#050c14'],
    dim: 0.5,
    lines: DAYS['31'].lines,
    subjects: [
      { id: 'hanahige', sc: 0.556, at: [-0.4, 0.2, 0.27], vel: [0, 0, 0], bob: 0.02, n: 360, spread: 0.60, size: 0.05, shot: { mode: 'out', frame: 0.7, gap: 0.4, side: 0.25, camUp: 0, drift: 0.2 } },
      { id: 'zebrautsubo', sc: 0.417, at: [-0.1, 0.08, 0.27], vel: [0.02, 0, 0], bob: 0, n: 360, spread: 0.60, size: 0.05, shot: { mode: 'out', frame: 0.7, gap: 0.4, side: -0.25, camUp: 0.08, drift: 0.2 } },
      { id: 'chinanago', sc: 0.857, at: [0.25, 0.15, 0.27], vel: [0, 0, 0], bob: 0, n: 240, spread: 0.36, size: 0.035, shot: { mode: 'out', frame: 0.72, gap: 0.3, side: -0.25, camUp: 0.08, drift: 0.2 } },
    ],
    wide: { z: 3.2, fov: 52, x0: -0.32, x1: 0.2, dz: 0.5 },
    cover: { z: 3.4, fov: 46, ty: 0.75 },
  });
}
