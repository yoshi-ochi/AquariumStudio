import { mix, smooth } from '../creatureKit.js';
import { hash, dir, go, table, limb, spike, stalkEye, finish, legTag } from '../creatureArthro.js';
import { backbone, segBody, onSeg, tailFan, walker, whip } from '../creatureLobsterKit.js';
import { cutPaint } from '../creaturePaint.js';
import { segments, claw, reach, joint, flap, stripe } from './kit75.js';

/**
 * アメリカザリガニ Procambarus clarkii（第75弾。参照なし型）。体長（額角の先 → 尾扇の端）を 1 とし、+X が頭、底が y = 0。大きいオスの形。
 *
 * | 項目 | 値 | 出典（推＝推定、△＝Gemini の調査だけ） |
 * | 体長 | 5.5〜12cm | en.wikipedia・Missouri Dept. of Conservation（MDC） |
 * | 頭胸甲長 / 体長 | 0.40〜0.50 | △ |
 * | 背の2本の線（areola） | 左右の線が背の中央で寄って、間がなくなる | MDC・Maryland DNR の検索表 |
 * | はさみ | 細長い。いぼで覆われ、掌の内側の縁のものが一番大きい | MDC・Oklahoma の検索表 |
 * | はさみの長さ | 頭胸甲長と同じくらい（モデルは体長の 0.43） | △ |
 * | いぼ | 鮮やかな赤。第1脚の前と横に列をなす | en.wikipedia |
 * | 額角 | 中央がくぼみ、縁が厚く、先の近くに小さなとげ | MDC・Oklahoma の検索表 |
 * | 色 | 暗い赤。甲の背はほぼ黒。腹の背に黒いくさび形の帯 | MDC |
 * | 体高・脚の節の長さ・触角の長さ（体長とほぼ同じ） | ― | 推 |
 */
const RED = 0xa3231b; const DARK = 0x4a1210; const BLACK = 0x2a0f0f; const BRIGHT = 0xdb3a2a; const ORANGE = 0xc8573a; const LOW = 0xd79a80;

const PALM = [[0, -0.055, 0.055, 0.05], [0.07, -0.095, 0.1, 0.075], [0.22, -0.13, 0.145, 0.095], [0.38, -0.135, 0.145, 0.095], [0.47, -0.13, 0.06, 0.08], [0.52, -0.127, -0.02, 0.06], [0.7, -0.108, -0.035, 0.042], [0.88, -0.07, -0.022, 0.026], [1, -0.022, -0.008, 0.006]];
const DACT = [[-0.03, -0.045, 0.045, 0.05], [0.06, -0.05, 0.05, 0.052], [0.24, -0.04, 0.04, 0.042], [0.42, -0.034, 0.018, 0.026], [0.56, -0.03, -0.012, 0.006]];

export function americazarigani(c, { solid }) {
  const B = backbone(0.44, -0.36, 0.135, (s) => 17 * smooth(-0.02, -0.34, s));
  const abd = [0.0, -0.058, -0.122, -0.186, -0.246, -0.302, -0.356];
  const st = [
    [0.425, 0.03, 0.03, 0.03, 'c'], [0.395, 0.052, 0.05, 0.048, 'c'], [0.34, 0.074, 0.07, 0.062, 'c'], [0.27, 0.091, 0.085, 0.07, 'c'], [0.205, 0.099, 0.093, 0.072, 'c'], [0.185, 0.096, 0.088, 0.072, 'neck'], [0.15, 0.103, 0.095, 0.072, 'c'], [0.08, 0.106, 0.097, 0.07, 'c'], [0.025, 0.098, 0.089, 0.064, 'c'], [0.003, 0.09, 0.081, 0.06, 'rim'],
    ...segments(abd, (s) => { const t = -s / 0.36; return [0.09 - 0.024 * t, 0.073 - 0.022 * t, 0.046 - 0.012 * t]; }),
  ];
  let body = segBody(B, st, (k, i, s, tag, j) => {
    if (k >= 6) return LOW;
    const up = k / 5; // 背は黒に近く、脇は赤い
    if (tag === 'front') return mix(RED, ORANGE, 0.35);
    if (s > 0) return mix(mix(DARK, RED, smooth(0.1, 0.75, up)), ORANGE, (k === 5 ? 0.35 : 0) + 0.08 * hash(i, j));
    return mix(mix(RED, DARK, 0.12 + 0.16 * hash(i, j)), ORANGE, tag === 'edge' ? 0.12 : 0.02 + 0.06 * k);
  }, { N: 14 });
  // 背の2本の線（頸溝から出て中央で寄り、後ろで開く）と、脇まで回る頸溝。どちらも甲の面を切り分けて描く
  const line = table([[0.012, 0.055], [0.045, 0.024], [0.075, 0.008], [0.125, 0.008], [0.155, 0.026], [0.19, 0.058]]);
  const neck = (p) => p.x - 0.186 - 0.9 * Math.max(0, Math.abs(p.z) - 0.03);
  body = stripe(body, neck, 0.0042, ORANGE, (p) => p.y > 0.12 && p.x > 0.17 && p.x < 0.28, 0);
  body = stripe(body, (p) => Math.abs(p.z) - line(p.x)[0], 0.0036, ORANGE, (p) => p.y > 0.17 && p.x > 0.012 && neck(p) < 0);
  // 腹の背の黒いくさび：前が広く、尾へ向かって細くなる
  body = cutPaint(body, (p) => (p.x > -0.004 || p.y < 0.1 ? -1 : 0.034 * (1 + p.x / 0.35) + 0.004 - Math.abs(p.z)), BLACK, 0);
  const parts = [body];
  const tags = [];

  // 額角：ふちの厚い、くぼんだ三角。先の近くに1対のとげ
  const R = (s, up, z) => B.place(s, up, z);
  parts.push(limb([R(0.375, 0.052, 0), R(0.44, 0.048, 0), R(0.5, 0.05, 0)], [[0.034, 0.011], [0.024, 0.009], [0.002, 0.002]], (j) => mix(DARK, RED, 0.3 + 0.2 * j), { n: 6, steps: 5 }));
  for (const z of [-1, 1]) {
    parts.push(limb([R(0.34, 0.066, z * 0.036), R(0.4, 0.06, z * 0.031), R(0.462, 0.056, z * 0.017)], [0.005, 0.0055, 0.002], () => RED, { n: 4 }));
    parts.push(spike(solid, R(0.458, 0.053, z * 0.016), [1, 0.25, z * 0.45], 0.0045, 0.02, BRIGHT));
    parts.push(spike(solid, onSeg(B, st, 0.21, 74, z).p, [0.8, 0.1, z], 0.006, 0.02, BRIGHT)); // 甲の脇の小さなとげ
    for (let q = 0; q < 12; q++) { // 甲のざらつき
      const { p, n } = onSeg(B, st, 0.33 - 0.3 * hash(q, 5), 28 + 58 * hash(q, 9), z);
      parts.push(spike(solid, p, n, 0.0055, 0.0055, mix(RED, BRIGHT, 0.5), 4));
    }
    abd.slice(0, 5).forEach((a, q) => parts.push(flap(B, a - 0.033, -0.004, 0.083 - q * 0.0042, z, 0.052 - q * 0.002, 0.029, (j) => mix(RED, ORANGE, 0.2 + 0.25 * j))));
    parts.push(...stalkEye(solid, R(0.39, 0.026, z * 0.026), R(0.415, 0.038, z * 0.053), 0.0155, 0x120d0c, ORANGE));

    // 第1触角・触角鱗片・第2触角（体長ほど）
    const F = R(0.43, 0.012, z * 0.016);
    for (const [dx, dy, dz] of [[0.12, 0.05, 0.03], [0.12, 0.016, 0.055]]) parts.push(limb([F, [F[0] + dx, F[1] + dy, F[2] + z * dz]], [0.0042, 0.001], () => ORANGE, { n: 3 }));
    parts.push(limb([R(0.38, 0.0, z * 0.042), R(0.43, 0.004, z * 0.054), R(0.475, 0.012, z * 0.05)], [[0.017, 0.006], [0.017, 0.005], [0.002, 0.001]], () => mix(RED, ORANGE, 0.5), { n: 4 }));
    const T = R(0.445, -0.012, z * 0.046);
    parts.push(limb([R(0.37, -0.012, z * 0.04), T], [0.0145, 0.0095], (j) => (j ? RED : ORANGE), { n: 5, steps: 3 }));
    parts.push(whip([T, [T[0] + 0.13, T[1] + 0.085, z * 0.13], [T[0] + 0.16, T[1] + 0.17, z * 0.29], [T[0] + 0.0, T[1] + 0.22, z * 0.45], [T[0] - 0.32, T[1] + 0.2, z * 0.52]], 0.0062, 0.0015, (t) => mix(RED, DARK, 0.5 * t), { n: 4, steps: 15 }));

    // 第1脚：とげのある細長いはさみ
    const A = reach(R(0.3, -0.04, z * 0.058), [[52, -6, 0.055], [42, 12, 0.15], [14, -6, 0.075]], z);
    const skin = (j, i) => mix(mix(RED, DARK, 0.45 * hash(i, j)), ORANGE, i % 3 === 2 ? 0.2 : 0);
    parts.push(joint(A[0], A[1], 0.018, 0.017, skin), joint(A[1], A[2], 0.0165, 0.026, skin), joint(A[2], A[3], 0.022, 0.029, skin));
    const L = 0.43;
    const K = claw(A[3], dir(-4, -5, z), [0, 1, -z * 0.85], { len: L, palm: PALM, dact: DACT, hinge: [0.44, 0.1], gape: 9, n: 7,
      hexFn: (d, t, i, j) => ((d ? t > 0.4 : t > 0.86) ? BRIGHT : mix(mix(RED, DARK, 0.2 + 0.45 * hash(i, j + 2)), ORANGE, i % 7 > 4 ? 0.15 : 0)) });
    parts.push(...K.parts);
    // いぼ：掌の内側（動く指の側）の縁に大きいもの、面と指に小さいもの
    const wart = (p, n, r, h = r * 1.5) => parts.push(spike(solid, p, n, r, h, BRIGHT, 4));
    const mixN = (a, b, k) => a.map((v, i) => v + b[i] * k);
    for (let m = 0; m < 6; m++) wart(K.at(0.07 + m * 0.06, [0.095, 0.115, 0.135, 0.142, 0.143, 0.135][m]), mixN(K.u, K.h, 0.4), 0.009, 0.019);
    for (const f of [-1, 1]) {
      const n = K.f.map((v) => v * f);
      for (const [l, e, k] of [[0.12, 0.05, 0.08], [0.21, 0.085, 0.078], [0.31, 0.085, 0.08], [0.17, -0.02, 0.09], [0.27, 0.01, 0.097], [0.37, 0.02, 0.092], [0.24, -0.08, 0.077], [0.36, -0.075, 0.083], [0.5, -0.085, 0.062], [0.62, -0.08, 0.048]]) wart(K.at(l, e, f * k), n, 0.0075);
      for (const [l, k] of [[0.08, 0.052], [0.19, 0.045], [0.3, 0.037]]) wart(K.dactAt(l, 0.005, f * k), n, 0.0062);
    }
    // 手首と腕のとげ
    wart(go(A[3], K.u, 0.024), mixN(K.u, K.h, 0.9), 0.009, 0.032);
    wart(go(A[2], K.u, 0.02), mixN(K.u, K.h, 0.9), 0.008, 0.024);
    for (const t of [0.35, 0.65, 0.9]) wart(go(go(A[1], A[2].map((v, i) => v - A[1][i]), t), [0, 1, 0], 0.017 + t * 0.006), [0.5, 1, 0], 0.0065, 0.018);

    // 第2・3脚（小さなはさみ）と第4・5脚
    [[0.245, 58, 1.0, 1], [0.195, 80, 1.08, 1], [0.14, 106, 1.06, 0], [0.085, 132, 1.0, 0]].forEach(([s, yaw, k, pinch], q) => {
      const hip = R(s, -0.046, z * 0.058);
      const { P, parts: g } = walker(hip, [[yaw, 2, 0.04 * k], [yaw, 28, 0.115 * k], [yaw + 4, -8, 0.052 * k], [yaw + 6, 0, 0.09 * k], [yaw + 6, 0, 0.042 * k]], [0.0125, 0.0115, 0.0098, 0.0088, 0.0066, 0.0012], z,
        (m, t, i) => (m === 4 ? DARK : t > 0.8 ? ORANGE : mix(RED, ORANGE, 0.15 + 0.3 * hash(i, m + q))), { n: 5, steps: 2 });
      if (pinch) g.push(limb([P[4], [P[5][0] + 0.013, P[5][1] + 0.014, P[5][2]]], [0.0055, 0.0008], () => RED, { n: 3 }));
      parts.push(...g);
      for (const p of g) tags.push(legTag(p, q + (z > 0 ? 0 : 1), hip, 0.27 * k));
    });
    // 口のまわりの顎脚
    parts.push(limb([R(0.32, -0.052, z * 0.022), R(0.4, -0.05, z * 0.028), R(0.44, -0.028, z * 0.02)], [0.0125, 0.011, 0.004], () => ORANGE, { n: 4 }));
  }
  const fan = (j, i, t) => mix(mix(RED, DARK, 0.2 + 0.2 * hash(i, j)), ORANGE, t > 0.75 ? 0.45 : 0.05);
  parts.push(...tailFan(B, { s: -0.352, up: 0.012, len: 0.148, w: 0.036, thick: 0.01, drop: 0.12, fins: [[22, 0.142, 0.032, 0.034], [46, 0.142, 0.036, 0.042]], hexT: fan, hexU: fan }));
  return finish(parts, tags);
}
