import { eyeRings } from '../creatureCephKit.js';
import { hash3, headKeys, leanLeg, mix, pathFrame, pipe, pit, settle, skin, span, surface, thorns, trunk } from './reptile84.js';
import { FRONT, HIND, V, lizard, scaleToes, sheet } from './lizardKit84.js';

/** 第84弾のトカゲ（ジャクソンカメレオン・アルマジロトカゲ・エダハヘラオヤモリ）。数値と出典は docs/model/batches/84.md */

/** ジャクソンカメレオン：オスの3本角、後ろの高い頭、縦に平たく背の丸い体、のこぎり状の背、巻いた尾、2本ずつ束になった足 */
export function jacksonchameleon(c) {
  const green = c.colors.body;
  const deep = mix(green, 0x1f5a28, 0.6);
  const lime = c.colors.belly;
  const horn = mix(c.colors.fin, 0x6a5434, 0.4);
  const path = [[-0.268, 0, 0.092], [-0.292, 0, 0.106], [-0.316, 0, 0.09], [-0.303, 0, 0.066], [-0.27, 0, 0.056], [-0.238, 0, 0.078], [-0.236, 0, 0.118], [-0.268, 0, 0.146], [-0.318, 0, 0.142], [-0.352, 0, 0.1], [-0.334, 0, 0.044], [-0.27, 0, 0.022], [-0.2, 0, 0.05], [-0.165, 0, 0.115], [-0.125, 0, 0.175], [-0.06, 0, 0.208], [0.03, 0, 0.222], [0.11, 0, 0.232], [0.17, 0, 0.246], [0.225, 0, 0.255], [0.315, 0, 0.238]];
  const frame = pathFrame(path, undefined, true, true);
  // s は尾の先 0 〜 鼻先 1。体は s 0.63 から、頭は s 0.89 から
  const R = [[0, 2.5, 2.5, 2.5], [0.2, 6, 6, 6], [0.4, 10, 10, 9.5], [0.54, 15, 14, 13], [0.6, 24, 22, 17], [0.67, 46, 42, 24], [0.74, 58, 53, 29], [0.8, 52, 51, 28], [0.86, 37, 40, 23]];
  const hs = 0.885;
  const h = (k) => hs + (1 - hs) * k;
  const HEAD = [[0.02, 0.8, 1.02, 0.95], [0.22, 0.95, 1.12, 1], [0.44, 1, 0.92, 0.98], [0.64, 0.8, 0.66, 0.84], [0.84, 0.56, 0.42, 0.6], [1, 0.24, 0.14, 0.3]]; // 後ろほど高いかぶと形の頭
  const { S, on, mouth } = surface(frame, [...R.map(([s, a, b, w]) => [s, trunk(a, b, w, 1.05, 1.05)]), ...headKeys(hs, 1, 30, 43, 35, HEAD, { sq: 0.7 })]);
  const RN = [...span(0, 0.56, 23), ...span(0.6, 0.875, 11), ...[0.06, 0.22, 0.38, 0.52, 0.68, 0.84, 1].map(h)];
  const parts = [skin(S, RN, [
    { n: 2, to: () => 62, hex: (s, d, k, q, j) => (s < 0.58 ? mix(green, j % 4 < 2 ? deep : lime, 0.3 + 0.2 * k) : mix(green, deep, 0.75 * k)) },
    { n: 2, to: (s) => (s > hs ? 102 : 120), hex: (s, d, k, q, j) => (s < 0.58 ? mix(green, deep, j % 4 < 2 ? 0.45 : 0.1) : mix(green, k > 0.62 ? lime : deep, k > 0.62 ? 0.5 : 0.6 * k)) },
    { n: 2, to: () => 180, hex: (s, d, k) => mix(lime, green, 0.35 + 0.4 * k) },
  ])];
  const pins = [];
  for (let k = 0; k < 17; k++) { const q = on(0.862 - k * 0.0162, 0, 1, -0.003); pins.push({ p: q.p, n: q.f, dir: q.n.clone().addScaledVector(q.f, -0.35), len: 0.0145 - k * 0.0003, w: 0.0062, hex: mix(green, lime, 0.4), flat: 1 }); } // のこぎり状の背
  for (let k = 0; k < 10; k++) for (const q of [1, -1]) { const p = on(h(0.02 + k * 0.05), 52 - k * 1.2, q, -0.0015); pins.push({ p: p.p, n: p.n, dir: p.n.clone().addScaledVector(p.f, -0.8), len: 0.0055, w: 0.0032, hex: mix(lime, green, 0.3), flat: 1 }); } // 頭の稜の粒
  parts.push(thorns(pins));
  // 3本の角：鼻先に1本、目の前に2本。前へ伸びて少し上へ反る。輪のすじ
  const ringed = (o, d, L, r) => { const P = span(0, 1, 6).map((u) => V(o.x + d.x * L * u, o.y + d.y * L * u + 0.012 * u * u, o.z + d.z * L * u)); return pipe(P.map((p) => p.toArray()), [r, r * 0.92, r * 0.8, r * 0.64, r * 0.42, r * 0.08], (j) => (j % 2 ? horn : mix(horn, 0x3a2c1a, 0.4)), { steps: 6, seg: 5 }); };
  parts.push(ringed(on(h(0.93), 0, 1, -0.004).p, V(0.93, 0.36, 0), 0.092, 0.0078));
  for (const q of [1, -1]) {
    parts.push(ringed(on(h(0.66), 32, q, -0.005).p, V(0.95, 0.3, q * 0.12), 0.1, 0.0074));
    const e = on(h(0.5), 66, q, -0.004); // 目：うろこに覆われた円すいの先に、小さなひとみ
    e.n.x += 0.18; e.n.normalize();
    parts.push(eyeRings(e.p, e.n, [[0.0205, 0, mix(green, deep, 0.5)], [0.0172, 0.0095, mix(green, lime, 0.45)], [0.0098, 0.0162, mix(lime, 0xd8a850, 0.5)], [0.0046, 0.0182, 0x0c0b08]], { k: 9, glint: 0.0012 }));
    parts.push(pit(on(h(0.9), 58, q, 0.0002), 0.0019, deep, 0x10140c, 5));
    const tone = (j, i) => mix(green, deep, 0.15 + 0.6 * hash3(j, i, 3));
    // あし：体の下へ立ち、足は前向きと後ろ向きの2つの束でつかむ
    const grip = [[-14, 0.036], [8, 0.036], [166, 0.03], [188, 0.03]];
    const opt = { r: 0.0072, hex: mix(green, lime, 0.2), claw: 0.006, clawHex: 0x3a3020, steps: 7, knuckle: 1.7 };
    const [a, b] = [on(0.835, 118, q).p, on(0.655, 112, q).p];
    parts.push(...leanLeg([[a.x, a.y + 0.012, a.z * 0.6], [a.x - 0.034, a.y - 0.03, q * 0.056], [a.x + 0.012, 0.075, q * 0.064], [a.x + 0.02, 0.0135, q * 0.06]], [0.0165, 0.0125, 0.0098, [0.0115, 0.0135]], tone, q, grip, opt));
    parts.push(...leanLeg([[b.x, b.y + 0.012, b.z * 0.6], [b.x + 0.05, b.y - 0.034, q * 0.056], [b.x + 0.004, 0.07, q * 0.066], [b.x + 0.012, 0.0135, q * 0.062]], [0.018, 0.0135, 0.0102, [0.0115, 0.0135]], tone, q, grip, opt));
  }
  parts.push(mouth([[1, 102], [h(0.9), 102], [h(0.7), 102], [h(0.5), 100], [h(0.3), 95]], 0.0024, mix(deep, 0x1a2a14, 0.6), 0.0008));
  return settle(parts);
}

/** アルマジロトカゲ：平たく幅広い体、背から尾までのとげのうろこの環、後頭部のとげ、三角の平たい頭。四つ足で歩ける姿 */
export function armadillotokage(c) {
  const tan = c.colors.body;
  const dark = mix(c.colors.fin, 0x3e2a16, 0.5);
  const pale = c.colors.belly;
  const skinHex = (j, i) => mix(tan, dark, 0.15 + 0.5 * hash3(j, i, 2));
  const barbs = (g, pts, q, key) => { // あしのうろこのとげ
    const list = [];
    for (let k = 0; k < 6; k++) { const [a, b] = k < 3 ? [pts[0], pts[1]] : [pts[1], pts[2]]; const u = (k % 3) * 0.3 + 0.25; list.push({ p: V(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + 0.014 - (k > 2 ? 0.004 : 0), a[2] + (b[2] - a[2]) * u), n: V(0, 1, 0), dir: V(key === 'f' ? -0.7 : -0.9, 0.75, q * 0.5), len: 0.016, w: 0.0062, hex: mix(tan, pale, 0.25), flat: 0.8 }); }
    return [thorns(list)];
  };
  const opt = { r: 0.0056, hex: mix(tan, dark, 0.4), claw: 0.009, steps: 6, dress: barbs };
  return lizard({
    path: [[-0.49, 0.05, 0.014], [-0.4, 0.045, 0.02], [-0.28, 0.012, 0.032], [-0.14, -0.006, 0.046], [0, 0, 0.056], [0.12, 0, 0.06], [0.24, 0, 0.066], [0.34, 0, 0.076], [0.5, 0, 0.077]],
    R: [[0, 5, 5, 5], [0.08, 12, 11, 12.5], [0.2, 19, 17, 21], [0.34, 26, 23, 29], [0.44, 31, 29, 38, 0.8, 0.8], [0.54, 34, 35, 58, 0.7, 0.75], [0.64, 35, 36, 64, 0.7, 0.72], [0.74, 34, 34, 55, 0.75, 0.75], [0.8, 32, 31, 44], [0.832, 31, 29, 45]],
    head: { L: 0.158, w: 57, t: 33, b: 28, type: [[0.08, 0.92, 0.98, 1], [0.26, 1, 1, 1], [0.46, 0.86, 0.95, 0.88], [0.68, 0.62, 0.76, 0.72], [0.88, 0.4, 0.52, 0.52], [1, 0.16, 0.2, 0.3]], opt: { sq: 1 } },
    rings: span(0, 0.832, 29),
    zones: () => [
      { n: 2, to: () => 58, hex: (s, d, h, q, j) => mix(tan, dark, (j % 2 ? 0.42 : 0.1) + 0.25 * h) },
      { n: 2, to: () => 102, hex: (s, d, h, q, j) => (s > 0.85 && d > 88 ? mix(dark, tan, 0.25) : mix(tan, dark, (j % 2 ? 0.35 : 0.05) + 0.25 * h)) },
      { n: 2, to: () => 180, hex: (s, d, h) => (s > 0.8 && h > 0.6 ? mix(dark, pale, 0.25) : mix(pale, 0xe0b848, 0.3 * h + 0.15)) },
    ],
    eye: { k: 0.52, deg: 60, r: 9, lid: dark, iris: 0x5a3a1c },
    ear: { k: 0.1, deg: 80, r: 7.5, rim: tan },
    legs: {
      f: { s: 0.755, pts: [[0, 0.056, 0.03], [-0.016, 0.054, 0.095], [0.022, 0.0095, 0.125]], radii: [0.026, 0.021, [0.0095, 0.0135]], toes: scaleToes(FRONT, 0.034), hex: skinHex, opt },
      b: { s: 0.495, pts: [[0, 0.052, 0.03], [0.036, 0.052, 0.095], [-0.002, 0.0098, 0.128]], radii: [0.031, 0.025, [0.01, 0.0142]], toes: scaleToes(HIND, 0.046), hex: skinHex, opt },
    },
    dress: ({ on, h, parts }) => {
      const list = [];
      const pinsAt = (s, degs, len, w, lift, tone) => degs.forEach((d) => { for (const q of d === 0 ? [1] : [1, -1]) { const p = on(s, d, q, -0.002); list.push({ p: p.p, n: p.n, dir: p.f.clone().multiplyScalar(-1).addScaledVector(p.n, lift), len, w, hex: tone(d), flat: 0.7 }); } });
      const tone = (d) => mix(tan, d % 2 ? 0xc89c5c : pale, 0.35);
      for (let k = 0; k < 15; k++) pinsAt(0.806 - k * 0.0226, k % 2 ? [12, 34, 57, 80] : [0, 23, 46, 69], 0.0315, 0.0115, k < 2 ? 0.3 : 0.42, tone); // 背：とげのうろこの横の列
      for (let k = 0; k < 12; k++) { const u = k / 11; pinsAt(0.448 - 0.4 * u, [18, 54, 90], 0.043 - 0.02 * u, 0.0105 - 0.0045 * u, 0.85, tone); } // 尾：とげの環
      pinsAt(h(0.04), [14, 40, 66], 0.034, 0.0115, 0.45, tone); // 後頭部の6本
      parts.push(thorns(list));
    },
  });
}

/** エダハヘラオヤモリ：枯れ葉の形の平たい尾（葉脈と欠けた縁）、大きな目とその上の角、とげのひだ、細いあしと指先の吸盤 */
export function hederaoyamori(c) {
  const brown = c.colors.body;
  const dark = mix(c.colors.fin, 0x32200f, 0.5);
  const pale = c.colors.belly;
  const skinHex = (j, i) => mix(brown, dark, 0.15 + 0.6 * hash3(j, i, 2));
  const barbs = (g, pts, q) => { const [, k] = pts; return [thorns([{ p: V(k[0], k[1] - 0.002, k[2]), n: V(1, 0, 0), dir: V(-0.5, 0.3, q), len: 0.017, w: 0.0045, hex: mix(brown, pale, 0.3) }])]; }; // ひじ・ひざのとげ
  const opt = { r: 0.0042, hex: mix(brown, dark, 0.4), claw: 0, steps: 7, knuckle: 1.6, dress: barbs };
  const TS = 0.4; // 尾の付け根
  return lizard({
    path: [[-0.24, 0, 0.115], [-0.17, 0, 0.118], [-0.08, 0, 0.13], [0.02, 0, 0.142], [0.13, 0, 0.142], [0.23, 0, 0.142], [0.3, 0, 0.15], [0.5, 0, 0.152]],
    fit: true,
    R: [[0, 8, 7, 9], [0.06, 13, 11, 13.5], [0.14, 20, 19, 20], [0.26, 31, 31, 29], [0.42, 37, 42, 35], [0.55, 33, 38, 31], [0.64, 27, 29, 26], [0.7, 27, 28, 29]],
    head: { L: 0.27, w: 60, t: 41, b: 33, type: [[0.08, 0.72, 0.84, 0.95], [0.28, 1, 0.95, 1], [0.48, 0.92, 1, 0.92], [0.68, 0.64, 0.74, 0.74], [0.88, 0.4, 0.44, 0.5], [1, 0.16, 0.16, 0.26]], opt: { sq: 1 } },
    rings: span(0, 0.72, 17),
    zones: () => [
      { n: 1, to: () => 9, hex: (s, d, h) => mix(pale, brown, 0.3 + 0.4 * h) }, // 背の淡い筋：葉の中央の脈
      { n: 2, to: () => 64, hex: (s, d, h) => mix(brown, h > 0.7 ? pale : dark, h > 0.7 ? 0.4 : 0.75 * h) },
      { n: 2, to: () => 102, hex: (s, d, h) => mix(brown, h > 0.6 ? 0x9a6a3c : dark, 0.6 * h) },
      { n: 2, to: () => 180, hex: (s, d, h) => (h > 0.86 ? dark : mix(pale, brown, 0.2 + 0.35 * h)) },
    ],
    eye: null,
    legs: {
      f: { s: 0.6, pts: [[0, 0.13, 0.018], [-0.03, 0.118, 0.092], [0.024, 0.052, 0.128], [0.036, 0.0085, 0.136]], radii: [0.0165, 0.0108, 0.0085, [0.0062, 0.0088]], toes: scaleToes(FRONT, 0.042), hex: skinHex, opt },
      b: { s: 0.16, pts: [[0, 0.118, 0.014], [0.054, 0.112, 0.092], [-0.004, 0.05, 0.13], [0.01, 0.0085, 0.138]], radii: [0.0185, 0.0125, 0.009, [0.0062, 0.0088]], toes: scaleToes(HIND.map(([a, k]) => [a, Math.max(k, 0.7)]), 0.044), hex: skinHex, opt },
    },
    dress: ({ on, h, frame, parts }) => {
      const f = frame(0);
      const n = 12;
      // 尾：先のとがった葉。縁の一部が欠ける。中央の脈は少し高い
      const outline = [0.12, 0.34, 0.62, 0.86, 1, 0.98, 0.74, 0.84, 0.66, 0.5, 0.24, 0.02];
      const rows = Array.from({ length: n }, (_, i) => {
        const u = i / (n - 1);
        const bite = (e) => (e > 0 ? (i === 4 ? 0.72 : i === 8 ? 0.66 : 1) : i === 6 ? 0.96 : 1);
        return [-1, -0.52, 0, 0.52, 1].map((e) => V(f.o.x + 0.012 - TS * u, f.o.y + 0.018 * Math.sin(u * 3) + 0.006 * (1 - Math.abs(e)) - 0.014 * Math.abs(e) * Math.sin(u * 3.1), e * 0.066 * outline[i] * bite(e)));
      });
      parts.push(sheet(rows, (j, i) => { const k = hash3(j, i, 8); return (j + (i > 1 ? i : 3 - i)) % 3 === 0 ? mix(brown, dark, 0.65) : mix(brown, k > 0.5 ? 0xa06a3a : pale, 0.2 + 0.4 * Math.abs(k - 0.5)); }, 0.0016));
      parts.push(pipe(Array.from({ length: 6 }, (_, i) => { const u = i / 5; return [f.o.x + 0.012 - TS * 0.93 * u, f.o.y + 0.018 * Math.sin(u * 3) + 0.0062, 0]; }), [0.0085, 0.0062, 0.0048, 0.0036, 0.0025, 0.001], mix(dark, brown, 0.3), { steps: 6, seg: 4 }));
      const pins = [];
      for (const q of [1, -1]) {
        const e = on(h(0.53), 60, q, -0.004);
        parts.push(eyeRings(e.p, e.n, [[0.0285, -0.001, dark], [0.0248, 0.0098, mix(0xb0743a, brown, 0.25)], [0.0158, 0.0148, 0xd09a56], [0.0142, 0.0152, 0xc88c48]], { k: 11 }));
        parts.push(eyeRings(e.p.clone().addScaledVector(e.n, 0.0178), e.n, [[0.0135, 0, 0x120c08]], { k: 6, stretch: 0.24, glint: 0.0026 }));
        const b = on(h(0.52), 36, q, -0.003); // 目の上の角（まつげ状の突起）
        pins.push({ p: b.p, n: b.f, dir: b.n.clone().add(V(-0.1, 0.55, q * 0.35)), len: 0.036, w: 0.0072, hex: mix(brown, pale, 0.35), flat: 1.2 });
        for (const [s, d, l] of [[h(0.06), 40, 0.018], [h(0.1), 72, 0.02], [h(0.3), 94, 0.016], [0.5, 84, 0.015], [0.4, 88, 0.017], [0.3, 86, 0.016], [0.2, 82, 0.014], [0.46, 14, 0.013], [0.34, 14, 0.013], [0.22, 14, 0.012]]) { const p = on(s, d, q, -0.002); pins.push({ p: p.p, n: p.f, dir: p.n.clone().addScaledVector(p.f, -0.45), len: l, w: 0.0045, hex: mix(brown, pale, 0.25), flat: 1 }); }
        parts.push(pit(on(h(0.93), 52, q, 0.0003), 0.0026, dark, 0x120c08, 5));
      }
      parts.push(thorns(pins));
    },
  });
}
