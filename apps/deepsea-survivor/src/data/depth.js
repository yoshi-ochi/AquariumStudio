import { clamp } from '../core/math.js';
/**
 * 深さと水圧。画面の下へ泳ぐほど深くなり、敵は強く、落とす光は多くなる。
 * 体が耐えられる深さ（耐圧）はレベルとともに伸び、こえると体力がけずられる。
 */
export const START = 600, CEILING = 200, METER = 0.2;
export const depthOf = (y) => START + y * METER;
export const yOf = (m) => (m - START) / METER;
/** 耐圧（m） */
export const limitOf = (lv) => 900 + 110 * (lv - 1);
/** 耐圧を over m こえたとき、1秒にけずられる体力 */
export const crush = (over) => 2 + over * 0.03;
/** はじめの深さとの差（1 = 1000m）。敵の強さ・種類・光の量に効く */
export const deepness = (m) => clamp((m - START) / 1000, -0.4, 6);
export const RATES = { hp: 0.4, dmg: 0.2, xp: 0.8, score: 0.9, mix: 0.4 };
/** 結果の点に足す、いちばん深い所の点（1m あたり） */
export const DEPTH_POINT = 2;
/** 海の層。名前と、海の色 */
export const ZONES = [
  { from: 200, name: '中深層', note: '光がわずかに届く、たそがれの海', color: [9, 44, 78] },
  { from: 1000, name: '漸深層', note: '太陽の光は、もう届かない', color: [6, 24, 50] },
  { from: 3000, name: '深海層', note: '水温2度。生きものは少なく、強い', color: [7, 12, 32] },
  { from: 6000, name: '超深海層', note: '海溝の底へ', color: [12, 6, 24] },
];
export const zoneAt = (m) => ZONES.findLastIndex((z) => m >= z.from);
/** 深さに合わせて、となりの層の色へなめらかに変える */
export function seaColor(m) {
  const i = Math.max(0, zoneAt(m)), a = ZONES[i], b = ZONES[i + 1] ?? a, k = b === a ? 0 : clamp((m - a.from) / (b.from - a.from), 0, 1);
  return `rgb(${a.color.map((v, j) => Math.round(v + (b.color[j] - v) * k)).join()})`;
}
