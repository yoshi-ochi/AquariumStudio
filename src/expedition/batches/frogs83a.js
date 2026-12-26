import { line } from '../creatureZone.js';
import { blots, curve, dome, frog, limbBumps, limbSkin, mix, ridge, scatter, warts } from './frogKit83.js';

/**
 * 第83弾のカエル（日本の6種）。寸法の表と、種の決め手の飾りだけを書く。
 * 組み立ては frogKit83.js、数値と出典は docs/model/batches/83.md。
 */
/** 背 → 脇の帯 → 腹 の色帯。side・low は境の角度の表 */
export const bands = ({ side = SIDE, low = LOW, back, flank, belly, n = [4, 1, 2] }) => {
  const [a, b] = [curve(side), curve(low)];
  return () => [{ n: n[0], to: a, hex: back }, { n: n[1], to: b, hex: flank }, { n: n[2], to: () => 180, hex: belly }];
};
/** 面ごとの細かい濃淡 */
export const tone = (base, light, dark, k = 0.5) => (s, d, h) => mix(base, h > 0.5 ? light : dark, Math.abs(h - 0.5) * k);
export const SIDE = [[-0.5, 118], [-0.3, 112], [0, 108], [0.2, 101], [0.5, 101]];
export const LOW = [[-0.5, 124], [-0.3, 124], [0, 121], [0.2, 106], [0.5, 105]];
/** 左右それぞれ */
export const both = (fn) => [1, -1].flatMap(fn);
/** 鼓膜 */
export const drum = (B, hex, { u = B.u(0.1), deg = 80, r = 0.03, h = 0.004 } = {}) => both((side) => dome(B, { u, deg, ru: r, rd: (r / Math.max(0.1, B.w(u))) * 62, h, side, n: 8, hex }));

/** モリアオガエル：緑、赤褐色の虹彩と細かい斑、大きな吸盤と水かき。胸を起こした姿勢 */
export function moriaogaeru(c) {
  const green = mix(c.colors.body, 0x4fae34, 0.4);
  const [leaf, deep] = [mix(green, 0x9ad858, 0.5), mix(green, 0x2c6a22, 0.5)];
  const white = mix(c.colors.belly, 0xf6f4e2, 0.4);
  const rust = 0x7a3f24;
  const toe = { hex: (i, j) => (j < 0.5 ? mix(green, white, 0.35) : 0xd9cf9c), web: mix(leaf, white, 0.4) };
  return frog({
    bw: 0.195, bt: 0.13, bb: 0.13, hw: 0.182, hl: 0.31, a: 2.1, b: 1.5, canth: 0.8, rear: 0.11, front: 0.37,
    zones: bands({ back: tone(green, leaf, deep), flank: () => mix(leaf, white, 0.45), belly: tone(white, 0xffffff, 0xd8d2b4) }),
    eye: { u: 0.5, deg: 55, r: 0.062, lid: green, rim: deep, iris: 0x8a3218, inner: 0xa84a26, stretch: 1.7, size: 0.42, turn: [0.15, -0.3, 0], brow: { hex: green } },
    arm: { k: 1.12, th: 0.95, pad: 0.031, reach: 0.66, ...toe }, armSkin: limbSkin({ top: green, low: white, side: mix(green, leaf, 0.4) }),
    leg: { k: 1.06, th: 0.95, pad: 0.027, reach: 0.82, ...toe },
    mouth: { hex: deep },
    extras: (B) => [
      blots(B, scatter(26, [-0.4, 0.4], [8, 84], 3).map((o) => [o.u, o.deg, 0.008 + 0.012 * o.h, 4 + 5 * o.h, o.side, o.h * 3]), rust, { n: 6 }),
      drum(B, mix(green, rust, 0.35)),
    ],
  });
}

/** オキナワイシカワガエル：緑の地に、暗いふちのある金褐色の大きな斑と、円すい形のいぼ。長いあしに横帯 */
export function ishikawagaeru(c) {
  const green = mix(c.colors.body, 0x4c9a3c, 0.5);
  const [leaf, deep] = [mix(green, 0x8cc850, 0.55), mix(green, 0x1f4a22, 0.6)];
  const white = mix(c.colors.belly, 0xf0ece0, 0.4);
  const [gold, bark] = [0xb08a3c, mix(c.colors.fin, 0x3e2620, 0.65)];
  const skin = limbSkin({ top: green, low: white, side: mix(green, leaf, 0.4), bar: mix(gold, bark, 0.7), bars: (j) => [1, 3, 6, 8, 10].includes(j) });
  const spots = [[0.14, 14, 1], [0.09, 46, 1], [0.12, 34, -1], [0.02, 10, -1], [-0.02, 40, 1], [-0.01, 62, -1], [-0.1, 18, 1], [-0.12, 40, -1], [-0.14, 66, 1], [-0.22, 14, -1], [-0.23, 42, 1], [-0.25, 62, -1], [-0.33, 22, 1], [-0.36, 46, -1], [0.1, 78, -1], [0.04, 82, 1], [0.27, 12, 1], [0.41, 24, -1]].map(([u, d, q], i) => [u, d, u > 0.2 ? 0.024 : 0.038 + 0.014 * ((i * 0.37) % 1), 9 + 4 * ((i * 0.61) % 1), q, i]);
  const toe = { hex: (i, j) => (j < 0.3 ? mix(green, bark, 0.4) : j < 0.7 ? mix(gold, bark, 0.4) : 0xa08a68) };
  return frog({
    bw: 0.2, bt: 0.125, bb: 0.13, hw: 0.196, hl: 0.33, a: 2.1, b: 1.6, canth: 0.5, rear: 0.12, front: 0.36,
    zones: bands({ low: [[-0.5, 130], [-0.2, 128], [0.1, 118], [0.2, 106], [0.5, 105]], back: tone(green, leaf, deep, 0.8), flank: tone(mix(leaf, white, 0.3), leaf, bark), belly: (s, d, h) => (h > 0.86 ? mix(bark, white, 0.55) : mix(white, 0xd0c8b0, 0.4 * h)) }),
    eye: { u: 0.5, deg: 52, r: 0.066, lid: green, rim: bark, iris: 0x9a6a2c, inner: 0xc08c3c, stretch: 1.6, size: 0.44, brow: { hex: mix(green, gold, 0.25) } },
    arm: { k: 1.15, th: 1.02, pad: 0.021, seg: 4, toe: 1.1, ...toe }, armSkin: skin,
    leg: { k: 1.12, th: 1.05, pad: 0.019, seg: 4, toe: 1.05, web: mix(bark, gold, 0.3), reach: 0.86, ...toe },
    mouth: { hex: bark },
    extras: (B) => [
      blots(B, spots, bark, { n: 7 }),
      blots(B, spots.map(([u, d, ru, rd, q, r]) => [u, d, ru * 0.62, rd * 0.62, q, r]), gold, { n: 6, lift: 0.005 }),
      warts(B, scatter(26, [-0.42, 0.18], [6, 100], 6), (o) => [0.009 + 0.006 * o.h, 0.013 + 0.006 * o.h, o.h > 0.5 ? mix(gold, leaf, 0.3) : mix(leaf, green, 0.4)], 4),
      drum(B, mix(bark, gold, 0.4), { r: 0.028 }),
    ],
  });
}

/** カジカガエル：岩に張りつく平たい体、灰褐色、両目のあいだの暗いT字、細長いあしと大きな吸盤 */
export function kajikagaeru(c) {
  const stone = mix(c.colors.body, 0x857c68, 0.5);
  const [pale, dark] = [mix(stone, 0xbcb298, 0.6), mix(c.colors.fin, 0x3c362c, 0.6)];
  const belly = mix(c.colors.belly, 0xe4decc, 0.4);
  const skin = limbSkin({ top: stone, low: belly, side: mix(stone, pale, 0.4), bar: mix(stone, dark, 0.75), bars: (j) => [1, 3, 6, 8, 10].includes(j) });
  const toe = { hex: (i, j) => (j < 0.5 ? mix(stone, dark, 0.3 * (i % 2)) : mix(pale, 0xd0c4a4, 0.5)), web: mix(stone, pale, 0.4) };
  return frog({
    bw: 0.2, bt: 0.085, bb: 0.085, hw: 0.186, hl: 0.31, ht: 0.075, hb: 0.055, a: 2, b: 1.5, canth: 0.6, rear: 0.075, front: 0.2, pt: 0.78,
    shape: { w: [[0, 1], [0.4, 0.92], [0.8, 1]] },
    zones: bands({ side: [[-0.5, 112], [0, 100], [0.3, 101], [0.5, 101]], back: tone(stone, pale, dark, 0.7), flank: tone(mix(stone, belly, 0.55), pale, stone), belly: tone(belly, 0xf4f0e2, 0xb8b09a) }),
    eye: { u: 0.5, deg: 50, r: 0.069, sink: 0.35, lid: stone, rim: dark, iris: 0x9c8a5c, inner: 0xb8a672, stretch: 1.9, size: 0.42, turn: [0.1, -0.1, 0], brow: { hex: mix(stone, dark, 0.75) } },
    arm: { k: 1.2, th: 0.85, pad: 0.035, toe: 1.05, out: 0.02, ...toe }, armSkin: skin,
    leg: { k: 1.12, th: 0.88, pad: 0.029, toe: 1.05, up: 0.72, wide: 1.15, reach: 0.86, ...toe },
    mouth: { hex: dark },
    extras: (B) => [
      blots(B, [[B.u(0.5), 0, 0.02, 40, 1], [B.u(0.16), 0, 0.09, 11, 1]], mix(stone, dark, 0.85), { lift: 0.007, wob: 0.05 }),
      blots(B, [ [-0.12, 34, 0.07, 9, 1, 0.3], [-0.14, 30, 0.07, 9, -1, -0.2], [-0.3, 20, 0.045, 12, 1, 0.8], [-0.31, 44, 0.04, 10, -1, 0.5], [0.05, 58, 0.04, 9]], mix(stone, dark, 0.8)),
      warts(B, scatter(40, [-0.42, 0.2], [6, 88], 9), (o) => [0.009, 0.006, o.h > 0.5 ? pale : mix(stone, dark, 0.45)], 4),
      drum(B, mix(stone, dark, 0.4), { r: 0.022 }),
    ],
  });
}

/** トノサマガエル：とがった口先、背中の淡い線と両脇の隆条、つながりぎみの黒斑、太い後ろあし */
export function tonosamagaeru(c) {
  const green = mix(c.colors.body, 0x74a03c, 0.5);
  const [leaf, olive] = [mix(green, 0xa8c85a, 0.5), mix(green, 0x5c5a2a, 0.6)];
  const white = mix(c.colors.belly, 0xf6f2e4, 0.4);
  const black = mix(c.colors.fin, 0x1c1c16, 0.5);
  const cream = 0xe8dea0;
  const skin = limbSkin({ top: mix(green, olive, 0.5), low: white, side: mix(olive, green, 0.3), bar: mix(black, olive, 0.25), bars: (j) => [1, 3, 6, 8].includes(j) });
  return frog({
    bw: 0.198, bt: 0.12, bb: 0.125, hw: 0.17, hl: 0.35, a: 1.75, b: 1.35, at: 2, canth: 0.5, rear: 0.12, front: 0.36,
    zones: bands({ side: [[-0.5, 112], [-0.1, 100], [0.15, 98], [0.3, 88], [0.5, 90]], low: [[-0.5, 122], [0, 118], [0.15, 105], [0.5, 102]], back: tone(green, leaf, olive, 0.8), flank: (s, d, h) => (s > 0.18 ? mix(cream, white, 0.4) : mix(leaf, white, 0.5 + 0.2 * h)), belly: tone(white, 0xffffff, 0xd8d2ba) }),
    eye: { u: 0.42, deg: 48, r: 0.06, lid: mix(green, olive, 0.5), rim: black, iris: 0xb08a34, inner: 0xd8b04c, stretch: 1.6, size: 0.46, turn: [0.1, -0.2, 0], brow: { hex: olive } },
    arm: { k: 0.98, th: 1, hex: mix(olive, white, 0.35) }, armSkin: skin,
    leg: { k: 1.14, th: 1.2, toe: 1.1, hex: mix(olive, white, 0.3), web: mix(olive, white, 0.2), reach: 0.86 },
    mouth: { hex: black },
    extras: (B) => [
      blots(B, [[0.12, 24, 0.045, 11, 1], [0.1, 22, 0.05, 10, -1], [0, 26, 0.055, 12, 1, 0.2], [-0.02, 24, 0.05, 13, -1], [-0.12, 25, 0.05, 11, 1, -0.2], [-0.15, 24, 0.055, 12, -1, 0.2], [-0.26, 24, 0.05, 12, 1], [-0.28, 26, 0.045, 11, -1], [-0.38, 26, 0.035, 12]], black),
      blots(B, [[0.08, 78, 0.04, 9], [-0.05, 80, 0.045, 10], [-0.18, 78, 0.045, 10], [-0.3, 80, 0.035, 10], [0.02, 98, 0.022, 6], [-0.12, 99, 0.024, 6]], black, { n: 7 }),
      line(B.S, Array.from({ length: 13 }, (_, i) => [-0.475 + i * 0.0794, 0]), [0.012, ...Array(10).fill(0.024), 0.02, 0.007], { hex: cream, lift: 0.0055 }),
      both((side) => ridge(B, [[0.24, 58], [0.16, 50], [0.05, 48], [-0.08, 49], [-0.2, 51], [-0.32, 54], [-0.42, 60]], { w: 0.026, h: 0.009, side, hex: mix(cream, 0xb08a3c, 0.45) })),
      drum(B, mix(olive, 0x6a4a24, 0.5), { deg: 72, r: 0.032 }),
    ],
  });
}

/** オットンガエル：頭の広いがっしりした体、拇指のふくらんだ太い前あし、背の両脇の隆条、黄褐色の地に黒褐色の斑、脇の白い先のいぼ */
export function ottongaeru(c) {
  const brown = mix(c.colors.body, 0xa67c3c, 0.75);
  const [pale, dark] = [mix(brown, 0xd8b470, 0.55), mix(c.colors.fin, 0x1e160e, 0.85)];
  const belly = mix(c.colors.belly, 0xe8dcb8, 0.5);
  const skin = limbSkin({ top: brown, low: belly, side: mix(brown, pale, 0.35), bar: mix(brown, dark, 0.8), bars: (j) => [1, 3, 6, 8].includes(j) });
  const armSkin = limbSkin({ top: brown, low: belly, side: mix(brown, pale, 0.35), bar: mix(brown, dark, 0.7), bars: (j) => j === 5 });
  return frog({
    bw: 0.236, bt: 0.135, bb: 0.14, hw: 0.222, hl: 0.36, a: 2.4, b: 1.75, canth: 0.4, rear: 0.13, front: 0.36,
    zones: bands({ side: [[-0.5, 112], [0, 100], [0.2, 98], [0.5, 100]], back: tone(brown, pale, dark, 0.7), flank: tone(mix(brown, belly, 0.5), pale, dark), belly: (s, d, h) => (h > 0.88 ? mix(brown, belly, 0.3) : mix(belly, 0xc4b088, 0.35 * h)) }),
    eye: { u: 0.45, deg: 50, r: 0.057, lid: brown, rim: dark, iris: 0x9a6c2c, inner: 0xb8883c, stretch: 1.6, size: 0.48, brow: { hex: mix(brown, dark, 0.25), up: 0.36 } },
    arm: { k: 1.02, th: 1.6, r: 0.0165, toe: 1.02, thumb: { r: 0.03, hex: mix(brown, pale, 0.5), tip: mix(pale, belly, 0.6) }, list: [[-50, 0.082], [-14, 0.1], [18, 0.114], [56, 0.092]], hex: (i, j) => mix(brown, pale, 0.3 + 0.4 * j) }, armSkin,
    leg: { k: 1.02, th: 1.22, r: 0.0145, hex: mix(brown, pale, 0.4), web: mix(brown, dark, 0.35), reach: 0.7 },
    mouth: { hex: dark, w: 0.007 },
    extras: (B) => [
      blots(B, [[0.1, 20, 0.05, 11, 1, 0.4], [0.02, 40, 0.04, 9, -1], [-0.06, 14, 0.045, 10, -1, 0.8], [-0.12, 46, 0.05, 9, 1], [-0.2, 22, 0.05, 12, 1, -0.4], [-0.24, 44, 0.04, 10, -1], [-0.34, 18, 0.04, 12, -1], [-0.36, 48, 0.035, 10, 1], [0.13, 34, 0.026, 8, -1], [-0.04, 26, 0.024, 9, 1, 0.6], [-0.13, 34, 0.026, 8, -1], [-0.28, 8, 0.024, 9, 1], [0.0, 80, 0.035, 8], [-0.17, 82, 0.04, 9], [0.33, 0, 0.018, 22, 1]].map(([u, d, ru, rd, ...r]) => [u, d, ru * 1.12, Math.min(d ? d * 0.95 : rd, rd * 1.2), ...r]), dark, { n: 7 }),
      both((side) => ridge(B, [[0.2, 58], [0.08, 56], [-0.06, 57], [-0.2, 59], [-0.33, 62], [-0.43, 68]], { w: 0.026, h: 0.013, side, hex: mix(pale, brown, 0.35) })), // 背の両脇の隆条
      warts(B, scatter(30, [-0.44, 0.12], [68, 100], 8), (o) => [0.011 + 0.006 * o.h, 0.011, o.h > 0.45 ? 0xe8dcc0 : pale], 4),
      both((side) => ridge(B, [[0.27, 66], [0.2, 74], [0.13, 84], [0.1, 96]], { w: 0.02, h: 0.012, side, hex: mix(brown, dark, 0.3) })), // 鼓膜の上のひだ
      drum(B, mix(brown, dark, 0.45), { r: 0.036 }),
    ],
  });
}

/** ニホンヒキガエル：いぼ、目の後ろの細長い耳腺、そこから体側へ続く黒い帯、短いあし */
export function hikigaeru(c) {
  const brown = mix(c.colors.body, 0x8a6440, 0.4);
  const [pale, dark] = [mix(brown, 0xd4b080, 0.75), mix(c.colors.fin, 0x2c1e16, 0.4)];
  const belly = mix(c.colors.belly, 0xdcc8a0, 0.4);
  const skin = limbSkin({ top: brown, low: belly, side: mix(brown, pale, 0.35), bar: mix(brown, dark, 0.7), bars: (j) => [2, 6, 8].includes(j) });
  const wart = (o) => { const r = 0.013 + 0.014 * o.h; return [r, r * 0.8, o.h > 0.6 ? 0x8a4a30 : mix(pale, brown, o.h)]; };
  const extra = (g) => [limbBumps(g, (p, h) => (h > 0.62 ? [0.012, 0.009, pale] : null))];
  return frog({
    bw: 0.262, bt: 0.16, bb: 0.15, hw: 0.198, hl: 0.27, a: 2.7, b: 1.9, canth: 0.5, rear: 0.12, front: 0.33,
    zones: bands({ side: [[-0.5, 108], [-0.25, 92], [0, 84], [0.2, 84], [0.27, 80], [0.36, 100], [0.5, 100]], low: [[-0.5, 109], [-0.25, 104], [0, 106], [0.2, 104], [0.27, 92], [0.36, 101], [0.5, 101]], back: tone(brown, pale, dark, 0.7), flank: () => mix(dark, 0x15100c, 0.4), belly: tone(belly, 0xeedcb8, 0xa88c60, 0.7) }),
    eye: { u: 0.5, deg: 54, r: 0.052, lid: brown, rim: dark, iris: 0xb8842f, inner: 0xd0a044, stretch: 1.9, size: 0.42, brow: { hex: mix(brown, dark, 0.2), up: 0.4 } },
    arm: { k: 0.95, th: 1.2, toe: 0.85, r: 0.0145, hex: mix(brown, pale, 0.4) }, armSkin: skin,
    leg: { k: 0.8, th: 1.12, toe: 0.78, r: 0.0145, wide: 0.95, hex: mix(brown, pale, 0.4), web: mix(brown, dark, 0.3), reach: 0.5 },
    mouth: { hex: dark }, legSkin: skin, extra,
    extras: (B) => [
      both((side) => dome(B, { u: 0.15, deg: 62, ru: 0.098, rd: 14, h: 0.036, side, hex: (k) => mix(pale, brown, k * 0.75) })),
      drum(B, mix(brown, dark, 0.4), { u: 0.262, deg: 84, r: 0.019 }),
      warts(B, scatter(58, [-0.44, 0.06], [6, 82], 5), wart),
    ],
  });
}
