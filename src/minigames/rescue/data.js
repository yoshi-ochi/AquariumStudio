import { t } from '../../i18n/i18n.js';

/** レスキュー号の数値。前へは自動で進み、左右だけ動かす。青は当たる（増える）、赤はよける（減る） */
export const TIME = 180;
export const HALF = 5.4; // 進む道の半分の幅
export const EDGE = 4.5; // 船が動ける端
export const FAR = 74; // 物が現れる遠さ
export const START = 10; // はじめのパワー
export const SEA_SEC = TIME / 8; // 1つの海の長さ
export const LANES = [-3.4, 0, 3.4];

export const speedOf = (area) => 15 + area * 0.8;
export const DASH = { speed: 11, sec: 0.8 }; // ゲートや救出のあとの加速
export const gapOf = (area) => 1.2 - area * 0.025; // 次の列までの秒数

/** このパワーで船が大きくなる（下がっても船は戻らない） */
export const LEVELS = [0, 30, 90, 300, 1000, 4000, 20000, 100000, 500000];

export const ANIMALS = {
  aoumigame: { len: 2.3 },
  mola: { len: 2.3 },
  manta: { len: 2.9 },
};
/** 海。sea は近くの色と遠くの色 */
export const AREAS = [
  { name: t('浅瀬'), kinds: ['aoumigame'], sea: ['#58d6cf', '#8fe6ea'] },
  { name: t('サンゴ礁'), kinds: ['aoumigame', 'mola'], sea: ['#35bcdc', '#7fdcf2'] },
  { name: t('沖の海'), kinds: ['mola', 'manta'], sea: ['#2f8fd6', '#76bdf0'] },
  { name: t('夕焼けの海'), kinds: ['mola', 'manta'], sea: ['#d97f7c', '#ffc48a'] },
  { name: t('月夜の海'), kinds: ['aoumigame', 'manta'], sea: ['#4653b4', '#8f86dc'] },
  { name: t('光る深海'), kinds: ['manta'], sea: ['#1f8f8a', '#5fe0c0'] },
  { name: t('サンゴ礁'), kinds: ['aoumigame', 'mola'], sea: ['#35bcdc', '#7fdcf2'] },
  { name: t('沖の海'), kinds: ['mola', 'manta'], sea: ['#2f8fd6', '#76bdf0'] },
];

/** 読みやすい数に丸める（上から2けた） */
export function nice(n) {
  if (n < 10) return Math.max(1, Math.round(n));
  const k = 10 ** (Math.floor(Math.log10(n)) - 1);
  return Math.round(n / k) * k;
}
