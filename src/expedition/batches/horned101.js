import { any, blot, cells, cloud } from './skin101.js';
import { V, frog, mix, spike } from './kit101.js';

/**
 * 第101弾：大きな口で待ち伏せる4種（参照なし型）。数値と出典は docs/model/batches/101.md。
 * クランウェルツノガエル・アマゾンツノガエル・マルメタピオカガエル・アフリカウシガエル。
 * 口の角を体の前半分まで下げ、頭を胴と同じ幅にする。角・目の向き・平たさ・背のひだで見分ける。
 */
/** ふちどりのある斑：外側をふち、内側を中の色で塗る2層。rim はふちの太さ（斑の半径比） */
const edged = (list, rim, edge, fill) => { const f = any(list); return [[f, edge], [(x) => f(x) - rim, fill]]; };
/** 腹の色。境の角度 at(s) から下を塗る */
const under = (at, hex, rough = 0.25) => [(x) => (x.v - at(x.u)) / 10 + rough * cloud(x.p, 7, 3), hex];
/** まぶたの角。at [s, deg]、dir 前・上・外の向き */
const horn = (H, q, [s, d], [x, y, z], len, r, hex, curl) => spike(H.on(s, d, q, -0.012).p, V(x, y, q * z), len, r, hex, { curl, seg: 6, steps: 4, taper: 0.95 });

/** クランウェルツノガエル：まるく高い体。口は体と同じ幅。まぶたの角は短い。緑の地に、淡くふちどられた褐色の斑 */
export function cranwelltsuno(c) {
  const green = mix(c.colors.body, 0x7ea834, 0.45);
  const lime = mix(green, 0xb4cc5a, 0.6);
  const brown = mix(c.colors.fin, 0x5c3a20, 0.5);
  const cream = mix(c.colors.belly, 0xf4ecd6, 0.5);
  const spots = [blot(0.27, 0, 0.06, 26, { seed: 1 }), blot(0.05, 26, 0.09, 17, { side: 1, seed: 2 }), blot(0.03, 28, 0.085, 17, { side: -1, seed: 4 }), blot(-0.2, 22, 0.09, 16, { side: 1, seed: 5 }), blot(-0.17, 24, 0.1, 17, { side: -1, seed: 1 }), blot(-0.06, 60, 0.08, 12, { side: 1, seed: 3 }), blot(-0.08, 62, 0.085, 13, { side: -1, seed: 6 }), blot(-0.36, 34, 0.06, 26, { side: 1, seed: 2 }), blot(-0.35, 38, 0.06, 24, { side: -1, seed: 3 }), blot(-0.27, 66, 0.06, 13, { side: 1 }), blot(-0.27, 64, 0.06, 13, { side: -1, seed: 5 }),
    blot(0.17, 80, 0.04, 13, { seed: 2 }), blot(0.3, 82, 0.035, 14, { seed: 4 }), blot(0.41, 74, 0.03, 18, { seed: 1 })];
  return frog({
    body: [[-0.5, 0.17, 0.1, 0.03], [-0.478, 0.225, 0.045, 0.1], [-0.42, 0.31, 0.012, 0.205], [-0.31, 0.385, 0, 0.31], [-0.17, 0.43, 0, 0.375], [-0.04, 0.445, 0, 0.392]],
    head: { s0: 0.07, top: 0.445, lip: [0.18, 0.225], chin: 0.02, w: 0.392, plan: 2.15, side: 2.5, tip: 0.05, brow: 0.6, under: 2.6 }, gap: 0.082,
    eye: { s: 0.275, deg: 37, r: 0.05, sink: 0.35, turn: [0.25, -0.35, 0], size: 0.46, stretch: 1.6 }, nose: [0.435, 26, 0.0095], jaw: 0.055, sag: 6, lip: 0.009,
    fore: { x: 0.06, y: 0.14, z: 0.31, out: 0.075, fwd: 0.13, spread: 0.075 }, foreR: [1.25, 1.35],
    hind: { hip: -0.36, knee: -0.03, heel: -0.35, toe: -0.2, z: 0.26, out: 0.15, y: 0.12, up: 0.12 }, hindR: [1.3, 1.35],
    toes: { r: 0.017, seg: 4 }, foreToes: { len: 0.95 }, hindToes: { len: 0.78, web: [[0.45, mix(brown, green, 0.4)]] },
  }, {
    base: (s, d, h) => mix(green, h > 0.5 ? lime : 0x5e8428, Math.abs(h - 0.5) * 0.8),
    layers: [under((u) => (u > 0.05 ? 124 : 118), (o, h) => mix(cream, 0xe0d4b4, 0.5 * h)), ...edged(spots, 0.15, mix(lime, cream, 0.55), (o, h) => mix(brown, 0x3e2616, 0.6 * h))],
    limb: (t, a, h) => mix(green, lime, 0.6 * h), sole: cream,
    limbLayers: [[(x) => Math.min(0.4 - cells(x.p, 6, 2), (Math.abs(x.v - 0.5) - 0.14) * 3), brown]],
    toe: (i, j) => mix(green, cream, 0.3 + 0.3 * j), nose: brown, lip: 0x4a3018,
    eye: { lid: green, rim: brown, iris: 0xb08a3a, inner: 0xd0aa50, brow: green },
    bumps: ({ v, h }) => (v[0].v < 80 && h > 0.89 ? { r: 0.014, h: 0.011, hex: h > 0.93 ? lime : brown } : null),
  }, (H, q) => [horn(H, q, [0.272, 28], [0.05, 1, 0.4], 0.088, [0.036, 0.042], (j) => (j > 1 ? lime : green), 0)]);
}

/** アマゾンツノガエル：口が体より広い。まぶたの長い角がまっすぐ立つ。黄褐色の地に、背を通る濃い帯と、あしの横帯 */
export function amazontsuno(c) {
  const tan = mix(c.colors.body, 0xa08a4e, 0.5);
  const straw = mix(tan, 0xd0ba7c, 0.6);
  const dark = mix(c.colors.fin, 0x46321c, 0.5);
  const moss = 0x6a7a34;
  const cream = mix(c.colors.belly, 0xf0e8d0, 0.5);
  // 背のまん中の帯：目のあいだで狭く、肩と腰で広い
  const wide = (u) => 20 + 11 * Math.cos((u - 0.05) * 13) + 5 * Math.sin(u * 31);
  const saddle = (x) => Math.min((wide(x.u) + 4 * cloud(x.p, 8, 2) - x.v) / 20, (0.34 - x.u) * 12, (x.u + 0.46) * 12);
  const jaw = [[0.12, 0.028], [0.23, 0.03], [0.335, 0.026], [0.425, 0.02]].map(([u, w], i) => blot(u, 78, w, 21, { seed: i, wob: 0.12 }));
  return frog({
    body: [[-0.5, 0.16, 0.1, 0.028], [-0.478, 0.21, 0.045, 0.09], [-0.42, 0.285, 0.012, 0.18], [-0.31, 0.35, 0, 0.275], [-0.17, 0.39, 0, 0.345], [-0.05, 0.405, 0, 0.385]],
    head: { s0: 0.05, top: 0.405, lip: [0.17, 0.2], chin: 0.02, w: 0.422, plan: 1.95, side: 2.1, tip: 0.036, brow: 0.56, under: 2.6 }, gap: 0.094,
    eye: { k: 9, s: 0.265, deg: 37, r: 0.047, sink: 0.3, turn: [0.25, -0.35, 0], size: 0.46, stretch: 1.6 }, nose: [0.43, 26, 0.009], jaw: 0.035, sag: 6, lip: 0.009,
    fore: { x: 0.04, y: 0.13, z: 0.32, out: 0.085, fwd: 0.14, spread: 0.08 }, foreR: [1.15, 1.2],
    hind: { hip: -0.36, knee: -0.02, heel: -0.35, toe: -0.19, z: 0.235, out: 0.17, y: 0.12, up: 0.115 }, hindR: [1.2, 1.2], limbSeg: 6, hindSteps: 13,
    toes: { r: 0.0155, seg: 4 }, foreToes: { len: 1 }, hindToes: { len: 0.85, web: [[0.5, mix(tan, dark, 0.35)]] },
  }, {
    base: (s, d, h) => mix(tan, h > 0.5 ? straw : moss, Math.abs(h - 0.5) * 0.6),
    layers: [under((u) => (u > 0.05 ? 126 : 116), (o, h) => mix(cream, 0xd8ccac, 0.5 * h)), [(x) => saddle(x) + 0.22, straw], [saddle, (o, h) => mix(dark, moss, 0.35 * h)],
      ...edged([...jaw, blot(-0.12, 74, 0.075, 12, { side: 1, seed: 1 }), blot(-0.1, 72, 0.075, 12, { side: -1, seed: 4 })], 0.2, straw, dark)],
    limb: (t, a, h) => mix(tan, straw, 0.6 * h), sole: cream,
    limbLayers: [[(x) => Math.min(Math.sin(x.u * 4.6 + 1) - 0.25, (Math.abs(x.v - 0.5) - 0.12) * 6), dark]],
    toe: (i, j) => mix(tan, cream, 0.2 + 0.3 * j), nose: dark, lip: 0x3a2816,
    eye: { lid: tan, rim: dark, iris: 0xa8843c, inner: 0xc8a450, brow: tan },
    bumps: ({ v, h }) => (v[0].v < 84 && v[0].u < 0.3 && h > 0.94 ? { r: 0.012, h: 0.012, hex: straw } : null),
  }, (H, q) => [horn(H, q, [0.262, 27], [-0.02, 1, 0.42], 0.15, [0.033, 0.038], (j) => (j > 2 ? straw : j ? tan : dark), 0.01)]);
}

