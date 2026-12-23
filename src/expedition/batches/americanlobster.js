import { mix, smooth } from '../creatureKit.js';
import { hash, dir, go, table, limb, spike, stalkEye, finish, legTag } from '../creatureArthro.js';
import { backbone, segBody, onSeg, tailFan, walker, whip } from '../creatureLobsterKit.js';
import { segments, claw, reach, joint, flap, stripe } from './kit75.js';

/**
 * アメリカンロブスター Homarus americanus（第75弾。参照なし型）。体長（額角の先 → 尾扇の端）を 1 とし、+X が頭、底が y = 0。
 *
 * | 項目 | 値 | 出典（推＝推定、△＝Gemini の調査だけ） |
 * | 体長 | 20〜61cm。はさみは含めない | en.wikipedia |
 * | 頭胸甲長（眼窩から）/ 体長 | 0.33〜0.36 | △（FAO Holthuis 1991） |
 * | 砕く側のはさみ | 長さ / 幅 ＝ 2.0。丸いこぶの歯 | J. Crustacean Biology 23(4)（検索結果の要旨）・en.wikipedia |
 * | 切る側のはさみ | 長さ / 幅 ＝ 2.7。細かくとがった歯 | 同上 |
 * | 砕く側の左右 | 個体で違う（モデルは右） | en.wikipedia |
 * | 額角 | 上に歯、下にも1つ以上のとげ | en.wikipedia（下のとげ）・△（上の歯） |
 * | 色 | 青みの緑〜褐色。とげは赤、はさみの下の面は橙〜赤 | en.wikipedia |
 * | 第2触角 | 体長と同じくらいか、それ以上。赤い | △・色は推 |
 * | はさみの長さ（体長の 0.42 と 0.43）・体高・脚の節の長さ | ― | 推 |
 */
const TEAL = 0x35504c; const DARK = 0x1d2b2c; const OLIVE = 0x57583a; const RUST = 0x96502f; const RED = 0xb8442c; const LOW = 0xc79a72; const TOOTH = 0xe6d3b4;

// 砕く側：短く幅広く厚い
const CRUSH = [[0, -0.07, 0.07, 0.065], [0.07, -0.14, 0.15, 0.1], [0.2, -0.215, 0.235, 0.135], [0.36, -0.25, 0.255, 0.145], [0.5, -0.255, 0.2, 0.135], [0.58, -0.25, 0.035, 0.115], [0.72, -0.222, -0.015, 0.09], [0.88, -0.15, -0.02, 0.058], [1, -0.05, 0.0, 0.014]];
const CRUSH_D = [[-0.04, -0.07, 0.07, 0.085], [0.07, -0.085, 0.085, 0.088], [0.22, -0.07, 0.08, 0.075], [0.38, -0.055, 0.052, 0.05], [0.5, -0.045, 0.0, 0.012]];
// 切る側：長く細い
const CUT = [[0, -0.06, 0.06, 0.055], [0.07, -0.115, 0.12, 0.08], [0.2, -0.165, 0.18, 0.1], [0.36, -0.185, 0.185, 0.105], [0.46, -0.185, 0.12, 0.095], [0.53, -0.182, 0.0, 0.078], [0.7, -0.158, -0.032, 0.058], [0.87, -0.108, -0.026, 0.038], [1, -0.036, -0.004, 0.009]];
const CUT_D = [[-0.04, -0.055, 0.055, 0.06], [0.07, -0.062, 0.062, 0.062], [0.25, -0.05, 0.054, 0.05], [0.44, -0.04, 0.03, 0.032], [0.58, -0.034, -0.006, 0.008]];

export function americanlobster(c, { solid }) {
  const B = backbone(0.43, -0.355, 0.135, (s) => 15 * smooth(0.04, -0.33, s));
  const abd = [0.07, 0.005, -0.066, -0.138, -0.206, -0.27, -0.345];
  const st = [
    [0.425, 0.024, 0.026, 0.028, 'c'], [0.395, 0.047, 0.046, 0.048, 'c'], [0.345, 0.068, 0.068, 0.062, 'c'], [0.285, 0.081, 0.081, 0.07, 'c'], [0.245, 0.084, 0.083, 0.071, 'c'], [0.18, 0.091, 0.089, 0.072, 'c'], [0.12, 0.09, 0.088, 0.069, 'c'], [0.09, 0.085, 0.082, 0.064, 'c'], [0.073, 0.079, 0.076, 0.06, 'rim'],
    ...segments(abd, (s) => { const t = (0.07 - s) / 0.415; return [0.08 - 0.018 * t, 0.071 - 0.018 * t, 0.046 - 0.012 * t]; }),
  ];
  let body = segBody(B, st, (k, i, s, tag, j) => {
    if (k >= 6) return LOW;
    if (tag === 'edge' && k < 6 && s < 0.07 && st[j + 1]?.[4] === 'edge') return mix(TEAL, RUST, 0.32); // 腹節の縁の赤み
    if (tag === 'front' || tag === 'rim') return mix(DARK, TEAL, 0.4);
    const base = mix(mix(DARK, TEAL, 0.45 + 0.35 * hash(i, j)), OLIVE, 0.12 * k + 0.12 * hash(j, i));
    return k === 5 ? mix(base, RUST, 0.45) : base;
  }, { N: 14 });
  // 頸溝：背を横切り、脇を斜め前へ下りる
  body = stripe(body, (p) => p.x - 0.228 - 0.75 * Math.max(0, Math.abs(p.z) - 0.035), 0.0042, mix(DARK, 0x000000, 0.25), (p) => p.y > 0.12 && p.x > 0.2 && p.x < 0.3, 0);
  body = stripe(body, (p) => p.z, 0.0022, mix(DARK, 0x000000, 0.2), (p) => p.y > 0.16 && p.x > 0.075 && p.x < 0.37, 0); // 背の正中の線
  const parts = [body];
  const tags = [];

  // 額角：上の縁に歯、下にも1つのとげ
  const R0 = [B.place(0.37, 0.05, 0), B.place(0.435, 0.047, 0), B.place(0.505, 0.062, 0)];
  parts.push(limb(R0, [[0.02, 0.012], [0.0125, 0.0095], [0.0012, 0.0012]], (j) => mix(TEAL, RED, 0.12 + 0.22 * j), { n: 5, steps: 5 }));
  parts.push(spike(solid, B.place(0.462, 0.043, 0), [0.8, -1, 0], 0.0045, 0.016, RED));
  for (const z of [-1, 1]) {
    for (const [s, x] of [[0.415, 0.0145], [0.44, 0.0115], [0.463, 0.008]]) parts.push(spike(solid, B.place(s, 0.052, z * x), [1, 0.5, z * 0.7], 0.0045, 0.02, RED));
    for (const [s, deg, h] of [[0.372, 44, 0.022], [0.345, 74, 0.02], [0.268, 68, 0.016]]) { const { p, n } = onSeg(B, st, s, deg, z); const m = Math.hypot(...n); parts.push(spike(solid, p, [n[0] + m, n[1], n[2]], 0.0055, h, RED)); }
    abd.slice(0, 5).forEach((a, q) => parts.push(flap(B, a - 0.038, -0.002, 0.075 - q * 0.003, z, 0.055 - q * 0.002, 0.03, (j) => (j ? mix(TEAL, RUST, 0.55) : mix(TEAL, OLIVE, 0.4)), 0.4)));
    parts.push(...stalkEye(solid, B.place(0.392, 0.022, z * 0.02), B.place(0.415, 0.033, z * 0.043), 0.0145, 0x0f0e0f, RUST));

    // 第1触角・触角鱗片・第2触角（体より長い）
    const F = B.place(0.44, 0.01, z * 0.014);
    for (const [dx, dy, dz] of [[0.13, 0.06, 0.03], [0.13, 0.02, 0.06]]) parts.push(limb([F, [F[0] + dx, F[1] + dy, F[2] + z * dz]], [0.0042, 0.001], () => RED, { n: 3 }));
    parts.push(limb([B.place(0.385, 0, z * 0.036), B.place(0.42, 0.003, z * 0.045), B.place(0.452, 0.008, z * 0.042)], [[0.013, 0.006], [0.012, 0.005], [0.002, 0.001]], () => OLIVE, { n: 4 }));
    const T = B.place(0.45, -0.01, z * 0.04);
    parts.push(limb([B.place(0.37, -0.012, z * 0.036), T], [0.0145, 0.0095], (j) => (j ? RUST : TEAL), { n: 5, steps: 3 }));
    parts.push(whip([T, [T[0] + 0.12, T[1] + 0.12, z * 0.1], [T[0] + 0.14, T[1] + 0.25, z * 0.24], [T[0] - 0.06, T[1] + 0.33, z * 0.39], [T[0] - 0.5, T[1] + 0.31, z * 0.46]], 0.0066, 0.0016, (t) => mix(RED, RUST, 0.3 + 0.5 * t), { n: 4, steps: 16 }));

    // 第1脚：左右で違う大きなはさみ（+Z の右が砕く側、−Z の左が切る側）
    const big = z > 0;
    const A = reach(B.place(0.31, -0.042, z * 0.05), big ? [[54, -8, 0.05], [48, 8, 0.12], [16, 0, 0.08]] : [[50, -8, 0.05], [42, 8, 0.12], [14, 0, 0.075]], z);
    const skin = (j, i) => mix(mix(DARK, TEAL, 0.45 + 0.4 * hash(i, j)), i % 6 >= 3 ? RUST : OLIVE, i % 6 >= 3 ? 0.22 : 0.2);
    const seam = (j, i, t) => (t > 0.8 ? mix(TEAL, RUST, 0.8) : skin(j, i)); // 関節の赤み
    parts.push(joint(A[0], A[1], 0.018, 0.019, seam), joint(A[1], A[2], 0.018, 0.031, seam), joint(A[2], A[3], 0.027, big ? 0.037 : 0.032, seam));
    const L = big ? 0.42 : 0.43;
    const K = claw(A[3], dir(-7, big ? 1 : 2, z), [0, 1, -z * 0.8], { len: L, palm: big ? CRUSH : CUT, dact: big ? CRUSH_D : CUT_D, hinge: big ? [0.53, 0.165] : [0.46, 0.115], gape: big ? 13 : 12, n: 8,
      hexFn: (d, t, i, j) => {
        const under = i === 3 || i === 4; // 下の縁
        if (d ? t > 0.44 : t > 0.93) return RED;
        const base = mix(mix(DARK, TEAL, 0.5 + 0.4 * hash(i, j + (big ? 5 : 1))), OLIVE, 0.35 * hash(j, i));
        return under ? mix(base, RUST, 0.55) : t < 0.05 ? mix(base, RUST, 0.7) : base;
      } });
    parts.push(...K.parts);
    // かみ合わせの歯：砕く側は丸いこぶ、切る側は細かい歯
    const down = K.u.map((v) => -v);
    const n = big ? 4 : 7;
    for (let m = 0; m < n; m++) {
      const t = (m + 0.5) / n;
      const [r, h] = big ? [0.017 - 0.005 * t, 0.018 - 0.006 * t] : [0.0075, 0.014 - 0.005 * t];
      const [l0, l1] = big ? [0.61, 0.92] : [0.56, 0.95];
      const hi = table((big ? CRUSH : CUT).map((q) => [q[0], q[2]]));
      const lo = table((big ? CRUSH_D : CUT_D).map((q) => [q[0], q[1]]));
      const l = l0 + (l1 - l0) * t;
      parts.push(spike(solid, K.at(l, hi(l)[0] - 0.008), K.u, r, h, TOOTH, big ? 5 : 3));
      const d = (big ? 0.1 : 0.12) + (big ? 0.32 : 0.4) * t;
      parts.push(spike(solid, K.dactAt(d, lo(d)[0] + 0.008), down, r, h, TOOTH, big ? 5 : 3));
    }
    // 掌の内側の縁と、腕・手首のとげ
    const push = (p, nrm, r, h) => parts.push(spike(solid, p, nrm, r, h, RED, 4));
    const lean = (a, k) => a.map((v, i) => v + K.h[i] * k);
    const hi = table((big ? CRUSH : CUT).map((q) => [q[0], q[2]]));
    for (let m = 0; m < 5; m++) { const l = 0.1 + m * 0.085; push(K.at(l, hi(l)[0] - 0.01), lean(K.u, 0.7), 0.0085, 0.022); }
    for (const [k, r] of [[0.5, 0.028], [0.95, 0.032]]) push(go(go(A[2], A[3].map((v, i) => v - A[2][i]), k), K.u, r), lean(K.u, 0.8), 0.008, 0.026);
    push(go(A[2], [0, 1, 0], 0.028), [0.6, 1, 0], 0.0075, 0.024);

    // 第2・3脚（小さなはさみ）と第4・5脚
    [[0.262, 58, 0.98, 1], [0.216, 78, 1.06, 1], [0.168, 104, 1.04, 0], [0.12, 130, 0.98, 0]].forEach(([s, yaw, k, pinch], q) => {
      const hip = B.place(s, -0.046, z * 0.05);
      const { P, parts: g } = walker(hip, [[yaw, 2, 0.04 * k], [yaw, 26, 0.12 * k], [yaw + 4, -8, 0.054 * k], [yaw + 6, 0, 0.09 * k], [yaw + 6, 0, 0.042 * k]], [0.0125, 0.0115, 0.0098, 0.0088, 0.0066, 0.0012], z,
        (m, t, i) => (m === 4 || t > 0.66 ? mix(TEAL, RUST, 0.75) : mix(TEAL, OLIVE, 0.25 + 0.4 * hash(i, m + q))), { n: 5, steps: 3 });
      if (pinch) g.push(limb([P[4], [P[5][0] + 0.013, P[5][1] + 0.014, P[5][2]]], [0.0055, 0.0008], () => RED, { n: 3 }));
      parts.push(...g);
      for (const p of g) tags.push(legTag(p, q + (z > 0 ? 0 : 1), hip, 0.27 * k));
    });
    parts.push(limb([B.place(0.33, -0.052, z * 0.02), B.place(0.4, -0.05, z * 0.026), B.place(0.44, -0.026, z * 0.018)], [0.012, 0.0105, 0.004], () => RUST, { n: 4 }));
  }
  const fan = (j, i, t) => (t > 0.78 ? mix(TEAL, RUST, 0.6) : mix(mix(DARK, TEAL, 0.5 + 0.35 * hash(i, j)), OLIVE, 0.25));
  parts.push(...tailFan(B, { s: -0.34, up: 0.01, len: 0.158, w: 0.033, thick: 0.01, drop: 0.08, fins: [[20, 0.158, 0.034, 0.03], [44, 0.158, 0.04, 0.038]], hexT: fan, hexU: fan }));
  return finish(parts, tags);
}
