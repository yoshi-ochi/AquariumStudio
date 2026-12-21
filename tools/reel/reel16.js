/**
 * Day 15 のリール「深海の、ふしぎな仲間：メンダコ・コウモリダコ・ミズヒキイカ」（台本は docs/sns/reel-16.md）。
 * 砂だけの円形水槽を少し暗くする。メンダコは手前の砂の上、コウモリダコは中層で傘をときどきすぼめ、
 * ミズヒキイカは体を立てて糸を垂らす（ゲームと同じ姿勢）。大きさは実物の比ではない。
 * 使い方：const { createReel } = await import('/tools/reel/reel16.js'); createReel().capture('d15/')
 */
import { createTrio, DURATION } from './reelTrio.js';
import { smooth } from './reelStage.js';

export { DURATION };

export function createReel({ cover = false } = {}) {
  return createTrio({
    coverMode: cover,
    dim: 0.85,
    lines: ['深海の、ふしぎな仲間', 'メンダコ', '耳のようなひれで泳ぐタコ', 'コウモリダコ', '腕の膜で、身を包む', 'ミズヒキイカ', '糸のような長い腕'],
    subjects: [
      { id: 'mendako', sc: 2.2, at: [-0.2, 0.26, 0.09], bob: 0.012, turn: (t) => 0.25 * Math.sin(0.35 * t), zoom: 3.7 },
      // 傘：13〜14.5秒ではなく、自分の紹介の間（8.6〜10.6秒）にすぼめて戻す
      { id: 'vampire', sc: 0.95, at: [0.16, 0.1, 0.46], vel: [0.002, 0, 0], turn: (t) => 0.35 + 0.15 * Math.sin(0.4 * t), pose: (t) => [0.06 + 0.6 * smooth(8.8, 9.8, t) * (1 - smooth(10.4, 11.6, t)), 0, 0, 0], zoom: 3.4 },
      { id: 'mizuhikiika', sc: 0.42, at: [-0.12, 0.0, 0.42], vel: [0.008, 0, 0], pitch: () => 1.5, turn: (t) => 0.15 * Math.sin(0.3 * t), zoom: 2.5 },
    ],
    cover: { target: [0, 0.05, 0.68], dist: 4.6 },
  });
}
