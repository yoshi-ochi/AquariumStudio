import { eyeRings } from '../creatureCephKit.js';
import { any, cells, cloud } from './skin81.js';
import { fold, frill, frog, mix } from './kit81.js';

/**
 * 第81弾：木の上の4種（参照なし型）。数値と出典は docs/model/batches/81.md。
 * イエアメガエル・ジュウジメドクアマガエル・ワラストビガエル・ソバージュネコメガエル。
 */

/** イエアメガエル：ふっくらして、皮がたるんだ体。目の上から肩へたれる厚いひだ、眠そうな目、とても大きな吸盤 */
export function ieamegaeru(c) {
  const green = mix(c.colors.body, 0x6cbc6c, 0.45);
  const jade = mix(green, 0xa6dc98, 0.55);
  const deep = mix(green, 0x3a8454, 0.6);
  const cream = mix(c.colors.belly, 0xf6f4e2, 0.5);
  const skin = (h) => mix(green, h > 0.5 ? jade : deep, Math.abs(h - 0.5) * 0.7);
  return frog({
    body: [[-0.5, 0.15, 0.09, 0.035], [-0.476, 0.21, 0.04, 0.105], [-0.42, 0.3, 0.008, 0.185], [-0.31, 0.395, 0, 0.252], [-0.17, 0.455, 0, 0.278], [-0.04, 0.475, 0.012, 0.268], [0.07, 0.476, 0.06, 0.232]],
    head: { s0: 0.155, top: 0.484, lip: [0.325, 0.342], chin: 0.165, w: 0.206, plan: 2.5, side: 2.4, tip: 0.045, brow: 0.66, under: 1.9 }, gap: 0.06,
    eye: { s: 0.345, deg: 60, r: 0.05, sink: 0.42, turn: [0.12, -0.3, 0], size: 0.44, stretch: 1.9 }, nose: [0.466, 56, 0.0085], drum: [0.235, 84, 0.026], jaw: 0.19, sag: 0, lip: 0.006,
    fore: { x: 0.115, y: 0.25, z: 0.18, out: 0.095, fwd: 0.12, spread: 0.06 }, foreR: [1.3, 1.2],
    hind: { hip: -0.37, knee: 0.01, z: 0.19, out: 0.165, y: 0.135, up: 0.125 }, hindR: [1.2, 1.15],
    toes: { r: 0.0145 }, foreToes: { pad: 0.036, len: 1.22, web: [[0.38, mix(jade, cream, 0.5)]] }, hindToes: { pad: 0.032, len: 1.05, web: [[0.74, mix(jade, cream, 0.5)]] },
  }, {
    base: (s, d, h) => skin(h),
    layers: [[(x) => (x.v - (x.u > 0.16 ? 103 : 103 + 26 * Math.min(1, (0.16 - x.u) * 5))) / 10, (o, h) => mix(cream, 0xe2e4c8, 0.5 * h)],
    ],
    dots: { at: [[-0.05, 74, 1, 0.01], [-0.2, 82, 1, 0.012], [-0.13, 50, 1, 0.009], [-0.09, 80, -1, 0.012], [-0.24, 70, -1, 0.01], [0.02, 58, -1, 0.009]], hex: 0xf4f6ec },
    limb: (t, a, h) => skin(h), sole: mix(cream, jade, 0.25),
    toe: (i, j) => mix(jade, cream, 0.25 + 0.4 * j), nose: deep, lip: 0x4a7a50, drum: [deep, mix(green, 0x8a9a68, 0.5)],
    eye: { lid: green, rim: deep, iris: 0xc09838, inner: 0xdab654, brow: jade },
  }, (H, q) => [ // 目の後ろの上から鼓膜の上を通り、肩へたれる厚いひだ
    fold(H, q, [[0.375, 44], [0.32, 41], [0.265, 50], [0.21, 63], [0.155, 76], [0.105, 90], [0.075, 104]], [0.014, 0.024, 0.032, 0.038, 0.04, 0.034, 0.018], [0.006, 0.024, 0.038, 0.048, 0.048, 0.034, 0.004], [mix(green, jade, 0.7), deep], 0.012),
    fold(H, q, [[0.0, 98], [-0.09, 108], [-0.2, 110], [-0.31, 106]], [0.012, 0.022, 0.024, 0.012], [0.002, 0.022, 0.024, 0.002], [green, deep], 0.008),
  ]);
}

/** ジュウジメドクアマガエル：灰白の地に褐色の太い帯。金色の目に黒い十字。背はいぼだらけで、吸盤が大きい */
export function juujimedoku(c) {
  const milk = mix(c.colors.body, 0xb4c8cc, 0.65);
  const white = mix(c.colors.belly, 0xe0eaea, 0.6);
  const blue = mix(milk, 0xa8c4c8, 0.6);
  const brown = mix(c.colors.fin, 0x54402e, 0.5);
  const dark = mix(brown, 0x2e221a, 0.6);
  const wob = (x) => 0.028 * cloud(x.p, 7, 3);
  const bars = any([
    (x) => (x.v < 74 ? (0.062 - Math.abs(x.u - 0.31 - wob(x) + x.v * 0.0004)) * 12 : -1), // 目のあいだ
    (x) => (x.v < 100 ? (0.098 - Math.abs(x.u - 0.02 - wob(x) + 0.05 * Math.cos(x.v / 22))) * 12 : -1), // 肩から背
    (x) => (x.v < 96 ? (0.062 - Math.abs(x.u + 0.27 - wob(x))) * 12 : -1), // 腰
    (x) => (x.v > 74 && x.v < 108 ? (0.022 - Math.abs(x.u - 0.27 + (x.v - 90) * 0.0022)) * 12 : -1), // 目の後ろの筋
  ]);
  return frog({
    body: [[-0.5, 0.17, 0.12, 0.024], [-0.476, 0.215, 0.075, 0.075], [-0.42, 0.28, 0.04, 0.135], [-0.31, 0.35, 0.022, 0.19], [-0.17, 0.4, 0.025, 0.218], [-0.03, 0.425, 0.045, 0.212], [0.08, 0.434, 0.09, 0.19]],
    head: { s0: 0.175, top: 0.442, lip: [0.305, 0.325], chin: 0.18, w: 0.195, plan: 2.7, side: 2.5, tip: 0.04, brow: 0.64 }, gap: 0.06,
    eye: { s: 0.335, deg: 57, r: 0.06, sink: 0.38, turn: [0.15, -0.3, 0], size: 0.3, stretch: 1.3 }, nose: [0.466, 54, 0.008], drum: [0.22, 80, 0.024], jaw: 0.2, sag: 2,
    fore: { x: 0.12, y: 0.24, z: 0.155, out: 0.095, fwd: 0.14, spread: 0.08 }, foreR: [1.08, 1.08],
    hind: { hip: -0.37, knee: 0.03, z: 0.145, out: 0.17, y: 0.14, up: 0.135 }, hindR: [1.05, 1.02],
    toes: { r: 0.0125 }, foreToes: { pad: 0.036, len: 1.25, web: [[0.35, blue]] }, hindToes: { pad: 0.032, len: 1.1, web: [[0.7, blue]] },
  }, {
    base: (s, d, h) => mix(d > 110 ? white : milk, h > 0.5 ? white : blue, Math.abs(h - 0.5) * 0.8),
    layers: [[bars, (o, h) => mix(brown, h > 0.6 ? 0x7a6248 : dark, 0.5 * h)]],
    limb: (t, a, h) => mix(milk, h > 0.5 ? white : blue, Math.abs(h - 0.5) * 0.8),
    armLayers: [[(x) => Math.min(Math.sin(x.u * 3.1 - 1.4) - 0.2, (Math.abs(x.v - 0.5) - 0.13) * 6), brown]],
    limbLayers: [[(x) => Math.min(Math.sin(x.u * 2.9 - 0.6) - 0.15, (Math.abs(x.v - 0.5) - 0.13) * 6), brown]],
    toe: (i, j) => (j > 0.6 ? mix(blue, 0x8ab4ba, 0.6) : j > 0.3 && i % 2 ? brown : milk), nose: dark, lip: 0x4a3a2e, drum: [brown, mix(brown, milk, 0.35)],
    eye: { lid: brown, rim: dark, iris: 0xc89a30, inner: 0xe8c458, brow: brown },
    bumps: ({ v, h }) => (v[0].v < 78 && v[0].u < 0.4 && h > 0.76 ? { r: 0.008 + 0.012 * ((h * 13) % 1), h: 0.009 + 0.006 * ((h * 29) % 1), hex: h > 0.86 ? white : mix(brown, milk, 0.3) } : null),
  }, (H, q) => { // 黒い十字：瞳を中心に、たてとよこの細いだ円を重ねる
    const e = H.on(0.335, 57, q, -0.06 * 0.38);
    const n = e.n.clone().add({ x: 0.15, y: -0.3, z: 0 }).normalize();
    const at = e.p.clone().addScaledVector(n, 0.0602);
    return [[0.0095, 4.6], [0.043, 0.24]].map(([r, stretch]) => eyeRings(at, n, [[r, -0.004, 0x0c0a08], [r * 0.5, 0.0012, 0x0c0a08]], { k: 8, stretch }));
  });
}

/** ワラストビガエル：細い体から長いあしを横へ開き、指の先まである水かきを広げる。水かきは根元が黒、ふちが黄。うでと足首にひだ */
export function wallacetobi(c) {
  const green = mix(c.colors.body, 0x36a43c, 0.5);
  const leaf = mix(green, 0x84d060, 0.55);
  const deep = mix(green, 0x1c6e34, 0.6);
  const cream = mix(c.colors.belly, 0xf8f6dc, 0.5);
  const yellow = mix(c.colors.fin, 0xf4c824, 0.5);
  const black = 0x14160f;
  const skin = (h) => mix(green, h > 0.5 ? leaf : deep, Math.abs(h - 0.5) * 0.7);
  const web = [[0.6, black], [0.95, yellow]];
  const digit = (i, j) => (j > 0.6 ? mix(yellow, 0xf6a040, 0.35) : j > 0.3 ? yellow : mix(green, yellow, 0.4));
  return frog({
    body: [[-0.5, 0.17, 0.13, 0.02], [-0.476, 0.205, 0.095, 0.06], [-0.42, 0.25, 0.07, 0.105], [-0.31, 0.3, 0.062, 0.146], [-0.17, 0.338, 0.07, 0.17], [-0.03, 0.362, 0.092, 0.176], [0.08, 0.375, 0.125, 0.168]],
    head: { s0: 0.17, top: 0.386, lip: [0.27, 0.288], chin: 0.175, w: 0.182, plan: 2.05, side: 2.3, tip: 0.028, brow: 0.64 }, gap: 0.062,
    eye: { s: 0.33, deg: 60, r: 0.062, sink: 0.4, turn: [0.12, -0.35, 0], size: 0.52, stretch: 1.6 }, nose: [0.462, 56, 0.008], drum: [0.215, 82, 0.02], jaw: 0.2, sag: 2,
    fore: () => [[0.12, 0.24, 0.05], [0.115, 0.235, 0.14], [0.1, 0.19, 0.25], [0.18, 0.115, 0.33], [0.27, 0.045, 0.37], [0.315, 0.0165, 0.39]], foreR: [1, 1.05],
    hind: () => [[-0.39, 0.165, 0.03], [-0.32, 0.175, 0.12], [-0.2, 0.185, 0.23], [-0.09, 0.17, 0.32], [-0.08, 0.15, 0.345], [-0.16, 0.115, 0.36], [-0.29, 0.07, 0.355], [-0.4, 0.04, 0.345], [-0.415, 0.03, 0.36], [-0.4, 0.024, 0.41], [-0.38, 0.0165, 0.46]], hindR: [0.92, 0.92],
    toes: { r: 0.0092, hex: digit, web, notch: 0.1 },
    foreToes: { pad: 0.032, list: [[-40, 0.2], [3, 0.25], [44, 0.26], [88, 0.21]] },
    hindToes: { pad: 0.029, list: [[30, 0.21], [62, 0.275], [94, 0.305], [126, 0.305], [160, 0.24]] },
    foreExtra: (q) => (P) => [frill(P, q, 1.9, 4.9, 0.075, [green, yellow], [-0.75, 0, 0.66])],
    hindExtra: (q) => (P) => [frill(P, q, 5.2, 8.2, 0.05, [green, yellow], [-0.2, 0, 0.98])],
  }, {
    base: (s, d, h) => skin(h),
    layers: [[(x) => (x.v - (x.u > 0.16 ? 105 : 112)) / 10, (o, h) => mix(cream, 0xf0e89a, 0.5 * h)]],
    dots: { at: [[0.05, 26, 1, 0.009], [-0.1, 44, -1, 0.01], [-0.2, 20, 1, 0.009], [-0.02, 50, -1, 0.008], [-0.3, 38, 1, 0.01], [0.13, 14, -1, 0.008]], hex: 0xf0f2b0 },
    limb: (t, a, h) => skin(h), sole: cream,
    limbLayers: [[(x) => (x.u > 0.7 && x.u < 3.6 ? 0.13 - Math.abs(x.v - 0.7) : -1) * 4, yellow]], armLayers: [[(x) => 0.9 - x.u, black]],
    toe: digit, nose: deep, lip: 0x1c5a2c, drum: [deep, mix(green, 0x8a9a50, 0.4)],
    eye: { lid: green, rim: deep, iris: 0xd8c890, inner: 0xeee2b0, brow: leaf },
  });
}

/** ソバージュネコメガエル：枝を渡るように、細い四肢で体を持ち上げて歩く。口もとから脇へ白い線、たての瞳、目の後ろの長いふくらみ、向かい合う指 */
export function sauvage(c) {
  const green = mix(c.colors.body, 0x74b83e, 0.5);
  const lime = mix(green, 0xb2dc74, 0.55);
  const deep = mix(green, 0x47822c, 0.6);
  const white = mix(c.colors.fin, 0xfcfcf0, 0.6);
  const pale = mix(c.colors.belly, 0xdcecb8, 0.4);
  const skin = (h) => mix(green, h > 0.5 ? lime : deep, Math.abs(h - 0.5) * 0.6);
  const wavy = (x, u, v, w) => (w - Math.abs(x.v - v - 5 * Math.sin(x.u * 19 + u))) / 5;
  return frog({
    body: [[-0.5, 0.29, 0.245, 0.02], [-0.476, 0.325, 0.205, 0.062], [-0.42, 0.375, 0.17, 0.112], [-0.31, 0.43, 0.15, 0.16], [-0.17, 0.472, 0.152, 0.186], [-0.03, 0.5, 0.178, 0.18], [0.08, 0.514, 0.218, 0.16]],
    head: { s0: 0.18, top: 0.522, lip: [0.388, 0.405], chin: 0.285, w: 0.158, plan: 2.7, side: 2.9, tip: 0.045, brow: 0.7 }, gap: 0.068,
    eye: { s: 0.35, deg: 63, r: 0.053, sink: 0.42, turn: [0.12, -0.35, 0], size: 0.62, stretch: 0.3 }, nose: [0.466, 58, 0.0075], jaw: 0.22, sag: 1,
    // 左の前と右の後ろを前へ出した歩みの途中
    fore: (q) => (q > 0 ? [[0.12, 0.36, 0.04], [0.12, 0.345, 0.13], [0.16, 0.25, 0.2], [0.26, 0.16, 0.205], [0.36, 0.05, 0.185], [0.39, 0.018, 0.18]] : [[0.12, 0.36, 0.04], [0.1, 0.34, 0.13], [0.03, 0.25, 0.22], [0.045, 0.14, 0.235], [0.08, 0.045, 0.215], [0.11, 0.018, 0.21]]), foreR: [0.74, 0.8],
    hind: (q) => (q > 0 ? [[-0.41, 0.28, 0.03], [-0.36, 0.3, 0.1], [-0.27, 0.32, 0.19], [-0.2, 0.3, 0.245], [-0.2, 0.27, 0.26], [-0.28, 0.215, 0.265], [-0.4, 0.13, 0.26], [-0.485, 0.052, 0.25], [-0.48, 0.032, 0.255], [-0.44, 0.026, 0.27], [-0.39, 0.018, 0.285]]
      : [[-0.4, 0.28, 0.03], [-0.32, 0.3, 0.1], [-0.17, 0.33, 0.185], [-0.05, 0.32, 0.24], [-0.035, 0.29, 0.255], [-0.09, 0.23, 0.262], [-0.17, 0.14, 0.258], [-0.225, 0.052, 0.25], [-0.215, 0.032, 0.255], [-0.175, 0.026, 0.265], [-0.125, 0.018, 0.275]]), hindR: [0.7, 0.76],
    toes: { r: 0.0125 }, foreToes: { pad: 0.021, list: [[-96, 0.095], [-20, 0.125], [8, 0.14], [36, 0.12]] }, hindToes: { pad: 0.02, list: [[-104, 0.1], [-66, 0.1], [-8, 0.135], [12, 0.15], [34, 0.13]] },
  }, {
    base: (s, d, h) => skin(h),
    layers: [[(x) => (x.v - 118) / 10, (o, h) => mix(pale, green, 0.35 * h)], [(x) => (x.v > 124 ? 0.33 - cells(x.p, 7, 3) : -1), white],
      [(x) => (x.u > 0.17 ? (7 - Math.abs(x.v - 108)) / 5 : -1), white], [(x) => (x.u < 0.19 && x.u > -0.36 ? wavy(x, 0, 104, 5) : -1), white]],
    limb: (t, a, h) => skin(h), sole: pale,
    limbLayers: [[(x) => (x.u > 0.8 ? 0.055 - Math.abs(x.v - 0.27) : -1) * 9, white]],
    toe: (i, j) => mix(green, lime, 0.4 + 0.4 * j), nose: deep, lip: 0x5a7a40,
    eye: { lid: green, rim: deep, iris: 0xb8bcae, inner: 0xd4d8c8, brow: green },
  }, (H, q) => [fold(H, q, [[0.29, 46], [0.23, 50], [0.15, 52], [0.06, 54], [-0.03, 57], [-0.1, 60]], [0.01, 0.024, 0.03, 0.03, 0.024, 0.008], [0.003, 0.018, 0.022, 0.021, 0.015, 0.002], [lime, green], 0.006)]);
}
