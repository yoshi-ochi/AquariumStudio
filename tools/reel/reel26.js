/**
 * Day 25 のリール「大きな海の巨大種：ダイオウイカ・メガマウスザメ・ナンヨウマンタ」（台本は docs/sns/reel-26.md）。暗い青の大水槽（幅 320cm）。大きさは実物の比ではない。
 * 使い方：const { createReel } = await import('/tools/reel/reel26.js'); createReel().capture('d25/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import DAYS from './exhibitDays.json';
import { sandy } from './exhibitLayouts.js';

export { DURATION };

export function createReel({ cover = false } = {}) {
  const dims = { w: 320, h: 150, d: 160 };
  return createExhibit({
    coverMode: cover,
    dims,
    objects: sandy(3.2, 1.6, { seed: 15, rocks: ['rock100_dark', 'rock50_dark'], n: 3 }),
    bg: { top: '#06183a', bottom: '#01040c', glow: [50, 110, 230] },
    back: ['#0e3f86', '#020a1c'],
    wall: ['#16407a', '#02050a'],
    dim: 0.5,
    lines: DAYS['25'].lines,
    subjects: [
      { id: 'daiou', sc: 0.05, at: [-0.9, 0.7, -0.1], vel: [0.06, 0, 0], bob: 0.04, n: 400, spread: 0.8, size: 0.06, shot: { mode: 'out', frame: 1.0, gap: 0.5, side: 0.2, drift: 0.3 } },
      { id: 'megamouth', sc: 0.1, at: [-0.6, 0.55, -0.3], vel: [0.08, 0, 0], bob: 0.03, n: 400, spread: 0.8, size: 0.06, shot: { mode: 'in', frame: 1.0, dist: 0.75, az: 0.4, sweep: -0.3, el: 0.08 } },
      { id: 'nanyoumanta', sc: 0.14, at: [-0.4, 0.6, -0.1], vel: [0.08, 0, 0], bob: 0.03, n: 400, spread: 0.8, size: 0.06, shot: { mode: 'out', frame: 1.0, gap: 0.5, side: -0.2, drift: 0.3 } },
    ],
    wide: { z: 4.6, fov: 52, x0: -0.7, x1: 0.2, dz: 0.5 },
    cover: { z: 4.8, fov: 46, ty: 0.9 },
  });
}
