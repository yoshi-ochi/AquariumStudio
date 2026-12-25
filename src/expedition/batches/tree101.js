import { frill, frog, mix } from './kit101.js';

/**
 * 第101弾：木の上の4種（参照なし型）。数値と出典は docs/model/batches/101.md。
 * イエアメガエル・ジュウジメドクアマガエル・ワラストビガエル・ソバージュネコメガエル。
 */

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

