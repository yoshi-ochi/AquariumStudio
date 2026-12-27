/**
 * Day 21 のリール「冷たい海の、へんな魚：フサギンポ・アブラボウズ・アカグツ」（台本は docs/sns/reel-22.md）。海藻の森の展示水槽（幅 160cm）。大きさは実物の比ではない。
 * 使い方：const { createReel } = await import('/tools/reel/reel22.js'); createReel().capture('d21/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import DAYS from './exhibitDays.json';
import { kelp } from './exhibitLayouts.js';

export { DURATION };

export function createReel({ cover = false } = {}) {
  const dims = { w: 160, h: 100, d: 100 };
  return createExhibit({
    coverMode: cover,
    dims,
    objects: kelp(1.6, 1.0, { seed: 7 }),
    bg: { top: '#0b3a40', bottom: '#02100f', glow: [70, 200, 170] },
    back: ['#1f8f78', '#06261f'],
    wall: ['#2f8a78', '#04100e'],
    dim: 0.5,
    lines: DAYS['21'].lines,
    subjects: [
      { id: 'fusaginpo', sc: 1.0, at: [-0.4, 0.3, 0.1], vel: [0.03, 0, 0.0], bob: 0.01, n: 280, spread: 0.4, size: 0.04, shot: { mode: 'out', frame: 0.5, gap: 0.3, side: 0.3, drift: 0.2 } },
      { id: 'aburabouzu', sc: 0.3, at: [-0.2, 0.4, -0.2], vel: [0.06, 0, 0], bob: 0.02, n: 300, spread: 0.5, size: 0.04, shot: { mode: 'in', frame: 0.8, dist: 0.6, az: 0.4, sweep: -0.3, el: 0.08 } },
      { id: 'akagutsu', sc: 1.4, at: [0.1, 0.05, 0.12], vel: [0.025, 0, 0], bob: 0.0, n: 280, spread: 0.4, size: 0.04, shot: { mode: 'out', frame: 0.45, gap: 0.3, side: -0.3, camUp: 0.1, drift: 0.2 } },
    ],
    wide: { z: 3.2, fov: 54, x0: -0.25, x1: 0.25, dz: 0.5 },
    visitors: [{ x: -0.6, z: 1.3, s: 1.0 }, { x: 0.65, z: 1.6, s: 0.9 }],
    cover: { z: 3.2, fov: 46, ty: 0.6 },
  });
}
