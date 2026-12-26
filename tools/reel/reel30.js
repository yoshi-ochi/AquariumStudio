/**
 * Day 29 のリール「ウミガメの仲間」（台本は docs/sns/reel-30.md）。展示水槽（幅 240cm）。大きさは実物の比ではない。回の文は exhibitDays.json。
 * 使い方：const { createReel } = await import('/tools/reel/reel30.js'); createReel().capture('d29/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import { rocky } from './exhibitLayouts.js';
import DAYS from './exhibitDays.json';

export { DURATION };

export function createReel({ cover = false } = {}) {
  return createExhibit({
    coverMode: cover,
    dims: { w: 240, h: 110, d: 120 },
    objects: rocky(2.4, 1.2, { seed: 24, rocks: ['rock50', 'rock30', 'rock10'], flora: [['sinularia', -0.7, 1.4], ['acropora', 0.75, 1.2]] }),
    bg: { top: '#0b3a5c', bottom: '#02101e', glow: [70, 190, 255] },
    back: ['#2aa6d8', '#08304a'],
    wall: ['#2f86b0', '#050c14'],
    dim: 0.5,
    lines: DAYS['29'].lines,
    subjects: [
      { id: 'akaumigame', sc: 0.556, at: [-0.8, 0.45, -0.1], vel: [0.08, 0, 0], bob: 0.02, n: 360, spread: 0.60, size: 0.05, shot: { mode: 'out', frame: 0.7, gap: 0.4, side: 0.25, camUp: 0, drift: 0.2 } },
      { id: 'aoumigame', sc: 0.5, at: [-0.5, 0.4, -0.3], vel: [0.08, 0, 0], bob: 0.02, n: 360, spread: 0.60, size: 0.05, shot: { mode: 'in', frame: 0.75, dist: 0.65, az: 0.4, sweep: -0.3, el: 0.1 } },
      { id: 'osagame', sc: 0.35, at: [-0.3, 0.5, -0.1], vel: [0.07, 0, 0], bob: 0.02, n: 360, spread: 0.80, size: 0.05, shot: { mode: 'out', frame: 0.98, gap: 0.4, side: -0.25, camUp: 0, drift: 0.2 } },
    ],
    wide: { z: 4.4, fov: 52, x0: -0.64, x1: 0.2, dz: 0.5 },
    cover: { z: 4.6, fov: 46, ty: 0.85 },
  });
}
