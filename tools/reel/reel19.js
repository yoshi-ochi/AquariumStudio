/**
 * Day 18 のリール「小さなウミウシ3種：ホホベニモウミウシ・イチゴミルクウミウシ・パンダツノウミウシ」（台本は docs/sns/reel-19.md）。
 * 展示水槽（幅 110cm の小さなマクロ水槽。壁にはまった窓）。ウミウシは 1cm ほどなので、実物の約8倍に大きくして見せる（演出）。
 * 使い方：const { createReel } = await import('/tools/reel/reel19.js'); createReel().capture('d18/')
 */
import { createExhibit, rockwork, DURATION } from './reelExhibit.js';
import DAYS from './exhibitDays.json';

export { DURATION };

function layout() {
  const R = rockwork(11);
  R.mound(-0.4, -0.08, ['rock50', 'rock30', 'rock10'], { n: 3, spread: 0.06, s: 0.9, lift: 0.07 });
  R.mound(0.42, -0.1, ['rock50_base', 'rock30', 'rock10'], { n: 3, spread: 0.06, s: 1.0, lift: 0.07 });
  R.rock('rock30_brown', -0.12, -0.18, { s: 0.8 });
  R.rock('rock10', 0.1, -0.2, { s: 1.2 });
  R.grow('tubastraea', -0.4, -0.08, { s: 1.5, seed: 3 });
  R.grow('akayagi', -0.1, -0.18, { s: 1.2, seed: 3, g: 0.6 });
  R.grow('umieda', 0.42, -0.1, { s: 1.2, seed: 4 });
  R.grow('discosoma', 0.1, -0.2, { s: 1.4, seed: 4 });
  R.grow('tosaka', -0.5, 0.1, { s: 0.9, seed: 5 });
  R.grow('junceella', 0.5, 0.12, { s: 1.0, seed: 5 });
  return R.objects();
}

export function createReel({ cover = false } = {}) {
  return createExhibit({
    coverMode: cover,
    dims: { w: 100, h: 70, d: 50 },
    objects: layout(),
    bg: { top: '#0b2a3d', bottom: '#040d18', glow: [70, 190, 210] },
    back: ['#1a7a8c', '#06202e'],
    wall: ['#2f6f86', '#050b12'],
    dim: 0.4,
    lines: DAYS['18'].lines,
    subjects: [
      { id: 'hohobenimo', sc: 9, at: [-0.28, 0.01, 0.1], vel: [0.012, 0, 0.004], bob: 0.0, n: 260, spread: 0.3, size: 0.03, shot: { mode: 'out', frame: 0.3, gap: 0.3, side: 0.4, camUp: 0.1, drift: 0.12 } },
      { id: 'ichigomiruku', sc: 9, at: [0.0, 0.012, 0.02], vel: [-0.01, 0, 0.004], bob: 0.0, n: 260, spread: 0.3, size: 0.03, shot: { mode: 'in', frame: 0.2, dist: 0.3, az: -0.5, sweep: 0.5, el: 0.28 } },
      { id: 'pandatsuno', sc: 9, at: [0.18, 0.012, 0.08], vel: [0.01, 0, 0.012], bob: 0.0, n: 260, spread: 0.3, size: 0.03, shot: { mode: 'out', frame: 0.3, gap: 0.3, side: -0.4, camUp: 0.1, drift: 0.1 } },
    ],
    wide: { z: 3.0, fov: 56, x0: -0.2, x1: 0.2, dz: 0.5 },
    visitors: [{ x: -0.5, z: 1.3, s: 1.0 }, { x: 0.55, z: 1.6, s: 0.9 }],
    cover: { z: 3.0, fov: 46, ty: 0.58 },
  });
}
