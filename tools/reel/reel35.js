/**
 * Day 34 のリール「日本の川の魚」（台本は docs/sns/reel-35.md）。展示水槽（幅 200cm）。大きさは実物の比ではない。回の文は exhibitDays.json。
 * 使い方：const { createReel } = await import('/tools/reel/reel35.js'); createReel().capture('d34/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import { river } from './exhibitLayouts.js';
import DAYS from './exhibitDays.json';

export { DURATION };

export function createReel({ cover = false } = {}) {
  return createExhibit({
    coverMode: cover,
    dims: { w: 200, h: 90, d: 100 },
    objects: river(2.0, 1.0, { seed: 29 }),
    bg: { top: '#16402a', bottom: '#030d08', glow: [110, 220, 120] },
    back: ['#3f9a5a', '#0a2a18'],
    wall: ['#3a8a56', '#050e08'],
    dim: 0.5,
    lines: DAYS['34'].lines,
    subjects: [
      { id: 'ayu', sc: 1.5, at: [-0.6, 0.3, 0], vel: [0.1, 0, 0], bob: 0.02, n: 240, spread: 0.36, size: 0.035, shot: { mode: 'out', frame: 0.72, gap: 0.3, side: 0.25, camUp: 0, drift: 0.2 } },
      { id: 'iwana', sc: 1.167, at: [-0.35, 0.25, -0.2], vel: [0.06, 0, 0], bob: 0.02, n: 240, spread: 0.42, size: 0.035, shot: { mode: 'in', frame: 0.91, dist: 0.70, az: 0.4, sweep: -0.3, el: 0.1 } },
      { id: 'biwakoonamazu', sc: 0.5, at: [-0.15, 0.1, -0.1], vel: [0.04, 0, 0], bob: 0.02, n: 360, spread: 0.72, size: 0.05, shot: { mode: 'out', frame: 0.84, gap: 0.4, side: -0.25, camUp: 0, drift: 0.2 } },
    ],
    wide: { z: 3.8, fov: 52, x0: -0.48, x1: 0.2, dz: 0.5 },
    cover: { z: 4.0, fov: 46, ty: 0.75 },
  });
}
