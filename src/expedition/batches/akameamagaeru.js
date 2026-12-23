import { mix } from '../creatureKit.js';
import { eyeRings } from '../creatureCephKit.js';
import { oval } from '../creatureZone.js';
import { frogEye, frogLeg } from './frog74.js';
import { curve, done, skull, spined, trunk, zoned } from './herp74.js';

/**
 * アカメアマガエル Agalychnis callidryas（参照なし型）。数値と出典は docs/model/batches/74.md。
 * 頭胴長1、+X が頭、y = 0 が地面。細い体を長いあしで持ち上げ、上体を起こした姿勢（ニホンアマガエルの低い座り姿と輪郭で見分ける）。
 * 脇の青と黄の縞は体の面の色帯そのもの。輪切りの位置を縞の境に合わせてある。
 */
const KEYS = [
  [-0.5, trunk(14, 16, 18)], [-0.475, trunk(44, 40, 50)], [-0.42, trunk(66, 60, 78)], [-0.33, trunk(78, 70, 92, 0.92, 0.9)], [-0.22, trunk(86, 82, 104, 0.88, 0.85)], [-0.08, trunk(96, 98, 128, 0.85, 0.82)], [0.05, trunk(98, 104, 142, 0.85, 0.8)], [0.15, trunk(94, 100, 144, 0.88, 0.8)],
  [0.21, skull(92, [104, 70], [152, 8], [158, -22], [140, -62], -92)], [0.27, skull(92, [106, 74], [160, 8], [168, -20], [146, -56], -82)], [0.335, skull(88, [102, 74], [156, 6], [164, -20], [140, -50], -72)], [0.395, skull(76, [90, 62], [138, 2], [145, -20], [122, -46], -62)],
  [0.445, skull(60, [76, 45], [114, -2], [120, -21], [99, -42], -55)], [0.479, skull(42, [60, 27], [88, -8], [93, -21], [76, -37], -47)], [0.496, skull(20, [40, 8], [60, -12], [63, -21], [51, -31], -38)], [0.502, skull(-3, [18, -8], [27, -16], [28, -21], [23, -26], -29)],
];
const HEIGHT = [[-0.5, 0.2], [-0.4, 0.232], [-0.25, 0.3], [-0.05, 0.405], [0.12, 0.485], [0.25, 0.522], [0.38, 0.53], [0.5, 0.518]];
const N_BAR = 6;
const [B0, STEP] = [0.118, 0.068];
const BARS = Array.from({ length: N_BAR + 1 }, (_, i) => [B0 - i * STEP, B0 - i * STEP - 0.024]).flat(); // 黄の縞の前後のふち
const inFlank = (s) => s < BARS[0] && s > BARS[BARS.length - 1];
const isBar = (s) => BARS.findIndex((b) => s > b) % 2 === 1;
const TOP = curve([[-0.5, 118], [-0.42, 104], [-0.33, 84], [-0.1, 80], [0.08, 88], [0.16, 104], [0.2, 104], [0.3, 101], [0.5, 101]]); // 背の緑の下のふち
const LOW = curve([[-0.5, 121], [-0.42, 118], [-0.33, 128], [-0.1, 130], [0.08, 122], [0.16, 106], [0.2, 105.5], [0.3, 104], [0.5, 104]]); // 脇の青の下のふち
const RINGS = [-0.5, -0.475, -0.445, -0.41, -0.37, ...BARS.slice().reverse(), 0.155, 0.19, 0.225, 0.26, 0.295, 0.33, 0.362, 0.395, 0.422, 0.447, 0.467, 0.483, 0.496, 0.502];

export function akameamagaeru(c) {
  const green = mix(c.colors.body, 0x3fae2c, 0.5);
  const leaf = mix(green, 0x86d84a, 0.6);
  const deep = mix(green, 0x1f7a2a, 0.55);
  const blue = 0x2748b8;
  const violet = 0x3a3a9c;
  const yellow = 0xf2dc5a;
  const orange = mix(c.colors.fin, 0xf4781e, 0.6);
  const cream = mix(c.colors.belly, 0xf8f4e4, 0.5);
  const { S, on, mouth } = spined({ from: -0.5, to: 0.505, height: HEIGHT, keys: KEYS });
  const parts = [zoned(S, RINGS, [
    { n: 5, to: TOP, hex: (s, d, h) => mix(green, h > 0.5 ? leaf : deep, Math.abs(h - 0.5) * 0.85) },
    { n: 2, to: LOW, hex: (s, d, h) => (inFlank(s) ? (isBar(s) ? mix(yellow, 0xfdf0a0, 0.4 * h) : mix(blue, violet, 0.6 * h)) : s > 0.12 ? mix(cream, leaf, 0.3) : blue) },
    { n: 3, to: () => 180, hex: (s, d, h) => mix(cream, 0xe4dfca, 0.4 * h) },
  ])];
  // 背に散る小さな白い点
  for (const [s, d, q, r] of [[0.02, 22, 1, 0.011], [-0.13, 38, -1, 0.012], [-0.24, 12, 1, 0.009], [0.1, 44, -1, 0.009]]) parts.push(oval(S, { u: s, deg: d, ru: r, rd: r * 480, side: q, n: 7, hex: 0xf4f6e4, lift: 0.0025 }));

  // 前あし：二の腕は青、前腕の上は緑、手は橙。いちばん外の指だけは緑がかった色
  const arm = (t, i) => {
    if (i === 3 || i === 4) return cream;
    if (t < 1.7) return i === 0 || i === 7 ? green : blue;
    if (t > 4) return i === 0 || i === 7 ? mix(orange, green, 0.35) : orange;
    return i < 2 || i > 5 ? mix(green, leaf, i % 2 ? 0.1 : 0.4) : mix(cream, orange, 0.3);
  };
  // 後ろあし：上の細い帯だけ緑、ももの前後は青と橙、すねの下は淡い
  const hind = (t, i) => {
    const up = i === 0 || i === 7;
    if (t > 8) return up ? mix(orange, green, 0.3) : orange;
    if (up) return mix(green, leaf, 0.35);
    if (i === 3 || i === 4) return t < 4 ? orange : cream;
    if (t < 4) return i === 1 || i === 2 ? blue : mix(orange, 0xffa050, 0.3);
    return i === 1 || i === 6 ? green : mix(cream, orange, 0.45);
  };
  const digit = (out) => (i, j) => (i === out ? mix(green, orange, 0.35) : j > 0.6 ? mix(orange, 0xffa050, 0.45) : orange);
  for (const q of [1, -1]) {
    parts.push(...frogEye(on(0.338, 58, q, -0.026), 0.077, { lid: mix(green, leaf, 0.35), rim: mix(green, deep, 0.4), iris: 0xd01818, inner: 0xe22a1c, size: 0.6, stretch: 0.3, turn: [0.2, -0.42, 0], glint: 0.12 }));
    const n = on(0.474, 56, q, 0.001);
    parts.push(eyeRings(n.p, n.n, [[0.008, 0, deep], [0.005, 0.0014, 0x10180c]], { k: 6 }));
    parts.push(...frogLeg(q, {
      pts: [[0.13, 0.42, 0.03], [0.115, 0.385, 0.12], [0.075, 0.275, 0.215], [0.15, 0.155, 0.248], [0.245, 0.045, 0.232], [0.285, 0.0175, 0.225]],
      radii: [[0.024, 0.03], [0.042, 0.042], [0.027, 0.027], [0.029, 0.027], [0.0185, 0.021], [0.0145, 0.03]], hex: arm, steps: 14,
      foot: { list: [[-58, 0.098], [-18, 0.13], [16, 0.145], [56, 0.118]], r: 0.0125, pad: 0.029, hex: digit(3), web: mix(orange, 0xffb070, 0.35), reach: 0.62 },
    }));
    parts.push(...frogLeg(q, {
      pts: [[-0.4, 0.22, 0.02], [-0.32, 0.25, 0.105], [-0.15, 0.305, 0.205], [0.02, 0.315, 0.275], [0.045, 0.285, 0.292], [-0.05, 0.225, 0.3], [-0.24, 0.13, 0.29], [-0.41, 0.058, 0.262], [-0.425, 0.034, 0.275], [-0.33, 0.026, 0.325], [-0.235, 0.0175, 0.365]],
      radii: [[0.03, 0.035], [0.055, 0.052], [0.049, 0.044], [0.031, 0.029], [0.026, 0.025], [0.032, 0.029], [0.033, 0.03], [0.0195, 0.0195], [0.0185, 0.019], [0.0175, 0.02], [0.0145, 0.034]], hex: hind, steps: 22,
      foot: { list: [[-24, 0.09], [-2, 0.14], [16, 0.185], [36, 0.21], [60, 0.165]], r: 0.0125, pad: 0.027, hex: digit(4), web: mix(orange, 0xffb070, 0.35), reach: 0.74 },
    }));
  }
  parts.push(mouth([[0.502, 101], [0.49, 101], [0.46, 101], [0.41, 101], [0.35, 101], [0.28, 100], [0.23, 97]], 0.005, 0x3a5a24, 0.002));
  return done(parts);
}
