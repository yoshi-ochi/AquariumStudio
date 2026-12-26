/**
 * 展示水槽のリール（Day 19 以降）の置き物のひな形。どれも幅 w・奥行き d（m）の水槽の座標（reelExhibit.js の rockwork を使う）。
 * 手前（z が大きい側）は砂地を空けて、生き物が泳ぐ・歩く場所にする。奥を高く、手前を低く、中央を少し空ける。
 */
import { rockwork } from './reelExhibit.js';

/** 岩の積み山：左右の奥に1つずつ、中央の奥に低いもの。flora は岩の上に載せる生き物（id, 位置の割合 -1〜1, 大きさ, 色） */
export function rocky(w, d, { seed = 5, rocks = ['rock100', 'rock50', 'rock30'], mid = true, flora = [], scale = 1 } = {}) {
  const R = rockwork(seed);
  const hw = w / 2 - 0.22;
  const bz = -d / 2 + 0.2;
  R.mound(-hw * 0.7, bz, rocks, { n: 3, spread: 0.08, s: scale * 1.1, lift: 0.14 });
  R.mound(hw * 0.75, bz + 0.03, rocks, { n: 3, spread: 0.08, s: scale, lift: 0.13 });
  if (mid) R.mound(0.05 * w, bz - 0.02, [rocks[1], rocks[2]], { n: 2, spread: 0.06, s: scale * 0.8, lift: 0.1 });
  for (const [id, u, s = 1.3, sd = 3] of flora) R.grow(id, u * hw, bz + 0.02, { s, seed: sd });
  return R.objects();
}

/** 砂地に岩が少し（深海・砂底） */
export function sandy(w, d, { seed = 9, rocks = ['rock50', 'rock30'], n = 3, flora = [] } = {}) {
  const R = rockwork(seed);
  const hw = w / 2 - 0.25;
  for (let i = 0; i < n; i++) {
    const u = -1 + (2 * (i + 0.5)) / n;
    R.mound(u * hw, -d / 2 + 0.22 + (i % 2) * 0.1, rocks, { n: 2, spread: 0.06, s: 1.0 - 0.1 * (i % 2), lift: 0.1 });
  }
  for (const [id, u, z, s = 1.2, sd = 3] of flora) R.grow(id, u * hw, z ?? -d / 2 + 0.25, { s, seed: sd });
  return R.objects();
}

/** 海藻の森：左右の岩にカジメ・ホンダワラ、奥にケルプ、手前にアマモ */
export function kelp(w, d, { seed = 7 } = {}) {
  const R = rockwork(seed);
  const hw = w / 2 - 0.22;
  const bz = -d / 2 + 0.2;
  R.mound(-hw * 0.7, bz, ['rock50', 'rock30'], { n: 2, spread: 0.05, s: 1.0, lift: 0.1 });
  R.mound(hw * 0.7, bz, ['rock50', 'rock30'], { n: 2, spread: 0.05, s: 0.9, lift: 0.1 });
  R.grow('kajime', -hw * 0.7, bz, { s: 1.4, seed: 3 });
  R.grow('hondawara', hw * 0.7, bz, { s: 1.3, seed: 3 });
  R.grow('kelp', 0, bz - 0.03, { s: 1.0, seed: 3 });
  R.grow('amamo', -hw * 0.3, d / 2 - 0.2, { s: 1.0, seed: 3 });
  R.grow('amamo', hw * 0.35, d / 2 - 0.18, { s: 1.0, seed: 4 });
  return R.objects();
}

/** 淡水の水辺：流木と水草 */
export function river(w, d, { seed = 4, wood = 'bigwood_branch' } = {}) {
  const R = rockwork(seed);
  const hw = w / 2 - 0.25;
  const bz = -d / 2 + 0.2;
  R.rock(wood, -hw * 0.5, bz + 0.05, { s: 1.0 });
  R.mound(hw * 0.7, bz, ['rock50', 'rock30'], { n: 2, spread: 0.05, s: 1.0, lift: 0.1 });
  R.grow('amazonSword', -hw * 0.9, bz + 0.1, { s: 1.2, seed: 3 });
  R.grow('vallisneria', hw * 0.4, bz, { s: 1.3, seed: 3 });
  R.grow('vallisneria', -hw * 0.1, bz + 0.05, { s: 1.2, seed: 4 });
  return R.objects();
}
