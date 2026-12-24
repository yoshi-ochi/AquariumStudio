import { tone } from './frogs83a.js';
import { blots, dome, mix, ridge, scatter, warts } from './frogKit83.js';
import { crest, curve, gills, newt, tubeOn, V } from './newtKit83.js';

/** 第83弾の有尾類7種とアシナシイモリ。寸法の表と、種の決め手の飾りだけを書く。数値と出典は docs/model/batches/83.md */
const both = (fn) => [1, -1].flatMap(fn);
const FORE4 = [[-32, 0.024], [2, 0.031], [32, 0.031], [64, 0.022]];
const HIND5 = [[-6, 0.02], [20, 0.029], [44, 0.034], [68, 0.032], [96, 0.022]];
const back = (top, base, light, dark, k) => ({ n: 4, to: curve(top), hex: tone(base, light, dark, k) });

/** オキナワイボイモリ：幅の広いどっしりした胴、背のまん中の太い隆条、ろっ骨に沿ううねと、その先で横へ突き出すこぶ、大きな三角の頭、橙の足の裏と尾の下 */
export function iboimori(c) {
  const black = mix(c.colors.body, 0x2c231e, 0.45);
  const [light, dark] = [mix(black, 0x7a6452, 0.5), mix(black, 0x0c0908, 0.5)];
  const orange = mix(c.colors.fin, 0xe88028, 0.4);
  const leg = (t, i) => (i === 2 || i === 3 ? mix(orange, black, 0.35) : mix(black, light, 0.45 * (i % 2)));
  const ribs = Array.from({ length: 12 }, (_, i) => 0.265 - i * 0.0225);
  return newt({
    vent: -0.03, neck: 0.325, sway: 17, waves: 1, pt: 0.74, pb: 0.72, tp: 1.3,
    tail: [[0, 38, 33, 29], [0.12, 40, 33, 18], [0.35, 41, 32, 10], [0.62, 33, 26, 6], [0.86, 17, 13, 3.4], [1, 3, 3, 1]],
    body: [[0, 39, 34, 46], [0.2, 42, 36, 70], [0.45, 44, 37, 80], [0.7, 42, 36, 72], [0.92, 37, 33, 50]],
    head: { w: 70, top: 37, bot: 31, a: 2.8, b: 2.2, pinch: 0.82, my: -4, nose: 0.2, blunt: 1 },
    height: [[-0.5, 0.014], [-0.35, 0.03], [-0.05, 0.05], [0.3, 0.054], [0.5, 0.05]],
    zones: () => [back([[-0.5, 128], [-0.05, 126], [0.02, 96], [0.27, 98], [0.5, 101]], black, light, dark, 0.7), { n: 2, to: () => 180, hex: (s, d, h) => (s < -0.01 ? mix(orange, 0xf0a050, 0.4 * h) : mix(c.colors.belly, black, 0.3 + 0.4 * h)) }],
    eye: { u: 0.56, deg: 58, r: 0.0115, sink: 0.2, open: [43, 46], lids: { up: mix(black, light, 0.55), down: mix(black, light, 0.3), edge: 0x0d0a08 }, iris: 0x3a2818, ring: 0x6a4c2a, pupilDeg: 33 },
    mouth: { hex: 0x0e0a08, w: 0.0022, pts: [[1, 100], [0.9, 101], [0.66, 104], [0.44, 104], [0.27, 98]] },
    fore: { k: 1.45, th: 1.95, y: 0.047, r: 0.006, list: FORE4.map(([d, l]) => [d, l * 1.3]), hex: leg, toeHex: (i, j) => (j > 0.6 ? orange : light) },
    hind: { k: 1.45, th: 2.05, y: 0.045, r: 0.006, list: HIND5.map(([d, l]) => [d, l * 1.3]), hex: leg, toeHex: (i, j) => (j > 0.6 ? orange : light) },
    extras: (B) => [
      ridge(B, [0.4, 0.33, 0.25, 0.15, 0.05, -0.05, -0.16].map((s) => [s, 0]), { w: 0.026, h: 0.014, hex: light }),
      both((side) => ribs.map((u) => ridge(B, [[u + 0.012, 24], [u + 0.005, 48], [u, 68]], { w: 0.015, h: 0.0085, side, hex: (i) => mix(black, light, 0.35 + 0.4 * i) }))), // ろっ骨のうね
      both((side) => ribs.map((u, i) => dome(B, { u, deg: 78, ru: 0.0104, rd: 12, h: 0.027 - 0.008 * Math.pow((i - 5.5) / 5.5, 2), side, n: 6, low: true, hex: (k) => mix(orange, light, 0.05 + k * 0.9) }))),
      both((side) => [
        ridge(B, [[0.468, 46], [0.448, 47], [0.432, 44]], { w: 0.011, h: 0.0036, side, hex: mix(black, light, 0.5) }), // 鼻先から目の前へのかど
        dome(B, { u: 0.372, deg: 56, ru: 0.03, rd: 17, h: 0.0095, side, n: 9, hex: (k) => mix(black, light, 0.42 - 0.3 * k) }), // 耳腺のふくらみ
        dome(B, { u: 0.366, deg: 88, ru: 0.024, rd: 15, h: 0.0095, side, n: 8, hex: (k) => mix(black, light, 0.6 - 0.45 * k) }), // あごの角の、骨のとげの張り出し
        ridge(B, [[0.338, 96], [0.334, 125], [0.332, 152], [0.332, 178]], { w: 0.012, h: 0.004, side, hex: mix(black, light, 0.3) }), // のどのひだ
      ]).flat(),
      warts(B, scatter(26, [-0.24, -0.04], [12, 80], 4), (o) => [0.0062, 0.0048, o.h > 0.5 ? light : mix(light, black, 0.5)], 4),
      warts(B, scatter(46, [0.335, 0.485], [8, 92], 9).filter((o) => !(o.u > 0.402 && o.u < 0.444 && o.deg > 34 && o.deg < 82)), (o) => [0.0026 + 0.0022 * o.h, 0.0026, mix(light, black, 0.6 * o.h)], 4), // 顔のざらつき
    ],
  });
}

/** サンショウウオ2種の、ぬれた肌の細かい点（左右ばらばら） */
const flecks = (B, n, range, deg, hex, r, seed) => blots(B, scatter(n, range, deg, seed).map((o) => [o.u, o.deg, r * (0.7 + 0.6 * o.h), Math.min(13.9, (r * (0.7 + 0.6 * o.h) * 57) / Math.max(0.01, B.w(o.u))), o.side]), hex, { n: 4, lift: 0.0008 });

/** トウキョウサンショウウオ：小さく細い黄褐色の体、短い尾（全長の約4割）、短いあし、体側の青白い点 */
export function tokyosanshouuo(c) {
  const brown = mix(c.colors.body, 0x755a2c, 0.45);
  const [light, dark] = [mix(brown, 0xb89c5c, 0.55), mix(c.colors.fin, 0x35280f, 0.5)];
  const belly = mix(c.colors.belly, 0xb8a478, 0.4);
  const leg = (t, i) => (i === 2 || i === 3 ? belly : mix(brown, i % 2 ? light : dark, 0.3));
  return newt({
    vent: -0.09, neck: 0.345, sway: 17, waves: 1.05, grooves: 12, depth: 0.1,
    tail: [[0, 30, 28, 27], [0.15, 29, 26, 21], [0.4, 27, 24, 14], [0.7, 23, 20, 8], [0.9, 14, 12, 4], [1, 4, 3, 1.4]],
    body: [[0, 31, 29, 33], [0.25, 33, 32, 40], [0.55, 34, 33, 42], [0.85, 31, 30, 37], [0.97, 29, 27, 34]],
    head: { w: 44, top: 30, bot: 27, a: 2.8, b: 2, pinch: 0.86, my: -4 },
    height: [[-0.5, 0.012], [-0.3, 0.028], [-0.05, 0.036], [0.25, 0.04], [0.4, 0.045], [0.5, 0.044]],
    zones: () => [back([[-0.5, 118], [0, 104], [0.33, 104], [0.5, 101]], brown, light, dark, 0.6), { n: 2, to: () => 180, hex: tone(belly, 0xd0c090, brown, 0.6) }],
    eye: { u: 0.5, deg: 52, r: 0.0128, lid: brown, rim: dark, iris: 0x2a2012, inner: 0x1a140c, stretch: 1, size: 0.45, glint: 0.2 },
    mouth: { hex: dark, end: 0.16 },
    fore: { k: 0.86, th: 1, y: 0.034, list: FORE4.map(([d, l]) => [d, l * 0.84]), hex: leg, toeHex: mix(brown, light, 0.4) },
    hind: { k: 0.88, th: 1.06, y: 0.034, list: HIND5.map(([d, l]) => [d, l * 0.84]), hex: leg, toeHex: mix(brown, light, 0.4) },
    extras: (B) => [
      flecks(B, 38, [-0.4, 0.44], [8, 80], dark, 0.0045, 3),
      flecks(B, 26, [-0.14, 0.34], [78, 112], 0xb8c8cc, 0.0042, 8),
      crest(B, [-0.49, -0.13], 10, { h: (k) => 0.005 * Math.sin(Math.min(1, k * 1.4) * Math.PI), hex: mix(light, 0xc8a83c, 0.45) }),
    ],
  });
}

/** エゾサンショウウオ：暗褐色の太い体、幅の広い頭、全長の半分を超える左右に平たい尾、長いあし、うすい金色の点 */
export function ezosanshouuo(c) {
  const brown = mix(c.colors.body, 0x3c3028, 0.4);
  const [light, dark] = [mix(brown, 0x9a846a, 0.65), mix(c.colors.fin, 0x15100d, 0.7)];
  const edge = mix(brown, 0xa89068, 0.65);
  const belly = mix(c.colors.belly, 0x6a5e52, 0.4);
  const leg = (t, i) => (i === 2 || i === 3 ? belly : mix(brown, i % 2 ? light : dark, 0.35));
  return newt({
    vent: 0.025, neck: 0.375, sway: 21, waves: 1.15, grooves: 11, depth: 0.1, tailRings: 11,
    tail: [[0, 27, 25, 24], [0.1, 28, 26, 17], [0.3, 33, 29, 10.5], [0.6, 33, 28, 6.5], [0.85, 23, 19, 3.6], [1, 4, 3, 1]],
    body: [[0, 29, 27, 32], [0.25, 32, 31, 40], [0.55, 33, 32, 42], [0.85, 30, 28, 36], [0.97, 27, 25, 33]],
    head: { w: 46, top: 27, bot: 24, a: 3.2, b: 2.2, pinch: 0.8, my: -4 },
    height: [[-0.5, 0.026], [-0.3, 0.032], [-0.05, 0.034], [0.2, 0.038], [0.4, 0.044], [0.5, 0.043]],
    zones: () => [back([[-0.5, 128], [0, 112], [0.36, 106], [0.5, 101]], brown, light, dark, 0.95), { n: 2, to: () => 180, hex: tone(belly, 0x94866e, brown, 0.6) }],
    eye: { u: 0.52, deg: 54, r: 0.0125, lid: brown, rim: dark, iris: 0x1e1812, inner: 0x14100c, stretch: 1, size: 0.45, glint: 0.22 },
    mouth: { hex: 0x15110e, end: 0.1 },
    fore: { k: 1.08, th: 1.02, y: 0.034, list: FORE4, hex: leg, toeHex: mix(brown, light, 0.45) },
    hind: { k: 1.12, th: 1.1, y: 0.034, list: HIND5.map(([d, l]) => [d, l * 1.08]), hex: leg, toeHex: mix(brown, light, 0.45) },
    extras: (B) => [
      blots(B, [[0.31, 22, 1], [0.26, 50, -1], [0.2, 16, -1], [0.17, 56, 1], [0.1, 26, 1], [0.08, 60, -1], [0.02, 18, -1], [-0.03, 54, 1], [-0.12, 50, -1], [-0.16, 44, 1], [-0.25, 60, -1], [-0.29, 50, 1], [-0.38, 60, -1], [-0.41, 50, 1], [0.44, 30, 1], [0.41, 44, -1]].map(([u, d, q], i) => [u, d, 0.02 + 0.008 * ((i * 0.37) % 1), 13, q, i * 0.4]), dark, { n: 7, wob: 0.34, lift: 0.0009 }), // 黒褐色のしみ
      flecks(B, 30, [-0.4, 0.44], [10, 100], 0xa08c58, 0.0036, 5),
      crest(B, [-0.495, 0.0], 12, { h: (k) => 0.017 * Math.sin(Math.min(1, k * 1.05 + 0.06) * Math.PI), hex: edge }),
      crest(B, [-0.495, -0.08], 9, { deg: 180, h: (k) => 0.012 * Math.sin(Math.min(1, k + 0.08) * Math.PI), hex: edge }),
    ],
  });
}

/** タイガーサラマンダー：太い黒い体に、不規則な黄色い斑と横じま。幅の広い丸い頭と小さな目 */
export function tigersalamander(c) {
  const black = mix(c.colors.body, 0x1c1a1c, 0.5);
  const [sheen, dark] = [mix(black, 0x4a4648, 0.5), mix(black, 0x080708, 0.5)];
  const yellow = mix(c.colors.fin, 0xeccc34, 0.5);
  const olive = mix(c.colors.belly, 0x6e6838, 0.4);
  const leg = (t, i, j) => (i === 2 || i === 3 ? olive : j === 2 || j === 5 ? yellow : i % 2 ? sheen : black);
  const spots = [[0.3, 24, 0.022, 26, 1, 0.3], [0.31, 62, 0.02, 24, -1], [0.24, 66, 0.017, 34, 1, 0.2], [0.23, 20, 0.02, 26, -1, -0.4], [0.16, 32, 0.02, 34, 1], [0.15, 74, 0.02, 30, -1], [0.08, 82, 0.018, 26, 1], [0.08, 24, 0.022, 28, -1, 0.5], [0.01, 30, 0.02, 32, 1, -0.3], [0.0, 76, 0.02, 30, -1], [-0.06, 72, 0.02, 34, 1], [-0.07, 18, 0.019, 30, -1], [0.4, 40, 0.017, 20, 1], [0.42, 48, 0.018, 22, -1, 0.4], [0.36, 86, 0.018, 18, 1], [0.38, 84, 0.016, 18, -1], [0.455, 72, 0.012, 14]];
  const bars = Array.from({ length: 6 }, (_, i) => [-0.14 - i * 0.05, 62 + 12 * ((i * 0.6) % 1), 0.0125, 62, i % 2 ? 1 : -1, 0.15]);
  const bars2 = Array.from({ length: 5 }, (_, i) => [-0.165 - i * 0.05, 66, 0.0115, 48, i % 2 ? -1 : 1, -0.1]);
  return newt({
    vent: -0.055, neck: 0.36, sway: 17, waves: 1, grooves: 0,
    tail: [[0, 38, 35, 33], [0.12, 37, 33, 25], [0.35, 34, 30, 17], [0.65, 27, 24, 10], [0.88, 16, 14, 5], [1, 4, 3, 1.5]],
    body: [[0, 40, 38, 42], [0.25, 45, 43, 53], [0.55, 46, 45, 57], [0.85, 42, 40, 49], [0.97, 39, 36, 46]],
    head: { w: 60, top: 39, bot: 33, a: 3.2, b: 2.2, pinch: 0.84, my: -6, nose: 0.2 },
    height: [[-0.5, 0.016], [-0.3, 0.036], [-0.05, 0.048], [0.25, 0.053], [0.4, 0.06], [0.5, 0.058]],
    zones: () => [back([[-0.5, 128], [0, 118], [0.36, 110], [0.5, 101]], black, sheen, dark, 0.6), { n: 2, to: () => 180, hex: tone(olive, mix(olive, yellow, 0.35), black, 0.8) }],
    eye: { u: 0.6, deg: 56, r: 0.0118, lid: black, rim: 0x5a5020, iris: 0x3a3214, inner: 0x1a1610, stretch: 1, size: 0.5, glint: 0.2 },
    mouth: { hex: yellow, end: 0.1, w: 0.0026 },
    fore: { k: 1.12, th: 1.35, y: 0.046, r: 0.0046, list: FORE4, hex: leg, toeHex: (i, j) => (j > 0.6 ? mix(black, yellow, 0.5) : sheen) },
    hind: { k: 1.12, th: 1.45, y: 0.046, r: 0.0046, list: HIND5, hex: leg, toeHex: (i, j) => (j > 0.6 ? mix(black, yellow, 0.5) : sheen) },
    extras: (B) => [blots(B, [...spots.map(([u, d, ru, rd, ...r]) => [u, d, ru * 0.72, u > 0.35 ? rd : rd * 1.45, ...r]), ...bars, ...bars2], yellow, { n: 8, wob: 0.24, lift: 0.0016 })],
  });
}

/** マダライモリ（繁殖期のオス）：緑に黒のつながったまだら、大きく波うつ、黄白と黒の縦じまの背びれ、幅の広い尾びれと銀の帯 */
export function madaraimori(c) {
  const green = mix(c.colors.body, 0x86ae48, 0.8);
  const leaf = mix(green, 0xc0de78, 0.45);
  const black = mix(c.colors.belly, 0x171a13, 0.55);
  const cream = 0xe9dfa6;
  const leg = (t, i, j) => (i === 2 || i === 3 ? black : j === 2 || j === 5 ? black : i % 2 ? leaf : green);
  // 黒い斑：背から脇へ斜めに下りる列を、左右ずらして並べ、となりとつなげて網目にする
  const net = [1, -1].flatMap((q) => Array.from({ length: 15 }, (_, i) => {
    const u = 0.35 - i * 0.045 + (q > 0 ? 0 : 0.02);
    const h = Math.sin(i * 12.9 + q * 4.1);
    const g = (u < -0.06 ? 0.72 : 1) * (0.86 + 0.42 * Math.abs(Math.sin(i * 5.3 + q)));
    return [[u, 31 + 10 * h, 0.022 * g, 24, q, 0.9 * h], [u - 0.017, 72 - 10 * h, (0.021 + 0.005 * h) * g, 23, q, -0.8 * h]];
  }).flat()).filter(([u]) => u > -0.25);
  // 顔の斑：頭のてっぺんの大きな左右ちがいの斑、目の前後へ続く斑、口先と上くちびるの小さな斑
  const face = [
    [0.405, 15, 0.025, 25, 1, 0.5], [0.384, 30, 0.023, 21, -1, -0.4], [0.419, 12, 0.017, 20, -1, 0.3], [0.45, 24, 0.0095, 14, 1, -0.5], [0.464, 14, 0.008, 13, -1, 0.4],
    [0.402, 67, 0.024, 12, 0, 0.35], [0.376, 78, 0.02, 17, 0, -0.3], [0.462, 64, 0.0095, 9, 0, 0.5], [0.442, 84, 0.009, 8, 0], [0.473, 84, 0.0065, 8, 0], [0.418, 89, 0.0075, 8, 0], [0.481, 34, 0.0055, 13, 1], [0.478, 50, 0.005, 10, -1],
  ];
  const wavy = (k, n) => 0.88 + 0.12 * Math.sin(k * Math.PI * 2 * n);
  const bars = (i) => (i % 4 === 0 ? black : i % 4 === 2 ? cream : mix(cream, green, 0.28));
  return newt({
    vent: -0.03, neck: 0.37, sway: 15, waves: 0.95, tailRings: 9,
    tail: [[0, 34, 32, 28], [0.12, 36, 33, 19], [0.35, 36, 32, 11], [0.65, 28, 25, 6.5], [0.88, 14, 13, 3.4], [1, 2.4, 2.4, 1]],
    body: [[0, 35, 34, 37], [0.25, 40, 39, 49], [0.55, 42, 41, 52], [0.85, 37, 35, 43], [0.97, 32, 30, 37]],
    head: { w: 56, top: 34, bot: 28, a: 2.9, b: 2.2, pinch: 0.78, my: -5, nose: 0.24, blunt: 1 },
    height: [[-0.5, 0.046], [-0.25, 0.05], [-0.05, 0.05], [0.2, 0.053], [0.4, 0.06], [0.5, 0.058]],
    zones: () => [back([[-0.5, 118], [0, 108], [0.35, 104], [0.5, 101]], green, leaf, mix(green, 0x3e6a2c, 0.5), 0.6), { n: 2, to: () => 180, hex: (s, d, h) => (h > 0.82 && s < 0.33 ? mix(cream, black, 0.35) : mix(black, 0x34382c, 0.5 * h)) }],
    eye: { u: 0.53, deg: 60, r: 0.0135, sink: 0.22, open: [46, 50], lids: { up: mix(green, 0x3e5a26, 0.3), down: mix(black, green, 0.25), edge: 0x12140e }, iris: 0x9c7228, ring: 0xdcb850, bar: 0x1e160b, pupilDeg: 27 },
    mouth: { hex: 0x0c0d0a, w: 0.002, pts: [[1, 100], [0.9, 101], [0.66, 104], [0.44, 104], [0.27, 97]] },
    fore: { k: 1.4, th: 1.25, y: 0.048, r: 0.0044, list: FORE4.map(([d, l]) => [d, l * 1.45]), hex: leg, toeHex: (i, j) => (j < 0.5 ? leaf : black) },
    hind: { k: 1.4, th: 1.35, y: 0.047, r: 0.0046, list: HIND5.map(([d, l]) => [d, l * 1.35]), hex: leg, toeHex: (i, j) => (j < 0.5 ? leaf : black) },
    extras: (B) => [
      blots(B, [...net, ...face], black, { n: 6, wob: 0.4, lift: 0.0014 }),
      blots(B, [[0.47, 118], [0.452, 138], [0.435, 116], [0.424, 150], [0.4, 128], [0.385, 152]].map(([u, d], i) => [u, d, 0.0032 + 0.0012 * (i % 2), 6, 0]), mix(cream, 0xf4f0dc, 0.5), { n: 4, lift: 0.0012 }), // のどの白い点
      both((side) => [
        dome(B, { u: 0.383, deg: 52, ru: 0.024, rd: 16, h: 0.007, side, n: 7, low: true, hex: (k) => mix(green, leaf, 0.5 - 0.4 * k) }), // 耳腺のふくらみ
        ridge(B, [[0.47, 48], [0.455, 50], [0.442, 46]], { w: 0.009, h: 0.0022, side, hex: leaf }), // 鼻先から目の前へのかど
        ridge(B, [[0.362, 100], [0.357, 128], [0.355, 154], [0.355, 178]], { w: 0.011, h: 0.0038, side, hex: mix(black, 0x4a4c3c, 0.5) }), // のどのひだ
      ]).flat(),
      crest(B, [-0.02, 0.345], 28, { w: 0.0055, h: (k) => 0.062 * Math.pow(Math.sin(Math.min(1, 0.05 + k * 0.93) * Math.PI), 0.55) * wavy(k, 4), hex: bars }),
      crest(B, [-0.498, -0.02], 18, { h: (k) => 0.044 * Math.pow(Math.sin(Math.min(1, 0.04 + k * 0.93) * Math.PI), 0.65) * wavy(k + 0.1, 3.2), hex: (i) => (i % 4 === 0 ? black : mix(green, cream, 0.35 + 0.3 * (i % 2))) }),
      crest(B, [-0.498, -0.08], 12, { deg: 180, h: (k) => 0.03 * Math.pow(Math.sin(Math.min(1, 0.04 + k * 0.96) * Math.PI), 0.7), hex: (i) => (i % 3 === 0 ? black : mix(green, 0x8a7434, 0.4)) }),
      both((side) => ridge(B, [-0.08, -0.16, -0.24, -0.32, -0.4, -0.46].map((s) => [s, 94]), { w: 0.02, h: 0.0024, side, hex: 0xd4e0e0 })), // 尾の銀白の帯
    ],
  });
}

/** グレーターサイレン：うなぎ形の長い体、小さな前あしだけ、頭の後ろの赤い外えら3対、体側の黄緑の点 */
export function greatersiren(c) {
  const olive = mix(c.colors.body, 0x4e5038, 0.5);
  const [light, dark] = [mix(olive, 0x80845a, 0.5), mix(olive, 0x23261c, 0.6)];
  const belly = mix(c.colors.belly, 0x82846a, 0.4);
  const red = mix(c.colors.fin, 0xb03a34, 0.55);
  return newt({
    vent: -0.2, neck: 0.425, sway: 36, waves: 1.3, grooves: 36, depth: 0.1, tailRings: 7,
    tail: [[0, 25, 24, 20], [0.15, 26, 24, 14], [0.4, 25, 22, 9], [0.7, 19, 17, 5], [0.9, 11, 9, 2.6], [1, 2.5, 2, 0.8]],
    body: [[0, 25, 24, 23], [0.3, 27, 26, 27], [0.6, 28, 27, 28], [0.85, 26, 25, 26], [0.97, 24, 22, 24.5]],
    head: { w: 28, top: 21, bot: 18, a: 3.4, b: 2.3, pinch: 0.94, my: -4, nose: 0.3 },
    height: [[-0.5, 0.022], [-0.3, 0.025], [0, 0.0265], [0.3, 0.028], [0.42, 0.034], [0.5, 0.032]],
    zones: () => [{ ...back([[-0.5, 126], [0, 108], [0.42, 106], [0.5, 101]], olive, light, dark, 0.6), n: 2 }, { n: 2, to: () => 180, hex: tone(belly, 0x9a9c80, olive, 0.6) }],
    eye: { u: 0.62, deg: 58, r: 0.0042, lid: olive, rim: dark, iris: 0x15140f, inner: 0x0e0d0a, stretch: 1, size: 0.5, glint: 0.22, k: 7 },
    nostril: { r: 0.0013 },
    mouth: { hex: dark, end: 0.22, w: 0.0013 },
    fore: { s: 0.382, k: 0.46, th: 0.5, y: 0.02, r: 0.0022, list: [[-34, 0.0105], [0, 0.014], [30, 0.014], [62, 0.0105]], hex: olive, toeHex: light },
    extras: (B) => [
      both((q) => gills(B, q, { s: 0.418, len: 0.056, tuft: 0.019, n: 5, stem: mix(olive, red, 0.45), red, tip: mix(red, 0xd8685c, 0.6), up: 0.9, w: 0.0026 })),
      flecks(B, 40, [-0.42, 0.38], [34, 100], 0xb4bc5c, 0.0032, 7),
      crest(B, [-0.498, -0.24], 10, { h: (k) => 0.013 * Math.sin(Math.min(1, k * 0.9 + 0.1) * Math.PI), hex: mix(olive, dark, 0.35) }),
      crest(B, [-0.498, -0.24], 8, { deg: 180, h: (k) => 0.01 * Math.sin(Math.min(1, k * 0.9 + 0.1) * Math.PI), hex: mix(olive, light, 0.35) }),
    ],
  });
}

/** マッドパピー：四角く平たい頭、ふさふさの赤い外えら3対、前後とも4本の指、青黒い丸い斑、ひれの付いた尾 */
export function mudpuppy(c) {
  const rust = mix(c.colors.body, 0x665648, 0.6);
  const [light, dark] = [mix(rust, 0xb08c68, 0.5), mix(rust, 0x3c2c26, 0.6)];
  const belly = mix(c.colors.belly, 0xc4b4a0, 0.4);
  const red = mix(c.colors.fin, 0xc0222a, 0.5);
  const spot = 0x272a38;
  const leg = (t, i, j) => (i === 2 || i === 3 ? belly : mix(rust, i % 2 ? light : dark, 0.35));
  const FOUR = [[-24, 0.026], [8, 0.032], [38, 0.03], [68, 0.022]];
  const web = mix(rust, light, 0.3);
  return newt({
    vent: -0.17, neck: 0.33, sway: 17, waves: 1.05, grooves: 11, depth: 0.085, tailRings: 8, pt: 0.85, pb: 0.8,
    tail: [[0, 32, 30, 27], [0.15, 33, 30, 18], [0.45, 33, 29, 10], [0.75, 27, 23, 5.5], [0.92, 17, 14, 3], [1, 6, 5, 1.2]],
    body: [[0, 32, 31, 32], [0.3, 34, 34, 40], [0.6, 34, 34, 42], [0.85, 31, 30, 38], [0.97, 27, 25, 37]],
    head: { w: 51, top: 25, bot: 22, a: 4.2, b: 2.2, pinch: 0.8, my: -5, nose: 0.42 },
    height: [[-0.5, 0.034], [-0.3, 0.037], [-0.05, 0.038], [0.2, 0.038], [0.35, 0.036], [0.5, 0.033]],
    zones: () => [back([[-0.5, 126], [0, 108], [0.33, 104], [0.5, 101]], rust, light, dark, 0.6), { n: 2, to: () => 180, hex: tone(belly, 0xdcd0bc, rust, 0.5) }],
    eye: { u: 0.62, deg: 56, r: 0.0082, lid: rust, rim: dark, iris: 0x2a1e18, inner: 0x17110e, stretch: 1, size: 0.5, glint: 0.2 },
    mouth: { hex: dark, end: 0.3 },
    fore: { k: 0.9, th: 1.05, y: 0.032, r: 0.0042, s: 0.27, list: FOUR, hex: leg, toeHex: light, web },
    hind: { k: 0.9, th: 1.1, y: 0.032, r: 0.0042, list: [[4, 0.024], [32, 0.031], [58, 0.032], [88, 0.024]], hex: leg, toeHex: light, web },
    extras: (B) => [
      both((q) => gills(B, q, { s: 0.336, len: 0.094, tuft: 0.03, n: 6, stem: mix(rust, red, 0.45), red, tip: mix(red, 0xf0605c, 0.5), w: 0.0038 })),
      flecks(B, 36, [-0.42, 0.3], [10, 104], spot, 0.0085, 6),
      both((side) => dome(B, { u: B.u(0.42), deg: 74, ru: 0.052, rd: 9, h: 0.0006, side, n: 8, hex: dark })), // 鼻から目を通ってえらへ続く暗い筋
      crest(B, [-0.498, -0.13], 12, { h: (k) => 0.016 * Math.pow(Math.sin(Math.min(1, k * 0.88 + 0.12) * Math.PI), 0.7), hex: mix(rust, 0x9a6040, 0.35) }),
      crest(B, [-0.498, -0.2], 9, { deg: 180, h: (k) => 0.013 * Math.sin(Math.min(1, k * 0.88 + 0.12) * Math.PI), hex: mix(rust, 0xa8603c, 0.4) }),
    ],
  });
}

/** コロンビアミズアシナシイモリ：あしの無い長い体、うすい環、後ろ半分の背の低いひれ、小さな目と鼻先の触手、尻の丸い円盤 */
export function ashinashi(c) {
  const slate = mix(c.colors.body, 0x4c4e5a, 0.5);
  const [light, dark] = [mix(slate, 0x8a8c9c, 0.5), mix(c.colors.fin, 0x24242c, 0.5)];
  const belly = mix(c.colors.belly, 0x8e8c98, 0.4);
  return newt({
    swim: true,
    vent: -0.455, neck: 0.44, sway: 34, waves: 1.15, grooves: 30, depth: 0.16, line: 0.13, tailRings: 3,
    tail: [[0, 21, 20, 17], [0.35, 20, 18, 16], [0.7, 15, 13, 13], [1, 7, 6, 7]],
    body: [[0, 22, 21, 18], [0.2, 24, 23, 20], [0.5, 25, 25, 22.5], [0.8, 23, 23, 22], [0.97, 19, 19, 20]],
    head: { w: 20.5, top: 17.5, bot: 15, a: 2.1, b: 1.5, pinch: 0.95, my: -5, nose: 0.2 },
    height: [[-0.5, 0], [0.5, 0]],
    zones: (B) => {
      const ring = (fn, line) => (s, d, h) => (B.groove(s) ? line : fn(s, d, h));
      const top = back([[-0.5, 112], [0.4, 108], [0.5, 100]], mix(slate, light, 0.3), light, slate, 0.5);
      return [{ ...top, n: 2, hex: ring(top.hex, mix(dark, slate, 0.3)) }, { n: 2, to: () => 180, hex: ring(tone(belly, 0xa8a6b2, slate, 0.5), mix(belly, slate, 0.75)) }];
    },
    eye: { u: 0.5, deg: 56, r: 0.0026, lid: light, rim: slate, iris: 0x15151a, inner: 0x0e0e12, stretch: 1, size: 0.5, glint: 0.2, k: 6 },
    nostril: { r: 0.0022, deg: 60 },
    mouth: { hex: dark, end: 0.3, w: 0.0012 },
    extras: (B) => [
      crest(B, [-0.49, -0.02], 16, { h: (k) => 0.012 * Math.pow(Math.sin(Math.min(1, k * 0.9 + 0.1) * Math.PI), 0.7), hex: mix(slate, dark, 0.35) }),
      both((q) => { const { p, n } = B.on(B.u(0.78), 78, q, -0.001); return tubeOn([p, p.clone().addScaledVector(n, 0.0025).add(V(0.001, 0, 0)), p.clone().addScaledVector(n, 0.0045).add(V(0.003, 0, 0))], [0.0018, 0.0014, 0.0007], () => light, 5); }),
      dome(B, { u: -0.478, deg: 180, ru: 0.013, rd: 52, h: 0.002, n: 10, hex: mix(belly, 0xe4dcd8, 0.65) }),
    ],
  });
}
