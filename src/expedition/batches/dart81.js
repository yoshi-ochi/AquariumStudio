import { any, blot, cells, cloud } from './skin81.js';
import { frog, mix } from './kit81.js';

/**
 * 第81弾：ヤドクガエル6種とキンイロアデガエル（参照なし型）。数値と出典は docs/model/batches/81.md。
 * どれも細身で小さな吸盤をもつ。体の太さ・頭の幅・口先・姿勢を種ごとの表で変え、模様は面を切り分けて描く。
 */

/** ヤドクガエルに共通の値（小さい鼻の穴・細い口・小さい吸盤） */
const dart = (T, P) => frog({ nose: [0.468, 62], lip: 0.0045, ...T, toes: { r: 0.0105, pad: 0.018, seg: 4, ...T.toes }, foreToes: { len: T.foreLen ?? 0.95 }, hindToes: { len: T.hindLen ?? 0.92 } }, P);
const black = 0x141416;

/** イチゴヤドクガエル：赤い胴に、濃い青の四肢（「ブルージーンズ」の型）。小さな黒い点がまばらに散る */
export function ichigoyadoku(c) {
  const red = mix(c.colors.body, 0xe0281a, 0.5);
  const hot = mix(red, 0xf46a3c, 0.6);
  const deep = mix(red, 0xa81a14, 0.6);
  const blue = mix(c.colors.fin, 0x24408c, 0.5);
  const jean = (t, a, h) => mix(blue, a > 0.3 && a < 0.7 ? 0x4a64a4 : 0x16244c, 0.45 * h);
  return dart({
    body: [[-0.5, 0.17, 0.135, 0.016], [-0.475, 0.205, 0.1, 0.05], [-0.42, 0.25, 0.075, 0.09], [-0.31, 0.33, 0.07, 0.133], [-0.17, 0.398, 0.085, 0.162], [-0.02, 0.43, 0.115, 0.166], [0.09, 0.444, 0.16, 0.15], [0.17, 0.455, 0.2, 0.14]],
    head: { s0: 0.23, top: 0.468, lip: [0.335, 0.362], chin: 0.235, w: 0.152, plan: 2.3, side: 2.5, tip: 0.03, under: 1.8 },
    eye: { s: 0.335, deg: 60, r: 0.056, sink: 0.4 },
    fore: { x: 0.12, y: 0.29, z: 0.125, out: 0.06, fwd: 0.115, spread: 0.07 }, foreR: [0.82, 0.76],
    hind: { z: 0.105, out: 0.145, y: 0.14, up: 0.15, knee: 0.01, heel: -0.36, toe: -0.19 }, hindR: [0.86, 0.78],
  }, {
    base: (s, d, h) => (d > 125 ? mix(hot, 0xf08a60, 0.3 * h) : mix(red, h > 0.5 ? hot : deep, Math.abs(h - 0.5) * 0.7)),
    layers: [], dots: { at: [[0.2, 22, 1, 0.012], [0.13, 48, -1, 0.013], [0.03, 14, -1, 0.012], [-0.03, 42, 1, 0.014], [-0.12, 62, 1, 0.012], [-0.14, 26, -1, 0.013], [-0.24, 34, 1, 0.013], [-0.28, 12, -1, 0.011], [-0.33, 52, -1, 0.012], [0.4, 16, 1, 0.009], [0.08, 74, 1, 0.012], [-0.04, 72, -1, 0.012]], hex: black },
    limb: jean,
    armLayers: [[(x) => 1.35 - x.u, red], [(x) => (x.u > 1.5 && (x.v < 0.3 || x.v > 0.7) ? 0.24 - cells(x.p, 11, 5) : -1), 0x0f1428]],
    limbLayers: [[(x) => 0.7 - x.u, red], [(x) => (x.u > 1.5 && (x.v < 0.3 || x.v > 0.7) ? 0.24 - cells(x.p, 11, 5) : -1), 0x0f1428]],
    toe: (i, j) => mix(blue, 0x1a2448, 0.5 * j), nose: deep, lip: 0x7a1410,
    eye: { lid: red, rim: deep, iris: 0x1c1010, pupil: 0x080606 },
  });
}

/** キオビヤドクガエル：黒い地に、頭・胴のまん中・腰を横切る太い黄色の帯。帯の中に黒い点 */
export function kiobiyadoku(c) {
  const gold = mix(c.colors.body, 0xf6c80e, 0.5);
  const lemon = mix(gold, 0xfde24a, 0.6);
  const ink = (h) => mix(black, 0x2a2a30, 0.6 * h);
  const wave = (x) => 0.02 * Math.sin(x.p.z * 26 + 1) + 0.014 * cloud(x.p, 9, 2);
  const band = (mid, half, low = 180) => (x) => (x.v > low ? -1 : (half - Math.abs(x.u - mid + wave(x))) * 12);
  const yellow = (o, h) => mix(gold, lemon, h);
  return dart({
    body: [[-0.5, 0.165, 0.12, 0.018], [-0.475, 0.205, 0.08, 0.06], [-0.42, 0.255, 0.05, 0.11], [-0.31, 0.328, 0.04, 0.165], [-0.16, 0.384, 0.045, 0.192], [-0.02, 0.402, 0.07, 0.186], [0.09, 0.41, 0.11, 0.168], [0.17, 0.418, 0.15, 0.162]],
    head: { s0: 0.23, top: 0.422, lip: [0.285, 0.305], chin: 0.185, w: 0.166, plan: 2.5, side: 2.7, tip: 0.036 },
    eye: { s: 0.34, deg: 62, r: 0.052, sink: 0.42 }, drum: [0.235, 82, 0.022],
    fore: { x: 0.12, y: 0.245, z: 0.142, out: 0.066, fwd: 0.11, spread: 0.06 }, foreR: [0.92, 0.88],
    hind: { z: 0.125, out: 0.155, y: 0.13, up: 0.13 }, hindR: [0.95, 0.9], toes: { pad: 0.021 },
  }, {
    base: (s, d, h) => ink(h),
    layers: [[(x) => (x.v > 112 ? -1 : (x.u - 0.3 + wave(x)) * 12), yellow], [band(0.03, 0.09, 118), yellow], [band(-0.36, 0.085, 125), yellow],
      [any([blot(0.4, 20, 0.024, 14, { side: 1 }), blot(0.455, 58, 0.018, 16, { side: -1, seed: 2 }), blot(0.36, 90, 0.02, 9, { side: 1, seed: 5 }), blot(0.05, 40, 0.026, 11, { side: 1, seed: 2 }), blot(0.015, 26, 0.022, 9, { side: -1, seed: 1 }), blot(0.045, 82, 0.024, 9, { side: -1, seed: 4 }), blot(-0.36, 30, 0.024, 12, { side: -1 }), blot(-0.35, 66, 0.024, 12, { side: 1, seed: 3 })]), black]],
    limb: (t, a, h) => yellow(0, h),
    limbLayers: [[(x) => 0.43 - cells(x.p, 8.5, 9), (o, h) => ink(h)], [(x) => Math.max(0.7 - x.u, 0) * 4 - 0.02, black]],
    toe: (i, j) => (j < 0.4 && i % 2 ? gold : ink(0.4)), nose: black, lip: 0x0c0c0e, drum: [black, 0x3a3222],
    eye: { lid: black, rim: black, iris: 0x1c1816, pupil: 0x050505 },
  });
}

/** マダラヤドクガエル：つやのある緑に、黒の大きな丸い斑がつながり合う。口先は切り落とした形 */
export function madarayadoku(c) {
  const green = mix(c.colors.body, 0x2cc07c, 0.5);
  const mint = mix(green, 0x7ce8b4, 0.5);
  const ink = (h) => mix(0x0e1412, 0x1e2a26, h);
  const patch = (o, h) => ink(h);
  return dart({
    body: [[-0.5, 0.18, 0.14, 0.016], [-0.475, 0.22, 0.095, 0.055], [-0.42, 0.27, 0.06, 0.1], [-0.31, 0.348, 0.05, 0.148], [-0.17, 0.402, 0.06, 0.174], [-0.03, 0.418, 0.085, 0.172], [0.09, 0.42, 0.13, 0.158], [0.17, 0.43, 0.165, 0.155]],
    head: { s0: 0.23, top: 0.44, lip: [0.305, 0.318], chin: 0.205, w: 0.16, plan: 3, side: 3.2, tip: 0.046 },
    eye: { s: 0.345, deg: 62, r: 0.053, sink: 0.42 }, drum: [0.24, 84, 0.021], nose: [0.476, 60],
    fore: { x: 0.12, y: 0.26, z: 0.132, out: 0.066, fwd: 0.12, spread: 0.07 }, foreR: [0.86, 0.82],
    hind: { z: 0.115, out: 0.16, y: 0.14, up: 0.145, knee: 0.03 }, hindR: [0.92, 0.84], toes: { pad: 0.021 },
  }, {
    base: (s, d, h) => mix(green, mint, 0.55 * h),
    layers: [[any([blot(0.35, 0, 0.065, 44, { seed: 1 }), blot(0.19, 42, 0.09, 34, { side: 1, seed: 2 }), blot(0.13, 38, 0.08, 36, { side: -1, seed: 5 }), blot(-0.03, 6, 0.085, 40, { seed: 3 }), blot(-0.13, 60, 0.12, 27, { side: -1, seed: 4 }), blot(-0.15, 74, 0.09, 26, { side: 1, seed: 1 }), blot(-0.29, 20, 0.09, 44, { side: -1, seed: 2 }), blot(-0.31, 40, 0.09, 26, { side: 1, seed: 6 }), blot(-0.43, 30, 0.035, 50, { side: 1, seed: 6 }), blot(0.29, 92, 0.07, 13, { side: 1 }), blot(0.3, 90, 0.06, 15, { side: -1, seed: 3 }), blot(0.05, 98, 0.06, 18, { side: -1, seed: 2 }), blot(0.03, 104, 0.05, 18, { side: 1, seed: 4 }), (x) => (x.v > 118 ? cloud(x.p, 9, 4) - 0.05 : -1)]), patch]],
    limb: (t, a, h) => mix(green, mint, 0.5 * h),
    limbLayers: [[(x) => 0.46 - cells(x.p, 8, 6), patch]],
    toe: (i, j) => (j > 0.6 ? 0x16201c : i % 2 ? green : 0x1a2c26), nose: 0x1a2c26, lip: 0x0c1210, drum: [0x16201c, 0x2c4a3e],
    eye: { lid: 0x16201c, rim: 0x101614, iris: 0x181a18, pupil: 0x050505 },
  });
}

/** モウドクフキヤガエル：全身が金色の無地。ヤドクガエルで最も大きく、頭と口が幅広い。目と指の先だけ黒い */
export function moudokufukiya(c) {
  const gold = mix(c.colors.body, 0xf6b40e, 0.5);
  const lemon = mix(gold, 0xfdd850, 0.6);
  const amber = mix(c.colors.fin, 0xd88e0c, 0.5);
  const skin = (h) => mix(gold, h > 0.5 ? lemon : amber, Math.abs(h - 0.5) * 0.8);
  return dart({
    body: [[-0.5, 0.17, 0.125, 0.02], [-0.475, 0.21, 0.085, 0.06], [-0.42, 0.265, 0.05, 0.108], [-0.31, 0.33, 0.04, 0.155], [-0.17, 0.385, 0.045, 0.18], [-0.02, 0.42, 0.075, 0.18], [0.08, 0.44, 0.12, 0.176], [0.15, 0.452, 0.16, 0.18]],
    head: { s0: 0.2, top: 0.46, lip: [0.305, 0.33], chin: 0.185, w: 0.194, plan: 2.5, side: 2.5, tip: 0.04, brow: 0.6 },
    eye: { s: 0.335, deg: 60, r: 0.054, sink: 0.46 }, drum: [0.215, 80, 0.025], jaw: 0.22,
    fore: { x: 0.105, y: 0.27, z: 0.145, out: 0.07, fwd: 0.12, spread: 0.065 }, foreR: [1, 0.92],
    hind: { z: 0.12, out: 0.16, y: 0.142, up: 0.14, knee: 0.01 }, hindR: [1, 0.92], toes: { pad: 0.0185, r: 0.012 },
  }, {
    base: (s, d, h) => (d > 120 ? mix(gold, c.colors.belly, 0.5 + 0.3 * h) : skin(h)), layers: [],
    limb: (t, a, h) => skin(h), sole: mix(gold, amber, 0.6), limbLayers: [],
    toe: (i, j) => (j > 0.7 ? 0x4a3410 : gold), nose: amber, lip: 0x8a5a0c, drum: [amber, mix(gold, amber, 0.6)],
    eye: { lid: gold, rim: amber, iris: 0x1c1610, pupil: 0x060504 },
  });
}

/** ミイロヤドクガエル：赤茶の地に、背のまん中と左右の脇を走る淡い黄緑の線。口先は切り落とした形、ももの内側に赤い斑 */
export function miiroyadoku(c) {
  const rust = mix(c.colors.body, 0x7e2818, 0.5);
  const dark = mix(rust, 0x4a1610, 0.6);
  const pale = mix(c.colors.fin, 0xe2f0b8, 0.5);
  const line = (o, h) => mix(pale, 0xf6f8dc, 0.5 * h);
  const side = (s) => (s > 0.3 ? 42 : 42 + 22 * Math.min(1, (0.3 - s) * 6)); // 鼻先から目の上を通り、わきの上を腰へ
  return dart({
    body: [[-0.5, 0.165, 0.125, 0.016], [-0.475, 0.205, 0.09, 0.052], [-0.42, 0.25, 0.06, 0.092], [-0.31, 0.305, 0.05, 0.138], [-0.17, 0.35, 0.055, 0.166], [-0.02, 0.38, 0.08, 0.164], [0.09, 0.395, 0.12, 0.15], [0.17, 0.405, 0.155, 0.146]],
    head: { s0: 0.23, top: 0.412, lip: [0.292, 0.31], chin: 0.195, w: 0.153, plan: 2.7, side: 3.4, tip: 0.05 },
    eye: { s: 0.335, deg: 66, r: 0.054, sink: 0.42 }, drum: [0.235, 88, 0.019], nose: [0.476, 62],
    fore: { x: 0.12, y: 0.24, z: 0.125, out: 0.06, fwd: 0.105, spread: 0.065 }, foreR: [0.84, 0.8],
    hind: { z: 0.112, out: 0.15, y: 0.128, up: 0.13, knee: 0.025 }, hindR: [0.94, 0.8], toes: { pad: 0.0145 },
  }, {
    base: (s, d, h) => mix(rust, h > 0.5 ? 0x9a3a22 : dark, Math.abs(h - 0.5) * 0.9),
    layers: [[(x) => (x.v - (x.u > 0.1 ? 114 : 122)) / 10, (o, h) => mix(c.colors.belly, 0xc8dcc8, 0.4 * h)], [(x) => Math.min(0.34 - cells(x.p, 8, 2), (x.v - 122) / 10, (150 - x.v) / 10), dark],
      [(x) => Math.min((0.0135 + 0.004 * cloud(x.p, 12, 3) - Math.abs(x.p.z)) * 40, (90 - x.v) / 10, (0.47 - x.u) * 20), line]],
    lines: [{ pts: Array.from({ length: 22 }, (_, i) => 0.455 - i * 0.0425).map((u) => [u, side(u)]), w: Array.from({ length: 22 }, (_, i) => 0.007 + 0.016 * Math.sin(Math.min(1, i / 3 + 0.1, (21 - i) / 4 + 0.1) * 1.57) + 0.003 * Math.sin(i * 2.3)), hex: line(0, 0.3) },
      { pts: Array.from({ length: 13 }, (_, i) => 0.5 - i * 0.033).map((u) => [u, u > 0.24 ? 110 : 110 - 45 * (0.24 - u)]), w: 0.017, hex: line(0, 0.2) }],
    limb: (t, a, h) => mix(rust, h > 0.5 ? 0x9a3a22 : dark, Math.abs(h - 0.5) * 0.8),
    limbLayers: [[(x) => (x.u > 1 && x.u < 3.4 && x.v > 0.55 && x.v < 0.92 ? 1 : -1), 0xd8301c], [(x) => (x.u > 0.8 && (x.v < 0.3 || x.v > 0.8) ? 0.34 - cells(x.p, 9, 4) : -1), line]],
    armLayers: [[(x) => (x.u > 0.8 ? 0.33 - cells(x.p, 9, 4) : -1), line]],
    toe: (i, j) => mix(dark, 0x8a6a54, 0.6 * j), nose: dark, lip: 0x3a1410, drum: [dark, 0x5a2a1e],
    eye: { lid: rust, rim: dark, iris: 0x2a1610, pupil: 0x080505 },
  });
}

/** セアカヤドクガエル：とても小さく、体のわりに目が大きい。背は金属光沢の赤、脇と四肢は黒い網目に囲まれた青灰 */
export function seakayadoku(c) {
  const red = mix(c.colors.body, 0xe04416, 0.5);
  const fire = mix(red, 0xf8803a, 0.6);
  const blue = mix(c.colors.belly, 0x78a8c8, 0.5);
  const net = (h) => mix(0x0e1218, 0x1c2630, h);
  const isle = (o, h) => mix(blue, 0xa6cce0, 0.5 * h);
  return dart({
    body: [[-0.5, 0.18, 0.135, 0.018], [-0.475, 0.225, 0.095, 0.058], [-0.42, 0.28, 0.065, 0.102], [-0.31, 0.345, 0.058, 0.146], [-0.17, 0.395, 0.066, 0.168], [-0.02, 0.425, 0.095, 0.166], [0.08, 0.44, 0.14, 0.155], [0.16, 0.452, 0.18, 0.152]],
    head: { s0: 0.215, top: 0.46, lip: [0.325, 0.352], chin: 0.22, w: 0.16, plan: 2.1, side: 2.2, tip: 0.026 },
    eye: { s: 0.33, deg: 62, r: 0.066, sink: 0.42 },
    fore: { x: 0.11, y: 0.28, z: 0.128, out: 0.066, fwd: 0.12, spread: 0.07 }, foreR: [0.8, 0.74],
    hind: { z: 0.112, out: 0.145, y: 0.14, up: 0.15, knee: 0, heel: -0.35, toe: -0.2 }, hindR: [0.86, 0.76], toes: { pad: 0.023, r: 0.01, seg: 4 }, gap: 0.068, foreLen: 0.9, hindLen: 0.82,
  }, {
    base: (s, d, h) => isle(0, h),
    layers: [[(x) => Math.min(0.46 - cells(x.p, 9, 8, 0.7), (x.v - 50) / 10), (o, h) => net(h)], [(x) => 68 - 20 * Math.max(0, -x.u - 0.2) + (x.u > 0.2 ? 24 * Math.min(1, (x.u - 0.2) * 5) : 0) + 5 * cloud(x.p, 9, 5) - x.v, (o, h) => mix(red, fire, h)],],
    dots: { at: [[0.13, 24, 1, 0.014], [0.24, 30, -1, 0.011], [-0.08, 38, -1, 0.015], [-0.27, 18, 1, 0.014]], hex: black },
    limb: (t, a, h) => isle(0, h),
    limbLayers: [[(x) => 0.45 - cells(x.p, 10, 8, 0.7), (o, h) => net(h)]],
    toe: (i, j) => (j > 0.6 ? 0x2a3a48 : j > 0.3 ? blue : 0x1c2630), nose: 0x7a200c, lip: 0x1a1214,
    eye: { lid: red, rim: 0x5a1a10, iris: 0x14100e, pupil: 0x060505 },
  });
}

/** キンイロアデガエル：全身が橙金の無地。ヤドクガエルより四肢が短く、口先がとがり、背が低い。黒い目、ももの内側に赤 */
export function kiniroadegaeru(c) {
  const orange = mix(c.colors.body, 0xf4860e, 0.5);
  const light = mix(orange, 0xfcb044, 0.6);
  const red = mix(c.colors.fin, 0xe04a10, 0.5);
  const skin = (h) => mix(orange, h > 0.5 ? light : red, Math.abs(h - 0.5) * 0.7);
  return dart({
    body: [[-0.5, 0.14, 0.1, 0.018], [-0.475, 0.18, 0.065, 0.06], [-0.42, 0.23, 0.035, 0.105], [-0.31, 0.29, 0.024, 0.152], [-0.16, 0.335, 0.028, 0.176], [-0.01, 0.358, 0.05, 0.172], [0.1, 0.365, 0.085, 0.154], [0.17, 0.368, 0.115, 0.146]],
    head: { s0: 0.225, top: 0.37, lip: [0.24, 0.258], chin: 0.15, w: 0.148, plan: 1.75, side: 1.9, tip: 0.024 },
    eye: { s: 0.335, deg: 66, r: 0.058, sink: 0.44 }, drum: [0.232, 86, 0.016], nose: [0.462, 66],
    fore: { x: 0.12, y: 0.21, z: 0.13, out: 0.055, fwd: 0.1, spread: 0.055 }, foreR: [0.88, 0.84],
    hind: { z: 0.125, out: 0.13, y: 0.118, up: 0.11, knee: -0.02, heel: -0.35, toe: -0.2 }, hindR: [0.9, 0.84], toes: { pad: 0.0155 }, foreLen: 0.85, hindLen: 0.85,
  }, {
    base: (s, d, h) => (d > 122 ? mix(orange, c.colors.belly, 0.6 + 0.3 * h) : skin(h)), layers: [],
    limb: (t, a, h) => skin(h), limbLayers: [[(x) => (x.u > 0.8 && x.u < 6 && x.v > 0.5 && x.v < 0.9 ? 1 : -1), 0xd8280c]], armLayers: [],
    toe: (i, j) => mix(orange, light, j), nose: red, lip: 0xa8480c, drum: [red, mix(orange, red, 0.5)],
    eye: { lid: orange, rim: red, iris: 0x181010, pupil: 0x050404 },
  });
}
