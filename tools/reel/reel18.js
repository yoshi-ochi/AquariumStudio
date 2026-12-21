/**
 * Day 17 のリール「クラゲが追加されたよ：ハナガサクラゲ・アマクサクラゲ・タコクラゲ」（台本は docs/sns/reel-16.md）。
 * 黒い円形水槽（置き物なし。2026-12-21 ユーザーの指示）。3匹とも体を立てたまま、拍動でただよう。大きさは実物の比ではない。
 * 使い方：const { createReel } = await import('/tools/reel/reel18.js'); createReel().capture('d17/')
 */
import { createTrio, DURATION } from './reelTrio.js';

export { DURATION };

export function createReel({ cover = false } = {}) {
  return createTrio({
    coverMode: cover,
    black: !cover, // 表紙はほかの回と同じ青い水槽（2026-12-21 ユーザーの指示）
    dim: cover ? 1 : 1.35,
    lines: ['クラゲが追加されたよ', 'ハナガサクラゲ', '触手の先端が光る', 'アマクサクラゲ', '他のクラゲを食べる', 'タコクラゲ', '体に住まわせた微生物から\n栄養をもらう'],
    subjects: [
      { id: 'hanagasakurage', sc: 1.7, at: [-0.24, 0.24, 0.3], bob: 0.02, zoom: 3.5 },
      { id: 'amakusakurage', sc: 1.6, at: [0.28, 0.02, 0.66], vel: [0.004, 0, -0.004], bob: 0.02, zoom: 3.2 },
      { id: 'takokurage', sc: 1.6, at: [0.0, -0.08, 0.66], vel: [0.01, 0, 0.006], bob: 0.02, zoom: 3.5 },
    ],
    cover: { target: [0.02, 0.1, 0.8], dist: 4.0 },
  });
}
