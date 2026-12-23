import { mix, smooth } from '../creatureKit.js';
import { fitLength } from '../creatureSpineKit.js';
import { eyeRings } from '../creatureCephKit.js';
import { oval, strip, zoned } from '../creatureZone.js';
import { Faces, V, done, hash3, legOf, limbTube, skull, specks, spined, toes, trunk } from './herp74.js';

/**
 * ミズオオトカゲ Varanus salvator（参照なし型）。数値と出典は docs/model/batches/74.md。
 * 全長1（頭胴長 0.4・尾 0.6）、+X が頭、y = 0 が地面。長い首を起こし、四肢で腹を浮かせて歩く姿勢。
 * 尾の先から吻の先まで1枚の面。背の黒と腹の黄の境は、輪切りごとに下げ上げして、脇へ垂れる暗い帯にする。
 */
const KEYS = [
  [-0.6, trunk(2, 2, 1)], [-0.54, trunk(8, 6, 2.4)], [-0.44, trunk(14, 10.5, 4.6)], [-0.32, trunk(19.5, 15, 8)], [-0.2, trunk(24, 20, 13)], [-0.1, trunk(28, 26, 20, 0.95)], [-0.04, trunk(31, 31, 28, 0.9)], [0.01, trunk(35, 33, 38, 0.85, 0.9)],
  [0.07, trunk(39, 38, 49, 0.8, 0.88)], [0.13, trunk(41, 40, 54, 0.8, 0.88)], [0.19, trunk(40, 38, 49, 0.8, 0.88)], [0.235, trunk(35, 35, 40, 0.85, 0.9)], [0.27, trunk(28, 30, 29, 0.95)], [0.3, trunk(23.5, 26, 23.5)], [0.318, trunk(21.5, 23, 21.5)],
  [0.331, skull(20, [15.5, 14.5], [22.5, 1], [23, -5], [20.5, -13.5], -20)], [0.342, skull(20.5, [16, 16], [23, 1.5], [23.5, -5.5], [20.5, -13], -18.5)], [0.354, skull(20, [16, 16.5], [21, 1], [21.5, -6], [18, -12.5], -16.5)],
  [0.366, skull(16.5, [13.5, 13], [17, 0.5], [17.5, -6], [14.5, -11.5], -14.5)], [0.379, skull(13, [11.5, 10], [14.2, -0.5], [14.6, -6], [11.8, -10.5], -13)], [0.39, skull(11, [9.8, 8], [12, -1.5], [12.4, -6], [9.8, -10], -12)], [0.397, skull(7.5, [6.8, 4.8], [8.6, -2], [8.8, -5.8], [6.8, -8.8], -10)], [0.4, skull(2.5, [3, 0.5], [4, -3], [4.2, -5.6], [3.2, -7], -7.6)],
];
const HEIGHT = [[-0.6, 0.007], [-0.44, 0.0135], [-0.32, 0.0195], [-0.2, 0.029], [-0.1, 0.044], [-0.02, 0.057], [0.06, 0.062], [0.16, 0.064], [0.22, 0.071], [0.265, 0.088], [0.31, 0.108], [0.345, 0.117], [0.4, 0.115]];
const yaw = (s) => (s < -0.06 ? 34 * Math.sin((s + 0.06) * 10.5) * smooth(-0.06, -0.2, s) : 0);
const TAIL = Array.from({ length: 16 }, (_, i) => -0.568 + (i >> 1) * 0.066 + (i % 2) * 0.024); // 尾の帯：「黄・黒」の2区切りで1組
const TRUNK = Array.from({ length: 21 }, (_, i) => -0.05 + i * 0.0165);
const RINGS = [-0.6, -0.59, ...TAIL, ...TRUNK, 0.292, 0.305, 0.318, 0.33, 0.342, 0.354, 0.366, 0.379, 0.39, 0.397, 0.4];

/** 前後の区切りの番号（色の帯を面の辺にそろえる） */
const cell = (list, s) => list.findIndex((v, i) => s >= v && s < (list[i + 1] ?? Infinity));

export function mizuootokage(c) {
  const black = mix(c.colors.body, 0x15140f, 0.5);
  const brown = mix(c.colors.body, 0x5a5038, 0.4);
  const gold = 0xe0bd55;
  const cream = mix(c.colors.belly, 0xe8d28a, 0.4);
  const sk = spined({ from: -0.6, to: 0.4, height: HEIGHT, yaw, keys: KEYS });
  const { S, on } = sk;
  const dark = (h) => mix(black, brown, 0.15 + 0.5 * h);
  const inTail = (s) => s < -0.05;
  const border = (s) => { // 背の黒の下の境：胴では1つおきに下げて、脇へ垂れる暗い帯にする
    if (inTail(s)) return 128 + 24 * smooth(-0.1, -0.4, s);
    const k = Math.round((s + 0.05) / 0.0165);
    if (s > 0.3) return 112;
    return k % 3 === 0 ? 132 : 104;
  };
  const parts = [zoned(S, RINGS, [
    { n: 5, to: (s) => border(s) * 0.8, hex: (s, d, h) => (inTail(s) && s > -0.57 && cell(TAIL, s) % 2 === 0 && d < 200 && d > 24 ? mix(gold, brown, 0.34 + 0.3 * h) : dark(h)) },
    { n: 1, to: border, hex: (s, d, h) => (inTail(s) && cell(TAIL, s) % 2 === 0 ? mix(gold, brown, 0.2) : s > 0.327 ? mix(cream, brown, 0.45 + 0.2 * h) : dark(h)) },
    { n: 3, to: () => 180, hex: (s, d, h) => (inTail(s) ? mix(cream, brown, 0.35 + 0.3 * smooth(-0.1, -0.5, s) + 0.1 * h) : mix(cream, 0xc9b06a, 0.35 * h)) },
  ])];

  // 背の黄色い斑：首から腰まで横に並ぶ列。列のあいだに細かい点を散らす
  for (let r = 0; r < 8; r++) {
    const s = 0.262 - r * 0.0355;
    const big = r === 0 ? 0.7 : 1;
    [[0, 8.5], [27, 9.5], [52, 10.5], [77, 11.5]].forEach(([d, rd], i) => {
      for (const q of i ? [1, -1] : [1]) {
        const w = hash3(r, i, 1);
        parts.push(oval(S, { u: s - 0.0035 * (i % 2), deg: d, ru: 0.0064 * big * (0.9 + 0.35 * w), rd: rd * (0.85 + 0.3 * w), side: q, n: 6, wob: 0.13, seed: r * 2 + i, hex: mix(gold, cream, 0.3 * w), lift: 0.0009 }));
      }
    });
    if (r < 7) for (const d of [14, 40, 65, 88]) for (const q of [1, -1]) parts.push(oval(S, { u: s - 0.0178, deg: d, ru: 0.0021, rd: 3, side: q, n: 4, hex: mix(gold, brown, 0.35), lift: 0.0009 }));
  }
  for (const q of [1, -1]) {
    // 目の後ろの黒い帯と、その上下の黄色いふち
    const band = (d0, d1, hex, from = 0.348, to = 0.29) => {
      const A = [0, 1, 2, 3, 4, 5].map((k) => from + ((to - from) * k) / 5);
      parts.push(strip(S, A.map((s, k) => [s, d0(k / 5)]), A.map((s, k) => [s, d1(k / 5)]), { hex, side: q, lift: 0.001 }));
    };
    band((k) => 62 + 12 * k, (k) => 75 + 4 * k, 0x100f0b, 0.351, 0.268);
    band((k) => 76 + 4 * k, (k) => 84 - 3 * k, gold, 0.351, 0.272);
    band((k) => 56 + 14 * k, (k) => 61.5 + 10 * k, mix(gold, brown, 0.3), 0.347, 0.275);
    // 吻の淡い横帯
    for (const [s, w] of [[0.3705, 0.0022], [0.3815, 0.002], [0.3905, 0.0016]]) parts.push(strip(S, [60, 74, 88, 101].map((d) => [s + w, d]), [60, 74, 88, 101].map((d) => [s - w, d]), { hex: mix(cream, brown, 0.25), side: q, lift: 0.0008 }));
    const e = on(0.3595, 57, q, -0.0012);
    parts.push(eyeRings(e.p, e.n, [[0.0062, -0.0004, black], [0.0047, 0.0017, mix(gold, brown, 0.4)], [0.0039, 0.0021, 0x6a4a1c], [0.0026, 0.0026, 0x0a0907]], { k: 9, glint: 0.0009 }));
    const n = on(0.3895, 48, q, 0.0002); // 鼻の穴は吻の先の近く
    parts.push(eyeRings(n.p, n.n, [[0.0024, 0, brown], [0.0016, 0.0005, 0x0a0907]], { k: 7, stretch: 1.4 }));
    const ear = on(0.3345, 80, q, 0.0014);
    parts.push(eyeRings(ear.p, ear.n, [[0.0038, 0, gold], [0.0028, 0.0004, 0x0f0d0a]], { k: 8, stretch: 0.75 }));
    // あし
    const skin = (t, i, j) => dark(hash3(j, i, 5));
    const leg = (...a) => { const g = limbTube(...a); return [g, specks(g, (p, h) => (h > 0.6 && Math.abs(p.z) > 0.045 && p.y > 0.017 ? { r: 0.002 + 0.0026 * hash3(p.z, h, 2), hex: mix(gold, brown, 0.15 + 0.2 * h) } : null))]; };
    const toe = (i, j) => mix(black, brown, j * 0.5);
    const opt = { r: 0.0036, hex: toe, claw: 0.0105, clawHex: 0x0d0c0a };
    const a = [0.232, 0.068, q * 0.004];
    const af = [0.262, 0.0085, q * 0.099];
    parts.push(...legOf([...leg([a, [0.226, 0.066, q * 0.05], [0.212, 0.056, q * 0.082], [0.226, 0.034, q * 0.094], [0.243, 0.014, q * 0.096], af], [[0.012, 0.014], [0.0255, 0.0235], [0.0165, 0.0165], [0.0155, 0.014], [0.0095, 0.0105], [0.006, 0.0105]], skin, { steps: 13 }),
      ...toes(af, q, [[-38, 0.02], [-14, 0.029], [8, 0.033], [30, 0.031], [58, 0.022]], opt)], a, af));
    const b = [0.01, 0.06, q * 0.004];
    const bf = [0.018, 0.009, q * 0.118];
    parts.push(...legOf([...leg([b, [0.026, 0.063, q * 0.05], [0.05, 0.059, q * 0.09], [0.024, 0.038, q * 0.105], [-0.004, 0.0155, q * 0.111], bf], [[0.014, 0.018], [0.0295, 0.0295], [0.019, 0.019], [0.0175, 0.016], [0.0105, 0.0115], [0.0065, 0.0115]], skin, { steps: 14 }),
      ...toes(bf, q, [[-16, 0.021], [2, 0.033], [18, 0.041], [36, 0.047], [72, 0.028]], opt)], b, bf));
  }
  parts.push(sk.mouth([[0.4, 101], [0.396, 101], [0.386, 101], [0.372, 101], [0.358, 101], [0.345, 100], [0.335, 97]], 0.0013, 0x0d0b08));
  parts.push(tongue(S));
  fitLength(parts);
  return done(parts);
}

/** 先の割れた青黒い舌：口先から出て、少し下がって先が上向く */
function tongue(S) {
  const f = new Faces();
  const root = S(0.3975, 101, 1).setZ(0);
  const P = [[0, 0, 0.0023], [0.012, -0.0022, 0.0022], [0.022, -0.0034, 0.0021]].map(([x, y, w]) => [root.clone().add(V(x, y, 0)), w]);
  const hex = 0x2b3358;
  const t = V(0, 0.0007, 0);
  for (const s of [1, -1]) {
    const up = V(0, s, 0);
    const at = ([p, w], q) => p.clone().addScaledVector(t, s).add(V(0, 0, q * w));
    for (let i = 0; i < 2; i++) {
      f.tri(at(P[i], 1), at(P[i], -1), at(P[i + 1], 1), hex, up);
      f.tri(at(P[i], -1), at(P[i + 1], -1), at(P[i + 1], 1), hex, up);
    }
    for (const q of [1, -1]) {
      const tip = P[2][0].clone().add(V(0.013, 0.0022, q * 0.0062));
      f.tri(at(P[2], 0), at(P[2], q), tip.clone().addScaledVector(t, s * 0.4), hex, up);
    }
  }
  return f.build(true);
}
