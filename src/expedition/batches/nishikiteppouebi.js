import * as THREE from 'three';
import { mix, smooth, basis } from '../creatureKit.js';
import { hash, dir, go, table, limb, finish, legTag } from '../creatureArthro.js';
import { backbone, segBody, tailFan, walker, whip } from '../creatureLobsterKit.js';
import { cutPaint } from '../creaturePaint.js';
import { segments, claw, reach, joint, flap } from './kit75.js';

/**
 * ニシキテッポウエビ Alpheus bellulus（第75弾。参照なし型）。体長（額角の先 → 尾扇の端）を 1 とし、+X が頭、底が y = 0。
 *
 * | 項目 | 値 | 出典（推＝推定、△＝Gemini の調査だけ。原記載は Miya & Miyake 1969） |
 * | 体長 | 4〜5cm（触角を除く）。太くて透けない体 | en.wikipedia |
 * | 大きいはさみ | 右だけ。長さは高さの 2.4 倍、掌は高さの 1.5 倍、動く指は掌の 2/3 より短い。付け根の近くに横の溝 | 右は en.wikipedia、比と溝は△（原記載） |
 * | 大きいはさみの長さ / 体長 | 約 1/3（モデルは 0.36） | △ |
 * | 小さいはさみ | 長さは高さの 2.4 倍。指は掌の 1.3 倍 | △（原記載） |
 * | 第2脚 | 細く、腕節が5つに分かれる。先は小さなはさみ | △（原記載） |
 * | 眼 | 甲のふちのひさしに覆われる（テッポウエビ科の特徴） | 推（科の一般的な形） |
 * | 地色と帯 | 黄白〜黄色に、薄茶〜褐紫・褐橙の不規則で左右対称な模様。はさみと脚にも帯。脚は短い毛 | en.wikipedia |
 * | 触角 | 赤い | en.wikipedia |
 * | はさみの先・脚の色 | 指の先の半分は白（小さいほうは青紫がかる）、腕と第3〜5脚の節の中ほどに青紫の帯、指節は黄白 | △（原記載） |
 * | 帯の数と位置・体高・脚の長さ・触角の長さ | ― | 推 |
 */
const CREAM = 0xf3e8c8; const WHITE = 0xfaf5e6; const YELLOW = 0xeabb4c; const BROWN = 0x7d3524; const TAN = 0xb5623a; const PURPLE = 0x6a4a9e; const RED = 0xd23a24;

const PALM = [[0, -0.075, 0.075, 0.07], [0.06, -0.145, 0.15, 0.108], [0.17, -0.19, 0.195, 0.135], [0.3, -0.207, 0.208, 0.146], [0.43, -0.21, 0.205, 0.145], [0.52, -0.2, 0.165, 0.13], [0.585, -0.192, 0.185, 0.124], [0.64, -0.165, 0.02, 0.104], [0.74, -0.158, -0.03, 0.084], [0.86, -0.12, -0.03, 0.058], [0.95, -0.075, -0.012, 0.036], [1, -0.035, 0.0, 0.012]];
const DACT = [[-0.04, -0.07, 0.07, 0.085], [0.05, -0.1, 0.1, 0.092], [0.16, -0.092, 0.092, 0.078], [0.26, -0.07, 0.068, 0.056], [0.34, -0.05, 0.03, 0.034], [0.385, -0.036, -0.004, 0.012]];
const PALM_S = [[0, -0.07, 0.07, 0.065], [0.09, -0.16, 0.16, 0.11], [0.26, -0.205, 0.205, 0.13], [0.42, -0.2, 0.16, 0.12], [0.5, -0.185, 0.0, 0.095], [0.75, -0.13, -0.025, 0.06], [1, -0.04, -0.01, 0.01]];
const DACT_S = [[-0.04, -0.07, 0.07, 0.08], [0.08, -0.085, 0.085, 0.08], [0.32, -0.06, 0.055, 0.05], [0.56, -0.035, 0.0, 0.01]];

// 甲の帯：[x の位置, 半分の幅, 傾き（脇へ下りるほど後ろへ）, 波の位相]
const BANDS = [[0.405, 0.017, 0.2, 0.5], [0.325, 0.024, 0.42, 1.7], [0.235, 0.025, 0.3, 3.1], [0.158, 0.014, 0.05, 0.6]];

export function nishikiteppouebi(c, { solid }) {
  const B = backbone(0.47, -0.345, 0.135, (s) => 24 * smooth(-0.02, -0.33, s) - 5 * smooth(0.1, 0.45, s));
  const abd = [0.12, 0.052, -0.032, -0.118, -0.192, -0.258, -0.34];
  const shell = table([[0.123, 0.068, 0.078, 0.062], [0.155, 0.072, 0.082, 0.068], [0.22, 0.074, 0.084, 0.073], [0.29, 0.071, 0.079, 0.071], [0.36, 0.064, 0.07, 0.064], [0.415, 0.053, 0.057, 0.052], [0.45, 0.037, 0.04, 0.036], [0.47, 0.014, 0.018, 0.018]]);
  const st = [
    ...[0.47, 0.455, 0.43, 0.402, 0.374, 0.346, 0.318, 0.29, 0.262, 0.234, 0.206, 0.178, 0.15, 0.123].map((s) => [s, ...shell(s), 'c']),
    ...segments(abd, (s) => { const t = (0.12 - s) / 0.46; return [0.07 - 0.028 * t, 0.082 - 0.036 * t, 0.058 - 0.024 * t]; }),
  ];
  let body = segBody(B, st, (k, i, s, tag, j) => (k >= 6 ? WHITE : tag === 'mid' && k <= 4 + (j % 3 ? 1 : 0) ? mix(BROWN, TAN, k === 0 ? 0.55 : 0.12 + 0.3 * hash(j, k)) : tag === 'front' ? mix(CREAM, TAN, 0.25) : mix(CREAM, k <= 1 ? YELLOW : WHITE, (k <= 1 ? 0.4 : 0.35) * (0.6 + 0.4 * hash(i, j)))), { N: 14, pow: 0.92 });
  // 腹は1節に1本の帯（上の mid）。甲は不規則で左右対称な帯で、濃い縁どりの中が明るい茶
  const back = (x) => B.place(x, 0)[1];
  const field = (inset) => (p) => {
    const h = Math.max(-0.02, back(p.x) + 0.08 - p.y); // 背からの下がり
    if (h > 0.125 || p.x < 0.126) return -0.02;
    return Math.max(...BANDS.map(([x, w, lean, ph]) => w * (1 + 0.26 * Math.sin(h * 34 + ph)) * (1 - 0.45 * smooth(0.07, 0.125, h)) - inset - Math.abs(p.x - x + lean * h)));
  };
  body = cutPaint(body, field(0), BROWN, 0);
  body = cutPaint(body, field(0.0068), TAN, 0);
  const parts = [body];
  const tags = [];

  // 額角（ごく短い）と、左右の眼を覆うひさし。眼はその下からのぞく
  parts.push(limb([B.place(0.44, 0.036, 0), B.place(0.475, 0.022, 0), B.place(0.505, 0.016, 0)], [[0.013, 0.009], [0.008, 0.006], [0.001, 0.001]], () => TAN, { n: 5 }));
  for (const z of [-1, 1]) {
    const e = B.place(0.461, 0.014, z * 0.023);
    parts.push(solid(new THREE.IcosahedronGeometry(0.0135, 1), 0x15100f, basis(e, [0, 1, 0])));
    parts.push(solid(new THREE.TetrahedronGeometry(0.0042), 0xf6f6f2, basis([e[0] + 0.008, e[1] + 0.007, e[2] + z * 0.0085], [0, 1, 0])));
    parts.push(limb([B.place(0.435, 0.033, z * 0.022), B.place(0.458, 0.029, z * 0.024), B.place(0.476, 0.021, z * 0.024)], [[0.015, 0.008], [0.013, 0.0065], [0.004, 0.003]], () => mix(CREAM, YELLOW, 0.4), { n: 5 }));
    abd.slice(0, 5).forEach((a, q) => parts.push(flap(B, a - 0.04, -0.012, 0.062 - q * 0.0048, z, 0.062 - q * 0.007, 0.036 - q * 0.002, (j) => (j ? mix(WHITE, CREAM, 0.4) : mix(TAN, CREAM, q % 2 ? 0.55 : 0.2)), 0.2)));

    // 触角：柄は褐紫、鞭は赤い。第2触角は体長の7割
    const F0 = B.place(0.462, -0.004, z * 0.014);
    const F = [F0[0] + 0.062, F0[1] + 0.004, z * 0.02];
    parts.push(limb([F0, F], [0.0095, 0.0068], (j) => (j % 2 ? CREAM : mix(BROWN, PURPLE, 0.35)), { n: 5, steps: 4 }));
    for (const [dx, dy, dz] of [[0.13, 0.13, 0.045], [0.17, 0.07, 0.012]]) parts.push(limb([F, [F[0] + dx * 0.55, F[1] + dy * 0.7, F[2] + z * dz * 0.4], [F[0] + dx, F[1] + dy, F[2] + z * dz]], [0.0042, 0.0034, 0.0012], () => RED, { n: 3, steps: 5 }));
    parts.push(limb([B.place(0.44, -0.014, z * 0.034), B.place(0.48, -0.012, z * 0.042), B.place(0.525, -0.008, z * 0.038)], [[0.0145, 0.006], [0.0145, 0.005], [0.002, 0.001]], (j) => (j ? mix(BROWN, PURPLE, 0.3) : CREAM), { n: 4 }));
    const T = B.place(0.485, -0.024, z * 0.036);
    parts.push(limb([B.place(0.43, -0.022, z * 0.032), T], [0.0115, 0.008], () => mix(BROWN, PURPLE, 0.35), { n: 5 }));
    parts.push(whip([T, [T[0] + 0.045, T[1] + 0.1, z * 0.05], [T[0] + 0.09, T[1] + 0.2, z * 0.15], [T[0] + 0.02, T[1] + 0.26, z * 0.31], [T[0] - 0.24, T[1] + 0.25, z * 0.42]], 0.0056, 0.0016, () => RED, { n: 3, steps: 12 }));

    // 第1脚：右（+Z）だけが、とても大きいはさみ
    const big = z > 0;
    const A = reach(B.place(0.33, -0.05, z * 0.042), big ? [[40, -14, 0.05], [26, 14, 0.105], [4, 0, 0.045]] : [[44, -14, 0.045], [34, 8, 0.1], [2, -6, 0.04]], z);
    const arm = (j, i, t) => (t > 0.35 && t < 0.7 ? PURPLE : mix(CREAM, YELLOW, 0.3 * hash(i, j)));
    const g = big ? 1 : 0.72;
    parts.push(joint(A[0], A[1], 0.017 * g, 0.017 * g, () => CREAM), joint(A[1], A[2], 0.017 * g, 0.025 * g, arm), joint(A[2], A[3], 0.022 * g, 0.027 * g, () => TAN));
    const shade = (t, i, j) => mix(CREAM, YELLOW, 0.15 + 0.35 * hash(i, j));
    parts.push(...claw(A[3], dir(big ? -2 : -6, big ? 3 : -4, z), [0, 1, -z * 0.45], big
      ? { len: 0.36, palm: PALM, dact: DACT, hinge: [0.585, 0.085], gape: 15, n: 8, hexFn: (d, t, i, j) => (d ? (t > 0.15 ? WHITE : TAN) : t > 0.8 ? WHITE : (t > 0.06 && t < 0.17) || (t > 0.3 && t < 0.43) || (t > 0.585 && t < 0.74) ? mix(BROWN, TAN, 0.35 + 0.4 * hash(i, j)) : shade(t, i, j)) }
      : { len: 0.21, palm: PALM_S, dact: DACT_S, hinge: [0.43, 0.085], gape: 13, n: 7, hexFn: (d, t, i, j) => (t > (d ? 0.2 : 0.6) ? mix(WHITE, PURPLE, 0.3) : t > 0.09 && t < 0.26 ? mix(BROWN, TAN, 0.5) : shade(t, i, j)) }).parts);

    // 第2脚：細く、腕節が5つに分かれ、先は小さなはさみ
    const P = reach(B.place(0.285, -0.054, z * 0.044), [[56, -18, 0.09], [40, 10, 0.075], [26, -30, 0.085], [20, -48, 0.034]], z);
    parts.push(limb(P, [0.0085, 0.0075, 0.0062, 0.0058, 0.0012], (j) => (j % 3 === 1 ? PURPLE : CREAM), { n: 4, steps: 10 }));

    // 第3〜5脚：節の中ほどに青紫の帯
    [[0.24, 74, 1.0], [0.19, 100, 1.02], [0.145, 128, 0.96]].forEach(([s, yaw, k], q) => {
      const hip = B.place(s, -0.052, z * 0.044);
      const { parts: l } = walker(hip, [[yaw, -6, 0.03 * k], [yaw, 16, 0.105 * k], [yaw + 4, -14, 0.05 * k], [yaw + 6, 0, 0.082 * k], [yaw + 6, 0, 0.026 * k]], [0.0115, 0.0128, 0.0105, 0.0085, 0.0062, 0.001], z,
        (m, t) => (m === 4 || m === 0 ? CREAM : t > 0.26 && t < 0.76 ? PURPLE : mix(CREAM, WHITE, 0.4)), { n: 5, steps: 4 });
      parts.push(...l);
      for (const p of l) tags.push(legTag(p, q + (z > 0 ? 0 : 1), hip, 0.24 * k));
    });
    // 顎脚と腹肢
    parts.push(limb([B.place(0.38, -0.052, z * 0.02), B.place(0.44, -0.052, z * 0.026), B.place(0.49, -0.036, z * 0.02)], [0.0105, 0.01, 0.003], (j) => (j ? CREAM : TAN), { n: 4 }));
    for (let q = 0; q < 5; q++) { const a = B.place(abd[q] - 0.042, -0.045 + q * 0.004, z * 0.022); parts.push(limb([a, go(a, [-0.35, -0.9, z * 0.2], 0.05 - q * 0.004)], [[0.004, 0.014], [0.002, 0.007]], () => mix(CREAM, TAN, 0.25), { n: 4 })); }
  }
  const fan = (j, i, t) => (t < 0.22 ? CREAM : t < 0.45 ? BROWN : t < 0.7 ? mix(CREAM, YELLOW, 0.5) : t < 0.86 ? TAN : WHITE);
  parts.push(...tailFan(B, { s: -0.335, up: 0.008, len: 0.155, w: 0.026, thick: 0.01, drop: 0.2, fins: [[17, 0.16, 0.03, 0.022], [36, 0.158, 0.034, 0.028]], hexT: fan, hexU: fan }));
  return finish(parts, tags);
}
