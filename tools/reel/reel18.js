/**
 * Day 17 のリール「クリスマスイブのクラゲ：ハナガサクラゲ・アマクサクラゲ・タコクラゲ」（台本は docs/sns/reel-18.md）。
 * 円形水槽のサンゴ礁（island）。3匹とも体を立てたまま、拍動でただよう。大きさは実物の比ではない。
 * 使い方：const { createReel } = await import('/tools/reel/reel18.js'); createReel().capture('d17/')
 */
import { createTrio, DURATION } from './reelTrio.js';

export { DURATION };

export function createReel({ cover = false } = {}) {
  return createTrio({
    coverMode: cover,
    layout: 'island',
    lines: ['イブに会いたいクラゲ', 'ハナガサクラゲ', '色とりどりの触手', 'アマクサクラゲ', '傘のふちに、16本の触手', 'タコクラゲ', '体の藻から、栄養をもらう'],
    subjects: [
      { id: 'hanagasakurage', sc: 1.7, at: [-0.18, 0.3, 0.16], bob: 0.02, zoom: 3.5 },
      { id: 'amakusakurage', sc: 1.6, at: [0.14, 0.34, 0.76], vel: [0.004, 0, -0.004], bob: 0.02, zoom: 3.2 },
      { id: 'takokurage', sc: 1.6, at: [-0.14, 0.36, 0.6], vel: [0.01, 0, 0.006], bob: 0.02, zoom: 3.5 },
    ],
    cover: { target: [-0.02, 0.2, 0.7], dist: 4.6 },
  });
}
