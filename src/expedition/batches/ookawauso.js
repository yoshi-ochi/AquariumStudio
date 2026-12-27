import { mix, smooth } from '../creatureKit.js';
import { near, paint } from './skin73.js';
import data from './ookawauso.skin.js';
import { swimTuck } from '../mammalSwim.js';

/**
 * オオカワウソ（参照なし型）。形は ookawauso.body.mjs（骨格 → 筋肉 → 1枚の皮）、数値と出典は docs/model/batches/73.md。ここでは色だけを決める。
 * 濃い褐色で、のど・首・口元に、つながらない不ぞろいなクリーム色の斑（1頭ずつ違う）。
 */
const CREAM = 0xe4d6b4;
/** 首の軸（付け根 → 頭）に沿った位置 t と、軸のまわりの前寄りの度合い */
const [A, B] = [[0.225, 0.135], [0.372, 0.229]];
const L2 = (B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2;

export function ookawauso(c) {
  const [body, fin] = [mix(c.colors.body, 0x241c17, 0.42), c.colors.fin]; // 濃い褐色
  const parts = paint(data, (p, q, down) => {
    const [u, v, w] = q;
    let k = mix(body, mix(body, 0x8a6a4c, 0.35), smooth(0.35, 0.9, down));
    k = mix(k, fin, 0.7 * (1 - smooth(0.012, 0.045, p.y)));
    if (u > 1) {
      k = mix(k, 0x33241a, 0.55 * (1 - smooth(1.2, 2.6, near(q, 12, 3.7, 4.6)))); // 目のまわり
      if (near(q, 4.4, 4.2, 6.4) < 1.9) k = mix(k, 0x33241a, 0.45); // 耳
      if (u > 14 && v < 0.2 && v > -4.2 && w < 4.6) k = mix(k, CREAM, u > 15 ? 0.85 : 0.5); // くちびるとあごの先
    }
    // のどの斑：首の前の面に、ふちのふぞろいな斑を置く（左右は少し違う形）
    const t = ((p.x - A[0]) * (B[0] - A[0]) + (p.y - A[1]) * (B[1] - A[1])) / L2;
    const front = p.n.x * 0.55 - p.n.y * 0.84;
    const a = p.z * 100 + 0.8;
    const blot = Math.sin(t * 15 + 1.1 * Math.sin(a * 1.1)) + 0.75 * Math.sin(a * 1.5 + t * 6) + 0.35;
    if (t > -0.05 && t < 1.25 && front > 0.12 && blot > 0 && v < 1.5) k = CREAM;
    return k;
  }, { parts: { 5: mix(fin, 0x2a1e16, 0.25), 11: 0xc8b89c } });
  (Array.isArray(parts) ? parts : parts.parts).forEach((g) => swimTuck(g, [0.15, 0.115, -0.1, 0.105])); // 水中では脚をたたむ
  return parts;
}
