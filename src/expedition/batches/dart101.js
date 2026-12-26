import { any, blot, cells, cloud } from './skin101.js';
import { frog, mix } from './kit101.js';

/**
 * 第101弾：ヤドクガエル6種とキンイロアデガエル（参照なし型）。数値と出典は docs/model/batches/101.md。
 * どれも細身で小さな吸盤をもつ。体の太さ・頭の幅・口先・姿勢を種ごとの表で変え、模様は面を切り分けて描く。
 */

/** ヤドクガエルに共通の値（小さい鼻の穴・細い口・小さい吸盤） */
const dart = (T, P) => frog({ nose: [0.468, 62], lip: 0.0045, ...T, toes: { r: 0.0105, pad: 0.018, seg: 4, ...T.toes }, foreToes: { len: T.foreLen ?? 0.95 }, hindToes: { len: T.hindLen ?? 0.92 } }, P);
const black = 0x141416;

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

