import { t } from '../../i18n/i18n.js';
// レスキュー基地の数値（データのみ）。長さは m、時間は秒。x は右、z は手前が正。基地は z 0〜17、海は z が負
// 本編の生き物・コイン・図鑑とはつながない。ここのコインはその回だけのもの

export const TIME = 180;
export const HALF_W = 11; // 海の幅の半分
export const BASE = { x: 8.6, z1: 17 };
export const ZONES = [{ z0: -20, z1: -1.5 }, { z0: -42, z1: -21.5 }];

/** 基地の設備（r：近づいたとみなす距離） */
export const BENCH = { x: -5, z: 3.8, r: 2.7, solid: 1.6 };
export const TILL = { x: -5, z: 8.6, r: 2.3 };
export const POOLS = [{ x: 2.4, z: 3.8 }, { x: 6.6, z: 3.8 }, { x: 2.4, z: 8.4 }, { x: 6.6, z: 8.4 }];
export const POOL_R = 2.2;
export const SHELF_MAX = 30;

/** 強化の床。cost は Lv を1つ上げるごとの値段 */
export const PAD_R = 1.35;
export const UPGRADES = [
  { id: 'cutter', name: t('カッター'), x: -4, z: 12.4, cost: [40, 90, 220, 450] },
  { id: 'bag', name: t('バッグ'), x: 0, z: 12.4, cost: [30, 90, 200, 400] },
  { id: 'fins', name: t('フィン'), x: 4, z: 12.4, cost: [40, 120, 280] },
  { id: 'pool', name: t('プール増設'), x: 4, z: 15.6, cost: [50, 140, 300] },
  { id: 'bench', name: t('加工台'), x: -4, z: 15.6, cost: [40, 120, 260] },
  { id: 'staff', name: t('スタッフ'), x: 0, z: 15.6, cost: [60, 160, 320] },
];
/** 次の海域を開く床（海の奥のブイの手前） */
export const GATE = { id: 'gate', name: t('沖の海域'), x: 0, z: -17.2, cost: [150] };

// Lv ごとの性能（添字が Lv）
export const DPS = [4, 7, 12, 20, 34];
export const REACH = [1.9, 2.2, 2.5, 2.9, 3.4];
export const CAP = [8, 14, 22, 34, 50];
export const SPEED = [6.8, 8, 9.4, 11];
export const POOL_N = [1, 2, 3, 4];
export const KIT_SEC = [0.42, 0.24, 0.14, 0.08];
/** スタッフ：Lv1 受付（コインを自動で受け取る）、Lv2 治療係（キットをプールへ運ぶ）、Lv3 潜水係（素材を加工台へ運ぶ） */
export const STAFF_TILL = 60;
export const STAFF_KIT_SEC = 0.3;
export const STAFF_MAT_SEC = 0.5;

/** 切って集めるもの。mats：出る素材の数、pts：点 */
export const TARGETS = {
  star: { hp: 2, mats: 1, pts: 10, r: 0.6 },
  trash: { hp: 3, mats: 2, pts: 15, r: 0.7 },
  star2: { hp: 7, mats: 2, pts: 25, r: 0.8 },
  trash2: { hp: 10, mats: 4, pts: 35, r: 0.9 },
};
/** 海域ごとに置く数。離れた所にだけ、しばらくすると湧き直す */
export const SPAWN = [{ star: 20, trash: 6 }, { star2: 20, trash2: 7 }];
export const RESPAWN = 7;

/** 助ける生き物（採取地で捕れる種だけ。モデルは tools/minigame-bake/rescue.mjs で焼き出す）。len は見た目の大きさ */
export const ANIMALS = {
  aoumigame: { name: t('アオウミガメ'), net: 5, kits: 3, coin: 100, pts: 100, len: 2.1 },
  mola: { name: t('マンボウ'), net: 12, kits: 5, coin: 190, pts: 220, len: 2.3 },
  manta: { name: t('オニイトマキエイ'), net: 26, kits: 8, coin: 380, pts: 450, len: 3.2 },
};
/** 海域ごとに網に絡まっている生き物（順に入れ替わる） */
export const CASES = [
  { n: 2, order: ['aoumigame', 'aoumigame', 'mola'] },
  { n: 3, order: ['mola', 'manta', 'manta'] },
];

/** ボス：巨大な漁網。ほどくとジンベエザメが泳いで帰る */
export const BOSS = { x: 0, z: -37.5, r: 3.2, hp: 300, coin: 400, pts: 1500, mats: 20 };

/** クラゲ：触れるとしびれて、背中の荷物を落とす（倒す相手ではない） */
export const JELLY = { n: 7, r: 1.0, slow: 0.9, safe: 2.5, drop: 3 };
