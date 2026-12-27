/**
 * Day 33 のリール「甲殻類の変わり者」（台本は docs/sns/reel-34.md）。展示水槽（幅 150cm）。大きさは実物の比ではない。回の文は exhibitDays.json。
 * 使い方：const { createReel } = await import('/tools/reel/reel34.js'); createReel().capture('d33/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import { rocky } from './exhibitLayouts.js';
import DAYS from './exhibitDays.json';

export { DURATION };

export function createReel({ cover = false } = {}) {
  return createExhibit({
    coverMode: cover,
    dims: { w: 150, h: 80, d: 80 },
    objects: rocky(1.5, 0.8, { seed: 28, rocks: ['rock50', 'rock30', 'rock10'] }),
    bg: { top: '#050f24', bottom: '#010308', glow: [40, 90, 200] },
    back: ['#0a2a58', '#010510'],
    wall: ['#12305a', '#020409'],
    dim: 0.5,
    lines: DAYS['33'].lines,
    subjects: [
      { id: 'daiougusoku', sc: 0.875, at: [-0.35, 0.05, 0.24], vel: [0.015, 0, 0], bob: 0, n: 240, spread: 0.42, size: 0.035, shot: { mode: 'out', frame: 0.84, gap: 0.3, side: 0.25, camUp: 0.08, drift: 0.2 } },
      { id: 'yashigani', sc: 0.857, at: [-0.05, 0.05, 0.24], vel: [0.015, 0, 0], bob: 0, n: 240, spread: 0.36, size: 0.035, shot: { mode: 'out', frame: 0.72, gap: 0.3, side: -0.25, camUp: 0.08, drift: 0.2 } },
      { id: 'nishikiteppouebi', sc: 2.5, at: [0.25, 0.03, 0.24], vel: [0.008, 0, 0], bob: 0, n: 240, spread: 0.25, size: 0.035, shot: { mode: 'out', frame: 0.35, gap: 0.3, side: -0.25, camUp: 0.08, drift: 0.2 } },
    ],
    wide: { z: 3.0, fov: 52, x0: -0.28, x1: 0.2, dz: 0.5 },
    cover: { z: 3.2, fov: 46, ty: 0.70 },
  });
}
