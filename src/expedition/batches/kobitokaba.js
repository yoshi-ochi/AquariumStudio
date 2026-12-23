import { mix, smooth } from '../creatureKit.js';
import { near, paint } from './skin73.js';
import data from './kobitokaba.skin.js';

/**
 * コビトカバ（参照なし型）。形は kobitokaba.body.mjs（骨格 → 筋肉 → 1枚の皮）、数値と出典は docs/model/batches/73.md。ここでは色だけを決める。
 * 毛のほとんど無い、つやのある肌。背は緑がかった黒褐色、脇は少し淡く、腹・のど・口元は灰色。
 */
const SUN = [0.28, 0.9, 0.33]; // つやの向き（左右で同じ）

export function kobitokaba(c) {
  const back = mix(c.colors.body, 0x20271e, 0.62); // 緑がかった黒褐色
  const grey = mix(c.colors.belly, 0x7e7c72, 0.72);
  return paint(data, (p, q, down) => {
    const [u, v, w] = q;
    let k = mix(back, mix(back, grey, 0.28), smooth(0.35, 0.7, down));
    k = mix(k, grey, 0.8 * smooth(0.72, 0.96, down) * smooth(0.05, 0.14, p.y));
    k = mix(k, 0x23231f, 0.5 * (1 - smooth(0.03, 0.1, p.y))); // 足
    if (u > 2) {
      k = mix(k, grey, 0.55 * smooth(-1.5, -5.5, v) * smooth(8, 20, u)); // 口元とあご
      k = mix(k, mix(grey, 0xb07a70, 0.35), 0.4 * smooth(29, 35, u) * smooth(7.5, 3, v)); // 鼻先は少し赤み
      k = mix(k, 0x1f1f1b, 0.6 * (1 - smooth(1.6, 3.6, near(q, 17.6, 6, 9.6)))); // 目のまわり
      if (near(q, 5.2, 13.8, 8.2) < 2.2) k = mix(k, 0xa07a70, 0.4); // 耳の中
    }
    // つや：上を向いた面のうち、光の来る向きの面だけ明るい（面ごとに強さを変える）
    const n = p.n.x * SUN[0] + p.n.y * SUN[1] + Math.abs(p.n.z) * SUN[2];
    return mix(k, 0xa9b0a6, (0.08 + 0.2 * p.h) * smooth(0.88, 1, n));
  }, { parts: { 12: 0x4a463c }, shade: 0x141512, light: 0xa8aca0 });
}
