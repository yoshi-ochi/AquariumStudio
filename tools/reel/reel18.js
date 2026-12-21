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
    black: true,
    lines: ['クラゲが追加されたよ', 'ハナガサクラゲ', '触手の先端が光る', 'アマクサクラゲ', '他のクラゲを食べる', 'タコクラゲ', '体に住まわせた微生物から\n栄養をもらう'],
    subjects: [
      { id: 'hanagasakurage', sc: 1.7, at: [-0.18, 0.24, 0.46], bob: 0.02, zoom: 3.5 },
      { id: 'amakusakurage', sc: 1.6, at: [0.14, 0.2, 0.66], vel: [0.004, 0, -0.004], bob: 0.02, zoom: 3.2 },
      { id: 'takokurage', sc: 1.6, at: [-0.14, -0.14, 0.42], vel: [0.01, 0, 0.006], bob: 0.02, zoom: 3.5 },
    ],
    cover: { target: [-0.02, 0.2, 0.74], dist: 4.6 },
  });
}
