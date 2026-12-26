/**
 * Day 35 のリール「アマゾンの主役たち」（台本は docs/sns/reel-36.md）。展示水槽（幅 220cm）。大きさは実物の比ではない。回の文は exhibitDays.json。
 * 使い方：const { createReel } = await import('/tools/reel/reel36.js'); createReel().capture('d35/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import { river } from './exhibitLayouts.js';
import DAYS from './exhibitDays.json';

export { DURATION };

export function createReel({ cover = false } = {}) {
  return createExhibit({
    coverMode: cover,
    dims: { w: 220, h: 100, d: 110 },
    objects: river(2.2, 1.1, { seed: 30, wood: 'bigwood_root' }),
    bg: { top: '#16402a', bottom: '#030d08', glow: [110, 220, 120] },
    back: ['#3f9a5a', '#0a2a18'],
    wall: ['#3a8a56', '#050e08'],
    dim: 0.5,
    lines: DAYS['35'].lines,
    subjects: [
      { id: 'arapaima', sc: 0.28, at: [-0.8, 0.4, -0.1], vel: [0.07, 0, 0], bob: 0.02, n: 360, spread: 0.80, size: 0.05, shot: { mode: 'out', frame: 0.98, gap: 0.4, side: 0.25, camUp: 0, drift: 0.2 } },
      { id: 'denkiunagi', sc: 0.3, at: [-0.5, 0.2, -0.3], vel: [0.05, 0, 0], bob: 0.02, n: 360, spread: 0.72, size: 0.05, shot: { mode: 'in', frame: 0.9, dist: 0.65, az: 0.4, sweep: -0.3, el: 0.1 } },
      { id: 'piranha', sc: 0.833, at: [-0.1, 0.35, -0.1], vel: [0.08, 0, 0], bob: 0.02, n: 240, spread: 0.30, size: 0.035, shot: { mode: 'out', frame: 0.6, gap: 0.3, side: -0.25, camUp: 0, drift: 0.2 } },
    ],
    wide: { z: 4.1, fov: 52, x0: -0.64, x1: 0.2, dz: 0.5 },
    cover: { z: 4.3, fov: 46, ty: 0.80 },
  });
}
