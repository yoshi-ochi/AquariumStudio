/**
 * Day 27 のリール「ヤッコの仲間」（台本は docs/sns/reel-28.md）。展示水槽（幅 150cm）。大きさは実物の比ではない。回の文は exhibitDays.json。
 * 使い方：const { createReel } = await import('/tools/reel/reel28.js'); createReel().capture('d27/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import { rocky } from './exhibitLayouts.js';
import DAYS from './exhibitDays.json';

export { DURATION };

export function createReel({ cover = false } = {}) {
  return createExhibit({
    coverMode: cover,
    dims: { w: 150, h: 80, d: 70 },
    objects: rocky(1.5, 0.7, { seed: 22, rocks: ['rock50', 'rock30', 'rock10'], flora: [['acropora', -0.7, 1.3], ['tosaka', 0.75, 1.3, 5], ['euphyllia', 0.0, 1.2, 3]] }),
    bg: { top: '#0b3a5c', bottom: '#02101e', glow: [70, 190, 255] },
    back: ['#2aa6d8', '#08304a'],
    wall: ['#2f86b0', '#050c14'],
    dim: 0.5,
    lines: DAYS['27'].lines,
    subjects: [
      { id: 'somewakeyakko', sc: 1.667, at: [-0.35, 0.3, -0.05], vel: [0.015, 0, 0], bob: 0.02, n: 240, spread: 0.25, size: 0.035, shot: { mode: 'out', frame: 0.48, gap: 0.3, side: 0.25, camUp: 0, drift: 0.2 } },
      { id: 'ruriyakko', sc: 2, at: [-0.05, 0.35, -0.12], vel: [0.015, 0, 0], bob: 0.02, n: 240, spread: 0.25, size: 0.035, shot: { mode: 'in', frame: 0.52, dist: 0.40, az: 0.4, sweep: -0.3, el: 0.1 } },
      { id: 'flameangel', sc: 2, at: [0.15, 0.3, -0.05], vel: [0.012, 0, 0], bob: 0.02, n: 240, spread: 0.25, size: 0.035, shot: { mode: 'out', frame: 0.48, gap: 0.3, side: -0.25, camUp: 0, drift: 0.2 } },
    ],
    wide: { z: 3.0, fov: 52, x0: -0.28, x1: 0.2, dz: 0.5 },
    cover: { z: 3.2, fov: 46, ty: 0.70 },
  });
}
