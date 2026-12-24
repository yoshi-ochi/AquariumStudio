import { t } from '../../i18n/i18n.js';
// レスキュー号の数値（データのみ）。長さは m、時間は秒。x は右、z は手前が正。船は z 0〜14.5、海は z が負
// 本編の生き物・コイン・図鑑とはつながない。ここのコインはその回だけのもの

export const TIME = 180;
export const HALF_W = 10.5; // 海の幅の半分
export const SEA_Z = -25; // 海の奥の端
export const DECK = { x: 8.2, z1: 14.2 };
/** 船の先の線（真ん中がとがる）。これより手前（大きい z）が甲板 */
export const deckZ = (x) => -2.2 + 3.2 * Math.min(1, Math.abs(x) / 8.8) ** 2;

/** 甲板の設備。甲板に乗れば、離れていても荷物とコインは勝手に飛んでいく */
export const BENCH = { x: 0, z: 2.4 };
export const PILE = { x: 0, z: 5.4 };
export const POOLS = [{ x: -5.9, z: 3.2 }, { x: 5.9, z: 3.2 }, { x: -5.9, z: 7 }, { x: 5.9, z: 7 }];
export const POOL_MAX = 3;

/** 強化の床。値段は cost × 倍率^Lv */
export const PAD_R = 1.5;
export const PAD_UP = 1.75;
export const UPGRADES = [
  { id: 'cutter', name: t('カッター'), x: -3.9, z: 9.6, cost: 24, max: 14 },
  { id: 'fins', name: t('フィン'), x: 0, z: 9.6, cost: 28, max: 7 },
  { id: 'bag', name: t('バッグ'), x: 3.9, z: 9.6, cost: 24, max: 10 },
  { id: 'rope', name: t('ロープ'), x: -3.9, z: 12.7, cost: 30, max: 7 },
  { id: 'crew', name: t('仲間'), x: 0, z: 12.7, cost: 60, max: 6 },
  { id: 'bench', name: t('加工台'), x: 3.9, z: 12.7, cost: 40, max: 10 },
];

// Lv ごとの性能
export const speedOf = (lv) => 10.5 + lv * 0.9;
export const reachOf = (lv) => 2.3 + lv * 0.24;
export const powerOf = (lv) => 20 * 1.5 ** lv; // 1秒に与える量
export const capOf = (lv) => Math.round(20 * 1.42 ** lv);
export const towOf = (lv) => 2 + lv;
export const valueOf = (lv) => 1 + lv * 0.3; // 素材1つのコイン

/** 連続で切ると貯まり、いっぱいになると始まる。甲板にいる間は途切れない */
export const COMBO_KEEP = 1.5;
export const RUSH = { need: 40, sec: 5, speed: 1.35, reach: 1.5, power: 4, pts: 2 };

/** 切って集めるもの。海域が進むほど hp・素材・点が増える（下の grow） */
export const TARGETS = {
  star: { hp: 1, mats: 1, pts: 10, go: 1, r: 0.6 },
  trash: { hp: 2.5, mats: 2, pts: 15, go: 1, r: 0.7 },
  big: { hp: 22, mats: 12, pts: 100, go: 5, r: 1.3 },
};
export const grow = { hp: (a) => 1.9 ** a, mats: (a) => 1 + a * 0.3, coin: (a) => 1.3 ** a, pts: (a) => 1 + a };
export const SPAWN = { star: 46, trash: 16, big: 3 };
export const RESPAWN = 2.6;

/** 海域。ゲージ（go）が need まで貯まると、船が次の海へ進む。4つごとに巨大漁網が道をふさぐ */
const AREAS = [
  { name: t('浅瀬'), kinds: ['aoumigame'], sea: ['#58d6cf', '#2fb3c6'] },
  { name: t('サンゴ礁'), kinds: ['aoumigame', 'mola'], sea: ['#3fc0dc', '#2393c9'] },
  { name: t('沖の海'), kinds: ['mola', 'manta'], sea: ['#2f95d6', '#1c66b0'] },
  { name: t('巨大漁網の海'), kinds: ['manta'], sea: ['#2f7f9c', '#174f7c'], boss: true },
  { name: t('夕焼けの海'), kinds: ['mola', 'manta'], sea: ['#e58f7a', '#8a5aa6'] },
  { name: t('月夜の海'), kinds: ['aoumigame', 'manta'], sea: ['#4a57b8', '#2a2f7d'] },
  { name: t('光る深海'), kinds: ['manta'], sea: ['#1f8f8a', '#0f3f66'] },
  { name: t('巨大漁網の海'), kinds: ['manta'], sea: ['#7a3f86', '#33235f'], boss: true },
];
export const areaOf = (a) => AREAS[a % AREAS.length];
export const needOf = (a) => 60 + a * 26;
export const CRUISE = 1.5; // 次の海へ進む時間
export const CRUISE_LEN = 34;

/** 助ける生き物（採取地で捕れる種だけ。モデルは tools/minigame-bake/rescue.mjs で焼き出す）。len は見た目の大きさ */
export const ANIMALS = {
  aoumigame: { name: t('アオウミガメ'), net: 9, kits: 6, coin: 26, pts: 100, len: 2.1 },
  mola: { name: t('マンボウ'), net: 14, kits: 9, coin: 40, pts: 180, len: 2.2 },
  manta: { name: t('オニイトマキエイ'), net: 20, kits: 12, coin: 60, pts: 300, len: 2.9 },
};
export const CASES = 4; // 海にいる、絡まった生き物の数
export const ANIMAL_GO = 4;

/** ボス：巨大な漁網。ほどくとジンベエザメが泳いで帰る */
export const BOSS = { x: 0, z: -16, r: 3.4, hp: 200, coin: 160, pts: 2000, mats: 40 };
/** 仲間の潜水士：自分で切って、素材を加工台へ送る */
export const CREW = { speed: 9.5, reach: 1.9, power: 0.14 };
