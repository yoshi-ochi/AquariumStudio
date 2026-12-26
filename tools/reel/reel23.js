/**
 * Day 22 のリール「水辺の両生類：コバルトヤドクガエル・ウーパールーパー・アカハライモリ」（台本は docs/sns/reel-23.md）。水草と流木の展示水槽（幅 130cm）。大きさは実物の比ではない。
 * 使い方：const { createReel } = await import('/tools/reel/reel23.js'); createReel().capture('d22/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import DAYS from './exhibitDays.json';
import { river } from './exhibitLayouts.js';

export { DURATION };

export function createReel({ cover = false } = {}) {
  const dims = { w: 130, h: 80, d: 60 };
  return createExhibit({
    coverMode: cover,
    dims,
    objects: river(1.3, 0.6, { seed: 4 }),
    bg: { top: '#16402a', bottom: '#030d08', glow: [110, 220, 120] },
    back: ['#3f9a5a', '#0a2a18'],
    wall: ['#3a8a56', '#050e08'],
    dim: 0.45,
    lines: DAYS['22'].lines,
    subjects: [
      { id: 'dartfrog', sc: 5, at: [0.0, 0.35, -0.1], vel: [0, 0, 0], bob: 0, n: 200, spread: 0.3, size: 0.03, shot: { mode: 'out', frame: 0.35, gap: 0.3, side: 0.3, drift: 0.1 } },
      { id: 'axolotl', sc: 1.8, at: [-0.3, 0.03, 0.1], vel: [0.02, 0, 0], bob: 0, n: 260, spread: 0.4, size: 0.04, shot: { mode: 'in', frame: 0.35, dist: 0.5, az: 0.6, sweep: -0.4, el: 0.12 } },
      { id: 'akahara', sc: 3.5, at: [-0.1, 0.25, 0.1], vel: [0.03, 0, 0], bob: 0.02, n: 220, spread: 0.3, size: 0.03, shot: { mode: 'out', frame: 0.4, gap: 0.3, side: -0.3, drift: 0.1 } },
    ],
    wide: { z: 2.8, fov: 54, x0: -0.2, x1: 0.2, dz: 0.5 },
    visitors: [{ x: -0.5, z: 1.3, s: 1.0 }, { x: 0.55, z: 1.6, s: 0.9 }],
    cover: { z: 2.9, fov: 46, ty: 0.55 },
  });
}
