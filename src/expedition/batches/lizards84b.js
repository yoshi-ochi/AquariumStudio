import { eyeRings } from '../creatureCephKit.js';
import { fitLength } from '../creatureSpineKit.js';
import { hash3, headKeys, leanLeg, mix, pathFrame, pipe, pit, settle, skin, span, surface, thorns, trunk } from './reptile84.js';
import { FRONT, HIND, V, lizard, scaleToes, sheet } from './lizardKit84.js';

/** 第84弾のトカゲ（ジャクソンカメレオン・アルマジロトカゲ・エダハヘラオヤモリ）。数値と出典は docs/model/batches/84.md */

/** ジャクソンカメレオン：オスの3本角、後ろへそり上がる高い頭、木の葉のように縦に高く薄い体、のこぎり状の背、渦に巻いた尾、細いあしと束になった指 */
export function jacksonchameleon(c) {
  const green = mix(c.colors.body, 0x58a83c, 0.3);
  const deep = mix(green, 0x1f5a2c, 0.6);
  const lime = mix(c.colors.belly, 0xc8dc70, 0.4);
  const horn = mix(c.colors.fin, 0x6a5434, 0.4);
  // 尾：先から外へほどける渦。渦の上で体の後ろへつながる
  const coil = Array.from({ length: 27 }, (_, i) => { const u = i / 26; const a = Math.PI * (0.5 + 3.7 * (1 - u)); const r = 0.016 + 0.07 * Math.pow(u, 0.85); return [-0.275 + r * Math.cos(a), 0, 0.104 + r * Math.sin(a)]; });
  const frame = pathFrame([...coil, [-0.215, 0, 0.187], [-0.13, 0, 0.19], [-0.03, 0, 0.192], [0.07, 0, 0.194], [0.15, 0, 0.202], [0.22, 0, 0.22], [0.375, 0, 0.21]], undefined, true, true);
  const at = (x) => { let s = 1; while (s > 0.3 && frame(s).o.x > x) s -= 0.004; return s; }; // 前後の位置 → 体に沿った割合（渦を抜けた所から先）
  const s0 = at(-0.215);
  const hs = at(0.205);
  const h = (k) => hs + (1 - hs) * k;
  const R = [[0, 3, 3, 3], [s0 * 0.35, 8, 8, 8], [s0 * 0.75, 14, 14, 12], [s0, 24, 22, 17], ...[[-0.15, 47, 42, 24], [-0.08, 72, 62, 32], [0, 84, 72, 37], [0.07, 77, 71, 36], [0.14, 55, 58, 31], [0.185, 42, 46, 27]].map(([x, ...r]) => [at(x), ...r])];
  const HEAD = [[0.02, 0.74, 1.2, 1], [0.12, 0.84, 1.5, 1.02], [0.3, 0.98, 1.24, 1], [0.5, 1, 0.9, 0.96], [0.68, 0.8, 0.66, 0.8], [0.86, 0.58, 0.44, 0.6], [1, 0.28, 0.16, 0.32]]; // 後ろほど高いかぶと形の頭
  const { S, on, mouth } = surface(frame, [...R.map(([s, a, b, w]) => [s, trunk(a, b, w, 1.12, 1.18)]), ...headKeys(hs, 1, 38, 49, 42, HEAD, { sq: 0.7 })]);
  const RN = [...span(0, s0 * 0.96, 25), ...span(s0, at(0.19), 12), ...[0.02, 0.12, 0.26, 0.4, 0.54, 0.7, 0.86, 1].map(h)];
  const ring = (j) => j % 4 < 2;
  const parts = [skin(S, RN, [
    { n: 2, to: () => 48, hex: (s, d, k, q, j) => (s < s0 ? mix(green, ring(j) ? deep : lime, 0.25 + 0.25 * k) : mix(green, deep, 0.2 + 0.5 * k)) },
    { n: 3, to: (s) => (s > hs ? 102 : 124), hex: (s, d, k, q, j) => (s < s0 ? mix(green, deep, ring(j) ? 0.45 : 0.1) : s < hs && Math.abs(d - 88) < 20 && j % 3 === 0 ? mix(lime, green, 0.25 * k) : mix(green, k > 0.55 ? 0x86c850 : deep, 0.45 * k)) }, // 脇に淡い斑の列
    { n: 2, to: () => 180, hex: (s, d, k) => mix(lime, green, 0.3 + 0.35 * k) },
  ])];
  const pins = [];
  for (let k = 0; k < 19; k++) { const q = on(at(0.185 - k * 0.0205), 0, 1, -0.004); pins.push({ p: q.p, n: q.f, dir: q.n.clone().addScaledVector(q.f, -0.45), len: 0.024 - k * 0.0006, w: 0.0098, hex: mix(green, lime, 0.45), flat: 0.7 }); } // のこぎり状の背
  for (let k = 0; k < 9; k++) for (const q of [1, -1]) { const p = on(h(0.03 + k * 0.055), 44 - k * 0.6, q, -0.002); pins.push({ p: p.p, n: p.n, dir: p.n.clone().addScaledVector(p.f, -0.7), len: 0.009, w: 0.0052, hex: mix(lime, green, 0.25), flat: 0.8 }); } // かぶとの縁の粒
  parts.push(thorns(pins));
  // 3本の角：鼻先に1本、目の前に2本。前へ伸びて少し上へ反る。輪のすじ
  const ringed = (o, d, L, r) => { const P = span(0, 1, 7).map((u) => V(o.x + d.x * L * u, o.y + d.y * L * u + 0.02 * u * u, o.z + d.z * L * u)); return pipe(P.map((p) => p.toArray()), [r, r * 0.94, r * 0.84, r * 0.7, r * 0.54, r * 0.34, r * 0.06], (j) => (j % 2 ? horn : mix(horn, 0x3a2c1a, 0.45)), { steps: 7, seg: 6 }); };
  parts.push(ringed(on(h(0.95), 0, 1, -0.005).p, V(0.96, 0.26, 0), 0.125, 0.0105));
  for (const q of [1, -1]) {
    parts.push(ringed(on(h(0.68), 34, q, -0.006).p, V(0.95, 0.28, q * 0.16), 0.145, 0.0105));
    const e = on(h(0.48), 70, q, -0.006); // 目：うろこに覆われた円すいの先に、小さなひとみ
    e.n.x += 0.2; e.n.normalize();
    parts.push(eyeRings(e.p, e.n, [[0.0285, 0, mix(green, deep, 0.6)], [0.0245, 0.012, mix(green, lime, 0.3)], [0.0165, 0.0215, mix(green, lime, 0.7)], [0.0098, 0.0245, mix(lime, 0xe0a040, 0.6)], [0.0056, 0.0256, 0x0c0b08]], { k: 10, glint: 0.0016 }));
    parts.push(pit(on(h(0.92), 58, q, 0.0002), 0.0026, deep, 0x10140c, 5));
    const tone = (j, i) => mix(green, i % 3 ? deep : lime, 0.15 + 0.45 * hash3(j, i, 3));
    // あし：ひじ・ひざを外へ張り、足は前向きと後ろ向きの束でつかむ
    const opt = { r: 0.0098, hex: mix(green, lime, 0.3), claw: 0.009, clawHex: 0x3a3020, steps: 8, knuckle: 1.8 };
    const [a, b] = [on(at(0.13), 112, q).p, on(at(-0.13), 108, q).p];
    parts.push(...leanLeg([[a.x, a.y + 0.02, a.z * 0.5], [a.x - 0.05, a.y - 0.03, q * 0.088], [a.x + 0.012, 0.06, q * 0.1], [a.x + 0.034, 0.017, q * 0.096]], [0.023, 0.0155, 0.0122, [0.015, 0.018]], tone, q, [[-16, 0.044], [2, 0.047], [20, 0.044], [160, 0.036], [182, 0.036]], opt));
    parts.push(...leanLeg([[b.x, b.y + 0.02, b.z * 0.5], [b.x + 0.062, b.y - 0.034, q * 0.09], [b.x + 0.004, 0.058, q * 0.104], [b.x + 0.022, 0.017, q * 0.1]], [0.026, 0.017, 0.0126, [0.015, 0.018]], tone, q, [[-8, 0.045], [12, 0.045], [160, 0.038], [178, 0.04], [196, 0.038]], opt));
  }
  parts.push(mouth([[1, 102], [h(0.9), 102], [h(0.7), 102], [h(0.5), 99], [h(0.3), 92]], 0.003, mix(deep, 0x1a2a14, 0.6), 0.001));
  fitLength(parts, 0.8); // 尾を巻いているので、前後は全長より短い
  return settle(parts);
}

/** アルマジロトカゲ：平たく幅広い体を、かわらのように重なる大きなとげのうろこが覆う。太い尾の環のとげ、後頭部のとげ、三角の平たい頭、がっしりしたあし */
export function armadillotokage(c) {
  const tan = mix(c.colors.body, 0xb08a4a, 0.3);
  const dark = mix(c.colors.fin, 0x3e2a16, 0.55);
  const pale = mix(c.colors.belly, 0xe8c878, 0.4);
  const skinHex = (j, i) => mix(tan, dark, 0.2 + 0.5 * hash3(j, i, 2));
  const barbs = (g, pts, q, key) => { // あしのうろこのとげ
    const list = [];
    for (let k = 0; k < 8; k++) { const [a, b] = k < 4 ? [pts[0], pts[1]] : [pts[1], pts[2]]; const u = (k % 4) * 0.24 + 0.2; list.push({ p: V(a[0] + (b[0] - a[0]) * u - 0.006, a[1] + (b[1] - a[1]) * u + (k > 3 ? 0.012 : 0.022), a[2] + (b[2] - a[2]) * u), n: V(0, 1, 0), dir: V(key === 'f' ? -0.8 : -0.95, 0.5, q * 0.4), len: 0.027, w: 0.0115, hex: mix(tan, pale, 0.25 + 0.25 * (k % 2)), flat: 0.6 }); }
    return [thorns(list)];
  };
  const opt = { r: 0.0074, hex: mix(tan, dark, 0.35), claw: 0.012, steps: 6, dress: barbs };
  return lizard({
    path: [[-0.49, 0.07, 0.02], [-0.4, 0.055, 0.027], [-0.28, 0.012, 0.042], [-0.14, -0.008, 0.056], [0, 0, 0.066], [0.12, 0, 0.07], [0.24, 0, 0.076], [0.34, 0, 0.086], [0.5, 0, 0.084]],
    R: [[0, 7, 7, 7], [0.08, 16, 14, 17], [0.2, 25, 22, 28], [0.34, 33, 28, 38], [0.43, 38, 34, 46, 0.8, 0.8], [0.52, 42, 41, 73, 0.7, 0.75], [0.62, 44, 42, 83, 0.7, 0.72], [0.72, 42, 40, 70, 0.75, 0.75], [0.78, 38, 36, 54], [0.812, 37, 34, 56]],
    head: { L: 0.178, w: 72, t: 40, b: 34, type: [[0.08, 0.94, 0.98, 1], [0.24, 1, 1, 1], [0.44, 0.88, 0.95, 0.88], [0.66, 0.64, 0.76, 0.72], [0.87, 0.42, 0.52, 0.52], [1, 0.18, 0.2, 0.3]], opt: { sq: 1 } },
    rings: span(0, 0.812, 24),
    zones: () => [
      { n: 2, to: () => 58, hex: (s, d, h, q, j) => (s > 0.82 ? mix(tan, h > 0.5 ? dark : pale, 0.6 * Math.abs(h - 0.5) * 1.6) : mix(tan, dark, 0.6 + 0.35 * h)) }, // うろこの下は暗く、うろこの形を浮き立たせる
      { n: 2, to: () => 102, hex: (s, d, h) => (s > 0.84 && d > 86 ? mix(dark, tan, 0.2) : mix(tan, dark, (s > 0.82 ? 0.1 : 0.45) + 0.3 * h)) },
      { n: 2, to: () => 180, hex: (s, d, h) => (s > 0.8 && h > 0.55 ? mix(dark, pale, 0.25) : mix(pale, 0xe0b040, 0.35 * h + 0.2)) },
    ],
    eye: { k: 0.52, deg: 60, r: 11.5, lid: dark, iris: 0x6a4420, glint: 0.24 },
    ear: { k: 0.08, deg: 80, r: 9, rim: tan },
    legs: {
      f: { s: 0.735, pts: [[0, 0.066, 0.036], [-0.02, 0.066, 0.12], [0.03, 0.012, 0.152]], radii: [0.036, 0.029, [0.013, 0.019]], toes: scaleToes(FRONT, 0.043), hex: skinHex, opt },
      b: { s: 0.475, pts: [[0, 0.062, 0.036], [0.046, 0.064, 0.122], [-0.004, 0.0125, 0.158]], radii: [0.042, 0.034, [0.0135, 0.02]], toes: scaleToes(HIND, 0.056), hex: skinHex, opt },
    },
    dress: ({ on, h, parts }) => {
      const list = [];
      const pinsAt = (s, degs, len, w, lift, tone, flat = 0.42) => degs.forEach((d) => { for (const q of d === 0 ? [1] : [1, -1]) { const p = on(s, d, q, -0.003); list.push({ p: p.p, n: p.n, dir: p.f.clone().multiplyScalar(-1).addScaledVector(p.n, lift), len, w, hex: tone(d), flat }); } });
      const tone = (d) => { const k = hash3(d, list.length, 4); return k < 0.35 ? mix(tan, dark, 0.45 - k) : mix(tan, pale, 0.75 * (k - 0.3)); };
      for (let k = 0; k < 13; k++) pinsAt(0.79 - k * 0.0262, k % 2 ? [14, 39, 63, 86] : [0, 27, 51, 75], 0.05, 0.0195, k < 2 ? 0.26 : 0.36, tone); // 背：1枚ずつ重なる、とげのうろこの横の列
      for (let k = 0; k < 12; k++) { const u = k / 11; pinsAt(0.447 - 0.41 * u, [0, 38, 78, 116], 0.062 - 0.03 * u, 0.0185 - 0.01 * u, 0.72, tone, 0.6); } // 尾：太いとげの環
      pinsAt(h(0.05), [13, 40, 68], 0.052, 0.0175, 0.42, () => mix(tan, pale, 0.45), 0.6); // 後頭部の6本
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
