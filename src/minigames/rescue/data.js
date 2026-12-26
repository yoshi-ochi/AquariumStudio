import { t } from '../../i18n/i18n.js';

/**
 * ペンギンキャンプの数値。長さは m、時間は秒。x は右、z は手前が正。ストーブが中心の少し奥、狩り場は奥（z が負）。
 * 流れ：ホッキョクグマを倒す → 肉を背負う → 売り場に渡す → ペンギンが代金を置く → 床に払って強化 → ストーブで雪が溶けて広がる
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
/**
 * 強化は4種類。床の場所はずっと同じ。4つそろえると、次の段階の4つが出る（片方だけ上げて行き詰まることがない）。
 * 1段階目だけは、1つ買うごとに右の床が現れる
 */
export const PADS = {
  axe: { name: t('オノ'), x: -4.8, z: 7.6 },
  bag: { name: t('かばん'), x: -1.6, z: 7.6 },
  crew: { name: t('仲間'), x: 1.6, z: 7.6 },
  stove: { name: t('ストーブ'), x: 4.8, z: 7.6 },
};
export const MAX = 6;
export const COST = { base: 9, up: 1.5 };
export const costOf = (id, lv) => Math.round(COST.base * COST.up ** (lv * 4 + Object.keys(PADS).indexOf(id)));

export const SPEED = 9.4;
export const powerOf = (lv) => 1.2 * 1.9 ** lv;
export const reachOf = (lv) => 2.4 + lv * 0.2;
export const capOf = (lv) => Math.round(12 * 1.9 ** lv);
export const SWING = 0.26;
/** 4回に1回は大回転：まわり全部を強くなぎ払う */
export const SPIN = { every: 4, reach: 1.55, power: 1.8 };
/** 肉1つの値段（ストーブを強化して奥へ進むほど高い） */
export const priceOf = (area) => 3 * 2.3 ** area;

/** ホッキョクグマ。大きさは、この普通のホッキョクグマと巨大グマ（BOSS）の2種類だけ。奥へ進む（ストーブの Lv が上がる）ほど強く、肉が多い */
export const BEAR = { n: 40, hp: 1.6, meat: 1, r: 0.6, speed: 2.7, see: 7, back: 1.6 };
export const bearHp = (area) => BEAR.hp * 1.8 ** area;
export const bearMeat = (area) => 1 + Math.floor(area * 0.7);
/** 段階ごとのマフラーの色 */
export const BEAR_COLORS = ['#ff6a4d', '#ff9a3d', '#e8508f', '#9a6bff', '#3f8dff', '#22b8a0', '#ffcf3a'];

export const HUNTER = { power: 0.4, speed: 7, reach: 1.9 };
export const CARRIER = { speed: 8, cap: 14 };

/** 巨大グマが、この時刻（始まってからの秒数）にキャンプへ来る */
export const RAIDS = [42, 88, 134];
export const BOSS = { size: 3, color: '#e0263f', r: 2.3, solid: 3.3, speed: 1.55, sec: 5.5, meat: 26 };
