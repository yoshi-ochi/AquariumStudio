/** 敵。spr：絵、w：幅、hp：体力、sp：速さ、dmg：当たったときの痛さ、xp：落とす光 */
export const FOES = {
  shrimp: { spr: 'sakuraebi', w: 30, hp: 7, sp: 48, dmg: 6, xp: 1 },
  hatchet: { spr: 'houraieso', w: 44, hp: 16, sp: 62, dmg: 9, xp: 2 },
  jelly: { spr: 'atolla', w: 44, hp: 34, sp: 34, dmg: 10, xp: 3 },
  gulper: { spr: 'fukurounagi', w: 82, hp: 60, sp: 56, dmg: 13, xp: 5 },
  bug: { spr: 'daiougusoku', w: 58, hp: 120, sp: 36, dmg: 15, xp: 8 },
};
/** 主。at：現れる秒数 */
export const BOSSES = [
  { spr: 'shigiunagi', name: 'シギウナギの主', at: 60, w: 170, hp: 460, sp: 60, dmg: 18 },
  { spr: 'rabuka', name: 'ラブカの主', at: 140, w: 210, hp: 1900, sp: 66, dmg: 22 },
  { spr: 'daiou', name: 'ダイオウイカ', at: 240, w: 280, hp: 4200, sp: 74, dmg: 28 },
];
/** この秒数をこえて最後の主をたおすと勝ち */
export const GOAL = 240;
/** 同時に出る敵の上限 */
export const FOE_MAX = 130;
