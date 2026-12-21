/**
 * Day 16 のリール「大河の大物：アジアアロワナ・シルバーアロワナ・アリゲーターガー」（台本は docs/sns/reel-17.md）。
 * 円形水槽の流木のレイアウト（amazon）を、3種がゆっくり右へ泳ぐ。同じ水槽にそろえるのは演出。大きさは実物の比ではない。
 * 使い方：const { createReel } = await import('/tools/reel/reel17.js'); createReel().capture('d16/')
 */
import { createTrio, DURATION } from './reelTrio.js';

export { DURATION };

export function createReel({ cover = false } = {}) {
  const sway = (ph) => (t) => 0.12 * Math.sin(0.5 * t + ph);
  return createTrio({
    coverMode: cover,
    layout: 'amazon',
    lines: ['大河の、大物たち', 'アジアアロワナ', 'オスが口の中で子を守る', 'シルバーアロワナ', '水の上の獲物に、跳びつく', 'アリゲーターガー', 'ワニのような口の古代魚'],
    subjects: [
      { id: 'asianarowana', sc: 0.75, at: [-0.14, 0.2, 0.62], vel: [0.012, 0, 0], turn: sway(0), zoom: 3.3 },
      { id: 'arowana', sc: 0.55, at: [-0.08, 0.08, 0.8], vel: [0.014, 0, 0], turn: sway(2), zoom: 3.2 },
      { id: 'alligatorgar', sc: 0.24, at: [-0.08, 0.26, 0.36], vel: [0.01, 0, 0], turn: sway(4), zoom: 3.2 },
    ],
    cover: { target: [0, 0.1, 0.82], dist: 4.7 },
  });
}
