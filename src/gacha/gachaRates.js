import { commonRates, machineOf } from './gachaMachines.js';

/**
 * レア度ごとの出る確率（%）。管理者ツールの「ガチャ」タブで、共通の値とガチャごとの値を決められる（無ければここの値）。
 * 抽選（gacha.js・decor.js）と確率の表（oddsOf・decorOdds）は、どちらも tiersOf の値を使う（表示と中身をずらさない）。
 */
export const RARITIES = [1, 2, 3, 4];
export const DEFAULT_RATES = { 1: 52, 2: 28, 3: 10, 4: 10 }; // 金は10回に1回

/** そのガチャの確率：ガチャごとの値 → 共通の値 → 組み込みの値 */
export const ratesOf = (id) => machineOf(id)?.rates ?? commonRates() ?? DEFAULT_RATES;

/** 実際に出るレア度と確率 [{ rarity, rate }]（合計100）。rarities は出る物のあるレア度。物が無いレア度と0%のレア度は除いて割り直す */
export function tiersOf(id, rarities) {
  const has = RARITIES.filter((r) => rarities.includes(r));
  // 出る物のあるレア度が全部0%なら、組み込みの値で引く（引けないガチャにしない）
  for (const rates of [ratesOf(id), DEFAULT_RATES]) {
    const list = has.filter((r) => rates[r] > 0);
    const total = list.reduce((s, r) => s + rates[r], 0);
    if (list.length) return list.map((r) => ({ rarity: r, rate: (rates[r] / total) * 100 }));
  }
  return [];
}

/** tiers（tiersOf の値。しぼってもよい）から1つ選ぶ。u は 0〜1 の乱数 */
export function pickRarity(tiers, u) {
  let x = u * tiers.reduce((s, t) => s + t.rate, 0);
  return (tiers.find((t) => (x -= t.rate) < 0) ?? tiers.at(-1)).rarity;
}
