import { mix, smooth } from './creatureKit.js';
import { hash, dir, go, limb, spike, stalkEye, chela, finish } from './creatureArthro.js';
import { backbone, segBody, onSeg, pleuron, tailFan, walker, whip } from './creatureLobsterKit.js';

/**
 * イセエビ・アカザエビ（第46弾。参照なし型）。体長（額 → 尾扇の端）を 1 とし、+X が頭、海底が y = 0。
 * 出典の表は docs/model/creature.md の第46弾。
 */

/** 腹節の輪：前の縁・中ほど・後ろの縁。後ろの縁は次の節へかぶさる */
const segments = (edges, wAt, groove) => edges.slice(0, -1).flatMap((a, q) => {
  const d = a - edges[q + 1];
  const [w, t, b] = wAt((a + edges[q + 1]) / 2);
  const rows = [[a, w * 0.95, t * 0.93, b, 'front'], [a - d * 0.3, w, t, b, groove ? 'groove' : 'mid']];
  rows.push([a - d * (groove ? 0.44 : 0.72), w, t * 1.01, b, 'rear'], [a - d * 0.985, w * 1.01, t * 1.03, b, 'edge']);
  return rows;
});

/**
 * イセエビ：太い円筒形の頭胸甲に大小のとげが密に並び、眼の上に1対の大きな角。額角は無い。触角板に1対の大きなとげ。
 * 第2触角は太く長く、付け根の節にもとげ。腹節の背に1本ずつの横溝。歩脚5対にはさみは無い（オス）。暗い赤褐色に淡い点、触角に輪の模様
 */
function iseebi(c, { solid }) {
  const red = 0x8a2c22; const dark = 0x521713; const lite = 0xb8563a; const cream = 0xe8c592; const low = 0xd9a47c;
  const B = backbone(0.45, -0.33, 0.125, (s) => 16 * smooth(0.02, -0.3, s) - 4 * smooth(0.1, 0.45, s));
  const abd = [0.075, 0.005, -0.065, -0.133, -0.198, -0.258, -0.32];
  const st = [
    [0.45, 0.044, 0.036, 0.034, 'c'], [0.415, 0.062, 0.056, 0.05, 'c'], [0.36, 0.076, 0.072, 0.058, 'c'], [0.3, 0.084, 0.082, 0.06, 'neck'], [0.285, 0.083, 0.078, 0.06, 'c'], [0.22, 0.091, 0.087, 0.06, 'c'], [0.15, 0.092, 0.087, 0.058, 'c'], [0.1, 0.087, 0.082, 0.056, 'c'], [0.08, 0.08, 0.075, 0.054, 'rim'],
    ...segments(abd, (s) => { const t = (0.075 - s) / 0.4; return [0.08 - 0.022 * t, 0.07 - 0.02 * t, 0.044 - 0.012 * t]; }, true),
  ];
  const parts = [segBody(B, st, (k, i, s, tag, j) => {
    if (k >= 6) return mix(low, lite, 0.25);
    if (tag === 'neck' || tag === 'groove') return mix(dark, red, 0.25);
    if (tag === 'edge' || tag === 'rim') return mix(lite, cream, 0.35);
    if (k >= 5) return mix(lite, low, 0.4);
    return mix(mix(red, dark, 0.5 * hash(i, j)), lite, tag === 'rear' ? 0.25 : 0.1 + 0.2 * hash(j, k));
  }, { N: 12 })];
  const thorn = (s, deg, side, r, h, hex = cream) => { const { p, n } = onSeg(B, st, s, deg, side); parts.push(spike(solid, p, [n[0] + 0.5 * Math.hypot(...n), n[1], n[2]], r, h, hex)); };
  for (const [s, deg, r, h] of [[0.39, 24, 0.007, 0.026], [0.36, 50, 0.007, 0.024], [0.345, 16, 0.0065, 0.022], [0.33, 78, 0.006, 0.02], [0.31, 34, 0.0065, 0.022], [0.268, 12, 0.007, 0.022], [0.262, 40, 0.007, 0.022], [0.255, 68, 0.006, 0.018], [0.225, 26, 0.0065, 0.02], [0.22, 54, 0.006, 0.018],
    [0.185, 12, 0.006, 0.018], [0.182, 40, 0.006, 0.017], [0.175, 70, 0.0055, 0.015], [0.145, 26, 0.0055, 0.016], [0.14, 56, 0.0055, 0.015], [0.108, 14, 0.005, 0.014], [0.105, 42, 0.005, 0.014]]) for (const z of [-1, 1]) thorn(s, deg, z, r, h);
  // 淡い点：腹節の後ろ半分に散る
  abd.slice(0, -1).forEach((a, q) => { for (const [deg, z] of [[14, 1], [42, 1], [70, 1], [28, -1], [58, -1]]) { const { p, n } = onSeg(B, st, a - 0.04 - 0.01 * hash(deg, q), deg + 8 * hash(q, deg), z); parts.push(spike(solid, p, n, 0.0042, 0.0022, cream, 5)); } });
  for (const z of [-1, 1]) {
    abd.slice(0, -1).forEach((a, q) => parts.push(pleuron(solid, B, a - 0.034, -0.014, 0.074 - q * 0.0035, z, 0.052 - q * 0.003, 0.021, mix(red, lite, 0.3 + 0.1 * (q % 2)), 0.45)));
    // 眼の上の大きな角（先は前へ曲がる）と眼
    const H = B.place(0.425, 0.045, z * 0.03);
    parts.push(limb([H, [H[0] + 0.03, H[1] + 0.034, H[2] + z * 0.008], [H[0] + 0.078, H[1] + 0.05, H[2] + z * 0.006]], [0.0135, 0.0095, 0.001], (j) => [red, cream, mix(cream, red, 0.3), dark][j], { n: 5, steps: 5 }));
    parts.push(...stalkEye(solid, B.place(0.43, 0.018, z * 0.028), B.place(0.455, 0.032, z * 0.052), 0.0145, 0x17100e, mix(red, cream, 0.4)));
    parts.push(spike(solid, B.place(0.452, 0.012, z * 0.012), [1, 0.5, z * 0.15], 0.006, 0.026, cream, 4)); // 触角板のとげ
    // 第2触角：とげのある太い3節と、輪の模様のある長い鞭
    const A = [B.place(0.435, -0.01, z * 0.044)];
    for (const [yaw, pit, l] of [[24, 6, 0.045], [12, 18, 0.045], [22, 20, 0.05]]) A.push(go(A.at(-1), dir(yaw, pit, z), l));
    [[0.023, 0.0215], [0.0215, 0.0195], [0.019, 0.0155]].forEach(([a, b], q) => {
      parts.push(limb([A[q], A[q + 1]], [a, b], (j, i) => mix(mix(red, dark, 0.4 * hash(i, q)), lite, i % 3 === 0 ? 0.4 : 0.1), { n: 7, steps: 3 }));
      for (const an of [20, 90, 160]) { const m = go(A[q], dir(18, 14, z), 0.034); const n = [0.5, Math.sin(an * Math.PI / 180), Math.cos(an * Math.PI / 180)]; parts.push(spike(solid, go(m, [0, n[1], n[2]], b * 0.85), n, 0.0055, 0.018, cream)); }
    });
    const T = A.at(-1);
    parts.push(whip([T, [T[0] + 0.1, T[1] + 0.06, z * 0.17], [T[0] + 0.2, T[1] + 0.13, z * 0.33], [T[0] + 0.21, T[1] + 0.17, z * 0.54], [T[0] + 0.08, T[1] + 0.18, z * 0.76]], 0.013, 0.0022, (t, j) => (j % 3 === 1 ? cream : mix(red, lite, 0.35 + 0.3 * t)), { n: 4, steps: 17 }));
    // 第1触角：細い柄の先が2本に分かれる
    const S = B.place(0.45, 0.002, z * 0.012);
    const F = [S[0] + 0.115, S[1] + 0.035, z * 0.034];
    parts.push(limb([S, F], [0.0058, 0.0045], (j) => (j % 2 ? cream : red), { n: 4, steps: 5 }));
    for (const [dx, dy, dz] of [[0.1, 0.05, 0.02], [0.085, 0.015, 0.05]]) parts.push(limb([F, [F[0] + dx, F[1] + dy, F[2] + z * dz]], [0.0034, 0.0012], (j) => (j % 2 ? cream : lite), { n: 3, steps: 5 }));
    // 歩脚5対（オスははさみを持たない）
    [[0.345, 48, 1.0], [0.295, 66, 1.12], [0.245, 88, 1.14], [0.195, 112, 1.04], [0.145, 134, 0.94]].forEach(([s, yaw, k], q) => {
      const hip = B.place(s, -0.042, z * 0.05);
      const w = yaw + 5 * (hash(q, z + 2) - 0.5);
      parts.push(...walker(hip, [[w, 4, 0.045 * k], [w, 26, 0.125 * k], [w + 4, -8, 0.056 * k], [w + 6, 0, 0.1 * k], [w + 6, 0, 0.055 * k]], [0.0135, 0.0125, 0.0115, 0.0105, 0.008, 0.0015], z,
        (g, t, i) => (g === 4 ? mix(dark, lite, 0.4) : i === 1 ? mix(cream, lite, 0.25) : t < 0.5 && g > 1 ? mix(lite, cream, 0.3) : mix(red, dark, 0.35 * hash(i, g + q))), { steps: 2 }).parts);
    });
    // 口のまわりの顎脚
    parts.push(limb([B.place(0.38, -0.05, z * 0.02), B.place(0.44, -0.05, z * 0.026), B.place(0.47, -0.03, z * 0.02)], [0.011, 0.01, 0.004], () => mix(lite, cream, 0.4), { n: 4 }));
  }
  // 尾扇：付け根は硬く濃い赤、後ろは淡くやわらかい膜
  const fan = (j, i, t) => (t < 0.35 ? mix(red, dark, 0.2) : t < 0.6 ? mix(lite, cream, i % 2 ? 0.2 : 0.35) : t < 0.8 ? mix(red, lite, 0.45) : mix(lite, cream, 0.5));
  parts.push(...tailFan(B, { s: -0.318, up: 0.012, len: 0.17, w: 0.03, thick: 0.009, drop: -0.05, fins: [[26, 0.165, 0.032, 0.03], [50, 0.16, 0.036, 0.036]], hexT: fan, hexU: fan }));
  return finish(parts);
}

/**
 * アカザエビ：前へ長くとがる額角（側歯つき）と眼の脇のとげ。黒い眼。第1脚は細長く頑丈なはさみ（稜にとげ）、第2・3脚は小さなはさみ。
 * 腹節は背の中央に稜が1本通り、左右に彫刻のような模様。側板は短い。全身が橙〜ピンク色
 */
function akazaebi(c, { solid }) {
  const org = 0xe07a55; const deep = 0xb94c30; const pink = 0xeda287; const white = 0xf8e6da; const low = 0xf3d3c2;
  const B = backbone(0.4, -0.33, 0.105, (s) => 14 * smooth(0.0, -0.3, s));
  const abd = [0.06, 0.0, -0.066, -0.13, -0.192, -0.25, -0.318];
  const st = [
    [0.4, 0.016, 0.02, 0.018, 'c'], [0.372, 0.032, 0.034, 0.032, 'c'], [0.32, 0.045, 0.047, 0.042, 'c'], [0.255, 0.052, 0.053, 0.045, 'neck'], [0.238, 0.051, 0.049, 0.045, 'c'], [0.16, 0.056, 0.055, 0.046, 'c'], [0.09, 0.055, 0.053, 0.044, 'c'], [0.064, 0.051, 0.049, 0.042, 'rim'],
    ...segments(abd, (s) => { const t = (0.06 - s) / 0.38; return [0.053 - 0.012 * t, 0.048 - 0.012 * t, 0.034 - 0.008 * t]; }, false),
  ];
  const parts = [segBody(B, st, (k, i, s, tag, j) => {
    if (k >= 6) return low;
    if (tag === 'neck') return mix(deep, org, 0.3);
    if (tag === 'edge' || tag === 'rim') return mix(white, pink, 0.35);
    if (k >= 5) return mix(pink, low, 0.5);
    if (s < 0.06) return tag === 'mid' ? mix(org, deep, k === 2 ? 0.4 : 0.12) : tag === 'rear' ? mix(org, pink, k >= 2 ? 0.75 : 0.35) : mix(org, deep, 0.25 * hash(i, j)); // 彫刻の溝は少し濃く
    return mix(mix(org, deep, 0.35 * hash(i, j)), pink, 0.15 + 0.3 * hash(j, k));
  }, { N: 12 })];
  // 額角：前へ長くのび、先が少し上がる。両脇に歯
  const R0 = B.place(0.36, 0.03, 0);
  parts.push(limb([R0, [R0[0] + 0.08, R0[1] - 0.002, 0], [R0[0] + 0.165, R0[1] + 0.02, 0]], [[0.013, 0.01], [0.009, 0.008], [0.0008, 0.0008]], (j) => (j > 2 ? white : mix(org, pink, 0.3 * j)), { n: 5, steps: 6 }));
  for (const z of [-1, 1]) {
    for (const [dx, dy] of [[0.045, 0.002], [0.085, 0.004], [0.118, 0.012]]) parts.push(spike(solid, [R0[0] + dx, R0[1] + dy, z * 0.007], [1, 0.25, z * 0.8], 0.004, 0.018, white));
    // 甲のとげ：眼の脇・頸溝の前・背の両脇の稜
    for (const [s, deg, h] of [[0.352, 42, 0.026], [0.335, 72, 0.022], [0.31, 26, 0.02], [0.275, 22, 0.02], [0.272, 58, 0.016], [0.222, 16, 0.014], [0.17, 16, 0.013], [0.118, 16, 0.012], [0.19, 48, 0.011], [0.13, 48, 0.011]]) { const { p, n } = onSeg(B, st, s, deg, z); parts.push(spike(solid, p, [n[0] + 0.9 * Math.hypot(...n), n[1], n[2]], 0.0046, h, white)); }
    abd.slice(0, -1).forEach((a, q) => parts.push(pleuron(solid, B, a - 0.032, -0.008, 0.05 - q * 0.002, z, 0.04 - q * 0.002, 0.021, q % 2 ? mix(org, pink, 0.4) : mix(pink, white, 0.2), 0.2)));
    // 眼：大きく黒い
    parts.push(...stalkEye(solid, B.place(0.372, 0.012, z * 0.02), B.place(0.392, 0.018, z * 0.041), 0.0175, 0x14100f, pink));
    // 触角鱗片・第2触角・第1触角
    parts.push(limb([B.place(0.37, -0.008, z * 0.03), B.place(0.42, -0.004, z * 0.044), B.place(0.47, 0.004, z * 0.046)], [[0.013, 0.004], [0.013, 0.004], [0.002, 0.001]], () => mix(pink, white, 0.3), { n: 4 }));
    const T = B.place(0.425, -0.012, z * 0.036);
    parts.push(limb([B.place(0.37, -0.012, z * 0.03), T], [0.009, 0.0066], () => org, { n: 5 }));
    parts.push(whip([T, [T[0] + 0.12, T[1] + 0.06, z * 0.15], [T[0] + 0.17, T[1] + 0.12, z * 0.36], [T[0] + 0.03, T[1] + 0.15, z * 0.56], [T[0] - 0.22, T[1] + 0.12, z * 0.64]], 0.0052, 0.0016, (t) => mix(deep, pink, 0.3 + 0.5 * t), { n: 4, steps: 15 }));
    const F = B.place(0.44, 0.006, z * 0.013);
    for (const [dx, dy, dz] of [[0.13, 0.055, 0.03], [0.12, 0.02, 0.055]]) parts.push(limb([F, [F[0] + dx, F[1] + dy, F[2] + z * dz]], [0.0034, 0.001], () => org, { n: 3 }));
    // 第1脚：細長いはさみ。左右はほぼ同じ
    const A = [B.place(0.31, -0.036, z * 0.034)];
    for (const [yaw, pit, l] of [[44, -4, 0.05], [38, 14, 0.16], [12, -4, 0.066]]) A.push(go(A.at(-1), dir(yaw, pit, z), l));
    const skin = (q) => (j, i, t) => (i % 3 === 0 ? mix(pink, white, 0.25) : mix(org, deep, 0.3 * hash(i, j + q)));
    parts.push(limb([A[0], A[1]], [0.0135, 0.0135], skin(0), { n: 6 }), limb([A[1], go(A[1], dir(38, 14, z), 0.08), A[2]], [0.013, 0.016, 0.0165], skin(1), { n: 6, steps: 4 }), limb([A[2], A[3]], [0.0155, 0.019], skin(2), { n: 6, steps: 3 }));
    const hand = dir(-3, -9, z);
    parts.push(...chela(A[3], hand, [0, 1, z * 1.2], { palm: 0.18, finger: 0.155, r: [[0.0155, 0.017], [0.018, 0.022], [0.016, 0.021]], gape: 0.2, curve: 0.18, n: 6, steps: 5,
      hexFn: (j, i) => (i % 3 === 0 ? mix(pink, white, 0.35) : mix(org, deep, 0.28 * hash(i, j))), tip: (t) => (t > 0.7 ? white : t > 0.35 ? org : mix(pink, white, 0.4)) }));
    for (let m = 0; m < 5; m++) for (const e of [-1, 1]) { const p = go(A[3], hand, 0.03 + m * 0.034); parts.push(spike(solid, [p[0], p[1] + 0.008, p[2] + e * 0.0155], [0.6, 0.45, e], 0.0036, 0.012, white)); }
    for (let m = 0; m < 3; m++) parts.push(spike(solid, go(go(A[1], dir(38, 14, z), 0.05 + m * 0.045), [0, 1, 0], 0.0145), [0.6, 1, 0], 0.0038, 0.014, white));
    // 第2・3脚（小さなはさみ）と第4・5脚
    [[0.27, 58, 0.94, 1], [0.23, 78, 1.0, 1], [0.185, 104, 1.02, 0], [0.14, 130, 0.96, 0]].forEach(([s, yaw, k, pinch], q) => {
      const hip = B.place(s, -0.036, z * 0.034);
      const { P, parts: g } = walker(hip, [[yaw, 2, 0.035 * k], [yaw, 28, 0.115 * k], [yaw + 4, -6, 0.05 * k], [yaw + 6, 0, 0.085 * k], [yaw + 6, 0, 0.045 * k]], [0.0082, 0.0076, 0.0068, 0.0062, 0.0052, 0.001], z,
        (m, t, i) => (m === 4 ? white : t > 0.6 ? mix(pink, white, 0.4) : mix(org, pink, 0.2 + 0.3 * hash(i, m + q))), { n: 4 });
      parts.push(...g);
      if (pinch) parts.push(limb([P[4], [P[5][0] + 0.014, P[5][1] + 0.012, P[5][2]]], [0.0042, 0.0008], () => white, { n: 3 }));
    });
    parts.push(limb([B.place(0.33, -0.042, z * 0.014), B.place(0.4, -0.05, z * 0.02), B.place(0.43, -0.03, z * 0.016)], [0.0075, 0.007, 0.003], () => pink, { n: 4 }));
  }
  // 腹の背の中央を通る稜
  abd.slice(0, -1).forEach((a) => { const { p } = onSeg(B, st, a - 0.008, 0, 1); parts.push(spike(solid, p, B.vec(a, -1, 0.22), 0.0062, 0.056, mix(white, pink, 0.35), 4)); });
  const fan = (j, i, t) => (t < 0.3 ? mix(org, deep, 0.25) : t < 0.75 ? mix(org, pink, i % 2 ? 0.2 : 0.55) : mix(pink, white, 0.6));
  parts.push(...tailFan(B, { s: -0.316, up: 0.008, len: 0.15, w: 0.025, thick: 0.008, drop: -0.04, fins: [[24, 0.15, 0.025, 0.024], [46, 0.15, 0.029, 0.028]], hexT: fan, hexU: fan }));
  return finish(parts);
}

const KINDS = { iseebi, akazaebi };
export const lobsterSpecies = (c, helpers) => KINDS[c.id]?.(c, helpers) ?? null;
