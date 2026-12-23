import { any, blot, cloud } from './skin81.js';
import { V, fold, frog, mix, spike } from './kit81.js';

/**
 * 第81弾：地面と岩の4種（参照なし型）。数値と出典は docs/model/batches/81.md。
 * サビトマトガエル・アメフクラガエル・ミツヅノコノハガエル・コケガエル。
 */

/** サビトマトガエル：つるりとした丸い体。背は赤橙、目の後ろから腰へ低いひだが走り、背のまん中に濃いひし形の模様 */
export function sabitomato(c) {
  const red = mix(c.colors.body, 0xd84818, 0.5);
  const orange = mix(red, 0xf08038, 0.6);
  const deep = mix(c.colors.fin, 0x9a2c12, 0.5);
  const cream = mix(c.colors.belly, 0xf6e6c0, 0.5);
  const skin = (h) => mix(red, h > 0.5 ? orange : deep, Math.abs(h - 0.5) * 0.7);
  const diamond = (x) => 1 - Math.abs(x.u + 0.02) / 0.2 - x.v / 34 + 0.12 * cloud(x.p, 9, 2);
  return frog({
    body: [[-0.5, 0.17, 0.11, 0.028], [-0.476, 0.22, 0.05, 0.09], [-0.42, 0.295, 0.012, 0.17], [-0.31, 0.375, 0, 0.255], [-0.17, 0.425, 0, 0.298], [-0.03, 0.44, 0.006, 0.292], [0.09, 0.435, 0.04, 0.25]],
    head: { s0: 0.18, top: 0.43, lip: [0.262, 0.288], chin: 0.115, w: 0.205, plan: 2, side: 2, tip: 0.028, brow: 0.6 }, gap: 0.06,
    eye: { s: 0.335, deg: 54, r: 0.05, sink: 0.42, turn: [0.15, -0.3, 0], size: 0.5, stretch: 1.4 }, nose: [0.462, 50, 0.0085], jaw: 0.2, sag: 5, lip: 0.0065,
    fore: { x: 0.12, y: 0.21, z: 0.19, out: 0.085, fwd: 0.115, spread: 0.06 }, foreR: [1.15, 1.05],
    hind: { hip: -0.37, knee: 0.0, z: 0.205, out: 0.165, y: 0.13, up: 0.125, toe: -0.19 }, hindR: [1.15, 1.1],
    toes: { r: 0.0135 }, foreToes: { len: 1 }, hindToes: { len: 0.92, web: [[0.3, mix(orange, cream, 0.4)]] },
  }, {
    base: (s, d, h) => skin(h),
    layers: [[diamond, (o, h) => mix(deep, red, 0.35 + 0.3 * h)], [(x) => (x.v - (x.u > 0.18 ? 112 : 122)) / 10 + 0.3 * cloud(x.p, 8, 3), (o, h) => mix(cream, 0xf2c890, 0.5 * h)]],
    limb: (t, a, h) => skin(h), sole: mix(cream, orange, 0.25),
    toe: (i, j) => mix(orange, cream, 0.25 + 0.35 * j), nose: deep, lip: 0x6a2410,
    eye: { lid: red, rim: deep, iris: 0xb08434, inner: 0xd4a848, brow: red },
  }, (H, q) => [fold(H, q, [[0.27, 58], [0.18, 60], [0.06, 58], [-0.07, 57], [-0.2, 58], [-0.33, 60]], 0.014, [0.004, 0.013, 0.014, 0.013, 0.011, 0.002], [orange, deep])]);
}

/** アメフクラガエル：空気でふくらんだ球の体に、つぶれた短い顔。への字の口、目からわきへ黒い筋。足は体の下からのぞくだけ */
export function amefukura(c) {
  const brown = mix(c.colors.body, 0x94663e, 0.5);
  const sand = mix(brown, 0xd2ac78, 0.6);
  const dark = mix(c.colors.fin, 0x35241a, 0.5);
  const cream = mix(c.colors.belly, 0xf4ecd8, 0.5);
  // 背の淡い斑：正中の両わきと、その外側に2列
  const pale = any([[0.13, 24], [-0.02, 26], [-0.17, 26], [-0.31, 28], [0.07, 54], [-0.1, 56], [-0.26, 56]].map(([u, v], i) => blot(u, v, 0.045 - 0.004 * (i % 3), 9, { seed: i * 1.3 })));
  const mask = (x) => { // 目の下からわきへ下がる黒い筋
    if (x.u > 0.445 || x.u < 0.08) return -1;
    const k = (0.445 - x.u) / 0.365;
    return (9 + 7 * k * (1 - k) * 4 - Math.abs(x.v - (78 + 32 * k)) + 2 * cloud(x.p, 9, 1)) / 10;
  };
  return frog({
    body: [[-0.5, 0.31, 0.17, 0.05], [-0.486, 0.38, 0.105, 0.125], [-0.44, 0.475, 0.035, 0.225], [-0.34, 0.575, 0, 0.325], [-0.2, 0.635, 0, 0.385], [-0.05, 0.645, 0, 0.4], [0.09, 0.61, 0, 0.382], [0.2, 0.55, 0.012, 0.332], [0.275, 0.49, 0.05, 0.262]],
    head: { s0: 0.335, s1: 0.475, top: 0.45, lip: [0.268, 0.3], chin: 0.12, w: 0.205, plan: 3, side: 2.7, tip: 0.05, brow: 0.6, under: 2.6 }, gap: 0.062, degs: [0, 14, 28, 42, 56, 70, 84, 98, 112, 130, 154, 180],
    eye: { s: 0.41, deg: 56, r: 0.044, sink: 0.3, turn: [0.55, -0.35, 0], size: 0.62, stretch: 1.15 }, nose: [0.463, 38, 0.0085], jaw: 0.375, sag: 24, lip: 0.0085,
    fore: { x: 0.235, y: 0.13, z: 0.24, out: 0.055, fwd: 0.105, spread: 0.02, bend: 0.5, foot: 0.018 }, foreR: [1.15, 1.1],
    hind: (q) => [[-0.24, 0.12, 0.2], [-0.14, 0.12, 0.3], [-0.03, 0.095, 0.372], [-0.06, 0.05, 0.395], [-0.12, 0.022, 0.4], [-0.05, 0.018, 0.43]], hindR: [1.25, 0.9],
    toes: { r: 0.015 }, foreToes: { len: 0.72 }, hindToes: { len: 0.55, turn: 12 },
  }, {
    base: (s, d, h) => mix(brown, h > 0.5 ? sand : dark, Math.abs(h - 0.5) * 0.45),
    layers: [[(x) => (x.v < 84 ? cloud(x.p, 9, 6) - 0.42 : -1), mix(brown, dark, 0.55)], [(x) => pale(x) + 0.28, mix(brown, dark, 0.7)], [pale, (o, h) => mix(sand, 0xe4c690, 0.6 * h)],
      [(x) => (x.v - (x.u > 0.3 ? 104 : 108 + 14 * Math.min(1, (0.3 - x.u) * 3))) / 10 + 0.4 * cloud(x.p, 7, 3), (o, h) => mix(cream, 0xe0cca4, 0.5 * h)], [mask, (o, h) => mix(dark, 0x1c1410, h)]],
    limb: (t, a, h) => mix(brown, sand, 0.5 * h), sole: cream,
    toe: (i, j) => mix(sand, cream, 0.3 * j), nose: dark, lip: 0x241812,
    eye: { lid: brown, rim: dark, iris: 0x3a2a1a, inner: 0x4a3420, pupil: 0x080606, glint: 0.2, brow: mix(brown, dark, 0.35) },
    bumps: ({ v, h }) => (v[0].v < 96 && v[0].u < 0.34 && h > 0.88 ? { r: 0.012, h: 0.009, hex: h > 0.95 ? sand : dark } : null),
  });
}

/** ミツヅノコノハガエル：角ばった幅広の頭。まぶたと鼻先が三角の板になって前へ張り出す。背は枯れ葉の色で、2対の細い稜 */
export function mitsuzuno(c) {
  const leaf = mix(c.colors.body, 0xa8743e, 0.5);
  const straw = mix(leaf, 0xd2a868, 0.6);
  const bark = mix(c.colors.fin, 0x5e3a1c, 0.5);
  const dark = 0x35200f;
  const cream = mix(c.colors.belly, 0xd8b88c, 0.5);
  const top = (h) => mix(leaf, h > 0.5 ? straw : bark, Math.abs(h - 0.5) * 0.6);
  return frog({
    body: [[-0.5, 0.17, 0.115, 0.026, 0.9, 0.7], [-0.476, 0.215, 0.07, 0.075, 0.9, 0.62], [-0.42, 0.275, 0.035, 0.135, 0.9, 0.56], [-0.31, 0.34, 0.02, 0.2, 0.9, 0.52], [-0.17, 0.385, 0.02, 0.24, 0.9, 0.52], [-0.03, 0.412, 0.04, 0.255, 0.9, 0.54], [0.07, 0.425, 0.075, 0.26, 0.9, 0.58]],
    head: { s0: 0.13, top: 0.432, lip: [0.255, 0.295], chin: 0.1, w: 0.272, plan: 1.32, side: 2.5, tip: 0.045, brow: 0.7, under: 1.8 }, gap: 0.062,
    eye: { s: 0.29, deg: 57, r: 0.046, sink: 0.4, turn: [0.1, -0.35, 0], size: 0.5, stretch: 0.75 }, nose: [0.45, 60, 0.0085], drum: [0.17, 74, 0.018], jaw: 0.1, sag: 5, lip: 0.007,
    fore: { x: 0.11, y: 0.24, z: 0.2, out: 0.085, fwd: 0.15, spread: 0.06 }, foreR: [1, 0.95],
    hind: { hip: -0.37, knee: 0.03, heel: -0.37, toe: -0.18, z: 0.17, out: 0.18, y: 0.14, up: 0.13 }, hindR: [0.95, 0.88], limbSeg: 6,
    toes: { r: 0.0135 }, foreToes: { len: 1.15 }, hindToes: { len: 0.95, web: [[0.25, bark]] },
  }, {
    base: (s, d, h) => top(h),
    layers: [[(x) => (x.v - 62) / 10, (o, h) => mix(bark, leaf, 0.35 + 0.35 * h)], [(x) => (x.v < 60 ? cloud(x.p, 6, 5) - 0.3 : -1), mix(leaf, bark, 0.45)],
      [(x) => (x.v > 60 && x.v < 112 && x.u > 0.12 ? 0.055 - Math.abs(x.u - 0.29 + (x.v - 86) * 0.0022) : -1), dark], [any([blot(-0.1, 88, 0.035, 9, { side: 1 }), blot(-0.2, 84, 0.028, 9, { side: -1, seed: 2 }), blot(0.02, 92, 0.03, 8, { side: -1, seed: 1 })]), dark],
      [(x) => (x.v - 114) / 8, (o, h) => cream], [(x) => Math.min((x.v - 114) / 8, (x.u - 0.02) * 8 + 0.4 * cloud(x.p, 8, 1)), (o, h) => mix(dark, bark, 0.4 * h)]],
    limb: (t, a, h) => top(h), sole: mix(cream, bark, 0.3),
    limbLayers: [[(x) => Math.min(Math.sin(x.u * 5.2) - 0.45, (Math.abs(x.v - 0.5) - 0.14) * 6), bark]],
    toe: (i, j) => mix(leaf, straw, 0.6 * j), nose: dark, lip: 0x2a180c, drum: [bark, leaf],
    eye: { lid: bark, rim: dark, iris: 0x8a5a24, inner: 0xb07c34 },
    bumps: ({ v, h }) => (v[0].v < 60 && v[0].u < 0.1 && h > 0.965 ? { r: 0.016, h: 0.017, hex: bark } : null),
  }, (H, q) => {
    const lid = H.on(0.275, 48, q, -0.014).p;
    const parts = [
      spike(lid, V(0.5, 0.2, q * 0.85), 0.165, [0.013, 0.07], (j) => (j > 1 ? bark : top(0.7)), { steps: 4, seg: 6, taper: 1.05 }), // まぶたの三角
      fold(H, q, [[0.24, 48], [0.12, 50], [-0.02, 49], [-0.16, 48], [-0.3, 50], [-0.4, 54]], 0.009, [0.006, 0.014, 0.013, 0.014, 0.011, 0.002], [straw, bark]),
      fold(H, q, [[0.22, 72], [0.13, 78], [0.02, 82], [-0.1, 86]], 0.009, [0.004, 0.012, 0.011, 0.002], [straw, bark]),
    ];
    if (q > 0) parts.push(spike(H.on(0.462, 0, 1, -0.02).p, V(1, 0.1, 0), 0.125, [0.013, 0.058], (j) => (j > 1 ? bark : top(0.7)), { steps: 4, seg: 6, taper: 1.05 })); // 鼻先の三角
    return parts;
  });
}

/** コケガエル：平たい頭と体、大きな吸盤。全身のいぼと突起を、緑・黒・赤褐色のまだらに塗る */
export function kokegaeru(c) {
  const moss = mix(c.colors.body, 0x4e6c30, 0.6);
  const lime = mix(moss, 0x90a85c, 0.55);
  const ink = mix(c.colors.belly, 0x20241c, 0.6);
  const rust = mix(c.colors.fin, 0x7e4022, 0.5);
  const black = (x) => cloud(x.p, 9, 11) - 0.14;
  const red = (x) => cloud(x.p, 8, 23) - 0.3;
  const tone = (x, h) => (red(x) > 0 ? mix(rust, 0xa8623a, h) : black(x) > 0 ? mix(ink, moss, 0.4 * h) : h > 0.55 ? lime : moss);
  const layers = [[black, (o, h) => mix(ink, moss, 0.25 * h)], [red, (o, h) => mix(rust, 0x5a2c18, 0.6 * h)]];
  const wart = (min, big) => (t) => {
    if (t.h < min || (t.v[0].q && t.v[0].u > 0.47)) return null;
    const k = (t.h - min) / (1 - min);
    const r = (0.011 + 0.013 * ((k * 7.3) % 1)) * big;
    return { r, h: r * (1 + 0.7 * ((k * 3.7) % 1)), hex: tone(t.v[0], (k * 5.1) % 1) };
  };
  return frog({
    body: [[-0.5, 0.15, 0.1, 0.028], [-0.476, 0.2, 0.055, 0.08], [-0.42, 0.265, 0.02, 0.145], [-0.31, 0.33, 0.004, 0.21], [-0.17, 0.375, 0.004, 0.242], [-0.03, 0.395, 0.02, 0.236], [0.08, 0.398, 0.055, 0.215]],
    head: { s0: 0.155, top: 0.4, lip: [0.265, 0.285], chin: 0.135, w: 0.21, plan: 2.4, side: 2.6, tip: 0.036, brow: 0.64 }, gap: 0.07,
    eye: { s: 0.335, deg: 52, r: 0.062, sink: 0.36, turn: [0.12, -0.35, 0], size: 0.46, stretch: 1.4, k: 9 }, nose: [0.462, 48, 0.009], jaw: 0.18, sag: 3,
    fore: { x: 0.12, y: 0.215, z: 0.17, out: 0.1, fwd: 0.14, spread: 0.1 }, foreR: [1.02, 1.1],
    hind: { hip: -0.37, knee: 0.02, z: 0.16, out: 0.175, y: 0.135, up: 0.125, toe: -0.17 }, hindR: [1, 1], limbSeg: 6, hindSteps: 13, lip: 0.009,
    toes: { r: 0.0125, pad: 0.034 }, foreToes: { len: 1.2 }, hindToes: { len: 1.05, web: [[0.6, mix(ink, rust, 0.4)]] },
  }, {
    base: (s, d, h) => mix(moss, lime, 0.5 * h),
    layers: [[(x) => (x.v - 118) / 10, (o, h) => mix(ink, 0x5a5e4c, 0.6 * h)], ...layers.map(([f, hex]) => [(x) => Math.min(f(x), (118 - x.v) / 12), hex])],
    limb: (t, a, h) => mix(moss, lime, 0.5 * h), limbLayers: layers,
    toe: (i, j) => (j > 0.6 ? mix(ink, lime, 0.45) : i % 2 ? moss : rust), nose: ink, lip: 0x14160f,
    eye: { lid: moss, rim: rust, iris: 0x7a5a38, inner: 0x9a7a4a, brow: moss },
    // 頭は面が細かくいぼが集まりやすいので間引き、面の大きい背に多く生やす。口の線の上は空ける
    bumps: ({ v, h }) => (v[0].v < 112 && !(v[0].u > 0.16 && v[0].v > 84) ? wart(v[0].u > 0.16 ? 0.95 : v[0].v < 75 ? 0.69 : 0.88, 1.4)({ v, h }) : null), limbBumps: (t) => (t.v[0].v < 0.36 || t.v[0].v > 0.64 ? wart(0.93, 1.1)(t) : null),
  });
}
