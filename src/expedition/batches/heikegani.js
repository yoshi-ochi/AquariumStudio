import { mix, loft } from '../creatureKit.js';
import { hash, dir, table, limb, spike, stalkEye, finish } from '../creatureArthro.js';
import { sideLegs, foldedTail } from '../creatureCrabKit.js';
import { cutPaint, orient } from '../creaturePaint.js';
import { claw, reach, joint, stripe } from './kit75.js';
import { bump, lineDist } from './kit76.js';

/**
 * ヘイケガニ Heikeopsis japonica（第76弾。参照なし型。オス）。体長 0.04m を 1 とし、+X が頭、海底が y = 0。
 *
 * | 項目 | 値 | 出典（推＝推定、△＝Gemini の調査だけ） |
 * | 甲 | 甲長 22.5〜25.0mm × 甲幅 24.3〜27.3mm（幅／長 1.05〜1.14）。モデルは 0.48 × 0.52（1.08） | Guinot 2023 |
 * | 甲の形 | 丸みのある台形で、上から押しつぶしたように平たい。側縁にとげは無い | ja.wikipedia・Guinot 2023 |
 * | 顔 | 吊り上がった目＝鰓域の前部、だんご鼻＝心域、結んだ口＝甲の後縁。溝が各区域を仕切る | ja.wikipedia |
 * | 溝 | 前頸溝ははっきりする。頸溝と鰓心溝は深い | Guinot 2023 |
 * | 額 | 三角の歯2つ。あいだは浅いU字。眼窩の外の歯は額に届かない | Guinot 2023 |
 * | 第2・第3脚 | 平たく細長い。第3脚が最も長い。長節の先は額より前へ出る。甲幅の2倍以上、日本の個体は甲長の 3.4 倍を超える | Guinot 2023・ja.wikipedia・Sakai 1937（検索結果の要旨） |
 * | 第4・第5脚 | 背の側に付く小さな鉤。先に小さなはさみ | ja.wikipedia・Guinot 2023 |
 * | はさみ | 小さい。成熟したオスは片方（右）の掌がふくらみ、指が短い。もう片方は細く、指が長い | Guinot 2023・ja.wikipedia |
 * | 色 | 一様な褐色。オスのはさみは淡いクリーム色△ | ja.wikipedia・△ |
 * 推定：第3脚は甲長の 2.5 倍・甲幅の 2.3 倍（3.4 倍だと甲の顔が小さく見えるので抑えた）、脚の節の比、第4・第5脚の長さ（甲長の約 1 倍）、隆起の高さ、赤み（ユーザーの指定）
 */
const RED = 0x8e4c36; const DARK = 0x4a241c; const LIGHT = 0xc98a62; const UNDER = 0xcdb49a; const CREAM = 0xe6d2b4; const TIP = 0x5b3024;
const K = 1.15; // 全体の倍率（甲長 0.48 ＝ 19mm、甲幅 0.52 ＝ 21mm）
const Y = 0.2; // 甲のふちの高さ

// 甲の半幅（前 → 後ろ）
const OUT = [[0.205, 0.088], [0.19, 0.108], [0.165, 0.126], [0.13, 0.144], [0.095, 0.161], [0.06, 0.178], [0.025, 0.195], [-0.01, 0.21], [-0.045, 0.22], [-0.08, 0.225], [-0.112, 0.222], [-0.14, 0.21], [-0.163, 0.19], [-0.182, 0.162], [-0.197, 0.13], [-0.208, 0.1]];
const FACE = {
  brow: [[0.05, 0.03], [0.058, 0.062], [0.092, 0.108], [0.136, 0.14]], // 目の上の溝（頸溝）：外へ吊り上がる
  under: [[-0.03, 0.045], [-0.028, 0.085], [0.0, 0.13], [0.052, 0.174]], // 目の下の溝
  nose: [[0.05, 0.03], [0.0, 0.034], [-0.05, 0.058], [-0.095, 0.062], [-0.122, 0.036], [-0.128, 0]], // 鰓心溝：鼻の脇を下る
  lip: [[-0.15, 0], [-0.147, 0.05], [-0.152, 0.1], [-0.166, 0.145]], // 口の線
  fore: [[0.098, 0.032], [0.118, 0.085]], // 前頸溝：額のしわ
};
const cut = (x, w, pts, r) => Math.exp(-((lineDist(x, w, pts) / r) ** 2));
const groove = (x, z) => { const w = Math.abs(z); return Math.max(cut(x, w, FACE.brow, 0.011), 0.8 * cut(x, w, FACE.under, 0.01), cut(x, w, FACE.nose, 0.011), cut(x, w, FACE.lip, 0.01), 0.5 * cut(x, w, FACE.fore, 0.009)); };
/** 吊り上がった目（鰓域の前部）の、内側の低い端から外側の高い端までのふくらみ */
const eyeLobe = (x, w) => Math.exp(-((lineDist(x, w, [[0.012, 0.064], [0.03, 0.098], [0.078, 0.142]]) / 0.026) ** 2));
const relief = (x, z) => {
  const w = Math.abs(z);
  return 0.042 * eyeLobe(x, w) + 0.04 * bump(x, z, -0.085, 0, 0.042, 0.042) + 0.012 * bump(x, z, 0.0, 0, 0.05, 0.02) + 0.02 * bump(x, w, 0.09, 0, 0.04, 0.03) + 0.013 * bump(x, w, 0.1, 0.075, 0.025, 0.026)
    + 0.022 * bump(x, w, -0.095, 0.13, 0.045, 0.05) + 0.014 * bump(x, z, -0.182, 0, 0.018, 0.12) - 0.028 * groove(x, z);
};

/** 甲：前後の行 × 左右の列の格子。上の面は高さで起伏を付け、下の面とふちで閉じる */
function carapace() {
  const xs = [];
  for (let i = 0; i < OUT.length - 1; i++) xs.push(OUT[i], [(OUT[i][0] + OUT[i + 1][0]) / 2, (OUT[i][1] + OUT[i + 1][1]) / 2]);
  xs.push(OUT.at(-1));
  const M = 22;
  const us = Array.from({ length: M + 1 }, (_, i) => { const u = (i / M) * 2 - 1; return Math.sign(u) * Math.abs(u) ** 0.94; });
  const top = (x, z, w) => { const r = Math.min(1, Math.hypot(z / w, Math.max(0, Math.abs(x) - 0.08) / 0.155)); return Y + 0.052 * Math.max(0, 1 - r ** 3) ** 0.7 + relief(x, z) * Math.max(0, 1 - Math.abs(z / w) ** 8); };
  const rings = xs.map(([x, w]) => [
    ...us.map((u) => [x, top(x, u * w, w), u * w]),
    [x * 0.97, Y - 0.024, w * 0.96], [x * 0.9, Y - 0.062, w * 0.68], [x * 0.88, Y - 0.074, 0], [x * 0.9, Y - 0.062, -w * 0.68], [x * 0.97, Y - 0.024, -w * 0.96],
  ]);
  const g = loft(rings, (j, i) => {
    if (i >= M) return i === M || i === M + 5 ? mix(RED, UNDER, 0.45) : mix(UNDER, RED, 0.1 + 0.12 * hash(i, j));
    const x = (xs[j][0] + xs[j + 1][0]) / 2;
    const z = ((us[i] + us[i + 1]) / 2) * ((xs[j][1] + xs[j + 1][1]) / 2);
    return mix(RED, DARK, 0.1 * hash(Math.floor(x * 40), Math.floor(Math.abs(z) * 30)));
  });
  const up = ({ y }) => y > Y;
  const F = Object.fromEntries(['brow', 'under', 'lip', 'fore'].map((k) => [k, table(FACE[k].map(([x, w]) => [w, x]))])); // 左右の位置 → 前後の位置
  const side = table(FACE.nose.slice(0, 4).reverse());
  /** 吊り上がった目・鼻・頬は明るく（隆起の頂） */
  const eyeIn = (x, w) => Math.min(x - F.under(w)[0] - 0.013, F.brow(w)[0] - 0.013 - x, w - 0.056, 0.158 - w);
  const noseIn = (x, w) => 0.043 - Math.hypot((x + 0.085) * 1.15, w);
  let q = cutPaint(g, (p) => (up(p) ? Math.max(eyeIn(p.x, Math.abs(p.z)), noseIn(p.x, Math.abs(p.z))) : -1), mix(RED, LIGHT, 0.5), 0);
  // 溝の底の暗い線：面を切り分けて描く
  for (const [k, w, lo, hi] of [['under', 0.0042, 0.045, 0.17], ['brow', 0.0068, 0.03, 0.142], ['lip', 0.0062, -1, 0.142], ['fore', 0.0026, 0.036, 0.085]]) {
    q = stripe(q, (p) => p.x - F[k](Math.abs(p.z))[0], w, DARK, (p) => up(p) && Math.abs(p.z) < hi && Math.abs(p.z) > lo, 0);
  }
  q = stripe(q, (p) => Math.abs(p.z) - side(p.x)[0], 0.005, DARK, (p) => up(p) && p.x < 0.05 && p.x > -0.1, 0);
  return stripe(q, (p) => Math.hypot(p.x + 0.075, p.z * 0.85) - 0.056, 0.005, DARK, (p) => up(p) && p.x < -0.092, 0); // 鼻の下
}

// はさみ：右はふくらんだ掌と短い指、左は細い掌と長い指
const BIG = [[0, -0.1, 0.1, 0.09], [0.12, -0.21, 0.22, 0.17], [0.32, -0.28, 0.29, 0.22], [0.5, -0.26, 0.24, 0.19], [0.62, -0.2, 0.02, 0.12], [0.8, -0.13, -0.01, 0.08], [1, 0, 0.03, 0.015]];
const BIG_D = [[-0.05, -0.1, 0.1, 0.11], [0.1, -0.08, 0.08, 0.09], [0.26, -0.07, 0.05, 0.06], [0.42, -0.08, -0.04, 0.012]];
const THIN = [[0, -0.08, 0.08, 0.07], [0.12, -0.13, 0.13, 0.1], [0.28, -0.14, 0.14, 0.11], [0.4, -0.13, 0.08, 0.09], [0.5, -0.12, 0.0, 0.07], [0.76, -0.08, -0.015, 0.045], [1, 0, 0.02, 0.01]];
const THIN_D = [[-0.05, -0.06, 0.06, 0.07], [0.12, -0.055, 0.055, 0.06], [0.38, -0.045, 0.035, 0.04], [0.61, -0.05, -0.025, 0.01]];

export function heikegani(c, { solid }) {
  const parts = [carapace()];
  const tags = [];

  for (const s of [-1, 1]) {
    // 額の歯2つと、眼窩の外の歯
    parts.push(spike(solid, [0.196, Y + 0.012, s * 0.026], [1, 0.04, s * 0.12], 0.021, 0.042, RED, 4));
    parts.push(spike(solid, [0.188, Y + 0.008, s * 0.09], [1, 0.02, s * 0.25], 0.015, 0.034, RED, 4));
    parts.push(...stalkEye(solid, [0.185, Y - 0.004, s * 0.05], [0.218, Y + 0.006, s * 0.066], 0.0125, 0x15100e, LIGHT));
    parts.push(limb([[0.19, Y - 0.02, s * 0.034], [0.245, Y - 0.006, s * 0.05], [0.3, Y + 0.02, s * 0.085]], [0.006, 0.004, 0.0012], () => LIGHT, { n: 3, steps: 4 }));
    parts.push(limb([[0.09, Y - 0.074, s * 0.026], [0.17, Y - 0.062, s * 0.026], [0.2, Y - 0.025, s * 0.018]], [[0.026, 0.014], [0.025, 0.014], [0.01, 0.008]], () => mix(UNDER, RED, 0.25), { n: 5, steps: 4 }));
  }
  parts.push(foldedTail(-0.2, -0.02, Y - 0.012, 0.064, 0.05, UNDER));

  // ---- 第2・第3脚：平たく長い ----
  const walk = sideLegs({
    legs: [[0.055, 0.135, 52, 35, 0.81], [-0.035, 0.165, 84, 36, 0.89]], y: Y - 0.035, reach: 0.85, n: 6, dactyl: -10, sweep: 10, wrist: -4,
    seg: [0.07, 0.42, 0.15, 0.3, 0.24], rings: [2, 6, 3, 5, 5],
    thick: [[[0.026, 0.024], [0.027, 0.026]], [[0.026, 0.024], [0.043, 0.027], [0.041, 0.026], [0.03, 0.022]], [[0.024, 0.02], [0.034, 0.023], [0.028, 0.02]], [[0.026, 0.018], [0.029, 0.018], [0.021, 0.015]], [[0.019, 0.013], [0.017, 0.011], [0.011, 0.008], [0.0015, 0.0015]]],
    hexFn: (m, t, low, i, key, j) => {
      if (low) return mix(RED, UNDER, 0.5);
      if (m === 4) return mix(RED, TIP, t);
      const base = mix(RED, DARK, 0.22 * hash(key + j, i));
      return m > 0 && (t > 0.88 || t < 0.08) ? mix(base, LIGHT, 0.55) : base;
    },
  });
  parts.push(...walk.parts);
  tags.push(...walk.tags);

  // ---- 第4・第5脚：背の後ろから上へ出る短い脚。先は鉤 ----
  for (const s of [-1, 1]) [[-0.135, 0.165, 128, 40, 1], [-0.178, 0.115, 156, 48, 0.92]].forEach(([x, z, yaw, up, k], q) => {
    const P = reach([x, Y + 0.012, s * z], [[yaw, up, 0.16 * k], [yaw + 8, up - 26, 0.075 * k], [yaw + 4, 6, 0.12 * k], [yaw - 40, -38, 0.055 * k]], s);
    [[0.0165, 0.019], [0.0145, 0.0165], [0.0135, 0.0125], [0.0105, 0.0012]].forEach(([a, b], m) => parts.push(limb([P[m], P[m + 1]], [a, (a + b) / 1.85, b], (j, i) => (m === 3 ? TIP : mix(mix(RED, DARK, 0.2 * hash(i, j + q)), LIGHT, m === 1 ? 0.35 : 0.08)), { n: 5, steps: m === 0 || m === 2 ? 4 : 3, side: [0, 1, 0] })));
    parts.push(limb([P[3], [P[3][0] + (P[4][0] - P[3][0]) * 0.45, P[3][1] - 0.03, P[3][2] + (P[4][2] - P[3][2]) * 0.2]], [0.008, 0.0012], () => TIP, { n: 4 })); // 鉤と向き合う突起
  });

  // ---- はさみ脚：顔の下でたたむ ----
  for (const s of [-1, 1]) {
    const big = s > 0;
    const A = reach([0.125, Y - 0.045, s * 0.09], [[42, -4, 0.05], [38, 2, 0.12], [-18, -8, 0.06]], s);
    const skin = (j, i) => mix(RED, UNDER, i % 6 >= 3 ? 0.4 : 0.12 + 0.12 * hash(i, j));
    parts.push(joint(A[0], A[1], 0.018, 0.019, skin), joint(A[1], A[2], 0.019, 0.025, skin), joint(A[2], A[3], 0.022, 0.026, skin));
    parts.push(...claw(A[3], dir(-52, -16, s), [0.35, 1, 0], { len: big ? 0.175 : 0.165, palm: big ? BIG : THIN, dact: big ? BIG_D : THIN_D, hinge: big ? [0.58, 0.17] : [0.42, 0.075], gape: big ? 14 : 10, n: 8,
      hexFn: (d, t, i, j) => mix(CREAM, RED, d || t > 0.6 ? 0.04 : 0.1 + 0.14 * hash(i, j)) }).parts);
  }
  for (const g of parts) g.scale(K, K, K);
  return finish(parts, [() => orient(parts), ...tags]);
}
