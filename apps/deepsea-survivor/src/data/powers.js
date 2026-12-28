/**
 * もぐっている間に選ぶ力。数値はここだけで変える（l：レベル 1〜5）。
 * ARMS＝攻撃（4つまで）、GIFTS＝能力。note は［はじめて取るとき, 強くするとき］の説明。
 */
export const POWER_MAX = 5, ARM_SLOTS = 4;
export const ARMS = {
  shot: { name: '光の弾', col: '#ffe27a', note: ['近くの敵をねらって撃つ', '弾がふえる'], wait: 0.58, dmg: (l) => 10 + l * 4, count: (l) => 1 + Math.floor((l + 1) / 2), aims: (l) => 1 + Math.floor(l / 2), pierce: (l) => Math.floor(l / 3), speed: 330, life: 1.3, range: 330 },
  glow: { name: '発光', col: '#7fe0f0', note: ['まわりの敵を照らして倒す', '広く強くなる'], wait: 0.4, dmg: (l) => 5 + l * 2.6, radius: (l) => 62 + l * 12 },
  orb: { name: 'トゲの盾', col: '#e9dcb8', note: ['ハリセンボンがまわりを回る', '数がふえる'], wait: 0.35, dmg: (l) => 9 + l * 4, count: (l) => 1 + l, radius: (l) => 74 + l * 4, spin: 2.7 },
  bolt: { name: '放電', col: '#c9b3ff', note: ['敵から敵へ電気が走る', 'つながる数がふえる'], wait: 1.25, dmg: (l) => 12 + l * 4, chain: (l) => 2 + l, range: 280, hop: 130 },
  ink: { name: 'イカ墨', col: '#8a9ad8', note: ['通ったあとに墨を残す', '長く残る'], wait: 0.42, dmg: (l) => 3.4 + l * 1.5, radius: (l) => 30 + l * 4, life: (l) => 1.8 + l * 0.5, tick: 0.4 },
  wave: { name: '超音波', col: '#ffb29a', note: ['進む向きへ音の輪を飛ばす', '輪がふえる'], wait: 1.25, dmg: (l) => 11 + l * 4, count: (l) => Math.ceil(l / 2), speed: 250, grow: 74, life: 0.8 },
};
export const GIFTS = {
  speed: { name: 'ひれ', col: '#d3dee5', note: '速く動ける' },
  might: { name: '力', col: '#d3dee5', note: '攻撃が15%強くなる' },
  magnet: { name: '吸いこみ', col: '#d3dee5', note: '光を遠くから集める' },
  vital: { name: '生命力', col: '#d3dee5', note: '体力 +25、回復する' },
  haste: { name: '集中', col: '#d3dee5', note: '攻撃の間が短くなる' },
};
/** 次のレベルに要る光 */
export const needXp = (lv) => 3 + lv * 2.4 + lv * lv * 0.16;
