import { bands, both, drum, tone } from './frogs83a.js';
import { Faces, V, blots, dome, frog, limbBumps, limbSkin, mix, ridge, scatter, warts } from './frogKit83.js';

/**
 * 第83弾のカエル（外国の、地面と水の種）。寸法の表と、種の決め手の飾りだけを書く。
 * 数値と出典は docs/model/batches/83.md
 */

/** サビトマトガエル：丸くふくれた赤橙の体、短い頭、背のこまかいまだら、淡い腹 */
export function tomatogaeru(c) {
  const red = mix(c.colors.body, 0xdc5426, 0.5);
  const [light, deep] = [mix(red, 0xf48a48, 0.55), mix(c.colors.fin, 0x8c2c18, 0.5)];
  const belly = mix(c.colors.belly, 0xf4dcb4, 0.4);
  return frog({
    bw: 0.318, bt: 0.2, bb: 0.18, hw: 0.212, hl: 0.24, ht: 0.12, hb: 0.12, a: 2.3, b: 1.75, rear: 0.165, front: 0.29, pb: 0.95, pt: 0.95,
    zones: bands({ side: [[-0.5, 108], [-0.1, 102], [0.2, 101], [0.5, 101]], low: [[-0.5, 118], [-0.1, 115], [0.2, 107], [0.5, 106]], back: tone(red, light, deep, 0.4), flank: tone(mix(light, belly, 0.35), belly, red), belly: tone(belly, 0xfcf0d4, 0xd8a870) }),
    eye: { u: 0.5, deg: 56, r: 0.049, lid: red, rim: deep, iris: 0xc89038, inner: 0xe0b050, stretch: 1.5, size: 0.42, turn: [0.25, -0.3, 0], brow: { hex: mix(red, light, 0.2) } },
    nostril: deep,
    arm: { k: 0.86, th: 1.12, toe: 0.9, r: 0.0145, hex: mix(red, belly, 0.35) }, armSkin: limbSkin({ top: red, low: belly, side: mix(red, light, 0.5) }),
    leg: { k: 0.76, th: 1.08, toe: 0.74, r: 0.0145, wide: 0.86, hex: mix(red, belly, 0.35), web: mix(light, belly, 0.4), reach: 0.5 },
    mouth: { hex: mix(deep, 0x3a1408, 0.4) },
    extras: (B) => [
      both((side) => ridge(B, [[0.27, 66], [0.18, 60], [0.05, 58], [-0.1, 60], [-0.24, 66], [-0.35, 76]], { w: 0.022, h: 0.009, side, hex: mix(light, belly, 0.25) })),
      blots(B, scatter(34, [-0.4, 0.3], [4, 56], 9).map((o) => [o.u, o.deg, 0.012 + 0.012 * o.h, 3 + 2.5 * o.h, o.side, o.h * 5]), mix(red, deep, 0.4), { n: 6, wob: 0.3 }),
      both((side) => dome(B, { u: 0.2, deg: 84, ru: 0.055, rd: 6, h: 0.002, side, rot: -0.2, n: 8, hex: deep })),
    ],
  });
}
/** 背のこまかい網目：短い線を、ずらした格子に並べる */
function net(B, hex) {
  const f = new Faces();
  const at = (u, d, q) => B.on(u, Math.max(2, d), q, 0.003);
  for (const q of [1, -1]) for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) {
    const [u, d] = [0.14 - i * 0.08, 10 + j * 17 + (i % 2) * 8];
    for (const [du, dd] of [[-0.07, 6], [0.004, 13]]) {
      const [a, b] = [at(u, d, q), at(u + du, d + dd, q)];
      const w = b.p.clone().sub(a.p).cross(a.n).normalize().multiplyScalar(0.0032);
      f.tri(a.p.clone().add(w), a.p.clone().sub(w), b.p.clone().add(w), hex, a.n);
      f.tri(a.p.clone().sub(w), b.p.clone().sub(w), b.p.clone().add(w), hex, a.n);
    }
  }
  return f.build(true);
}

/** アメフクラガエル：ほぼ球の体、短いあし、つぶれた顔と下がった口、目から脇への黒い帯、背の対になった淡い斑 */
export function amefukura(c) {
  const brown = mix(c.colors.body, 0x94714a, 0.4);
  const [pale, dark] = [mix(brown, 0xe0b878, 0.65), mix(c.colors.fin, 0x2a1c12, 0.55)];
  const belly = mix(c.colors.belly, 0xf0e6d0, 0.5);
  const skin = limbSkin({ top: brown, low: belly, side: mix(brown, pale, 0.4) });
  return frog({
    bw: 0.4, bt: 0.32, bb: 0.25, hw: 0.2, hl: 0.16, ht: 0.13, hb: 0.15, a: 2.6, b: 2, at: 2.6, my: -0.05, nose: 0.2, rear: 0.235, front: 0.255, rt: [0, 0.03, 0.1, 0.2, 0.32, 0.45, 0.58, 0.72, 0.84, 0.92, 0.98], pb: 0.95, pt: 0.97,
    zones: bands({ side: [[-0.5, 104], [0, 100], [0.3, 98], [0.5, 100]], low: [[-0.5, 114], [0, 112], [0.5, 122]], back: tone(brown, pale, dark, 0.6), flank: tone(mix(pale, belly, 0.3), belly, brown), belly: tone(belly, 0xfff8e8, 0xc8b490) }),
    eye: { u: 0.42, deg: 58, r: 0.05, sink: 0.25, lid: brown, rim: dark, iris: 0x6a4420, inner: 0x4a2e16, size: 0.6, stretch: 1.2, turn: [0.55, -0.3, 0], glint: 0.18, brow: { hex: mix(brown, dark, 0.25), up: 0.55 } },
    nostrilAt: [0.92, 48],
    arm: { k: 0.6, th: 0.95, toe: 0.55, r: 0.0125, hex: mix(brown, belly, 0.5), x: 0, y: 0.13 }, armSkin: skin,
    leg: { k: 0.46, th: 0.85, toe: 0.48, r: 0.0135, wide: 0.72, hex: mix(brown, belly, 0.5), x: 0.1, up: 0.9 },
    mouth: { hex: dark, w: 0.01, line: [[1, 96], [0.985, 99], [0.95, 104], [0.88, 111], [0.76, 119], [0.64, 126]] },
    extras: (B) => [
      both((side) => dome(B, { u: 0.29, deg: 80, ru: 0.1, rd: 8, h: 0.002, side, rot: -0.25, hex: dark })),
      blots(B, [[0.14, 24, 0.045, 7], [-0.03, 30, 0.05, 8], [-0.2, 28, 0.045, 8], [0.02, 60, 0.045, 6], [-0.16, 64, 0.045, 6], [-0.32, 48, 0.035, 9]], pale),
      warts(B, scatter(44, [-0.42, 0.26], [6, 94], 4), (o) => [0.011, 0.007, o.h > 0.5 ? pale : dark], 4),
    ],
  });
}

/** ミツヅノコノハガエル：目の上と吻の三つの角、大きな三角の頭、平たい枯れ葉の背と4本のひだ、顔の横の暗い影 */
export function konohagaeru(c) {
  const leaf = mix(c.colors.body, 0xb07c46, 0.5);
  const [pale, vein, dark] = [mix(leaf, 0xdcb07a, 0.55), mix(leaf, 0x6e4526, 0.7), mix(c.colors.fin, 0x3a2416, 0.6)];
  const belly = mix(c.colors.belly, 0xd8bc8c, 0.4);
  const skin = limbSkin({ top: mix(leaf, vein, 0.3), low: belly, side: mix(vein, pale, 0.35), bar: dark, bars: (j) => [1, 3, 6, 8, 10].includes(j) });
  const EYE = { u: 0.45, deg: 56 };
  return frog({
    bw: 0.262, bt: 0.13, bb: 0.15, hw: 0.268, hl: 0.4, ht: 0.12, hb: 0.12, a: 1.6, b: 1.25, at: 2.6, canth: 1, my: -0.035, rear: 0.12, front: 0.3, pt: 0.62,
    zones: bands({ side: [[-0.5, 90], [-0.3, 58], [0, 54], [0.15, 54], [0.3, 52], [0.5, 80]], low: [[-0.5, 118], [0, 116], [0.15, 104], [0.5, 103]], back: tone(leaf, pale, vein, 0.6), flank: (s, d, h) => mix(vein, dark, (s > 0.1 ? 0.75 : 0.35) + 0.25 * h), belly: (s, d, h) => (s > 0.1 ? mix(dark, belly, 0.35 + 0.2 * h) : mix(belly, pale, 0.5 * h)), n: [3, 2, 3] }),
    eye: { ...EYE, r: 0.05, lid: mix(leaf, vein, 0.4), rim: dark, iris: 0xa8702c, inner: 0xc89040, stretch: 1.1, size: 0.44, turn: [0.12, -0.4, 0] },
    nostrilAt: [0.88, 62],
    arm: { k: 0.98, th: 0.86, hex: (i, j) => mix(vein, pale, 0.3 + 0.4 * j) }, armSkin: skin,
    leg: { k: 0.94, th: 0.88, toe: 0.8, wide: 0.92, hex: (i, j) => mix(vein, pale, 0.3 + 0.4 * j) },
    mouth: { hex: dark, w: 0.008, end: 0.06 },
    extras: (B) => [
      horns(B, EYE, leaf, vein, pale),
      both((side) => [
        ridge(B, [[0.27, 54], [0.15, 52], [0, 50], [-0.15, 52], [-0.3, 58], [-0.41, 70]], { w: 0.022, h: 0.014, side, hex: pale }),
        ridge(B, [[0.2, 74], [0.08, 76], [-0.05, 80]], { w: 0.018, h: 0.01, side, hex: vein }),
      ]),
      ridge(B, [[0.3, 0], [0.1, 0], [-0.12, 0], [-0.34, 0]], { w: 0.012, h: 0.004, hex: vein }), // 葉脈のような背のまん中の線
      blots(B, [[-0.06, 24, 0.012, 4, 1], [-0.2, 30, 0.012, 5, -1], [0.1, 32, 0.012, 4, -1]], dark, { n: 6 }),
      warts(B, scatter(8, [-0.38, 0.1], [12, 44], 3), () => [0.012, 0.01, vein], 4),
    ],
  });
}
/** 角：まぶたの外のふちから外上へ、吻の先から前へのびる三角の板（厚みのある三角すい） */
function horns(B, eye, top, low, tip) {
  const f = new Faces();
  const horn = (a, b, up, end, hex, under) => { // a・b 根元の両端、up 根元の上の点
    const c = a.clone().add(b).add(up).add(end).multiplyScalar(0.25);
    for (const [p, q, r, h] of [[a, up, end, hex], [up, b, end, hex], [a, b, end, under], [a, b, up, under]]) f.tri(p, q, r, h, p.clone().add(q).add(r).divideScalar(3).sub(c));
  };
  for (const q of [1, -1]) {
    const s = B.u(eye.u);
    const [front, back] = [0.062, -0.075].map((k) => B.on(s + k, 42, q, 0.004).p);
    const mid = B.on(s, 30, q, 0.028).p;
    const end = B.on(s, 48, q, 0).p.add(V(-0.012, 0.055, q * 0.115));
    horn(front, back, mid, end, mix(top, tip, 0.35), low);
  }
  const n = B.on(B.u(0.97), 20, 1).p;
  const w = 0.045;
  horn(V(n.x - 0.03, n.y - 0.012, w), V(n.x - 0.03, n.y - 0.012, -w), V(n.x - 0.05, n.y + 0.018, 0), V(n.x + 0.075, n.y - 0.004, 0), mix(top, tip, 0.35), low);
  return f.build(true);
}

/** アフリカウシガエル：横に広い大きな口と太い腹、背を前後に走る何本もの隆条、黄色いのどと腕の付け根 */
export function afurikaushi(c) {
  const olive = mix(c.colors.body, 0x5f7434, 0.5);
  const [light, dark] = [mix(olive, 0x92a452, 0.55), mix(c.colors.fin, 0x2c361c, 0.5)];
  const yellow = mix(c.colors.belly, 0xecc84c, 0.4);
  const cream = mix(yellow, 0xf4ecc8, 0.65);
  const folds = [];
  for (const [d, n] of [[14, 4], [31, 5], [48, 5], [65, 4]]) for (let i = 0; i < n; i++) folds.push([0.13 - i * 0.125 - (d % 4) * 0.012, d]);
  return frog({
    bw: 0.345, bt: 0.19, bb: 0.185, hw: 0.292, hl: 0.35, ht: 0.135, hb: 0.13, a: 2.7, b: 2, at: 2.5, my: -0.02, rear: 0.165, front: 0.33, pb: 0.9, pt: 0.88,
    zones: bands({ side: [[-0.5, 104], [-0.1, 96], [0.15, 100], [0.5, 98]], low: [[-0.5, 116], [-0.1, 116], [0.15, 110], [0.5, 101]], back: tone(olive, light, dark, 0.6), flank: (s, d, h) => (s > 0.18 ? (Math.floor(s * 26) % 2 ? cream : mix(olive, dark, 0.4)) : mix(olive, yellow, 0.35 + 0.3 * h)), belly: (s, d, h) => (s > 0.02 ? mix(yellow, cream, 0.35 * h) : mix(cream, yellow, 0.4 * h)) }),
    eye: { u: 0.47, deg: 44, r: 0.047, lid: olive, rim: dark, iris: 0x8a6a28, inner: 0xb08c38, stretch: 1.6, size: 0.46, turn: [0.15, -0.1, 0], brow: { hex: mix(olive, dark, 0.25), up: 0.36 } },
    arm: { k: 0.94, th: 1.5, toe: 0.82, r: 0.0175, hex: mix(olive, yellow, 0.45) }, armSkin: (t, i, j) => (t < 1.6 || i === 2 || i === 3 ? yellow : mix(olive, yellow, 0.25 + 0.15 * (j % 2))),
    leg: { k: 0.86, th: 1.4, toe: 0.7, r: 0.017, wide: 0.88, hex: mix(olive, yellow, 0.35), web: mix(olive, dark, 0.3), reach: 0.5 }, legSkin: limbSkin({ top: olive, low: cream, side: mix(olive, light, 0.4), bar: dark, bars: (j) => [3, 7].includes(j) }),
    mouth: { hex: 0x2a2c18, w: 0.011, end: -0.06 },
    extras: (B) => [
      both((side) => folds.map(([u, d]) => ridge(B, [[u + 0.05, d], [u, d - 1], [u - 0.05, d]], { w: 0.022, h: 0.015, side, hex: mix(light, dark, d % 2 ? 0.55 : 0.2) }))),
      both((side) => ridge(B, [[B.u(0.36), 58], [0.2, 66], [0.14, 78], [0.12, 92]], { w: 0.024, h: 0.016, side, hex: mix(olive, dark, 0.35) })),
      drum(B, mix(olive, 0x7a5a30, 0.5), { u: 0.205, deg: 80, r: 0.036 }),
    ],
  });
}

/** マルメタピオカガエル：円盤のように平たい体と頭、耳まで裂けた笑い口、上を向いた小さな目、短いあし、橙でふちどられた暗い斑 */
export function tapioka(c) {
  const olive = mix(c.colors.body, 0x7d7c62, 0.5);
  const [pale, dark] = [mix(olive, 0xb4b090, 0.6), mix(c.colors.fin, 0x32362c, 0.75)];
  const belly = mix(c.colors.belly, 0xeeeadc, 0.4);
  const rust = 0xb0703a;
  const skin = limbSkin({ top: olive, low: belly, side: mix(olive, pale, 0.4) });
  const spots = [[0.1, 26, 0.05, 11, 1, 0.3], [0.08, 44, 0.045, 9, -1], [-0.04, 16, 0.045, 12, -1, 0.7], [-0.06, 52, 0.055, 9, 1], [-0.19, 32, 0.055, 12, 1, -0.3], [-0.2, 40, 0.05, 11, -1], [-0.33, 26, 0.04, 13, -1], [-0.34, 48, 0.035, 11, 1], [0.24, 58, 0.03, 7, 1], [0.27, 60, 0.03, 7, -1]];
  return frog({
    bw: 0.375, bt: 0.115, bb: 0.105, hw: 0.36, hl: 0.4, ht: 0.095, hb: 0.085, a: 2.5, b: 1.9, at: 2.2, my: 0.01, rear: 0.09, front: 0.135, pt: 0.75, pb: 0.75, nose: 0.14,
    shape: { w: [[0, 1], [0.5, 1], [0.8, 0.98], [1, 0.99]] },
    zones: bands({ side: [[-0.5, 100], [0, 94], [0.2, 97], [0.5, 98]], low: [[-0.5, 112], [0, 110], [0.2, 102], [0.5, 102]], back: tone(olive, pale, dark, 0.55), flank: tone(mix(pale, belly, 0.4), belly, olive), belly: tone(belly, 0xffffff, 0xc8c4b0) }),
    eye: { u: 0.52, deg: 27, r: 0.036, sink: 0.1, lid: mix(olive, pale, 0.3), rim: dark, iris: 0xb89a50, inner: 0xd0b468, stretch: 1.2, size: 0.42, turn: [0.45, 0.1, 0], k: 9 },
    nostrilAt: [0.76, 22],
    arm: { k: 0.62, th: 0.95, toe: 0.72, r: 0.0125, out: 0.012, hex: mix(olive, belly, 0.45) }, armSkin: skin,
    leg: { k: 0.66, th: 1.02, toe: 0.86, r: 0.0125, wide: 0.86, up: 0.72, x: 0.03, hex: mix(olive, belly, 0.4), web: mix(pale, belly, 0.35), reach: 0.94 },
    mouth: { hex: 0x33362a, w: 0.011, end: -0.02, dip: -14 },
    extras: (B) => [
      blots(B, spots, rust, { n: 8 }),
      blots(B, spots.map(([u, d, ru, rd, q, r]) => [u, d, ru * 0.8, rd * 0.8, q, r]), dark, { n: 8, lift: 0.0045 }),
      blots(B, Array.from({ length: 9 }, (_, i) => [0.12 - i * 0.062, 68 - 6 * Math.sin(i * 0.4), 0.008, 2.2]), 0xe0dcc4, { n: 5, lift: 0.005 }), // 側線の点の列
    ],
  });
}

/** オオヒキガエル：巨体、肩まで張り出す三角の耳腺、目の上から鼻先へ走る骨の稜、まばらな大きいいぼ */
export function oohiki(c) {
  const brown = mix(c.colors.body, 0x7c7048, 0.5);
  const [pale, dark] = [mix(brown, 0xc0ac7c, 0.6), mix(c.colors.fin, 0x40321e, 0.5)];
  const belly = mix(c.colors.belly, 0xe4dabc, 0.4);
  const skin = limbSkin({ top: brown, low: belly, side: mix(brown, pale, 0.35), bar: mix(brown, dark, 0.5), bars: (j) => [3, 7].includes(j) });
  const extra = (g) => [limbBumps(g, (p, h) => (h > 0.7 ? [0.014, 0.01, mix(pale, brown, 0.3)] : null))];
  return frog({
    bw: 0.315, bt: 0.175, bb: 0.18, hw: 0.226, hl: 0.29, ht: 0.12, a: 2.2, b: 1.6, canth: 1, rear: 0.16, front: 0.43,
    zones: bands({ side: [[-0.5, 108], [-0.1, 100], [0.2, 102], [0.5, 101]], low: [[-0.5, 116], [-0.1, 114], [0.2, 107], [0.5, 105]], back: tone(brown, pale, dark, 0.65), flank: tone(mix(brown, belly, 0.55), belly, brown), belly: (s, d, h) => (h > 0.85 ? mix(brown, belly, 0.72) : mix(belly, 0xc4b48c, 0.4 * h)) }),
    eye: { u: 0.48, deg: 56, r: 0.052, lid: brown, rim: dark, iris: 0xa88a34, inner: 0xc8a648, stretch: 1.9, size: 0.42, brow: { hex: mix(brown, dark, 0.25), up: 0.36, k: 1 } },
    arm: { k: 1.02, th: 1.32, toe: 0.86, r: 0.0155, hex: mix(brown, pale, 0.45) }, armSkin: skin,
    leg: { k: 0.82, th: 1.24, toe: 0.76, r: 0.0155, wide: 0.86, up: 1.15, hex: mix(brown, pale, 0.45), web: mix(brown, dark, 0.3), reach: 0.62 }, extra,
    mouth: { hex: dark },
    extras: (B) => [
      both((side) => dome(B, { u: 0.125, deg: 68, ru: 0.105, rd: 21, h: 0.062, side, rot: 0.2, n: 11, hex: (k) => mix(pale, brown, k * 0.55) })),
      both((side) => ridge(B, [[B.u(0.94), 40], [B.u(0.8), 44], [B.u(0.66), 40], [B.u(0.48), 34], [B.u(0.3), 38]], { w: 0.022, h: 0.016, side, hex: mix(dark, brown, 0.4) })),
      drum(B, mix(brown, dark, 0.35), { u: B.u(0.13), deg: 90, r: 0.024 }),
      blots(B, [[0.02, 16, 0.04, 9], [-0.12, 24, 0.045, 10], [-0.27, 20, 0.045, 11], [-0.2, 52, 0.04, 9]], mix(brown, dark, 0.65)),
      warts(B, scatter(38, [-0.44, 0.04], [8, 92], 15), (o) => { const r = 0.017 + 0.014 * o.h; return [r, r * 0.8, mix(pale, dark, o.h * 0.75)]; }),
    ],
  });
}

/** チョウセンスズガエル：緑の地に黒い斑といぼの背、脇からも見える赤橙の腹と黒い斑、赤い指先、平たい体 */
export function suzugaeru(c) {
  const green = mix(c.colors.body, 0x58b03c, 0.5);
  const [leaf, deep] = [mix(green, 0x98d45c, 0.5), mix(green, 0x2a6a2c, 0.5)];
  const black = mix(c.colors.fin, 0x15161a, 0.5);
  const red = mix(c.colors.belly, 0xec4e22, 0.5);
  const skin = limbSkin({ top: green, low: red, side: mix(green, deep, 0.35), bar: black, bars: (j) => [1, 3, 6, 8, 10].includes(j) });
  const toe = { hex: (i, j) => (j > 0.55 ? red : mix(deep, black, 0.4)) };
  return frog({
    bw: 0.225, bt: 0.105, bb: 0.12, hw: 0.186, hl: 0.27, ht: 0.085, a: 2.4, b: 1.8, rear: 0.105, front: 0.33, pt: 0.8,
    zones: bands({ side: [[-0.5, 92], [-0.2, 84], [0.05, 82], [0.2, 90], [0.5, 100]], low: [[-0.5, 96], [-0.2, 90], [0.05, 88], [0.2, 98], [0.5, 105]], back: tone(green, leaf, deep, 0.6), flank: () => black, belly: tone(red, 0xf87038, 0xc83418, 0.5), n: [4, 1, 4] }),
    eye: { u: 0.48, deg: 46, r: 0.053, lid: green, rim: black, iris: 0x9a7430, inner: 0xb48a3c, stretch: 0.9, size: 0.46, turn: [0.1, -0.1, 0] },
    arm: { k: 1.02, th: 0.98, r: 0.0135, toe: 0.86, ...toe }, armSkin: skin,
    leg: { k: 0.9, th: 0.98, r: 0.0135, toe: 0.84, wide: 1.02, web: mix(deep, black, 0.3), reach: 0.8, ...toe },
    mouth: { hex: black },
    extras: (B) => [
      blots(B, [[0.13, 26, 0.04, 10, 1, 0.4], [0.1, 44, 0.035, 9, -1], [0.02, 14, 0.04, 9, -1, 0.7], [0.0, 48, 0.045, 10, 1], [-0.1, 30, 0.045, 11, -1, -0.4], [-0.13, 22, 0.04, 10, 1], [-0.2, 52, 0.045, 11, 1], [-0.24, 48, 0.04, 11, -1], [-0.32, 20, 0.04, 13, 1], [-0.34, 28, 0.035, 12, -1], [0.33, 10, 0.03, 12, 1], [0.27, 40, 0.025, 8, -1]], black),
      blots(B, [[0.32, 128, 0.03, 9], [0.2, 142, 0.035, 9, 1], [0.17, 120, 0.03, 8, -1], [0.05, 112, 0.04, 9], [-0.04, 150, 0.045, 10, 1], [-0.1, 108, 0.035, 9, -1], [-0.16, 118, 0.045, 10, 1], [-0.3, 112, 0.035, 11], [0.08, 160, 0.035, 9, -1], [-0.22, 156, 0.04, 11, -1]], black),
      warts(B, scatter(46, [-0.43, 0.22], [5, 78], 6), (o) => [0.012 + 0.005 * o.h, 0.011, o.h > 0.55 ? leaf : o.h > 0.3 ? deep : black], 4),
    ],
  });
}
