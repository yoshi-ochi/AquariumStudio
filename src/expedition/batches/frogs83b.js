import * as THREE from 'three';
import { bands, both, drum, tone } from './frogs83a.js';
import { Faces, V, blots, curve, dome, frog, limbBumps, limbSkin, mix, ridge, scatter, tubeOn, warts, zoned } from './frogKit83.js';

/**
 * 第83弾のカエル（外国の樹上の種・ヤドクガエル・アデガエル）。寸法の表と、種の決め手の飾りだけを書く。
 * 数値と出典は docs/model/batches/83.md
 */

/** イエアメガエル：太った青緑の体、目の上から肩へかぶさる皮ふのたるみ、ねむたげな金の目、大きな円盤の吸盤 */
export function ieamegaeru(c) {
  const green = mix(c.colors.body, 0x4fae86, 0.5);
  const [leaf, deep] = [mix(green, 0x98dc9c, 0.5), mix(green, 0x2a7a5e, 0.5)];
  const white = mix(c.colors.belly, 0xf8f6ea, 0.4);
  const toe = { hex: (i, j) => (j < 0.5 ? mix(green, white, 0.3) : mix(leaf, 0xd8dcb8, 0.6)), web: mix(leaf, white, 0.3) };
  return frog({
    bw: 0.262, bt: 0.185, bb: 0.165, hw: 0.232, hl: 0.29, ht: 0.135, hb: 0.115, a: 3, b: 2.1, at: 2.7, rear: 0.14, front: 0.37, pb: 0.92, pt: 0.94,
    zones: bands({ side: [[-0.5, 116], [0, 112], [0.2, 102], [0.5, 102]], low: [[-0.5, 122], [0, 120], [0.2, 107], [0.5, 106]], back: tone(green, leaf, deep, 0.45), flank: () => mix(leaf, white, 0.55), belly: tone(white, 0xffffff, 0xd8d6bc) }),
    eye: { u: 0.5, deg: 62, r: 0.053, lid: green, rim: deep, iris: 0xc8a040, inner: 0xdcb858, stretch: 2, size: 0.4, turn: [0.15, -0.2, 0], brow: { hex: mix(green, leaf, 0.3), up: 0.62, k: 1.15 } },
    arm: { k: 1, th: 1.22, pad: 0.036, toe: 0.98, r: 0.0145, reach: 0.55, ...toe }, armSkin: limbSkin({ top: green, low: white, side: mix(green, leaf, 0.35) }),
    leg: { k: 0.96, th: 1.2, pad: 0.032, toe: 0.95, r: 0.0145, reach: 0.8, wide: 0.96, ...toe },
    mouth: { hex: deep, end: 0.02 },
    extras: (B) => [
      both((side) => dome(B, { u: 0.215, deg: 66, ru: 0.095, rd: 12, h: 0.03, side, rot: -0.12, hex: mix(green, leaf, 0.35) })),
      drum(B, mix(green, deep, 0.45), { u: 0.232, deg: 89, r: 0.026 }),
      blots(B, [[0.08, 40, 0.01, 4, 1], [-0.1, 62, 0.012, 4, -1], [-0.2, 30, 0.01, 4, 1], [-0.02, 80, 0.012, 4, 1]], 0xf4f6ea, { n: 6 }),
    ],
  });
}

/** ジュウジメドクアマガエル：白〜淡灰の体に、ふちの明るい暗褐色の帯。金の虹彩に黒い十字、青緑の指先 */
export function jujimedoku(c) {
  const pale = mix(c.colors.belly, 0xd4dad6, 0.6);
  const [snow, grey] = [0xeef1ec, mix(pale, 0xa8b0ac, 0.6)];
  const band = mix(c.colors.body, 0x3a2c26, 0.72);
  const teal = mix(c.colors.fin, 0x4aa6a4, 0.5);
  const skin = limbSkin({ top: pale, low: mix(pale, grey, 0.3), side: mix(pale, grey, 0.35), bar: band, bars: (j) => [1, 2, 6, 7, 10].includes(j) });
  const cuts = [-0.5, -0.475, -0.43, -0.38, -0.29, -0.2, -0.17, -0.06, 0.04, 0.07, 0.13, 0.19];
  const dark = (s) => (s > 0.07 && s < 0.13) ? 0 : (s > -0.17 && s < 0.04) || (s > -0.43 && s < -0.29) ? 1 : 0;
  const edge = (s) => (s > 0.04 && s < 0.07) || (s > -0.2 && s < -0.17);
  const toe = { hex: (i, j) => (j < 0.4 ? mix(pale, teal, 0.45) : teal) };
  const wave = (S) => (u, d, q) => S(Math.max(-0.5, Math.min(0.505, u + 0.022 * Math.sin(d * 0.13 + 1) * Math.max(0, 1 - Math.pow((u + 0.12) / 0.33, 4)))), d, q);
  return frog({
    bw: 0.212, bt: 0.125, bb: 0.12, hw: 0.205, hl: 0.31, a: 2.7, b: 1.9, rear: 0.12, front: 0.36, cuts,
    body: (B) => [zoned(wave(B.S), B.rings, [
      { n: 4, to: curve([[-0.5, 110], [0, 104], [0.2, 98], [0.5, 100]]), hex: (s, d, h) => (dark(s) ? mix(band, 0x241a16, 0.5 * h) : edge(s) ? snow : s > B.u(0.41) && s < B.u(0.66) ? mix(band, 0x241a16, 0.4 * h) : mix(pale, h > 0.5 ? snow : grey, Math.abs(h - 0.5) * 0.8)) },
      { n: 1, to: curve([[-0.5, 122], [0, 120], [0.2, 106], [0.5, 106]]), hex: (s, d, h) => mix(pale, grey, 0.2 + 0.4 * h) },
      { n: 2, to: () => 180, hex: (s, d, h) => mix(snow, pale, h) },
    ])],
    eye: { u: 0.5, deg: 56, r: 0.066, lid: mix(pale, band, 0.5), rim: 0x241a14, iris: 0xd8a83a, inner: 0xf0cc62, stretch: 1.5, size: 0.4, glint: 0.11, turn: [0.12, -0.3, 0], brow: { hex: mix(pale, band, 0.6) } },
    arm: { k: 1.12, th: 1, pad: 0.035, ...toe }, armSkin: skin,
    leg: { k: 1.08, th: 1, pad: 0.031, web: mix(teal, pale, 0.5), reach: 0.8, ...toe },
    mouth: { hex: band },
    extras: (B) => [
      both((q) => cross(B, q)),
      warts(B, scatter(36, [-0.42, 0.2], [6, 92], 7), (o) => [0.009, 0.006, dark(o.u) ? mix(band, pale, 0.35) : o.h > 0.5 ? snow : grey], 4),
    ],
  });
}
/** 虹彩の黒い十字：瞳から上下と前後へのびる、先の細い4本の筋（目の丸みに沿わせる） */
function cross(B, q) {
  const { p, n } = B.on(B.u(0.5), 56, q, -0.066 * 0.45);
  const N = n.clone().add(V(0.12, -0.3, 0)).normalize();
  const e1 = V(0, 1, 0).addScaledVector(N, -N.y).normalize();
  const e2 = N.clone().cross(e1);
  const f = new Faces();
  const at = (r, h, d, w, k) => p.clone().addScaledVector(N, 0.066 * h).addScaledVector(d, 0.066 * r).addScaledVector(w, 0.066 * k);
  for (const [d, w] of [[e1, e2], [e1.clone().negate(), e2], [e2, e1], [e2.clone().negate(), e1]]) {
    const L = [[0.3, 1.09, 0.17], [0.55, 0.96, 0.13], [0.93, 0.68, 0.09]].map(([r, h, k]) => [at(r, h, d, w, k), at(r, h, d, w, -k)]);
    for (let i = 0; i < 2; i++) f.tri(L[i][0], L[i][1], L[i + 1][0], 0x120e0c, N), f.tri(L[i][1], L[i + 1][1], L[i + 1][0], 0x120e0c, N);
  }
  return f.build(true);
}

/** ソバージュネコメガエル：細長いあしで歩く姿、口角から脇へ続く白い筋、目の後ろの長い耳腺、枝をつかむ向かい合う指 */
export function sauvage(c) {
  const green = mix(c.colors.body, 0x79b04e, 0.5);
  const [leaf, deep] = [mix(green, 0xb4d888, 0.5), mix(green, 0x4c7c34, 0.5)];
  const white = 0xf4f2e4;
  const belly = mix(c.colors.belly, 0xc8d49c, 0.4);
  const skin = limbSkin({ top: green, low: mix(belly, white, 0.4), side: mix(green, leaf, 0.5) });
  const digit = { r: 0.0135, pad: 0.0155, seg: 4, hex: (i, j) => mix(leaf, belly, 0.3 + 0.4 * j) };
  return frog({
    bw: 0.185, bt: 0.13, bb: 0.125, hw: 0.175, hl: 0.27, ht: 0.115, a: 2.6, b: 1.9, canth: 0.6, my: -0.03, rear: 0.26, front: 0.4,
    shape: { w: [[0, 1], [0.4, 0.94], [0.7, 1], [1, 1]] },
    zones: bands({ side: [[-0.5, 122], [-0.35, 118], [-0.1, 104], [0.1, 98], [0.2, 98], [0.27, 101], [0.5, 102]], low: [[-0.5, 122.5], [-0.35, 122], [-0.1, 114], [0.1, 112], [0.2, 113], [0.3, 113], [0.5, 114]], back: tone(green, leaf, deep, 0.4), flank: () => white, belly: tone(mix(belly, green, 0.25), white, green, 0.5) }),
    eye: { u: 0.52, deg: 58, r: 0.06, lid: green, rim: deep, iris: 0xb4b490, inner: 0xcfcca8, stretch: 0.32, size: 0.62, turn: [0.12, -0.3, 0], brow: { hex: mix(green, deep, 0.2), up: 0.45 } },
    arm: { k: 1.1, th: 0.92, list: [[-118, 0.075], [-16, 0.095], [12, 0.115], [42, 0.1]], ...digit }, armSkin: skin,
    leg: { pts: [[-0.38, 0.24, 0.03], [-0.33, 0.25, 0.11], [-0.24, 0.265, 0.2], [-0.13, 0.26, 0.27], [-0.1, 0.225, 0.29], [-0.16, 0.165, 0.3], [-0.27, 0.095, 0.3], [-0.355, 0.045, 0.285], [-0.36, 0.028, 0.295], [-0.32, 0.022, 0.315], [-0.27, 0.0175, 0.335]], th: 0.84, list: [[-118, 0.08], [-85, 0.075], [6, 0.12], [28, 0.14], [52, 0.12]], ...digit },
    mouth: { hex: deep },
    extras: (B) => [
      both((side) => dome(B, { u: 0.175, deg: 58, ru: 0.12, rd: 14, h: 0.036, side, rot: 0.1, n: 12, hex: mix(green, leaf, 0.65) })),
      both((side) => ridge(B, [[0.45, 100], [0.36, 100], [0.27, 99], [0.18, 97], [0.06, 97], [-0.08, 101], [-0.2, 107]], { w: 0.012, h: 0.004, side, hex: mix(deep, 0x3c4a24, 0.5) })),
    ],
  });
}

/** ヴァレリオアマガエルモドキ：黄緑の網目と丸い黄の斑、前を向いた金の目、腹だけ透けて白い内臓が見える */
export function glassfrog(c) {
  const lime = mix(c.colors.body, 0x8ccc58, 0.6);
  const net = mix(lime, 0x5ca83c, 0.55);
  const yellow = mix(c.colors.fin, 0xf2ec7a, 0.5);
  const clear = 0x010203; // 透ける面の目じるしの色
  const skin = limbSkin({ top: mix(lime, 0xc8e89c, 0.35), low: 0xdcf0c0, side: mix(lime, 0xdcf0c0, 0.6) });
  const toe = { hex: (i, j) => mix(0xdcf0b0, 0xf0f0b8, j) };
  return frog({
    bw: 0.2, bt: 0.095, bb: 0.105, hw: 0.196, hl: 0.29, ht: 0.095, a: 3, b: 2, at: 2.8, rear: 0.1, front: 0.26,
    body: (B) => split(zoned(B.S, B.rings, [
      { n: 5, to: curve([[-0.5, 112], [0, 100], [0.2, 100], [0.5, 101]]), hex: (s, d, h) => mix(net, lime, 0.25 + 0.5 * h) },
      { n: 1, to: curve([[-0.5, 120], [0, 112], [0.2, 108], [0.5, 106]]), hex: () => 0xd4ecb0 },
      { n: 2, to: () => 180, hex: (s, d, h) => (s > 0.13 || s < -0.4 ? mix(0xe4f4cc, 0xd0e8b4, h) : clear) },
    ]), clear),
    eye: { u: 0.56, deg: 50, r: 0.07, sink: 0.35, lid: lime, rim: net, iris: 0xd8a828, inner: 0xecc648, stretch: 1.4, size: 0.36, turn: [0.6, 0, 0] },
    nostrilAt: [0.94, 50],
    arm: { k: 1.12, th: 0.82, pad: 0.031, seg: 4, ...toe }, armSkin: skin,
    leg: { k: 1.06, th: 0.8, pad: 0.027, seg: 4, web: 0xe0f0b8, reach: 0.82, wide: 1.08, up: 0.85, ...toe },
    mouth: { hex: net },
    extras: (B) => {
      const spots = [[0.13, 22, 1], [0.12, 62, 1], [0.03, 10, -1], [0.05, 46, -1], [0.0, 78, 1], [-0.05, 34, 1], [-0.09, 62, -1], [-0.12, 12, 1], [-0.17, 40, -1], [-0.17, 76, 1], [-0.24, 20, -1], [-0.26, 54, 1], [-0.33, 30, 1], [-0.35, 64, -1], [-0.4, 12, -1], [0.14, 34, -1], [0.06, 82, -1], [-0.23, 84, -1], [0.24, 16, 1], [0.25, 40, -1], [0.36, 12, -1], [0.41, 30, 1], [-0.05, 0, 1]];
      const at = (s, y, z, rx, ry, rz, hex) => organ(B, s, y, z, rx, ry, rz, hex);
      return [
        blots(B, spots.map(([u, d, q]) => [u, d, 0.0299, 10, q]), yellow, { n: 9, wob: 0.06 }),
        at(0.08, -0.05, 0, 0.05, 0.033, 0.07, 0xf4f6ec), at(-0.02, -0.05, 0.035, 0.09, 0.034, 0.07, 0xe8eee0), at(-0.16, -0.045, -0.02, 0.1, 0.036, 0.1, 0xf2f4e4),
      ];
    },
  });
}
/** 目じるしの色の面だけを、透ける部品に分ける */
function split(g, marker) {
  const m = new THREE.Color(marker);
  const [pos, col] = [g.attributes.position, g.attributes.color];
  const out = [new Faces(), new Faces()];
  for (let i = 0; i < pos.count; i += 3) {
    const hit = Math.abs(col.getX(i) - m.r) + Math.abs(col.getY(i) - m.g) + Math.abs(col.getZ(i) - m.b) < 1e-5;
    const c = new THREE.Color(col.getX(i), col.getY(i), col.getZ(i));
    out[hit ? 1 : 0].tri(...[0, 1, 2].map((k) => V(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k))), hit ? 0xe4f4d0 : c.getHex());
  }
  const [solid, clear] = out.map((f) => f.build(true));
  clear.userData.clear = true;
  return [solid, clear];
}
/** 腹の中の白い内臓（丸い塊） */
function organ(B, s, y, z, rx, ry, rz, hex) {
  const g = tubeOn([-0.92, -0.5, 0, 0.5, 0.92].map((k) => V(s + rx * k, B.y(s + rx * k) + y, z)), [0.4, 0.87, 1, 0.87, 0.4].map((k) => [ry * k, rz * k]), () => hex, 8);
  return g;
}

/** モウドクフキヤガエル：全身がむらの無い金色、黒い目、幅の広い口、細いあし */
export function moudokufukiya(c) {
  const gold = mix(c.colors.body, 0xf6c21c, 0.5);
  const [light, deep] = [mix(gold, 0xffe070, 0.5), mix(gold, 0xd89a14, 0.5)];
  return frog({
    bw: 0.172, bt: 0.125, bb: 0.125, hw: 0.166, hl: 0.31, ht: 0.1, a: 2.3, b: 1.7, canth: 0.7, rear: 0.13, front: 0.4,
    zones: bands({ back: tone(gold, light, deep, 0.35), flank: tone(gold, light, deep, 0.35), belly: tone(mix(gold, light, 0.4), light, gold, 0.4) }),
    eye: { u: 0.48, deg: 60, r: 0.05, lid: gold, rim: mix(deep, 0x4a3410, 0.5), iris: 0x1c1712, inner: 0x14110e, stretch: 1.2, size: 0.4, glint: 0.2, turn: [0.12, -0.2, 0], brow: { hex: gold } },
    nostril: deep,
    arm: { k: 1.16, th: 0.84, pad: 0.018, r: 0.012, hex: (i, j) => mix(gold, deep, 0.7 * j) }, armSkin: limbSkin({ top: gold, low: light, side: mix(gold, light, 0.3) }),
    leg: { k: 0.98, th: 0.88, pad: 0.016, r: 0.012, wide: 1.06, toe: 0.9, hex: (i, j) => mix(gold, deep, 0.7 * j) },
    mouth: { hex: mix(deep, 0x5a3c08, 0.55) },
    extras: (B) => [drum(B, mix(gold, deep, 0.7), { r: 0.021, deg: 78 })],
  });
}

/** イチゴヤドクガエル：赤い体に散る小さな黒点、肘から先と後ろあしの青、丸めた背中 */
export function ichigoyadoku(c) {
  const red = mix(c.colors.body, 0xe0301c, 0.5);
  const [light, deep] = [mix(red, 0xff6a3c, 0.45), mix(red, 0x9c1c18, 0.5)];
  const blue = mix(c.colors.fin, 0x2c50b4, 0.55);
  const navy = mix(blue, 0x141c44, 0.6);
  const speck = (g) => [limbBumps(g, (p, h) => (h > 0.6 ? [0.011, 0.002, navy] : null))];
  const paint = (cut) => (t, i, j) => (t < cut ? (i === 2 || i === 3 ? light : mix(red, deep, 0.25 * (j % 2))) : i === 2 || i === 3 ? mix(blue, 0x5a7ad0, 0.4) : mix(blue, navy, 0.3 * ((i + j) % 2)));
  return frog({
    bw: 0.182, bt: 0.15, bb: 0.125, hw: 0.158, hl: 0.27, ht: 0.105, a: 2.3, b: 1.7, canth: 0.4, rear: 0.13, front: 0.36, pt: 0.95,
    zones: bands({ back: tone(red, light, deep, 0.45), flank: tone(red, light, deep, 0.4), belly: tone(mix(c.colors.belly, red, 0.4), light, red, 0.4) }),
    eye: { u: 0.5, deg: 62, r: 0.055, lid: red, rim: deep, iris: 0x1a1210, inner: 0x120d0c, stretch: 1.1, size: 0.4, glint: 0.2, brow: { hex: red } },
    nostril: deep,
    arm: { k: 1.05, th: 0.8, pad: 0.021, r: 0.0125, toe: 0.95, hex: (i, j) => (j > 0.6 ? mix(blue, 0x8a98c8, 0.45) : blue) }, armSkin: paint(1.8),
    leg: { k: 0.92, th: 0.92, pad: 0.019, r: 0.0125, toe: 0.82, hex: (i, j) => (j > 0.6 ? mix(blue, 0x8a98c8, 0.45) : blue) }, legSkin: paint(1.2), extra: speck,
    mouth: { hex: 0x4a1210 },
    extras: (B) => [blots(B, scatter(26, [-0.44, 0.36], [6, 96], 4).map((o) => [o.u, o.deg, 0.008 + 0.006 * o.h, 4 + 2 * o.h, o.side]), 0x2a1216, { n: 5 })],
  });
}

/** キオビヤドクガエル：黒い体に3本の太い黄の横帯（頭・胸・腰）。帯の中に黒い斑、黄のあしに黒い斑 */
export function kiobiyadoku(c) {
  const black = mix(c.colors.body, 0x141318, 0.5);
  const yellow = mix(c.colors.fin, 0xf6d420, 0.5);
  const deep = mix(yellow, 0xe0a010, 0.5);
  // 黄の帯：頭（目の前から目の後ろ）・胸・腰。黒い帯：目の後ろ〜肩・胴のまん中・尻
  const inBand = (s) => s > 0.24 || (s > -0.02 && s < 0.12) || (s > -0.37 && s < -0.23);
  const wave = (S) => (u, d, q) => S(Math.max(-0.5, Math.min(0.505, u + 0.02 * (Math.sin(d * 0.12) + 0.8 * q * Math.sin((d * Math.PI) / 90)) * Math.max(0, 1 - Math.pow((u + 0.05) / 0.4, 4)))), d, q);
  const paint = (cut) => (t, i, j) => (t < cut ? black : [cut === 1 ? 2 : 3, cut === 1 ? 6 : 6].includes(j) && i !== 2 ? black : mix(yellow, deep, 0.35 * ((i + j) % 2)));
  return frog({
    bw: 0.182, bt: 0.135, bb: 0.125, hw: 0.166, hl: 0.29, ht: 0.105, a: 2.3, b: 1.7, canth: 0.4, rear: 0.12, front: 0.35,
    cuts: [-0.5, -0.475, -0.43, -0.37, -0.3, -0.23, -0.16, -0.09, -0.02, 0.05, 0.12, 0.18], headCuts: [0.104, 0.27, 0.42, 0.56, 0.68, 0.79, 0.88, 0.95, 1],
    body: (B) => [zoned(wave(B.S), B.rings, [
      { n: 5, to: () => 118, hex: (s, d, h) => (inBand(s) ? mix(yellow, deep, 0.3 * h) : mix(black, 0x2c2a34, 0.6 * h)) },
      { n: 2, to: () => 180, hex: (s, d, h) => mix(black, 0x34303c, 0.5 * h) },
    ])],
    eye: { u: 0.46, deg: 62, r: 0.053, lid: black, rim: black, iris: 0x1a1614, inner: 0x100e0e, stretch: 1.1, size: 0.4, glint: 0.2 },
    nostril: deep,
    arm: { k: 1.06, th: 0.82, pad: 0.022, r: 0.012, hex: (i, j) => (j > 0.6 ? 0x2a2830 : mix(yellow, black, 0.75)) }, armSkin: paint(0.9),
    leg: { k: 0.94, th: 0.92, pad: 0.02, r: 0.012, toe: 0.84, hex: (i, j) => (j > 0.6 ? 0x2a2830 : mix(yellow, black, 0.75)) }, legSkin: paint(1),
    mouth: { hex: black, w: 0.009 },
    extras: (B) => [
      blots(B, [[0.055, 24, 0.022, 9, 1], [0.045, 56, 0.026, 9, -1, 0.5], [0.06, 82, 0.02, 9, 1], [-0.3, 18, 0.024, 9, -1], [-0.3, 52, 0.026, 11, 1, 0.4], [-0.3, 84, 0.024, 9, -1], [B.u(0.72), 0, 0.02, 13, 1], [B.u(0.3), 14, 0.018, 8, -1]], black, { n: 7 }),
      both((side) => dome(B, { u: B.u(0.32), deg: 76, ru: 0.1, rd: 11, h: 0.0015, side, n: 9, hex: black })),
    ],
  });
}

/** キンイロアデガエル：全身が橙色、大きな黒い目、短めのあし、ももの内側の赤。低く前かがみ */
export function kiniroade(c) {
  const orange = mix(c.colors.body, 0xf4841c, 0.5);
  const [light, deep] = [mix(orange, 0xffb84c, 0.5), mix(orange, 0xcc4c14, 0.5)];
  const skin = limbSkin({ top: orange, low: mix(orange, 0xd83018, 0.7), side: mix(orange, light, 0.35) });
  return frog({
    bw: 0.176, bt: 0.115, bb: 0.12, hw: 0.17, hl: 0.33, ht: 0.095, a: 1.9, b: 1.5, canth: 0.3, rear: 0.12, front: 0.29,
    shape: { w: [[0, 1.05], [0.4, 1.06], [0.8, 0.95], [1, 0.95]] },
    zones: bands({ back: tone(orange, light, deep, 0.4), flank: tone(orange, light, deep, 0.35), belly: tone(mix(c.colors.belly, light, 0.4), 0xffd08a, orange, 0.5) }),
    eye: { u: 0.47, deg: 60, r: 0.059, lid: orange, rim: 0x5a2410, iris: 0x18100e, inner: 0x100c0c, stretch: 1.3, size: 0.4, glint: 0.2, turn: [0.1, -0.15, 0], brow: { hex: mix(orange, deep, 0.2) } },
    nostril: deep,
    arm: { k: 0.92, th: 0.8, pad: 0.016, r: 0.0115, hex: (i, j) => mix(orange, light, j) }, armSkin: skin,
    leg: { k: 0.9, th: 0.9, pad: 0.0145, r: 0.0115, toe: 0.88, hex: (i, j) => mix(orange, light, j) },
    mouth: { hex: mix(deep, 0x4a1a08, 0.5) },
    extras: (B) => [drum(B, mix(orange, deep, 0.7), { r: 0.017, deg: 80 })],
  });
}

/** ベトナムコケガエル：緑のこけのまだら、大小のとがったいぼ、あしのふちの皮弁、大きな吸盤、まだらの目 */
export function kokegaeru(c) {
  const moss = mix(c.colors.body, 0x5f8a3c, 0.5);
  const [light, dark, rust] = [mix(moss, 0xa8c468, 0.6), mix(c.colors.belly, 0x262c1c, 0.6), mix(c.colors.fin, 0x6e3428, 0.5)];
  const cloud = (s, d, q = 1) => Math.sin(s * 19 + 1.3 * Math.sin(d * 0.07)) * Math.sin(d * 0.075 + s * 8 * q + 0.6);
  const paint = (s, d, h) => { const v = cloud(s, d) + (h - 0.5) * 0.9; return v > 0.2 ? mix(moss, light, 0.45 * h) : mix(moss, dark, 0.5 * h); };
  const skin = (t, i, j) => (i === 2 || i === 3 ? mix(dark, moss, 0.35) : [2, 6, 9].includes(j) ? mix(moss, dark, 0.7) : mix(moss, light, 0.12 * ((i + j) % 3)));
  const extra = (g) => [limbBumps(g, (p, h) => (h > 0.42 ? [0.014 + 0.006 * h, 0.017 + 0.012 * h, h > 0.8 ? rust : h > 0.6 ? light : moss] : null))];
  const toe = { hex: (i, j) => (j > 0.6 ? mix(light, moss, 0.4) : i % 2 ? mix(moss, dark, 0.4) : mix(moss, rust, 0.4)) };
  return frog({
    bw: 0.212, bt: 0.115, bb: 0.12, hw: 0.2, hl: 0.31, a: 2.6, b: 1.9, rear: 0.105, front: 0.28, pt: 0.8,
    zones: () => [{ n: 4, to: curve([[-0.5, 110], [0, 106], [0.2, 100], [0.5, 100]]), hex: paint }, { n: 1, to: curve([[-0.5, 120], [0, 118], [0.2, 106], [0.5, 106]]), hex: (s, d, h) => mix(moss, dark, 0.3 + 0.5 * h) }, { n: 2, to: () => 180, hex: (s, d, h) => mix(dark, 0x9a9e84, 0.25 + 0.3 * h) }],
    eye: { u: 0.5, deg: 54, r: 0.065, lid: moss, rim: rust, iris: 0x7a7a40, inner: 0x9a9450, stretch: 1.5, size: 0.42, brow: { hex: mix(moss, dark, 0.3) } },
    arm: { k: 1.1, th: 1.02, pad: 0.035, ...toe }, armSkin: skin,
    leg: { k: 1.04, th: 1.02, pad: 0.031, seg: 4, web: mix(moss, dark, 0.4), reach: 0.8, up: 0.88, ...toe }, extra,
    mouth: { hex: dark, w: 0.008 },
    extras: (B) => [
      blots(B, [[0.12, 22, 0.05, 13, 1, 0.5], [0.02, 44, 0.05, 11, -1], [-0.08, 14, 0.055, 13, -1, 0.8], [-0.12, 50, 0.055, 12, 1, 0.3], [-0.24, 24, 0.05, 14, 1, -0.5], [-0.28, 48, 0.045, 12, -1]], mix(dark, rust, 0.3), { wob: 0.32 }),
      warts(B, scatter(66, [-0.46, 0.44], [4, 98], 12), (o) => { const big = o.i % 3 === 0; const r = (big ? 0.02 : 0.013) * (o.u > 0.22 ? 0.75 : 1); return [r, r * 1.25, o.h > 0.72 ? rust : o.h > 0.35 ? light : dark]; }, 4),
    ],
  });
}
