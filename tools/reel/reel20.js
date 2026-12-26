/**
 * Day 19 のリール「海のけもの：ラッコ・ゴマフアザラシ・バイカルアザラシ」（台本は docs/sns/reel-20.md）。展示水槽（幅 220cm）。大きさは実物の比ではない。
 * 使い方：const { createReel } = await import('/tools/reel/reel20.js'); createReel().capture('d19/f/')
 */
import { createExhibit, DURATION } from './reelExhibit.js';
import DAYS from './exhibitDays.json';
import { rocky } from './exhibitLayouts.js';

export { DURATION };

export function createReel({ cover = false } = {}) {
  const dims = { w: 240, h: 110, d: 130 };
  return createExhibit({
    coverMode: cover,
    dims,
    objects: rocky(2.4, 1.3, { seed: 3, rocks: ['rock100_gray', 'rock50_gray', 'rock30_gray'], flora: [['kajime', -0.7, 1.3], ['hondawara', 0.75, 1.2]] }),
    bg: { top: '#0b2a4a', bottom: '#030b18', glow: [90, 190, 240] },
    back: ['#2a8fb8', '#082a40'],
    wall: ['#2f7da0', '#050c14'],
    dim: 0.6,
    lines: DAYS['19'].lines,
    subjects: [
      { id: 'rakko', sc: 0.35, at: [-0.8, 0.5, -0.1], vel: [0.07, 0, 0], bob: 0.03, n: 360, spread: 0.7, size: 0.05, shot: { mode: 'out', frame: 0.8, gap: 0.4, side: 0.2, drift: 0.3 } },
      { id: 'gomafuazarashi', sc: 0.3, at: [-0.5, 0.45, -0.3], vel: [0.09, 0, 0], bob: 0.03, n: 360, spread: 0.7, size: 0.05, shot: { mode: 'in', frame: 0.9, dist: 0.65, az: 0.4, sweep: -0.3, el: 0.08 } },
      { id: 'baikalazarashi', sc: 0.35, at: [-0.2, 0.55, -0.1], vel: [0.07, 0, 0], bob: 0.03, n: 360, spread: 0.7, size: 0.05, shot: { mode: 'out', frame: 0.8, gap: 0.4, side: -0.2, drift: 0.3 } },
    ],
    wide: { z: 3.8, fov: 52, x0: -0.6, x1: 0.2, dz: 0.5 },
    visitors: [{ x: -0.9, z: 1.5, s: 1.0 }, { x: 0.95, z: 1.8, s: 0.9 }],
    cover: { z: 3.9, fov: 46, ty: 0.7 },
  });
}
