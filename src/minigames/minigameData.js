import { LOCALE, t as tr } from '../i18n/i18n.js';
// ミニゲームの定義と報酬（データのみ）。決まりは docs/spec.md の「ミニゲーム」

/**
 * 5種のミニゲーム。page は minigames/<page>.html。
 * stars: ★1〜★4 になる点数（下限）。tierOf があればそちらで決める（正確さ・水揚げ率など、点数がゲームの設定で変わるもの）。
 * max: サーバーが受け付ける点数の上限（supabase/minigames.sql と同じ値）。
 */
export const MINIGAMES = [
  {
    id: 'dolphin', page: 'dolphin', name: tr('イルカショー'), icon: '🐬', unit: tr('点'),
    text: tr('リングと同じ色のボタンを合図に合わせて押し、3頭のイルカを跳ばせる（約30秒）'),
    // 判定の正確さ（PERFECT 2・GOOD 1 の割合）で決める
    tierOf: (score, info) => countUp(info?.acc ?? 0, [0.35, 0.5, 0.75, 0.9]),
    starText: [tr('正確さ35%'), tr('正確さ50%'), tr('正確さ75%'), tr('正確さ90%')],
    max: 500000,
  },
  {
    id: 'toami', page: 'toami', name: tr('投網'), icon: '🎣', unit: tr('点'),
    text: tr('弧を描いて振りかぶり、反動に合わせて上へはらって網を円く広げる（6投）'),
    stars: [10, 25, 45, 70], max: 5000,
  },
  {
    id: 'amiage', page: 'amiage', name: tr('網あげ拍子'), icon: '🦀', unit: tr('円'), yen: true,
    text: tr('刺し網にかかったカニやエビを、拍に合わせてたぐり込む（いちばんやさしい「凪」は★3まで）'),
    // 水揚げ率（取れた金額 ÷ 取れる最大の金額）で決める。いちばんやさしい「凪」は★3まで
    tierOf: (score, info) => Math.min(countUp(info?.ratio ?? 0, [0.3, 0.5, 0.72, 0.9]), info?.diff === 0 ? 3 : 4),
    starText: [tr('水揚げ率30%'), tr('水揚げ率50%'), tr('水揚げ率72%'), tr('水揚げ率90%')],
    max: 5000000,
  },
  {
    id: 'katsuo', page: 'katsuo', name: tr('カツオ一本釣り'), icon: '🐟', unit: 'pt',
    text: tr('竿先がしなった瞬間に引き抜く。マグロが混じると高得点（20秒）'),
    stars: [700, 1400, 2200, 3000], max: 30000,
  },
  {
    id: 'rov', page: 'rov', name: tr('深海ROV'), icon: '🤖', unit: tr('点'),
    text: tr('水中ドローンを操縦して、深海のセンジュナマコを集める（60秒）'),
    stars: [600, 1200, 2400, 3500], max: 100000,
  },
];
export const getMinigame = (id) => MINIGAMES.find((g) => g.id === id);

/** 下限の並び（小さい順）を超えた数 */
function countUp(v, mins) {
  let n = 0;
  for (const m of mins) if (v >= m) n++;
  return n;
}

/** 点数（と判定の材料）から★の数（0〜4） */
export function tierOf(game, score, info) {
  if (game.tierOf) return game.tierOf(score, info);
  return countUp(score, game.stars);
}

/** ★の基準の説明 */
export const starLabels = (game) => game.starText ?? game.stars.map((s) => `${s.toLocaleString(LOCALE)}${game.unit}`);

/** 1日に遊べるゲームの数と、1つのゲームを本番で遊べる回数（それ以降は練習：記録・報酬なし） */
export const DAILY_COUNT = 3;
export const PLAYS_PER_DAY = 3;

/**
 * ★に届いたときの報酬（その日のそのゲームで初めて届いたときだけ。あとの回で★が上がれば差の分を渡す）。
 * coin は水族館の規模で増やす（イベントの報酬と同じ：Lv1 で1倍）。1ゲームで最大 100 ダイヤ、1日 300 ダイヤ。
 */
export const STAR_REWARD = [
  { dia: 10, coin: 2000 },
  { dia: 15, coin: 3000 },
  { dia: 25, coin: 5000 },
  { dia: 50, coin: 10000, item: 'boost5m' },
];

/**
 * 日ごとのランキングの報酬（ゲームごと。次の日以降にミニゲームのタブを開くと受け取れる）。
 * 同じ点数は同じ順位。参加＝その日に本番を1回以上遊んだ。
 */
export const RANK_REWARD = [
  { upTo: 1, label: tr('1位'), dia: 300, item: 'boost1h' },
  { upTo: 3, label: tr('2〜3位'), dia: 150, item: 'boost5m' },
  { upTo: 10, label: tr('4〜10位'), dia: 80 },
  { upTo: 50, label: tr('11〜50位'), dia: 40 },
  { upTo: Infinity, label: tr('参加'), dia: 15 },
];
export const rankReward = (rank) => RANK_REWARD.find((r) => rank <= r.upTo);

/** ミニゲームの1日の区切り：日本時間の0時（全員で同じ日のランキングを競うため、端末の時刻帯によらない） */
export function mgDay(t = Date.now()) {
  return new Date(t + 9 * 3600000).toISOString().slice(0, 10);
}

/** 次の区切り（日本時間の0時）までのミリ秒 */
export function msToNextDay(t = Date.now()) {
  const day = 86400000;
  return day - ((t + 9 * 3600000) % day);
}

/** 5種から3種を選ぶ10通り（毎日1つずつ進む。どの日も全員同じ。並びは同じゲームが続きすぎないように混ぜた） */
const COMBOS = [
  [0, 1, 2], [2, 3, 4], [0, 1, 3], [1, 2, 4], [0, 3, 4],
  [0, 1, 4], [1, 2, 3], [0, 2, 4], [1, 3, 4], [0, 2, 3],
];

/** その日に遊べる3種 */
export function gamesOfDay(day = mgDay()) {
  const n = Math.round(Date.parse(`${day}T00:00:00Z`) / 86400000);
  return COMBOS[((n % COMBOS.length) + COMBOS.length) % COMBOS.length].map((i) => MINIGAMES[i]);
}
