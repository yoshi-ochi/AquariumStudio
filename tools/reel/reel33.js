/**
 * Day 32 のリール「小さな擬態の達人」（台本は docs/sns/reel-33.md）。展示水槽（幅 130cm）。大きさは実物の比ではない。回の文は exhibitDays.json。
 * 使い方：const { createReel } = await import('/tools/reel/reel33.js'); createReel().capture('d32/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import { rocky } from './exhibitLayouts.js';
import DAYS from './exhibitDays.json';

export { DURATION };

export function createReel({ cover = false } = {}) {
  return createExhibit({
    coverMode: cover,
    dims: { w: 130, h: 70, d: 60 },
    objects: rocky(1.3, 0.6, { seed: 27, rocks: ['rock50', 'rock30', 'rock10'], flora: [['xenia', -0.7, 1.3], ['discosoma', 0.75, 1.3, 4]] }),
    bg: { top: '#0b3a5c', bottom: '#02101e', glow: [70, 190, 255] },
    back: ['#2aa6d8', '#08304a'],
    wall: ['#2f86b0', '#050c14'],
    dim: 0.5,
    lines: DAYS['32'].lines,
    subjects: [
      { id: 'mimicoctopus', sc: 0.5, at: [-0.3, 0.06, 0.18], vel: [0.015, 0, 0], bob: 0, n: 240, spread: 0.36, size: 0.035, shot: { mode: 'out', frame: 0.72, gap: 0.3, side: 0.25, camUp: 0.08, drift: 0.2 } },
      { id: 'mejirodako', sc: 1, at: [0, 0.04, 0.18], vel: [0.012, 0, 0], bob: 0, n: 240, spread: 0.25, size: 0.035, shot: { mode: 'out', frame: 0.48, gap: 0.3, side: -0.25, camUp: 0.08, drift: 0.2 } },
      { id: 'mimiika', sc: 2.4, at: [0.25, 0.1, 0.18], vel: [0.01, 0, 0], bob: 0.02, n: 240, spread: 0.25, size: 0.035, shot: { mode: 'out', frame: 0.35, gap: 0.3, side: -0.25, camUp: 0, drift: 0.2 } },
    ],
    wide: { z: 3.0, fov: 52, x0: -0.24, x1: 0.2, dz: 0.5 },
    cover: { z: 3.2, fov: 46, ty: 0.65 },
  });
}
