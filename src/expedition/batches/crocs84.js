import { eyeRings } from '../creatureCephKit.js';
import { hash3, mix, pit, smooth, span, spikes, thorns } from './reptile84.js';
import { FRONT, V, lizard, scale, scaleToes } from './lizardKit84.js';

/** 第84弾のワニ2種。背の鱗板・項鱗板・尾の峰（2列 → 1列）・上の歯・盛り上がった目は共通で、頭の形・列の数・色を変える。数値と出典は docs/model/batches/84.md */
function croc({ body, rows, cols, nuchal, crest, teeth, eyeAt, tone, eyeHex, legs, plateHex }) {
  return lizard({
    ...body, legs, eye: null,
    dress: (x) => {
      const { on, h, parts } = x;
      const list = [];
      for (let k = 0; k < rows.n; k++) for (const [i, d] of cols.entries()) for (const q of [1, -1]) {
        const s = rows.from - k * rows.step;
        list.push(scale(on, s, d, q, { len: rows.step * 0.46, w: rows.w, h: rows.h * (i === cols.length - 1 ? 0.8 : 1), lean: -0.45, hex: plateHex(k, i) }));
      }
      for (const [s, d, k] of nuchal) for (const q of [1, -1]) list.push(scale(on, s, d, q, { len: rows.step * 0.55 * k, w: rows.w * 1.15 * k, h: rows.h * 1.35 * k, lean: -0.4, hex: plateHex(k, d) }));
      for (let k = 0; k < crest.two; k++) for (const q of [1, -1]) list.push(scale(on, crest.from - k * crest.step, 26 - k * (18 / crest.two), q, { len: crest.step * 0.52, w: 0.0036, h: crest.h * (0.72 + (0.4 * k) / crest.two), lean: -0.75, hex: plateHex(k, 7) }));
      for (let k = 0; k < crest.one; k++) list.push(scale(on, crest.from - (crest.two + k) * crest.step, 0, 1, { len: crest.step * 0.52, w: 0.0028, h: crest.h * 1.5 * (1 - (0.6 * k) / crest.one), lean: -0.8, hex: plateHex(k, 9) }));
      parts.push(spikes(list));
      const T = [];
      for (const q of [1, -1]) {
        for (let k = 0; k < teeth.n; k++) { // 上と下の歯。口の合わせ目から外へ
          const s = h(teeth.from + ((0.965 - teeth.from) * k) / (teeth.n - 1));
          const p = on(s, k % 2 && teeth.lower ? 106 : 100, q, -0.0006);
          const up = k % 2 && teeth.lower ? 1 : -1;
          T.push({ p: p.p, n: p.n, dir: V(0, up, 0).addScaledVector(p.n, 0.22), len: teeth.len * (0.8 + 0.45 * hash3(k, 2, 1)), w: teeth.w, hex: 0xe8e0c8 });
        }
        const e = on(h(eyeAt.k), eyeAt.deg, q, -0.004);
        e.n.y += 0.3; e.n.x += 0.2; e.n.normalize();
        const r = eyeAt.r;
        parts.push(eyeRings(e.p, e.n, [[r * 2.1, -0.002, tone.lid], [r * 1.35, r * 1.05, tone.lid2], [r, r * 1.2, eyeHex]], { k: 8, stretch: 1.1 }));
        parts.push(eyeRings(e.p.clone().addScaledVector(e.n, r * 1.42), e.n, [[r * 0.78, 0, 0x0e0c08]], { k: 6, stretch: 0.32, glint: r * 0.2 }));
        parts.push(pit(on(h(eyeAt.nose[0]), eyeAt.nose[1], q, 0.0002), eyeAt.nose[2], tone.lid, 0x100e0a, 6));
      }
      parts.push(thorns(T));
    },
  });
}
const WEB = { claw: 0.012, clawHex: 0x15130f, steps: 6 };
const HIND4 = [[-16, 0.8], [10, 1], [34, 0.98], [60, 0.78]];

/** コビトカイマン：短く高い、犬のような頭。まぶたにも骨のよろい、背に大きな鱗板、暗い褐色 */
export function kobitocaiman(c) {
  const body = c.colors.body;
  const dark = mix(c.colors.fin, 0x1e1a14, 0.5);
  const light = mix(body, 0x7a6a50, 0.5);
  const chestnut = mix(body, 0x6a4a30, 0.5);
  const belly = c.colors.belly;
  const skinHex = (j, i) => mix(body, dark, 0.15 + 0.6 * hash3(j, i, 2));
  return croc({
    body: {
      path: [[-0.48, 0.05, 0.018], [-0.36, 0.045, 0.026], [-0.22, 0.01, 0.042], [-0.08, -0.005, 0.058], [0.05, 0, 0.066], [0.18, 0, 0.068], [0.3, 0, 0.076], [0.38, 0, 0.088], [0.51, 0, 0.084]],
      R: [[0, 4, 4, 2], [0.06, 14, 13, 5], [0.18, 27, 23, 13], [0.32, 40, 33, 27, 0.85, 0.9], [0.44, 52, 44, 45, 0.8, 0.8], [0.52, 58, 50, 66, 0.75, 0.75], [0.64, 62, 53, 79, 0.72, 0.72], [0.74, 57, 50, 68, 0.75, 0.75], [0.8, 46, 43, 48], [0.838, 41, 37, 42]],
      head: { L: 0.155, w: 45, t: 44, b: 31, type: [[0.06, 0.93, 0.9, 1], [0.26, 1, 0.98, 1], [0.42, 0.93, 1, 0.94], [0.54, 0.78, 0.68, 0.84], [0.74, 0.64, 0.5, 0.74], [0.92, 0.54, 0.54, 0.62], [1, 0.32, 0.26, 0.44]], rings: [0.06, 0.2, 0.32, 0.42, 0.5, 0.62, 0.78, 0.92, 1], opt: { sq: 1, low: 0.86 }, gape: 0.18 },
      rings: span(0, 0.838, 28), lipHex: 0x15120e,
      zones: () => [
        { n: 2, to: () => 50, hex: (s, d, h) => (s > 0.845 ? mix(chestnut, dark, 0.2 + 0.4 * h) : mix(body, dark, 0.2 + 0.6 * h)) },
        { n: 2, to: () => 102, hex: (s, d, h) => (s > 0.845 ? mix(chestnut, h > 0.55 ? light : dark, 0.35) : mix(body, h > 0.5 ? light : dark, 0.45 * h + 0.1)) },
        { n: 2, to: () => 180, hex: (s, d, h, q, j) => (s < 0.44 ? mix(body, belly, j % 3 ? 0.18 : 0.4) : h > 0.78 && s < 0.99 ? mix(belly, dark, 0.6) : mix(belly, body, 0.12 + 0.25 * h)) },
      ],
    },
    rows: { from: 0.8, step: 0.0182, n: 18, w: 0.0088, h: 0.0105 }, cols: [9, 28, 47],
    nuchal: [[0.822, 20, 1.15], [0.84, 24, 0.8]], crest: { from: 0.474, step: 0.0175, two: 7, one: 19, h: 0.0145 },
    teeth: { from: 0.42, n: 9, len: 0.0075, w: 0.0018 }, eyeAt: { k: 0.42, deg: 44, r: 0.0062, nose: [0.93, 18, 0.0026] },
    tone: { lid: dark, lid2: chestnut }, eyeHex: 0x8a5026,
    plateHex: (k, i) => mix(dark, light, 0.12 + 0.5 * hash3(k, i, 6)),
    legs: {
      f: { s: 0.755, pts: [[0, 0.066, 0.035], [-0.018, 0.068, 0.108], [0.014, 0.028, 0.13], [0.03, 0.01, 0.14]], radii: [0.031, 0.025, 0.017, [0.0088, 0.0145]], toes: scaleToes(FRONT, 0.034), hex: skinHex, opt: { ...WEB, r: 0.0056, hex: dark } },
      b: { s: 0.5, pts: [[0, 0.06, 0.035], [0.044, 0.07, 0.112], [0, 0.03, 0.136], [0.018, 0.0105, 0.15]], radii: [0.038, 0.031, 0.0185, [0.0092, 0.0168]], toes: scaleToes(HIND4, 0.05), hex: skinHex, opt: { ...WEB, r: 0.0062, hex: dark, web: mix(dark, body, 0.5) } },
    },
  });
}

/** マレーガビアル：付け根の3倍以上長い、細くまっすぐな吻と、かみ合う針のような歯。赤褐色に黒い横帯 */
export function malaygavial(c) {
  const brown = mix(c.colors.body, 0x7e5230, 0.4);
  const dark = mix(c.colors.fin, 0x241a12, 0.5);
  const light = mix(brown, 0xb08c5c, 0.45);
  const belly = c.colors.belly;
  const skinHex = (j, i) => mix(brown, dark, 0.7 * hash3(j, i, 2));
  const band = (j) => j % 4 === 1;
  return croc({
    body: {
      path: [[-0.48, -0.055, 0.017], [-0.36, -0.05, 0.026], [-0.23, -0.01, 0.038], [-0.1, 0.006, 0.05], [0.03, 0, 0.055], [0.15, 0, 0.055], [0.25, 0, 0.06], [0.32, 0, 0.066], [0.51, 0, 0.052]],
      R: [[0, 3, 3, 1.4], [0.06, 15, 13, 4], [0.18, 27, 22, 10], [0.32, 38, 31, 21], [0.44, 45, 37, 36, 0.8, 0.8], [0.51, 49, 42, 52, 0.75, 0.75], [0.6, 51, 44, 63, 0.72, 0.72], [0.69, 46, 42, 54, 0.75, 0.75], [0.75, 38, 36, 40], [0.788, 34, 32, 36]],
      head: { L: 0.208, w: 38, t: 33, b: 27, type: [[0.05, 0.95, 0.92, 1], [0.17, 1, 1, 1], [0.27, 0.86, 0.98, 0.92], [0.36, 0.52, 0.54, 0.7], [0.5, 0.35, 0.4, 0.55], [0.72, 0.28, 0.34, 0.46], [0.9, 0.27, 0.36, 0.42], [0.96, 0.31, 0.42, 0.42], [1, 0.17, 0.2, 0.28]], rings: [0.05, 0.14, 0.22, 0.28, 0.34, 0.42, 0.56, 0.72, 0.88, 0.95, 1], opt: { sq: 0.9, low: 0.86 }, gape: 0.14 },
      rings: span(0, 0.788, 33), lipHex: 0x1a120c,
      zones: () => [
        { n: 2, to: () => 58, hex: (s, d, h, q, j) => (s > 0.79 ? (h > 0.72 ? mix(brown, dark, 0.75) : mix(brown, light, 0.4 * h)) : band(j) ? mix(dark, brown, 0.2 * h) : mix(brown, h > 0.5 ? light : dark, 0.4 * h)) },
        { n: 2, to: () => 104, hex: (s, d, h, q, j) => (s > 0.79 ? (h > 0.74 ? mix(brown, dark, 0.7) : mix(brown, light, 0.25 + 0.3 * h)) : band(j) ? mix(dark, brown, 0.1 + 0.25 * h) : mix(brown, light, 0.2 + 0.4 * h)) },
        { n: 2, to: () => 180, hex: (s, d, h, q, j) => (s < 0.42 && band(j) ? mix(dark, belly, 0.3) : mix(belly, brown, 0.1 + 0.25 * h + 0.3 * smooth(0.45, 0.2, s))) },
      ],
    },
    rows: { from: 0.752, step: 0.0129, n: 22, w: 0.0074, h: 0.0072 }, cols: [9, 28, 47],
    nuchal: [[0.77, 18, 1.1]], crest: { from: 0.452, step: 0.0124, two: 18, one: 17, h: 0.0125 },
    teeth: { from: 0.36, n: 20, len: 0.0085, w: 0.0014, lower: true }, eyeAt: { k: 0.265, deg: 46, r: 0.0055, nose: [0.955, 20, 0.0022] },
    tone: { lid: mix(brown, dark, 0.5), lid2: brown }, eyeHex: 0xb08a48,
    plateHex: (k, i) => mix(brown, (k + (i > 3 ? 1 : 0)) % 4 === 1 ? dark : light, (k % 4 === 1 ? 0.7 : 0.1) + 0.25 * hash3(k, i, 6)),
    legs: {
      f: { s: 0.71, pts: [[0, 0.054, 0.028], [-0.016, 0.055, 0.088], [0.012, 0.022, 0.108], [0.026, 0.0085, 0.116]], radii: [0.025, 0.02, 0.0135, [0.0072, 0.012]], toes: scaleToes(FRONT, 0.03), hex: skinHex, opt: { ...WEB, claw: 0.009, r: 0.0046, hex: dark } },
      b: { s: 0.485, pts: [[0, 0.05, 0.028], [0.038, 0.057, 0.092], [0, 0.025, 0.114], [0.015, 0.009, 0.126]], radii: [0.032, 0.026, 0.0155, [0.0078, 0.0142]], toes: scaleToes(HIND4, 0.045), hex: skinHex, opt: { ...WEB, claw: 0.009, r: 0.0052, hex: dark, web: mix(dark, brown, 0.5) } },
    },
  });
}
