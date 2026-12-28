/** 主人公。w：絵の幅、sp：速さ、first：はじめから持つ力、cost：解放に使うコイン */
export const HEROES = {
  mendako: { name: 'メンダコ', w: 50, hp: 100, sp: 128, first: 'glow', cost: 0, note: '丸い光で身を守る' },
  chochin: { name: 'チョウチンアンコウ', w: 56, hp: 130, sp: 112, first: 'shot', cost: 250, note: '光の弾をねらい撃つ' },
  hotaruika: { name: 'ホタルイカ', w: 46, hp: 80, sp: 156, first: 'ink', cost: 500, note: 'すばやく動き、墨を残す' },
};
/** コインで買う、ずっと続く強化 */
export const PERM = {
  hp: { name: '丈夫な体', note: '体力 +8' },
  pow: { name: '発光器', note: '攻撃 +5%' },
  luck: { name: '光あつめ', note: 'コイン +10%' },
};
export const PERM_MAX = 10;
export const permCost = (level) => 40 + level * 45;
