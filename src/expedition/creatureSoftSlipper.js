import { mix, smooth } from './creatureKit.js';
import { hash, limb, leaf, spike, stalkEye, finish } from './creatureArthro.js';
import { backbone, segBody, onSeg, tailFan } from './creatureLobsterKit.js';
import { paint, spots, orient } from './creaturePaint.js';
import { flatPlate, mirror, shortLegs, antennule, gridShell, tooth } from './creatureSlipperKit.js';
import { POSE_MODE } from './creaturePose.js';

/**
 * セミエビ Scyllarides squammosus・ウチワエビ Ibacus ciliatus（第53弾。参照なし型）。
 * 体長 TL（甲の前縁 → 尾節の端。板状の触角は含めない）を 1 とし、+X が頭、海底が y = 0。
 *
 * | 項目 | セミエビ | ウチワエビ | 出典（推＝推定） |
 * | 全長 | 40cm まで | 23cm まで | FAO t0411e（Holthuis 1991） |
 * | 甲長 / TL | 0.37 | 0.35 | 甲長 15/40・8/23（FAO） |
 * | 甲幅 / TL | 0.37（甲長と同じくらい） | 0.53（横に広い扇形） | FAO の図（Fig.369・ウチワエビ属の図）から目で読んだ比・推 |
 * | 第2触角 | 半円の板。縁はなめらか | 板の縁に大きな歯（前に5、外に3〜4） | FAO・ja.wikipedia |
 * | 甲の縁 | 頸切れ込みは浅い・歯なし | 深い切れ込み。後側縁に11歯 | FAO・en.wikipedia |
 * | 表面 | 顆粒と短い毛、U・H 形の溝 | 毛がなくほぼ平ら、正中と左右の隆起 | FAO・ja.wikipedia |
 * | 腹 | 第1節に暗赤の3斑、弱い正中の隆起 | 正中の稜、とがる側板 | FAO（検索表） |
 * | 脚 | 5対。甲の横から見える | 5対。短く、上からは見えない | FAO の図・ja.wikipedia |
 * | 色 | 赤褐色、尾扇は黄褐色 | 一様な赤褐色、尾扇はやや黄色 | ja.wikipedia・en.wikipedia |
 * 推定：甲の高さ、眼の大きさ、脚の節の長さ、第1触角の長さ、色の濃さ
 */

/** 腹節の輪（前の縁・中ほど・後ろの縁） */
const somites = (edges, at) => edges.slice(0, -1).flatMap((a, q) => {
  const d = a - edges[q + 1];
  const [w, t, b] = at(q);
  return [[a, w * 0.93, t * 0.9, b, 'front'], [a - d * 0.5, w, t, b, 'mid'], [a - d * 0.97, w * 1.02, t * 1.05, b, 'edge']];
});

/** セミエビの甲：列は 正中・胃域・溝の内・溝の外・脇・縁。行は前の縁 → 後ろの縁 */
const SEMI_ROWS = [
  [[0.415, 0], [0.421, 0.034], [0.401, 0.063], [0.41, 0.074], [0.394, 0.112], [0.422, 0.168]],
  [[0.37, 0], [0.37, 0.032], [0.37, 0.06], [0.37, 0.07], [0.368, 0.125], [0.368, 0.179]],
  [[0.318, 0], [0.317, 0.036], [0.314, 0.068], [0.313, 0.078], [0.318, 0.128], [0.322, 0.182]],
  [[0.303, 0], [0.302, 0.036], [0.298, 0.068], [0.297, 0.078], [0.303, 0.126], [0.3, 0.162]],
  [[0.268, 0], [0.268, 0.03], [0.268, 0.06], [0.268, 0.071], [0.272, 0.124], [0.275, 0.181]],
  [[0.19, 0], [0.19, 0.028], [0.19, 0.054], [0.19, 0.065], [0.19, 0.122], [0.19, 0.184]],
  [[0.176, 0], [0.176, 0.028], [0.176, 0.054], [0.176, 0.065], [0.176, 0.122], [0.176, 0.183]],
  [[0.11, 0], [0.11, 0.032], [0.11, 0.063], [0.11, 0.073], [0.108, 0.12], [0.108, 0.175]],
  [[0.07, 0], [0.068, 0.036], [0.064, 0.072], [0.063, 0.082], [0.052, 0.12], [0.058, 0.162]],
  [[0.064, 0], [0.058, 0.035], [0.05, 0.066], [0.048, 0.078], [0.042, 0.11], [0.042, 0.14]],
];

function semiebi(solid) {
  const base = 0x96533a; const dark = 0x6e3526; const lite = 0xc08460; const low = 0xd8b696; const red = 0x7c1c28; const tan = 0xc99a5c;
  const groove = 0x5a2a1e;
  const tags = [];
  const dome = (z) => 0.112 + 0.082 * Math.sqrt(Math.max(0, 1 - (z / 0.2) ** 2));
  const topY = (x, z, edge, i) => (edge ? 0.11 : dome(z) - (i === 0 ? 0.03 : i >= 8 ? 0.016 : 0)) + (z === 0 && i > 0 && i < 8 ? 0.006 : 0);
  const shell = gridShell(SEMI_ROWS, topY, (edge) => (edge ? 0.092 : 0.08), (i, j) => {
    if ((i === 2 && j < 4) || (j === 2 && i >= 3 && i < 8) || (i === 5 && j < 2)) return groove; // 頸溝と、胃域・心域を囲む H 形の溝
    return mix(mix(base, dark, 0.5 * hash(i, j)), lite, 0.3 * hash(j, i + 7));
  }, mix(base, lite, 0.45), low);
  const parts = [shell];
  // 顆粒：甲の背に低い粒を散らす
  for (let q = 0; q < 44; q++) {
    const x = 0.08 + 0.3 * hash(q, 1);
    const z = 0.014 + 0.145 * hash(q, 2);
    const s = q % 2 ? 1 : -1;
    const slope = (z / 0.2) * 0.41 / Math.sqrt(1 - (z / 0.2) ** 2); // 甲の脇の傾き
    parts.push(spike(solid, [x, dome(z) - 0.002, s * z], [0, 1, s * slope], 0.0085, 0.006, mix(lite, base, 0.6 * hash(q, 3)), 4));
  }
  for (const z of [-1, 1]) {
    // 眼：甲の前の角の近くのくぼみ
    parts.push(...stalkEye(solid, [0.385, 0.148, z * 0.11], [0.402, 0.164, z * 0.116], 0.0135, 0x1a1210, dark));
    // 第2触角：付け根側の幅広い節（第4節）と、先の半円の板（第6節）
    const seg4 = mirror([[0.405, 0.013], [0.418, 0.095], [0.425, 0.168], [0.47, 0.178], [0.51, 0.188], [0.514, 0.155], [0.508, 0.09], [0.505, 0.014]], z);
    const seg6 = mirror([[0.512, 0.014], [0.515, 0.08], [0.518, 0.158], [0.562, 0.163], [0.605, 0.145], [0.636, 0.11], [0.645, 0.075], [0.63, 0.042], [0.598, 0.018], [0.555, 0.012]], z);
    const yOf = (x) => 0.13 - (x - 0.4) * 0.1;
    parts.push(flatPlate(seg4, yOf, 0.026, (j, i) => (j === 2 ? low : mix(base, dark, 0.55 * hash(i, j + z)))));
    parts.push(flatPlate(seg6, yOf, 0.02, (j, i) => (j === 2 ? low : j === 1 ? mix(lite, base, 0.3 * hash(i, 3)) : mix(base, dark, 0.45 * hash(i, j + 4)))));
    parts.push(limb([[0.415, yOf(0.415) + 0.02, z * 0.035], [0.46, yOf(0.46) + 0.027, z * 0.095], [0.505, yOf(0.505) + 0.012, z * 0.165]], [0.008, 0.009, 0.002], () => lite, { n: 4 })); // 第4節の斜めの稜
    parts.push(...antennule([0.415, 0.135, z * 0.008], [0.655, 0.15, z * 0.022], z, dark, tan));
    parts.push(limb([[0.375, 0.085, z * 0.02], [0.43, 0.07, z * 0.03], [0.465, 0.095, z * 0.022]], [0.012, 0.01, 0.004], () => mix(base, low, 0.4), { n: 4 })); // 顎脚
  }
  // 腹
  const B = backbone(0.075, -0.37, 0.14, (s) => 4 + 16 * smooth(-0.1, -0.36, s));
  const abd = [0.072, -0.005, -0.085, -0.16, -0.23, -0.295, -0.36];
  const st = somites(abd, (q) => [0.15 - q * 0.0085, 0.062 - q * 0.004, 0.042 - q * 0.002]);
  const body = segBody(B, st, (k, i, s, tag, j) => (k >= 5 ? low : tag === 'edge' ? mix(tan, lite, 0.3) : mix(mix(base, dark, 0.6 * hash(i, j)), lite, 0.25 * hash(j, i))), { N: 12, pow: 0.7 });
  const blot = (z, r, dy) => [B.place(0.03, 0.062 - dy, z), r];
  const side = spots([blot(0.082, 0.038, 0.008), blot(-0.082, 0.038, 0.008)], red, mix(red, base, 0.4));
  const middle = spots([blot(0, 0.03, 0)], mix(red, base, 0.3), mix(red, base, 0.65));
  parts.push(paint(body, (q) => (q.x > -0.02 && q.x < 0.08 ? side(q) ?? middle(q) : null), 2));
  abd.slice(0, -1).forEach((a, q) => {
    const t = 0.062 - q * 0.004;
    if (q > 0) parts.push(limb([onSeg(B, st, a - 0.008, 0, 1, { pow: 0.7 }).p, B.place(a - 0.035, t + 0.005), onSeg(B, st, abd[q + 1] + 0.012, 0, 1, { pow: 0.7 }).p], [[0.012, 0.004], [0.019, 0.009], [0.008, 0.004]], () => mix(base, lite, 0.3 + 0.2 * (q % 2)), { n: 4, steps: 3 })); // 正中の弱い隆起
    for (const z of [-1, 1]) {
      const w = 0.142 - q * 0.0085;
      parts.push(leaf(B.place(a - 0.036, 0.006, z * w), B.place(a - 0.052, -0.047, z * (w + 0.018)), [[0.034, 0.034], [0.034, 0.034], [0.02, 0.022]], B.vec(a, 1, 0), 0.011, () => mix(base, q % 2 ? dark : lite, 0.3)));
    }
  });
  // 尾扇：付け根は硬く、後ろは淡いやわらかい膜
  const fan = (j, i, t) => (t < 0.35 ? mix(base, dark, 0.3 * hash(i, j)) : t < 0.55 ? mix(base, tan, 0.6) : mix(tan, lite, i % 2 ? 0.5 : 0.1));
  parts.push(...tailFan(B, { s: -0.355, up: 0.004, len: 0.205, w: 0.072, thick: 0.014, drop: -0.03, fins: [[22, 0.19, 0.052, 0.06], [46, 0.18, 0.06, 0.086]], hexT: fan, hexU: fan }));
  // 歩脚：太く短い。甲の縁の下から横へ出る
  const banded = (s, t, i) => (s === 4 ? mix(dark, tan, t) : t > 0.72 ? mix(0x6a2a40, base, 0.5) : mix(lite, base, 0.35 + 0.45 * hash(i, s)));
  parts.push(...shortLegs([[0.35, 45, 0.95], [0.29, 66, 1.08], [0.23, 90, 1.1], [0.17, 112, 1.04], [0.11, 134, 0.95]], { hz: 0.1, hy: 0.095, lens: [0.05, 0.105, 0.055, 0.075, 0.042], radii: [0.022, 0.022, 0.019, 0.016, 0.012, 0.002], hexFn: banded }, tags));
  return finish(parts, [...tags, () => orient(parts)]);
}

/** ウチワエビの甲：正中から縁まで。前側角の後ろの深い頸切れ込み（4行目）から後ろが、歯の並ぶ縁 */
const FAN_ROWS = [
  [[0.425, 0], [0.432, 0.032], [0.402, 0.076], [0.43, 0.11], [0.44, 0.165], [0.46, 0.212]],
  [[0.39, 0], [0.39, 0.03], [0.385, 0.07], [0.388, 0.12], [0.392, 0.18], [0.394, 0.236]],
  [[0.34, 0], [0.34, 0.03], [0.34, 0.07], [0.338, 0.125], [0.334, 0.19], [0.325, 0.25]],
  [[0.318, 0], [0.318, 0.03], [0.318, 0.07], [0.315, 0.124], [0.312, 0.172], [0.308, 0.215]],
  [[0.296, 0], [0.296, 0.03], [0.296, 0.07], [0.296, 0.128], [0.298, 0.2], [0.3, 0.266]],
  [[0.23, 0], [0.23, 0.03], [0.23, 0.07], [0.23, 0.125], [0.23, 0.19], [0.23, 0.256]],
  [[0.15, 0], [0.15, 0.03], [0.15, 0.068], [0.148, 0.118], [0.146, 0.176], [0.146, 0.226]],
  [[0.095, 0], [0.093, 0.03], [0.09, 0.064], [0.078, 0.11], [0.066, 0.152], [0.056, 0.186]],
  [[0.085, 0], [0.083, 0.03], [0.078, 0.06], [0.066, 0.1], [0.05, 0.135], [0.038, 0.168]],
];
/** 横の広がり（うちわの幅） */
const WIDE = 1.2;
/** 後側縁の x の位置での、縁の z（広げる前の値） */
const fanEdge = (x) => {
  const e = FAN_ROWS.slice(4).map((r) => r.at(-1));
  const i = Math.max(1, e.findIndex((p) => p[0] <= x));
  const [[x0, z0], [x1, z1]] = [e[i - 1], e[i]];
  return z0 + ((z1 - z0) * (x - x0)) / (x1 - x0);
};

function uchiwaebi(solid) {
  const base = 0xa85436; const dark = 0x833a2a; const lite = 0xd08860; const low = 0xdcb89a; const tan = 0xc8955a;
  const tags = [];
  const dome = (z) => 0.068 + 0.036 * Math.max(0, 1 - (z / (0.27 * WIDE)) ** 2);
  const topY = (x, z, edge, i) => (edge ? 0.062 : dome(z) - (i === 0 ? 0.02 : i >= 7 ? 0.012 : 0)) + (z === 0 && i > 0 && i < 7 ? 0.006 : 0);
  const shell = gridShell(FAN_ROWS.map((r) => r.map(([x, z]) => [x, z * WIDE])), topY, (edge) => (edge ? 0.048 : 0.04), (i, j) => {
    if ((i === 3 && j < 3) || (i === 3 && j === 3)) return mix(dark, base, 0.55); // 頸切れ込みから続く頸溝
    return mix(mix(base, dark, 0.3 * hash(i, j)), lite, 0.18 * hash(j, i + 3));
  }, mix(lite, base, 0.25), low);
  const parts = [shell];
  const on = (x, z) => [x, dome(z), z];
  // 後側縁の11の歯（後ろほど小さい）と、前の縁の小さな歯
  for (const z of [-1, 1]) {
    for (let k = 0; k < 11; k++) {
      const x = 0.296 - k * 0.0222;
      const [a, b] = [x, x - 0.0222];
      const k1 = 1 - 0.45 * (k / 10);
      const out = z * (fanEdge(a - 0.012) * WIDE + 0.026 * k1);
      parts.push(tooth([a, 0.058, z * (fanEdge(a) * WIDE - 0.008)], [b, 0.058, z * (fanEdge(b) * WIDE - 0.008)], [a - 0.006, 0.058, out], 0.008, mix(lite, tan, 0.25 * hash(k, 2))));
    }
    for (const [x, w] of [[0.433, 0.125], [0.44, 0.152], [0.449, 0.182]]) parts.push(tooth([x - 0.006, 0.052, z * (w * WIDE - 0.014)], [x - 0.004, 0.052, z * (w * WIDE + 0.014)], [x + 0.022, 0.052, z * (w * WIDE + 0.006)], 0.005, lite));
    parts.push(tooth([0.452, 0.056, z * 0.19 * WIDE], [0.43, 0.056, z * 0.217 * WIDE], [0.488, 0.056, z * 0.222 * WIDE], 0.008, lite)); // 前側角
  }
  // 正中の稜と、左右の鰓域の長いふくらみ
  parts.push(limb([on(0.385, 0), on(0.31, 0), on(0.2, 0), on(0.1, 0)], [[0.004, 0.003], [0.009, 0.01], [0.009, 0.011], [0.004, 0.003]], (j) => (j % 2 ? lite : mix(lite, base, 0.5)), { n: 4, steps: 8 }));
  for (const z of [-1, 1]) {
    parts.push(limb([on(0.305, z * 0.085), on(0.24, z * 0.105), on(0.17, z * 0.108), on(0.11, z * 0.085)], [[0.008, 0.003], [0.028, 0.012], [0.026, 0.011], [0.008, 0.003]], (j, i) => mix(base, lite, 0.3 + 0.25 * hash(i, j)), { n: 6, steps: 6 }));
    parts.push(...stalkEye(solid, [0.39, 0.078, z * 0.072], [0.41, 0.092, z * 0.078], 0.0165, 0x18100e, dark));
    // 第2触角：第4節（外に大きな歯）と第6節（前の縁に歯）。うちわの前の半分になる
    const seg4 = mirror([[0.408, 0.026], [0.424, 0.1], [0.438, 0.19], [0.474, 0.205], [0.482, 0.25], [0.5, 0.215], [0.522, 0.264], [0.534, 0.22], [0.57, 0.243], [0.562, 0.188], [0.538, 0.13], [0.522, 0.028]].map(([x, w]) => [x, w < 0.04 ? w : w * WIDE]), z);
    const seg6 = mirror([[0.522, 0.03], [0.53, 0.09], [0.54, 0.178], [0.59, 0.19], [0.582, 0.152], [0.632, 0.156], [0.61, 0.12], [0.658, 0.112], [0.62, 0.087], [0.655, 0.062], [0.605, 0.052], [0.63, 0.022], [0.565, 0.026]].map(([x, w]) => [x, w < 0.04 ? w : w * WIDE]), z);
    const yOf = (x) => 0.072 - (x - 0.4) * 0.09;
    parts.push(flatPlate(seg4, yOf, 0.022, (j, i) => (j === 2 ? low : j === 1 ? mix(base, lite, 0.45) : mix(base, dark, 0.4 * hash(i, j)))));
    parts.push(flatPlate(seg6, yOf, 0.018, (j, i) => (j === 2 ? low : j === 1 ? mix(base, lite, 0.6) : mix(base, dark, 0.35 * hash(i, j + 2)))));
    parts.push(...antennule([0.42, 0.075, z * 0.01], [0.665, 0.085, z * 0.018], z, dark, tan));
    parts.push(limb([[0.38, 0.042, z * 0.02], [0.43, 0.035, z * 0.03], [0.465, 0.05, z * 0.022]], [0.012, 0.01, 0.004], () => mix(base, low, 0.4), { n: 4 }));
  }
  // 腹：甲よりずっと幅が狭い。正中の稜と、先のとがる側板
  const B = backbone(0.095, -0.36, 0.063, (s) => 2 + 3 * smooth(-0.1, -0.36, s));
  const abd = [0.092, 0.008, -0.07, -0.145, -0.218, -0.29, -0.36];
  const st = somites(abd, (q) => [0.17 - q * 0.013, 0.032 - q * 0.0015, 0.022 - q * 0.001]);
  parts.push(segBody(B, st, (k, i, s, tag, j) => (k >= 5 ? low : tag === 'edge' ? mix(lite, base, 0.2) : mix(mix(base, dark, 0.5 * hash(i, j)), lite, 0.15 * hash(j, i))), { N: 12, pow: 0.6 }));
  abd.slice(0, -1).forEach((a, q) => {
    const t = 0.032 - q * 0.0015;
    parts.push(limb([B.place(a - 0.012, t * 0.9), B.place(a - 0.04, t + 0.003), B.place(abd[q + 1] + 0.008, t)], [[0.008, 0.003], [0.01, 0.008], [0.004, 0.002]], () => lite, { n: 4, steps: 3 }));
    for (const z of [-1, 1]) {
      const w = 0.16 - q * 0.013;
      parts.push(leaf(B.place(a - 0.034, 0.002, z * w), B.place(a - 0.075, -0.014, z * (w + 0.04)), [[0.034, 0.034], [0.026, 0.027], [0.002, 0.002]], B.vec(a, 1, 0), 0.009, () => mix(base, q % 2 ? dark : lite, 0.35), { serrate: 0 }));
    }
  });
  const fan = (j, i, t) => (t < 0.3 ? mix(base, dark, 0.3 * hash(i, j)) : t < 0.55 ? mix(base, tan, 0.55) : mix(tan, lite, i % 2 ? 0.45 : 0.1));
  parts.push(...tailFan(B, { s: -0.355, up: 0.002, len: 0.165, w: 0.08, thick: 0.01, drop: -0.01, fins: [[18, 0.165, 0.055, 0.06], [40, 0.15, 0.055, 0.086]], hexT: fan, hexU: fan }));
  const hex = (s, t) => (s >= 3 ? mix(lite, low, 0.3) : mix(base, lite, t));
  parts.push(...shortLegs([[0.34, 46, 1.0], [0.29, 68, 1.05], [0.24, 90, 1.05], [0.19, 112, 0.98], [0.14, 134, 0.9]], { hz: 0.07, hy: 0.046, lens: [0.028, 0.055, 0.028, 0.038, 0.024], radii: [0.016, 0.015, 0.013, 0.011, 0.009, 0.0015], hexFn: hex }, tags));
  return finish(parts, [...tags, () => orient(parts)]);
}

const KINDS = { semiebi, uchiwaebi };
export const slipperSpecies = (c, { solid }) => (KINDS[c.id] ? { parts: KINDS[c.id](solid), mode: POSE_MODE.stilt } : null);
