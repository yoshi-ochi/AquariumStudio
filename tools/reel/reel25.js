/**
 * Day 24 のリール「北の海：ホッキョクグマ・ワモンアザラシ・シャチ」（台本は docs/sns/reel-25.md）。氷の色の展示水槽（幅 300cm）。大きさは実物の比ではない。
 * 使い方：const { createReel } = await import('/tools/reel/reel25.js'); createReel().capture('d24/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import DAYS from './exhibitDays.json';
import { rocky } from './exhibitLayouts.js';

export { DURATION };

export function createReel({ cover = false } = {}) {
  const dims = { w: 300, h: 130, d: 150 };
  return createExhibit({
    coverMode: cover,
    dims,
    objects: rocky(3.0, 1.5, { seed: 6, rocks: ['rock100_gray', 'rock50_gray', 'rock30_gray'], scale: 1.0 }),
    bg: { top: '#1c4a68', bottom: '#050f1a', glow: [170, 220, 255] },
    back: ['#6fc4e8', '#0e3c5c'],
    wall: ['#6aa6c4', '#06101a'],
    dim: 0.5,
    lines: DAYS['24'].lines,
    subjects: [
      { id: 'hokkyokuguma', sc: 0.22, at: [-0.9, 0.5, -0.1], vel: [0.08, 0, 0], bob: 0.03, n: 360, spread: 0.7, size: 0.05, shot: { mode: 'out', frame: 0.8, gap: 0.45, side: 0.2, drift: 0.3 } },
      { id: 'wamonazarashi', sc: 0.35, at: [-0.5, 0.45, -0.3], vel: [0.08, 0, 0], bob: 0.03, n: 360, spread: 0.7, size: 0.05, shot: { mode: 'in', frame: 0.9, dist: 0.7, az: 0.4, sweep: -0.3, el: 0.08 } },
      { id: 'shachi', sc: 0.07, at: [-0.5, 0.6, -0.1], vel: [0.12, 0, 0], bob: 0.03, n: 400, spread: 0.8, size: 0.06, shot: { mode: 'out', frame: 0.9, gap: 0.45, side: -0.2, drift: 0.3 } },
    ],
    wide: { z: 4.4, fov: 52, x0: -0.7, x1: 0.2, dz: 0.5 },
    cover: { z: 4.6, fov: 46, ty: 0.8 },
  });
}
