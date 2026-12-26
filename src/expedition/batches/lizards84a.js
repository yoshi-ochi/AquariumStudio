import { hash3, mix, smooth, span, spikes, thorns } from './reptile84.js';
import { FRONT, HIND, lizard, scale, scaleToes, sheet, V } from './lizardKit84.js';

/** 第84弾のトカゲ（ニホントカゲ・カナヘビ・コモド・カイマントカゲ・ホカケトカゲ・エリマキトカゲ）。数値と出典は docs/model/batches/84.md */

/** ニホントカゲ：つやのある円い体、短いあし、褐色の地に淡い縦の筋と黒褐色の脇、青い尾 */
export function nihontokage(c) {
  const brown = c.colors.body;
  const dark = 0x2e2016;
  const blue = c.colors.fin;
  const pale = mix(c.colors.belly, 0xd8b870, 0.45);
  const tint = (hex, s) => mix(mix(blue, 0x1a4aa0, 0.15), hex, smooth(0.42, 0.62, s));
  const gloss = (hex, h) => mix(hex, 0xfff4dc, h > 0.78 ? 0.17 : 0.05 * h); // つや：ところどころ明るい面
  const skinHex = (j, i) => gloss(mix(brown, dark, 0.35), hash3(j, i, 2));
  const opt = { r: 0.0028, hex: mix(brown, dark, 0.45), claw: 0.005, steps: 6 };
  return lizard({
    path: [[-0.48, 0.09, 0.005], [-0.38, 0.075, 0.009], [-0.26, 0.01, 0.014], [-0.13, -0.025, 0.02], [0.02, -0.01, 0.029], [0.16, 0.004, 0.034], [0.3, 0.004, 0.037], [0.42, 0, 0.045], [0.51, 0, 0.049]],
    R: [[0, 1.5, 1.5, 1.4], [0.08, 6, 5, 5.6], [0.22, 12, 10, 11.5], [0.4, 18, 16, 18], [0.55, 21, 19, 21.5], [0.61, 23.5, 21, 25], [0.72, 27, 24, 31], [0.82, 25, 24, 28], [0.88, 22.5, 22, 22.5], [0.905, 21.5, 21, 21.5]],
    head: { L: 0.092, w: 23.5, t: 21, b: 19.5, opt: { sq: 0.4 } },
    rings: span(0, 0.9, 32),
    zones: () => [
      { n: 1, to: () => 7, hex: (s, d, h) => tint(s > 0.93 ? brown : mix(pale, brown, 0.25), s) },
      { n: 1, to: () => 42, hex: (s, d, h) => gloss(tint(mix(brown, 0x9a7444, 0.3 * h), s), h) },
      { n: 1, to: () => 54, hex: (s) => tint(s > 0.96 ? brown : pale, s) },
      { n: 1, to: () => 88, hex: (s, d, h) => tint(s > 0.97 ? brown : mix(dark, 0x4a3524, 0.4 * h), s) },
      { n: 1, to: () => 102, hex: (s) => tint(pale, s) },
      { n: 2, to: () => 180, hex: (s, d, h) => tint(mix(c.colors.belly, 0xffffff, 0.2 * h), s) },
    ],
    eye: { k: 0.56, deg: 64, r: 5.4, lid: 0x3a281a, iris: 0x2a1c12 },
    ear: { k: 0.06, deg: 84, r: 4, rim: dark },
    legs: {
      f: { s: 0.835, pts: [[0, 0.03, 0.012], [-0.012, 0.03, 0.04], [0.012, 0.0055, 0.058]], radii: [0.013, 0.0098, [0.0045, 0.0065]], toes: scaleToes(FRONT, 0.022), hex: skinHex, opt },
      b: { s: 0.615, pts: [[0, 0.027, 0.012], [0.026, 0.028, 0.044], [0.0, 0.006, 0.06]], radii: [0.016, 0.0118, [0.005, 0.0072]], toes: scaleToes(HIND, 0.036), hex: skinHex, opt },
    },
  });
}

/** ニホンカナヘビ：全長の3分の2をこえる細い尾、かさかさの褐色。背に6本の隆条、脇に黒褐色と黄白の帯 */
export function kanahebi(c) {
  const brown = c.colors.body;
  const dark = mix(c.colors.fin, 0x32241a, 0.45);
  const cream = mix(c.colors.belly, 0xe8dca8, 0.3);
  const skinHex = (j, i) => mix(brown, dark, 0.5 * hash3(j, i, 2));
  const opt = { r: 0.0021, hex: mix(brown, dark, 0.35), claw: 0.006, steps: 6 };
  const RN = [...span(0, 0.6, 20), ...span(0.63, 0.905, 13)];
  return lizard({
    path: [[-0.47, -0.1, 0.004], [-0.37, -0.075, 0.006], [-0.25, 0.02, 0.009], [-0.11, 0.065, 0.013], [0.03, 0.035, 0.019], [0.15, 0.005, 0.029], [0.27, -0.004, 0.036], [0.38, 0, 0.045], [0.5, 0, 0.056]],
    R: [[0, 1, 1, 0.9], [0.15, 3.6, 3.2, 3.4], [0.35, 7, 6.4, 6.8], [0.55, 11, 10, 11], [0.66, 14.5, 13.5, 15], [0.7, 16.5, 15.5, 17.5], [0.78, 18.5, 17.5, 21], [0.86, 17.5, 17, 19], [0.9, 15.5, 15.5, 15.5], [0.922, 15, 15, 15]],
    head: { L: 0.076, w: 16, t: 14, b: 13, type: 'pointed', opt: { sq: 0.8 } },
    rings: RN,
    zones: () => [
      { n: 2, to: () => 48, hex: (s, d, h) => mix(brown, h > 0.5 ? 0xa08c62 : dark, 0.42 * Math.abs(h - 0.5) * 2) },
      { n: 1, to: () => 58, hex: (s) => (s > 0.5 ? cream : mix(brown, cream, 0.3)) },
      { n: 1, to: () => 80, hex: (s, d, h) => mix(dark, brown, s > 0.55 ? 0.15 * h : 0.5) },
      { n: 1, to: () => 96, hex: (s) => (s > 0.5 ? cream : mix(brown, cream, 0.35)) },
      { n: 1, to: () => 112, hex: (s, d, h) => (s > 0.69 && s < 0.96 ? mix(dark, brown, 0.35 + 0.3 * h) : mix(brown, cream, 0.5)) },
      { n: 1, to: () => 180, hex: (s, d, h) => mix(c.colors.belly, 0xd8c070, 0.25 * h) },
    ],
    eye: { k: 0.44, deg: 66, r: 4.2, lid: dark, iris: 0x8a5a2a },
    ear: { k: 0.05, deg: 88, r: 3, rim: brown },
    legs: {
      f: { s: 0.855, pts: [[0, 0.032, 0.009], [-0.014, 0.034, 0.037], [0.014, 0.0045, 0.057]], radii: [0.0098, 0.0068, [0.0034, 0.0048]], toes: scaleToes(FRONT, 0.026), hex: skinHex, opt },
      b: { s: 0.695, pts: [[0, 0.027, 0.009], [0.03, 0.033, 0.043], [-0.004, 0.005, 0.063]], radii: [0.0122, 0.0088, [0.0038, 0.0052]], toes: scaleToes(HIND, 0.046), hex: skinHex, opt },
    },
    dress: ({ on, parts }) => { // 稜のある大きなうろこ：背の6列（片側3列）
      const list = [];
      for (let k = 0; k < 15; k++) for (const [i, d] of [8, 27, 45].entries()) for (const q of [1, -1]) list.push(scale(on, 0.69 + k * 0.0138, d, q, { len: 0.0072, w: 0.0018, h: 0.0024, lean: -0.7, hex: mix(brown, (k + i) % 3 ? 0xa8946a : dark, 0.45), sink: 0.0006 }));
      parts.push(spikes(list));
    },
  });
}

/** コモドオオトカゲ：太い胴と首、のどのたるみ、体と同じ長さの太い尾、がっしりしたあしと爪、黄色い割れた舌 */
export function komodo(c) {
  const grey = c.colors.body;
  const dark = mix(c.colors.fin, 0x26231d, 0.45);
  const pale = mix(c.colors.belly, 0x8e8468, 0.4);
  const skinHex = (j, i) => mix(grey, dark, 0.15 + 0.6 * hash3(j, i, 2));
  const opt = { r: 0.0068, hex: dark, claw: 0.02, clawHex: 0x16130f, steps: 7, seg: 7 };
  return lizard({
    path: [[-0.47, 0.07, 0.014], [-0.36, 0.075, 0.02], [-0.22, 0.02, 0.037], [-0.1, -0.015, 0.07], [0.03, 0, 0.094], [0.17, 0, 0.1], [0.27, 0, 0.113], [0.36, 0, 0.14], [0.43, 0, 0.154], [0.52, 0, 0.148]],
    R: [[0, 3, 3, 2], [0.08, 14, 12, 7], [0.22, 25, 21, 15], [0.36, 36, 31, 28], [0.47, 44, 42, 43, 0.85, 0.9], [0.54, 48, 49, 57, 0.8, 0.85], [0.64, 51, 53, 69, 0.75, 0.82], [0.73, 47, 48, 58, 0.8, 0.85], [0.8, 39, 44, 41], [0.85, 33, 41, 34], [0.885, 30.5, 34, 32]],
    head: { L: 0.108, w: 34, t: 27, b: 25, type: [[0.1, 0.9, 0.94, 1.05], [0.28, 1, 1, 1], [0.48, 0.9, 1, 0.88], [0.68, 0.74, 0.82, 0.76], [0.88, 0.56, 0.62, 0.62], [1, 0.3, 0.26, 0.36]], opt: { sq: 0.8 }, nose: [0.88, 58] },
    rings: span(0, 0.885, 33),
    zones: () => [
      { n: 3, to: () => 62, hex: (s, d, h) => mix(grey, h > 0.55 ? 0x786e5a : dark, 0.75 * Math.abs(h - 0.55) * 1.8) },
      { n: 2, to: () => 116, hex: (s, d, h) => mix(grey, h > 0.5 ? pale : dark, 0.5 * Math.abs(h - 0.5) * 2) },
      { n: 2, to: () => 180, hex: (s, d, h) => mix(pale, grey, 0.2 + 0.45 * h) },
    ],
    eye: { k: 0.5, deg: 58, r: 5.6, lid: dark, iris: 0x5a3a1c },
    ear: { k: 0.06, deg: 78, r: 5.2, rim: grey },
    tongue: { len: 0.062, w: 0.0034, hex: 0xd8b04a },
    legs: {
      f: { s: 0.735, pts: [[0, 0.098, 0.03], [-0.02, 0.088, 0.088], [0.004, 0.045, 0.106], [0.026, 0.012, 0.112]], radii: [0.04, 0.032, 0.022, [0.0105, 0.0175]], toes: scaleToes(FRONT, 0.034), hex: skinHex, opt },
      b: { s: 0.515, pts: [[0, 0.092, 0.03], [0.042, 0.086, 0.09], [0.004, 0.042, 0.11], [0.022, 0.012, 0.118]], radii: [0.047, 0.037, 0.024, [0.0108, 0.0185]], toes: scaleToes(HIND, 0.044), hex: skinHex, opt },
    },
    dress: ({ on, parts }) => { // 首のたるんだひだと、背の石のようなうろこ
      const list = [];
      for (const [s, a, b] of [[0.862, 82, 150], [0.838, 70, 160], [0.808, 74, 160]]) for (const q of [1, -1]) for (let i = 0; i < 5; i++) list.push(scale(on, s - 0.003 * (i % 2), a + ((b - a) * i) / 4, q, { len: 0.0065, w: 0.013, h: 0.0068, lean: -0.9, hex: mix(dark, grey, 0.35 + 0.2 * (i % 2)) }));
      for (let k = 0; k < 60; k++) { const q = k % 2 ? 1 : -1; list.push(scale(on, 0.44 + 0.42 * hash3(k, 1, 4), 6 + 74 * hash3(k, 2, 4), q, { len: 0.0055, w: 0.0045, h: 0.0032, lean: 0, hex: mix(grey, k % 3 ? 0x7c725e : dark, 0.6) })); }
      parts.push(spikes(list));
    },
  });
}

/** ガイアナカイマントカゲ：橙赤の角ばった大きな頭とふくらむほお、緑の体、ワニのように並ぶ背のうろこの列、縦に平たい尾 */
export function caimantokage(c) {
  const green = mix(c.colors.body, 0x3a6a2c, 0.5);
  const deep = mix(green, 0x1c4018, 0.65);
  const red = c.colors.fin;
  const belly = c.colors.belly;
  const skinHex = (j, i) => mix(green, deep, 0.2 + 0.7 * hash3(j, i, 2));
  const opt = { r: 0.0046, hex: deep, claw: 0.012, steps: 6 };
  const neck = (s, hex) => (s > 0.872 ? mix(red, 0x8a5a24, 0.25) : hex);
  return lizard({
    path: [[-0.47, -0.08, 0.012], [-0.37, -0.075, 0.017], [-0.23, -0.01, 0.026], [-0.1, 0.022, 0.036], [0.04, 0.005, 0.05], [0.17, 0, 0.056], [0.29, 0, 0.066], [0.39, 0, 0.084], [0.51, 0, 0.087]],
    R: [[0, 3, 3, 1.4], [0.08, 14, 12, 4.6], [0.22, 22, 18, 9.5], [0.4, 28, 25, 18], [0.54, 32, 30, 28, 0.85, 0.85], [0.61, 35, 33, 38, 0.8, 0.8], [0.7, 38, 37, 47, 0.75, 0.8], [0.78, 34, 35, 39, 0.8, 0.85], [0.85, 30, 32, 31], [0.888, 30, 31, 33]],
    head: { L: 0.11, w: 41, t: 33, b: 31, type: [[0.1, 0.94, 0.95, 0.95], [0.28, 1, 1, 1], [0.48, 0.88, 1, 0.94], [0.68, 0.66, 0.84, 0.8], [0.88, 0.46, 0.64, 0.64], [1, 0.24, 0.28, 0.4]], opt: { sq: 0.9, low: 0.88 } },
    rings: span(0, 0.885, 33),
    zones: () => [
      { n: 2, to: () => 55, hex: (s, d, h, q, j) => (s > 0.93 ? mix(red, 0xe8883a, 0.45 * h) : neck(s, mix(green, deep, j % 5 < 2 ? 0.55 + 0.3 * h : 0.1 + 0.35 * h))) },
      { n: 2, to: () => 104, hex: (s, d, h, q, j) => (s > 0.93 ? mix(red, d > 88 ? 0xf0a050 : 0xc8481e, 0.45 * h) : neck(s, mix(green, j % 5 < 2 ? deep : 0x86b050, 0.45 * h + 0.1))) },
      { n: 2, to: () => 180, hex: (s, d, h) => (s > 0.9 ? mix(red, belly, 0.45 + 0.25 * h) : mix(belly, green, 0.12 + 0.4 * h)) },
    ],
    eye: { k: 0.52, deg: 58, r: 5.8, lid: mix(red, 0x4a1c0c, 0.6), iris: 0xb0502a },
    ear: { k: 0.05, deg: 80, r: 5, rim: mix(red, 0x6a2a14, 0.5) },
    legs: {
      f: { s: 0.79, pts: [[0, 0.056, 0.02], [-0.014, 0.054, 0.064], [0.022, 0.0085, 0.092]], radii: [0.024, 0.0185, [0.0075, 0.012]], toes: scaleToes(FRONT, 0.03), hex: skinHex, opt },
      b: { s: 0.6, pts: [[0, 0.05, 0.02], [0.038, 0.052, 0.07], [0.002, 0.009, 0.096]], radii: [0.029, 0.0225, [0.0085, 0.0132]], toes: scaleToes(HIND, 0.046), hex: skinHex, opt },
    },
    dress: ({ on, parts }) => {
      const list = [];
      for (let k = 0; k < 15; k++) { // 背：大きな稜のあるうろこ 6列
        const s = 0.835 - k * 0.0192;
        for (const d of [9, 30, 51]) for (const q of [1, -1]) list.push(scale(on, s - (d === 30 ? 0.0106 : 0), d, q, { len: 0.0098, w: 0.0058, h: d === 51 ? 0.0068 : 0.0098, lean: -0.65, hex: mix(deep, green, d === 30 ? 0.7 : 0.25) }));
      }
      for (let k = 0; k < 22; k++) for (const q of [1, -1]) list.push(scale(on, 0.54 - k * 0.023, 15 - k * 0.45, q, { len: 0.0105, w: 0.0028, h: 0.0145 - k * 0.00022, lean: -0.8, hex: mix(deep, green, 0.15 + 0.3 * (k % 2)) })); // 尾：2列の峰
      parts.push(spikes(list));
    },
  });
}

/** 帆や背の飾りの縁の高さを、体の背の線 on(s, 0) の上に立てる。list：[s, 高さ, 後ろへの傾き] */
const sail = (on, list, hexFn, rows = 3) => sheet(Array.from({ length: rows }, (_, j) => list.map(([s, h, lean = 0]) => { const p = on(s, 0, 1, -0.004).p; const k = j / (rows - 1); return p.add(V(-lean * k, h * k, 0)); })), hexFn, 0.0013);

/** フィリピンホカケトカゲ：尾の付け根に大きな帆、首から背のとげの列、長い指、灰緑に黄の斑、紫がかる帆 */
export function hokaketokage(c) {
  const green = c.colors.body;
  const dark = mix(green, 0x262b20, 0.6);
  const violet = c.colors.fin;
  const skinHex = (j, i) => mix(green, dark, 0.15 + 0.65 * hash3(j, i, 2));
  const opt = { r: 0.0036, hex: dark, claw: 0.009, steps: 6 };
  return lizard({
    path: [[-0.46, 0.1, 0.007], [-0.36, 0.085, 0.012], [-0.24, 0.02, 0.022], [-0.1, -0.012, 0.043], [0.05, 0, 0.064], [0.19, 0, 0.076], [0.3, 0, 0.1], [0.39, 0, 0.134], [0.485, 0, 0.144]],
    R: [[0, 2, 2, 1.2], [0.1, 8, 7, 4.4], [0.24, 14, 12, 8.5], [0.45, 23, 20, 13], [0.6, 29, 25, 20], [0.66, 33, 29, 28], [0.72, 36, 34, 35, 0.85, 0.85], [0.81, 32, 32, 29], [0.88, 24, 26, 21], [0.915, 23, 25, 21]],
    head: { L: 0.084, w: 25, t: 22, b: 21, opt: { sq: 0.8 }, nose: [0.9, 50] },
    rings: span(0, 0.915, 32),
    zones: () => [
      { n: 2, to: () => 60, hex: (s, d, h) => mix(green, h > 0.75 ? 0xa8a050 : dark, h > 0.75 ? 0.32 : 0.7 * h) },
      { n: 2, to: () => 112, hex: (s, d, h) => mix(green, h > 0.75 ? 0xb0a45c : dark, h > 0.75 ? 0.32 : 0.55 * h) },
      { n: 2, to: () => 180, hex: (s, d, h) => mix(c.colors.belly, green, 0.15 + 0.4 * h) },
    ],
    eye: { k: 0.5, deg: 62, r: 5.6, lid: dark, iris: 0xb8803a },
    ear: { k: 0.06, deg: 80, r: 4.6, rim: green },
    legs: {
      f: { s: 0.83, pts: [[0, 0.078, 0.016], [-0.02, 0.066, 0.06], [0.012, 0.007, 0.084]], radii: [0.02, 0.0138, [0.0058, 0.0085]], toes: scaleToes(FRONT, 0.036), hex: skinHex, opt },
      b: { s: 0.655, pts: [[0, 0.066, 0.016], [0.05, 0.066, 0.07], [0.0, 0.0085, 0.096]], radii: [0.027, 0.0195, [0.0068, 0.0102]], toes: scaleToes(HIND, 0.066), hex: skinHex, opt: { ...opt, r: 0.0042 } },
    },
    dress: ({ on, parts }) => {
      const N = 19;
      const list = Array.from({ length: N }, (_, i) => { const u = i / (N - 1); const s = 0.64 - u * 0.33; const h = 0.122 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 0.72) * (1 - 0.25 * u) + 0.012; return [s, h * (i % 2 ? 1 : 0.95), 0.016 * Math.sin(Math.PI * u)]; });
      parts.push(sail(on, list, (j, i) => mix(mix(violet, green, j ? 0.18 : 0.6), i % 2 ? 0x2e2a40 : 0x9a88b8, i % 2 ? 0.38 : 0.12))); // 帆：骨の筋が縦に並ぶ
      const th = [];
      for (let k = 0; k < 17; k++) { const s = 0.925 - k * 0.0168; const q = on(s, 0, 1, -0.002); const l = k < 8 ? 0.027 - Math.abs(k - 3) * 0.0022 : 0.0125; th.push({ p: q.p, n: q.f, dir: q.n.clone().addScaledVector(q.f, -0.75), len: l, w: 0.0032, hex: mix(violet, green, 0.45), flat: 1.6 }); }
      parts.push(thorns(th));
    },
  });
}

/** エリマキトカゲ：首のまわりに広げた大きなえり（直径は全長の約3分の1）、立てた上体、長い尾とあし */
export function erimakitokage(c) {
  const brown = c.colors.body;
  const dark = mix(brown, 0x3a3024, 0.6);
  const orange = c.colors.fin;
  const skinHex = (j, i) => mix(brown, dark, 0.15 + 0.6 * hash3(j, i, 2));
  const opt = { r: 0.0036, hex: dark, claw: 0.008, steps: 6 };
  return lizard({
    path: [[-0.47, -0.08, 0.005], [-0.36, -0.06, 0.009], [-0.22, 0.015, 0.018], [-0.08, 0.02, 0.036], [0.05, 0, 0.066], [0.15, 0, 0.1], [0.24, 0, 0.15], [0.31, 0, 0.19], [0.405, 0, 0.202]],
    R: [[0, 1.4, 1.4, 1.2], [0.12, 6, 5.4, 5.4], [0.3, 11.5, 10.5, 10.5], [0.48, 17.5, 16.5, 16.5], [0.6, 24, 23, 25], [0.66, 27.5, 27, 30], [0.77, 29, 29, 32], [0.85, 24, 26, 25], [0.885, 19, 21, 19.5], [0.912, 19.5, 20, 20]],
    head: { L: 0.088, w: 25, t: 21.5, b: 20, opt: { sq: 0.9 } },
    rings: span(0, 0.91, 31),
    zones: () => [
      { n: 2, to: () => 58, hex: (s, d, h, q, j) => mix(brown, j % 6 < 2 && s < 0.88 ? dark : 0xa09070, (j % 6 < 2 ? 0.5 : 0.1) + 0.35 * h) },
      { n: 2, to: () => 104, hex: (s, d, h) => mix(brown, h > 0.6 ? 0xa89878 : dark, 0.4 * h) },
      { n: 2, to: () => 180, hex: (s, d, h) => mix(c.colors.belly, brown, 0.08 + 0.3 * h) },
    ],
    eye: { k: 0.5, deg: 62, r: 5.8, lid: dark, iris: 0xc88a3a },
    legs: {
      f: { s: 0.835, pts: [[0, 0.142, 0.014], [-0.016, 0.1, 0.05], [0.024, 0.05, 0.064], [0.036, 0.007, 0.07]], radii: [0.018, 0.0128, 0.0098, [0.0056, 0.0078]], toes: scaleToes(FRONT, 0.032), hex: skinHex, opt },
      b: { s: 0.635, pts: [[0, 0.075, 0.014], [0.062, 0.083, 0.064], [0.004, 0.0085, 0.09]], radii: [0.026, 0.0185, [0.0066, 0.0098]], toes: scaleToes(HIND, 0.058), hex: skinHex, opt },
    },
    dress: ({ frame, parts }) => { // えり：首を中心に、前へ少し開いた浅い傘。骨の支えごとにひだになり、縁はぎざぎざ
      const f = frame(0.905);
      const n = 40;
      const row = (r, fwd, wave) => Array.from({ length: n + 1 }, (_, i) => {
        const a = (i / n) * Math.PI * 2; // 0 が背
        const dip = 1 - 0.42 * Math.exp(-((Math.min(a, Math.PI * 2 - a) / 0.42) ** 2)); // うなじで切れこむ
        const saw = i % 2 ? 1 : -1;
        const k = r * dip;
        return f.o.clone().addScaledVector(f.n, Math.cos(a) * k * 0.94 - 0.012 * (r > 0.05 ? 1 : 0)).addScaledVector(f.b, Math.sin(a) * k).addScaledVector(f.t, fwd + saw * wave);
      });
      const rows = [row(0.017, -0.006, 0), row(0.07, 0.002, 0.0035), row(0.12, 0.014, 0.0055), row(0.158, 0.028, 0.0035)];
      const pale = mix(c.colors.belly, 0xe8c078, 0.4);
      parts.push(sheet(rows, (j, i, s) => {
        const h = hash3(j, i >> 1, 5);
        const front = mix(j === 0 ? pale : orange, i % 2 ? 0xa84420 : 0xf0a050, 0.14 + 0.3 * h);
        return s > 0 ? mix(mix(brown, orange, 0.25), i % 2 ? dark : pale, 0.12 + 0.3 * h) : mix(front, pale, j === 2 && i % 4 === 0 ? 0.35 : 0);
      }, 0.0012));
    },
  });
}
