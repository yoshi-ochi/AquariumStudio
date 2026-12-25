import { t } from '../../i18n/i18n.js';

/**
 * ペンギンキャンプの数値。長さは m、時間は秒。x は右、z は手前が正。ストーブが中心の少し奥、狩り場は奥（z が負）。
 * 流れ：カニを倒す → 肉を背負う → 売り場に渡す → ペンギンが代金を置く → 床に払って強化 → ストーブで雪が溶けて広がる
 */
export const TIME = 180;
export const HALF_W = 12.5;
export const Z0 = -27;
export const Z1 = 11.5;

export const STOVE = { x: 0, z: -1.2, r: 1.5 };
export const SHOP = { x: 1.2, z: 3.7, r: 2.7, solid: 1.15 }; // 肉を渡す売り場
export const CASH = { x: 5, z: 3.7, r: 2.2 }; // 代金が積まれる所
export const QUEUE = { x: -0.9, gap: 1.2, n: 9 }; // 列は売り場の左へのびる
/** ストーブの Lv ごとの、雪が溶ける広さ */
export const WARM = [6.6, 8, 9.4, 10.8, 12.2, 13.6, 15];

export const PAD_R = 1.45;
/** 強化の種類と床の場所 */
export const PADS = {
  axe: { name: t('オノ'), x: -3.6, z: 7.3 },
  bag: { name: t('かばん'), x: 0, z: 7.3 },
  shop: { name: t('売り場'), x: 3.6, z: 7.3 },
  boots: { name: t('くつ'), x: 3.6, z: 10.4 },
  hunter: { name: t('狩り係'), x: -3.6, z: 10.4 },
  carrier: { name: t('運び係'), x: 0, z: 10.4 },
  stove: { name: t('ストーブ'), x: -4.6, z: 0.4 },
};
/** 買う順番。床に出るのは、この先頭の2つだけ（何を買うか迷わせない） */
export const ORDER = [
  'axe', 'bag', 'stove', 'hunter', 'axe', 'shop', 'carrier', 'bag', 'stove', 'axe', 'boots', 'hunter', 'shop', 'bag', 'stove', 'axe', 'carrier', 'hunter', 'shop', 'axe',
  'stove', 'bag', 'boots', 'hunter', 'axe', 'shop', 'carrier', 'stove', 'bag', 'axe', 'hunter', 'shop', 'axe', 'stove', 'bag', 'boots', 'carrier', 'axe', 'shop', 'hunter',
  'axe', 'bag', 'shop', 'axe', 'bag', 'shop', 'axe', 'bag', 'shop', 'axe',
];
export const costAt = (i) => Math.round(9 * 1.2 ** i);

export const powerOf = (lv) => 1.1 * 1.5 ** lv;
export const reachOf = (lv) => 2.3 + lv * 0.13;
export const capOf = (lv) => Math.round(10 * 1.6 ** lv);
export const speedOf = (lv) => 7.6 + lv * 0.9;
export const SWING = 0.26;
/** 肉1つの値段（奥の狩り場ほど、売り場が良いほど高い） */
export const priceOf = (area, shop) => 3 * 1.42 ** area * 1.28 ** shop;

/** カニ。奥へ進む（ストーブの Lv が上がる）ほど強く、肉が多い */
export const CRAB = { n: 40, hp: 1.6, meat: 1, r: 0.6, speed: 2.7, see: 7, back: 1.6 };
export const crabHp = (area) => CRAB.hp * 1.8 ** area;
export const crabMeat = (area) => 1 + Math.floor(area * 0.7);
export const BIG = { rate: 0.12, hp: 5, meat: 6 };
export const CRAB_COLORS = ['#ff6a4d', '#ff9a3d', '#e8508f', '#9a6bff', '#3f8dff', '#22b8a0', '#ffcf3a'];

export const HUNTER = { power: 0.4, speed: 7, reach: 1.9 };
export const CARRIER = { speed: 8, cap: 14 };

/** 巨大ガニが、この時刻（始まってからの秒数）にキャンプへ来る */
export const RAIDS = [42, 88, 134];
export const BOSS = { r: 2.3, speed: 1.55, sec: 5.5, meat: 26 };
