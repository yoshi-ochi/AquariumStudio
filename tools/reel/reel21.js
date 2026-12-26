/**
 * Day 20 のリール「深海のサメ：ミツクリザメ・ラブカ・ヨロイザメ」（台本は docs/sns/reel-21.md）。暗い大水槽（幅 280cm）。大きさは実物の比ではない。
 * 使い方：const { createReel } = await import('/tools/reel/reel21.js'); createReel().capture('d20/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import DAYS from './exhibitDays.json';
import { sandy } from './exhibitLayouts.js';

export { DURATION };

export function createReel({ cover = false } = {}) {
  const dims = { w: 280, h: 130, d: 150 };
  return createExhibit({
    coverMode: cover,
    dims,
    objects: sandy(2.8, 1.5, { seed: 12, rocks: ['rock100_dark', 'rock50_dark'], n: 3 }),
    bg: { top: '#050f24', bottom: '#010308', glow: [40, 90, 200] },
    back: ['#0a2a58', '#010510'],
    wall: ['#12305a', '#020409'],
    dim: 0.5,
    lines: DAYS['20'].lines,
    subjects: [
      { id: 'mitsukurizame', sc: 0.15, at: [-1.0, 0.55, -0.1], vel: [0.1, 0, 0], bob: 0.03, n: 360, spread: 0.7, size: 0.05, shot: { mode: 'out', frame: 0.8, gap: 0.4, side: 0.2, drift: 0.3 } },
      { id: 'rabuka', sc: 0.3, at: [-0.4, 0.4, -0.3], vel: [0.09, 0, 0], bob: 0.03, n: 360, spread: 0.7, size: 0.05, shot: { mode: 'in', frame: 0.9, dist: 0.65, az: 0.4, sweep: -0.3, el: 0.08 } },
      { id: 'yoroizame', sc: 0.4, at: [0.1, 0.5, -0.1], vel: [0.08, 0, 0], bob: 0.03, n: 360, spread: 0.7, size: 0.05, shot: { mode: 'out', frame: 0.8, gap: 0.4, side: -0.2, drift: 0.3 } },
    ],
    wide: { z: 4.2, fov: 52, x0: -0.8, x1: 0.2, dz: 0.5 },
    visitors: [{ x: -1.0, z: 1.5, s: 1.0 }, { x: 1.1, z: 1.9, s: 0.9 }],
    cover: { z: 4.3, fov: 46, ty: 0.8 },
  });
}
