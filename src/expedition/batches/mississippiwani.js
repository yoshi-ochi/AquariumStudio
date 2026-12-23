import { mix, smooth } from '../creatureKit.js';
import { spikes } from '../creatureHerpKit.js';
import { eyeRings } from '../creatureCephKit.js';
import { backbone, curve, skull, spineBody, thorns, trunk } from '../creatureSpineKit.js';
import { V, done, hash3, limb } from './herp73.js';

/**
 * ミシシッピワニ Alligator mississippiensis（参照なし型）。数値と出典は docs/model/batches/73.md。
 * 全長を1、+X が頭、y = 0 が地面。腹をわずかに浮かせ、頭を少し上げて、脚を横へ張り出した姿勢。
 * 尾の先から吻の先まで、背骨に沿う一枚の皮（creatureSpineKit）。s は前後の位置そのもの（尾 −0.5 〜 吻 0.5）。
 * イリエワニとの違い：吻が幅広く先の丸い U 字、口を閉じると上の歯だけが下あごの外側に見える、暗い灰黒色。
 */
const HEAD = 0.361; // 頭長 0.139
const VENT = 0.0; // 尾 0.50
const HEIGHT = curve([[-0.5, 0.017], [-0.4, 0.028], [-0.25, 0.04], [-0.05, 0.053], [0.1, 0.057], [0.27, 0.056], [0.34, 0.058], [0.4, 0.056], [0.5, 0.05]]);
// 単位は全長の 1/1000。胴は [背, 腹, 半幅]、頭は [頭頂, 眉の稜, 頬, 上くちびる, 下あごの縁, のど]
const BODY = [
  [-0.5, trunk(3, 3, 1)], [-0.47, trunk(15, 13, 3.4)], [-0.4, trunk(26, 23, 8)], [-0.3, trunk(37, 31, 16)], [-0.2, trunk(45, 37, 26, 0.9, 0.9)], [-0.1, trunk(51, 42, 38, 0.85, 0.8)], [0, trunk(56, 45, 53, 0.8, 0.75)],
  [0.07, trunk(61, 46, 71, 0.75, 0.75)], [0.15, trunk(64, 47, 82, 0.72, 0.75)], [0.23, trunk(60, 46, 77, 0.75, 0.75)], [0.285, trunk(51, 43, 61, 0.8, 0.75)], [0.32, trunk(43, 38, 49, 0.85, 0.75)], [0.342, trunk(37, 34, 43, 0.85, 0.75)],
  [0.362, skull(35, [25, 34], [47, 6], [47.5, -3], [40, -18], -28)], [0.385, skull(33.5, [24, 33], [43.5, 4], [45, -5], [37, -17], -25)], [0.406, skull(32, [23.5, 33.5], [38.5, 2], [41, -7], [33, -17], -22.5)],
  [0.421, skull(23.5, [17, 21.5], [34, 1], [37.5, -7.5], [30, -16], -21)], [0.445, skull(17, [15.5, 16], [32.5, 1], [35.5, -5.5], [27.5, -15], -19.5)], [0.468, skull(14, [14.5, 13], [31.5, -1.5], [34, -8], [25.5, -15.5], -19)],
  [0.483, skull(14.5, [13, 13.5], [28, -2], [30.5, -8.5], [22, -15], -18)], [0.494, skull(12.5, [10, 11.5], [20, -3], [22.5, -9], [15, -14.5], -16.5)], [0.5, skull(5, [6, 4], [11.5, -5], [13, -9], [9, -12], -13.5)],
];
const RINGS = [-0.5, -0.485, -0.455, -0.42, -0.38, -0.34, -0.3, -0.26, -0.22, -0.18, -0.14, -0.1, -0.06, -0.02, 0.02, 0.06, 0.1, 0.14, 0.18, 0.22, 0.255, 0.285, 0.312, 0.335, 0.35, 0.364, 0.38, 0.394, 0.406, 0.415, 0.425, 0.44, 0.456, 0.47, 0.48, 0.488, 0.4945, 0.498, 0.5];

export function mississippiwani(c) {
  const black = mix(c.colors.body, 0x1c1f1c, 0.45);
  const slate = mix(c.colors.body, 0x5a5e54, 0.4);
  const cream = mix(c.colors.belly, 0xbdbcb0, 0.65);
  const sk = spineBody(backbone({ from: -0.5, to: 0.5, height: HEIGHT }), BODY);
  const parts = [sk.skin(RINGS, (s, t, h) => {
    if (s > HEAD - 0.012) { // 頭：上は黒っぽく、上くちびるの縁と下あごは淡い
      if (t > 9) return s > 0.496 ? mix(cream, slate, 0.6) : cream;
      if (t > 7) return mix(cream, slate, 0.4 + 0.35 * h);
      if (t > 6) return 0x1b1a16;
      if (t > 5) return mix(slate, cream, 0.3 + 0.12 * h);
      return mix(black, slate, 0.15 + 0.4 * h);
    }
    const back = smooth(0.13, -0.06, s); // 腹の淡い色は、尾へ向かって細く暗くなる
    if (t > 8 + 2.1 * back) return mix(cream, slate, 0.45 * smooth(0.05, -0.35, s));
    if (t > 6.6 && s > VENT + 0.02) return mix(slate, mix(cream, black, 0.7 * back), 0.4 + 0.2 * h);
    if (t > 5) return mix(slate, black, 0.15 + 0.4 * h);
    return mix(black, slate, 0.12 + 0.4 * h);
  })];
  const plates = [];
  const scute = (s, t, side, len, w, h, lean = -0.4) => {
    const q = sk.on(s, t, side, -0.0012);
    plates.push({ p: q.p, n: q.n, long: q.f, len, w, h, lean, hex: mix(black, slate, 0.2 + 0.55 * hash3(s * 9, t, 1)) });
  };
  for (const side of [-1, 1]) {
    // 背の鱗板：横18列。縦は中央6列、胴の太い所は8列
    for (let k = 0; k < 18; k++) {
      const s = 0.284 - k * 0.0158;
      for (const [t, w, h] of [[0.42, 0.0078, 0.0085], [1.3, 0.0078, 0.0085], [2.2, 0.0072, 0.0075]]) scute(s, t, side, 0.0082, w, h);
      if (k > 1 && k < 15) scute(s, 3.15, side, 0.0072, 0.0062, 0.0055);
    }
    for (const [s, t] of [[0.334, 0.75], [0.319, 0.8]]) scute(s, t, side, 0.0088, 0.0095, 0.0115); // 項鱗板：大きな4枚
    scute(0.327, 2.1, side, 0.0072, 0.0075, 0.0085); // その脇に1枚ずつ（計6枚）
    for (const t of [0.5, 1.6]) scute(0.352, t, side, 0.005, 0.0055, 0.0055); // 後頭鱗板
    for (let k = 0; k < 18; k++) scute(-0.004 - k * 0.0138, 2.0 - k * 0.075, side, 0.0074, 0.0036, 0.0115 + k * 0.00055, -0.75); // 尾の峰：2列（18）
    // 上の歯：上あごの縁から下あごの外側へ下がる。下の歯は見えない
    const teeth = [];
    for (let k = 0; k < 15; k++) {
      const s = 0.3915 + k * 0.00715 - Math.max(0, k - 12) * 0.0008;
      const big = k === 5 || k === 6 || k === 12;
      const q = sk.on(s, 6.35, side, -0.0006);
      teeth.push({ p: q.p, n: q.n, dir: V(0, -1, 0).addScaledVector(q.n, 0.12), len: big ? 0.0105 : k % 2 ? 0.0078 : 0.0066, w: big ? 0.0022 : 0.0017, hex: 0xe9e3cc });
    }
    parts.push(thorns(teeth));
    // 目：頭の上に盛り上がり、銀緑の虹彩に縦長の瞳
    const e = sk.on(0.407, 3.55, side, -0.0036);
    e.n.y += 0.35; e.n.x += 0.2; e.n.normalize();
    parts.push(eyeRings(e.p, e.n, [[0.0118, -0.002, black], [0.0082, 0.0052, mix(slate, black, 0.3)], [0.005, 0.0058, 0x8c8c50]], { k: 9, stretch: 1.15 }));
    parts.push(eyeRings(e.p.clone().addScaledVector(e.n, 0.0058), e.n, [[0.0044, 0, 0x0e0e0a], [0.003, 0.0014, 0x0e0e0a]], { k: 8, stretch: 0.34, glint: 0.0009 }));
    const n = sk.on(0.489, 1.45, side, -0.0004);
    parts.push(eyeRings(n.p, n.n, [[0.0046, 0, black], [0.003, 0.0022, 0x121310]], { k: 7, stretch: 1.3 })); // 鼻孔（吻の先の上のこぶ）
    // あし：横へ張り出す。爪は内側の3本だけ
    const skin = (j, i) => mix(black, slate, 0.15 + 0.6 * hash3(j * 0.7, i * 1.3, 2));
    const inner = (m) => (i) => (side > 0 ? i >= m - 3 : i < 3);
    parts.push(...limb([[0.262, 0.056, side * 0.056], [0.238, 0.064, side * 0.118], [0.256, 0.028, side * 0.155], [0.277, 0.0095, side * 0.17]], [0.031, 0.0245, 0.017, [0.0085, 0.0155]], skin,
      { n: 5, len: 0.034, spread: 128, dir: [1, side * 0.55], r: 0.0052, hex: black, claw: 0.0125, clawHex: 0x15150f, clawed: inner(5), short: 0.22 }, { steps: 9 }));
    parts.push(...limb([[0.045, 0.054, side * 0.05], [0.092, 0.068, side * 0.128], [0.042, 0.032, side * 0.166], [0.062, 0.0105, side * 0.186]], [0.042, 0.033, 0.019, [0.0095, 0.0185]], skin,
      { n: 4, len: 0.056, spread: 84, dir: [0.85, side * 0.6], r: 0.0062, hex: black, claw: 0.0135, clawHex: 0x15150f, clawed: inner(4), short: 0.2, web: mix(black, slate, 0.35), reach: 0.8 }, { steps: 10 }));
  }
  for (let k = 0; k < 20; k++) scute(-0.253 - k * 0.0122, 0, 1, 0.0072, 0.0026, 0.0225 - k * 0.00075, -0.8); // 尾の峰：1列（20）
  parts.push(spikes(plates));
  return done(parts);
}
