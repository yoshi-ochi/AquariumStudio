import { RARITY_NAME } from '../expedition/creatureData.js';
import { picture } from './rewardBlocks.js';

const pct = (n) => `${+n.toFixed(2)}%`; // 小数2桁まで（11.25% を 11.3% に丸めると、合計が100%に見えなくなる）

/**
 * ガチャの「出る確率」：レア度ごとに、モデルの絵の入った箱を並べる（枠の色はレア度、箱の下に名前）。
 * tiers: [{ rarity, rate, items: [{ entry, name, rate }] }]（entry は rewardBlocks.js の picture が読む書き方）
 */
export const oddsGrid = (tiers, previews) => `<div class="gc-odds">${tiers.map((t) => `<h5><b>${RARITY_NAME[t.rarity]}</b><span>${pct(t.rate)}</span></h5>
  <ul>${t.items.map((s) => `<li><span class="gc-box r${t.rarity}"><span class="rw-pic">${picture(s.entry, previews)}</span><b>${pct(s.rate)}</b></span><small>${s.name}</small></li>`).join('')}</ul>`).join('')}</div>`;
