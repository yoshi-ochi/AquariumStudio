import { mix, smooth } from './creatureKit.js';
import { hash, dir, go, limb, spike, stalkEye, chela, finish } from './creatureArthro.js';
import { backbone, segBody, onSeg, pleuron, tailFan, walker, whip } from './creatureLobsterKit.js';

/** オトヒメエビ・サクラエビ（第46弾。参照なし型）。体長を 1 とし、+X が頭。出典の表は docs/model/creature.md の第46弾。 */

const RED = 0xc4262a;
const WHITE = 0xf6f1ea;

/**
 * オトヒメエビ：第3脚がとても大きなはさみ（断面は四角、稜にとげ、赤白の帯が4本ずつ）。白い触角が6本（第1触角の2対と第2触角の1対）。
 * 体は小さなとげで覆われ、頭・腹の中ほど・尾扇に赤い帯。第1・2脚は細く短く、第4・5脚は細く長い。海底に立つ（y = 0）
 */
function otohime(c, { solid }) {
  const clear = 0xefe6de; const deep = 0x9c1a20; const blue = 0x4a62b8;
  const B = backbone(0.36, -0.3, 0.2, (s) => -6 + 26 * smooth(0.0, -0.1, s) + 16 * smooth(-0.12, -0.3, s));
  const abd = [0.06, 0.005, -0.055, -0.125, -0.18, -0.225, -0.295];
  // 帯：頭胸甲の中ほど、腹の第3節、尾の側
  const zone = (s) => (s > 0.31 ? WHITE : s > 0.17 ? RED : s > 0.12 ? WHITE : s > -0.05 ? clear : s > -0.125 ? RED : s > -0.175 ? WHITE : s > -0.24 ? clear : RED);
  const st = [
    [0.36, 0.02, 0.026, 0.024, ''], [0.31, 0.044, 0.05, 0.042, ''], [0.24, 0.058, 0.066, 0.05, ''], [0.17, 0.063, 0.071, 0.052, ''], [0.12, 0.062, 0.07, 0.05, ''], [0.075, 0.056, 0.064, 0.046, ''],
    ...abd.slice(0, -1).flatMap((a, q) => {
      const d = a - abd[q + 1]; const w = [0.056, 0.058, 0.058, 0.05, 0.043, 0.036][q]; const h = w * 1.12;
      return [[a, w * 0.94, h * 0.92, h * 0.72, ''], [a - d * 0.5, w, h, h * 0.72, ''], [a - d * 0.985, w * 1.02, h * 1.03, h * 0.7, '']];
    }),
  ];
  const parts = [segBody(B, st, (k, i, s, tag, j) => {
    const b = zone(s);
    if (k >= 5) return b === RED ? mix(RED, WHITE, 0.45) : WHITE;
    return b === RED ? mix(RED, deep, 0.4 * hash(i, j)) : mix(b, 0xe0c4b4, 0.25 * hash(j, i));
  }, { N: 12 })];
  for (let q = 0; q < 46; q++) { // 体を覆う小さなとげ（前へ傾く）
    const s = 0.32 - (q / 46) * 0.56;
    const deg = 8 + ((q * 47) % 88);
    const { p, n } = onSeg(B, st, s, deg, q % 2 ? 1 : -1);
    const m = Math.hypot(...n);
    parts.push(spike(solid, p, [n[0] + 0.7 * m, n[1], n[2]], 0.0052, 0.017, zone(s) === RED ? mix(RED, WHITE, 0.35) : mix(WHITE, RED, 0.18)));
  }
  // 額角：甲の長さより少し短く、上に歯が並ぶ
  const R0 = B.place(0.325, 0.036, 0);
  parts.push(limb([R0, [R0[0] + 0.07, R0[1] + 0.006, 0], [R0[0] + 0.135, R0[1] + 0.022, 0]], [[0.006, 0.012], [0.004, 0.008], [0.0006, 0.0008]], () => mix(WHITE, RED, 0.12), { n: 4, steps: 4 }));
  for (let m = 0; m < 6; m++) parts.push(spike(solid, [R0[0] + 0.012 + m * 0.018, R0[1] + 0.009 + m * 0.0012, 0], [0.8, 1, 0], 0.0036, 0.013, mix(WHITE, RED, 0.2)));
  // 腕の帯：節をまたいで赤4・白4
  const banded = (t0, t1) => (j, i, t) => { const u = t0 + (t1 - t0) * t; const r = Math.floor(u * 8) % 2 === 1; return r ? mix(RED, deep, 0.35 * hash(i, j)) : mix(WHITE, 0xe4d2c6, 0.3 * hash(j, i)); };
  for (const z of [-1, 1]) {
    abd.slice(0, 5).forEach((a, q) => parts.push(pleuron(solid, B, a - 0.028, -0.012, 0.05 - q * 0.0035, z, 0.042 - q * 0.002, 0.021, zone(a - 0.028) === RED ? mix(RED, WHITE, 0.15) : WHITE, 0.15)));
    parts.push(...stalkEye(solid, B.place(0.34, 0.012, z * 0.014), B.place(0.366, 0.022, z * 0.036), 0.0135, 0x16110f, WHITE));
    // 白い触角6本：第1触角が2本ずつ、第2触角が1本ずつ。体より長い
    const S = B.place(0.355, 0.006, z * 0.012);
    const F = [S[0] + 0.055, S[1] + 0.014, z * 0.022];
    parts.push(limb([S, F], [0.0072, 0.0056], () => WHITE, { n: 4 }));
    for (const [a, b, d] of [[[0.18, 0.17, 0.1], [0.3, 0.42, 0.26], [0.2, 0.66, 0.46]], [[0.22, 0.1, 0.16], [0.42, 0.24, 0.42], [0.46, 0.33, 0.74]]]) parts.push(whip([F, ...[a, b, d].map(([x, y, w]) => [F[0] + x, F[1] + y, z * (0.02 + w)])], 0.0052, 0.0019, () => WHITE, { n: 3, steps: 11 }));
    const T = B.place(0.36, -0.012, z * 0.04);
    parts.push(limb([B.place(0.32, -0.012, z * 0.032), T], [0.0095, 0.0075], () => WHITE, { n: 5 }));
    parts.push(limb([T, go(T, [0.9, 0.05, z * 0.35], 0.05), go(T, [0.95, 0.1, z * 0.25], 0.1)], [[0.014, 0.004], [0.013, 0.004], [0.002, 0.001]], () => mix(WHITE, RED, 0.2), { n: 4 })); // 触角鱗片
    parts.push(whip([T, [T[0] + 0.14, T[1] + 0.06, z * 0.24], [T[0] + 0.14, T[1] + 0.12, z * 0.54], [T[0] - 0.12, T[1] + 0.13, z * 0.86]], 0.0056, 0.0019, () => WHITE, { n: 3, steps: 12 }));
    // 第3脚：大きなはさみ。外へ張り、前へ伸ばして構える
    const A = [B.place(0.17, -0.036, z * 0.044)];
    const arm = [[62, 6, 0.07], [66, 34, 0.17], [30, 8, 0.17]];
    for (const [yaw, pit, l] of arm) A.push(go(A.at(-1), dir(yaw, pit, z), l));
    const box = { n: 4, box: 1 };
    parts.push(limb([A[0], A[1]], [0.015, 0.015], () => mix(blue, WHITE, 0.15), { n: 5 }));
    parts.push(limb([A[1], A[2]], [0.0165, 0.021], banded(0, 0.25), { ...box, steps: 5 }));
    parts.push(limb([A[2], A[3]], [0.019, 0.027], banded(0.25, 0.5), { ...box, steps: 5 }));
    const hand = dir(6, 12, z);
    const palm = 0.225;
    parts.push(...chela(A[3], hand, [0, 1, z * 0.9], { palm, finger: 0.15, r: [[0.022, 0.025], [0.029, 0.036], [0.026, 0.034]], gape: 0.26, curve: 0.25, n: 6, steps: 5, hexFn: banded(0.5, 0.875), tip: (t) => (t > 0.45 ? WHITE : mix(RED, deep, 0.2)) }));
    // 稜に並ぶとげ
    const row = (a, b, r, n0) => { for (let m = 0; m < n0; m++) { const t = (m + 0.5) / n0; const p = a.map((v, i) => v + (b[i] - v) * t); const u = p.map((v, i) => (b[i] - a[i])); const l = Math.hypot(...u); for (const [y, w] of [[1, 0.5], [0.25, 1]]) { const n = [-u[2] / l * w * z, y, u[0] / l * w * z]; parts.push(spike(solid, go(p, n.map((v) => v / Math.hypot(...n)), r), n.map((v, i) => v + (u[i] / l) * 0.8), 0.0045, 0.018, mix(WHITE, RED, 0.25))); } } };
    row(A[1], A[2], 0.0165, 3); row(A[2], A[3], 0.021, 4); row(A[3], go(A[3], hand, palm), 0.029, 5);
    // 第1・2脚：細く短く、先は小さなはさみ
    for (const [s, yaw, k] of [[0.26, 24, 0.85], [0.225, 38, 1.05]]) {
      const P = [B.place(s, -0.04, z * 0.03)];
      for (const [y, pit, l] of [[yaw, -20, 0.1], [yaw, 20, 0.09], [yaw - 14, -6, 0.1]]) P.push(go(P.at(-1), dir(y, pit, z), l * k));
      parts.push(limb(P, [0.0058, 0.005, 0.0042, 0.001], (j) => (j === 0 ? mix(blue, WHITE, 0.4) : WHITE), { n: 4, steps: 7 }));
    }
    // 第4・5脚：細く、第3脚とほぼ同じ長さ
    [[0.125, 96, 1.0], [0.09, 124, 1.0]].forEach(([s, yaw, k], q) => parts.push(...walker(B.place(s, -0.04, z * 0.036), [[yaw, 4, 0.03 * k], [yaw, 20, 0.18 * k], [yaw + 4, -28, 0.15 * k], [yaw + 6, 0, 0.19 * k], [yaw + 6, 0, 0.035 * k]], [0.009, 0.0068, 0.0058, 0.005, 0.0042, 0.001], z,
      (g, t) => (g === 0 ? mix(blue, WHITE, 0.2) : g === 1 && t < 0.3 ? mix(blue, WHITE, 0.6) : mix(WHITE, RED, t > 0.85 ? 0.3 : 0.04)), { n: 4 }).parts));
    for (let q = 0; q < 5; q++) parts.push(limb([B.place(abd[q] - 0.03, -0.036, z * 0.02), B.place(abd[q] - 0.045, -0.085 + q * 0.004, z * 0.026)], [[0.012, 0.004], [0.006, 0.003]], () => mix(WHITE, blue, 0.15), { n: 4 })); // 腹肢
  }
  const fan = (j, i, t) => (t < 0.62 ? mix(RED, deep, 0.3 * hash(i, j)) : t < 0.82 ? WHITE : mix(WHITE, RED, 0.12));
  parts.push(...tailFan(B, { s: -0.292, up: 0.008, len: 0.14, w: 0.017, thick: 0.007, drop: 0.12, fins: [[20, 0.145, 0.021, 0.016], [40, 0.145, 0.024, 0.02]], hexT: fan, hexU: fan }));
  return { parts: finish(parts), mode: 3 };
}

/**
 * サクラエビ：左右に平たい細い体、短い額角、体より長い第2触角（途中で折れ曲がる）。第2・3脚は小さなはさみ、第4・5脚はごく短い。
 * 透きとおる体に、頭胸甲の脇・口のまわり・尾の赤い色素。腹の側に小さな発光器（約160個。モデルは目立つ所だけを赤い点で表す）
 */
function sakuraebi(c, { solid }) {
  const pink = 0xf0b0a6; const rose = 0xdf6a64; const red = 0xcc3f40; const glass = 0xf7d9d0;
  const B = backbone(0.4, -0.34, 0.02, (s) => -8 * smooth(0.0, 0.4, s) + 20 * smooth(-0.02, -0.16, s) - 14 * smooth(-0.2, -0.34, s));
  const abd = [0.1, 0.045, -0.02, -0.085, -0.142, -0.195, -0.335];
  const st = [
    [0.4, 0.01, 0.016, 0.02, 'c'], [0.36, 0.024, 0.034, 0.042, 'c'], [0.29, 0.034, 0.05, 0.062, 'c'], [0.2, 0.038, 0.058, 0.066, 'c'], [0.13, 0.037, 0.057, 0.058, 'c'],
    ...abd.slice(0, -1).flatMap((a, q) => { const d = a - abd[q + 1]; const w = [0.035, 0.034, 0.032, 0.028, 0.025, 0.02][q]; const h = [0.056, 0.055, 0.051, 0.045, 0.039, 0.032][q]; return [[a, w * 0.93, h * 0.94, h * 0.86, 'a'], [a - d * 0.95, w, h, h * 0.82, q === 5 ? 'tail' : 'edge']]; }),
  ];
  const parts = [segBody(B, st, (k, i, s, tag, j) => {
    if (tag === 'c') return s > 0.33 ? mix(rose, red, k >= 3 ? 0.7 : 0.2) : k >= 2 && k <= 3 ? mix(rose, red, 0.5 * hash(i, j)) : mix(pink, glass, 0.3); // 甲の脇と口のまわりに赤い色素
    if (s < -0.3) return mix(rose, red, 0.4);
    if (tag === 'edge') return mix(rose, pink, 0.35);
    return k >= 4 ? mix(pink, rose, 0.45) : mix(glass, pink, 0.35 + 0.4 * hash(i, j));
  }, { N: 10, pow: 1 })];
  parts.push(spike(solid, B.place(0.372, 0.03, 0), [1, 0.35, 0], 0.006, 0.035, rose, 4)); // 短い額角
  for (const z of [-1, 1]) {
    parts.push(...stalkEye(solid, B.place(0.375, 0.006, z * 0.01), B.place(0.42, 0.018, z * 0.03), 0.0155, 0x181214, pink));
    // 発光器：腹の側に並ぶ赤い点
    for (let q = 0; q < 9; q++) { const s = 0.3 - q * 0.066; const { p, n } = onSeg(B, st, s, 118 + 14 * (q % 2), z, { pow: 1 }); parts.push(spike(solid, p, n, 0.0052, 0.003, red, 4)); }
    abd.slice(0, 5).forEach((a, q) => parts.push(pleuron(solid, B, a - 0.028, -0.026 + q * 0.002, 0.029 - q * 0.002, z, 0.034, 0.024, mix(pink, rose, 0.4), 0.1)));
    // 第1触角（短い）・触角鱗片・第2触角（前へ出てから折れ、体の脇を後ろへ流れる）
    const S = B.place(0.4, -0.002, z * 0.014);
    parts.push(limb([S, [S[0] + 0.07, S[1] + 0.004, z * 0.02], [S[0] + 0.17, S[1] + 0.03, z * 0.05]], [0.0062, 0.0045, 0.0008], (j) => mix(pink, rose, j * 0.15), { n: 4, steps: 5 }));
    parts.push(limb([B.place(0.385, -0.018, z * 0.02), B.place(0.44, -0.018, z * 0.03), B.place(0.5, -0.012, z * 0.03)], [[0.004, 0.012], [0.004, 0.013], [0.001, 0.005]], () => mix(glass, rose, 0.35), { n: 4 }));
    const T = B.place(0.41, -0.026, z * 0.026);
    parts.push(whip([T, [T[0] + 0.12, T[1] - 0.01, z * 0.1], [T[0] + 0.17, T[1] - 0.012, z * 0.2]], 0.0048, 0.0034, () => rose, { n: 3, steps: 6 }));
    parts.push(whip([[T[0] + 0.17, T[1] - 0.012, z * 0.2], [T[0] - 0.02, T[1] + 0.03, z * 0.27], [T[0] - 0.42, T[1] + 0.05, z * 0.3], [T[0] - 0.95, T[1] - 0.02, z * 0.25]], 0.0034, 0.0014, (t) => mix(rose, pink, t), { n: 3, steps: 9 }));
    // 脚：第1〜3脚を前下へ伸ばして、かごの形にする。第4・5脚は短い
    [[0.27, 0.22, 44], [0.235, 0.27, 58], [0.2, 0.3, 70], [0.165, 0.11, 88], [0.14, 0.075, 100]].forEach(([s, l, pit], q) => {
      const P = [B.place(s, -0.052, z * 0.018)];
      for (const [a, k] of [[pit, 0.42], [pit - 34, 0.33], [pit + 14, 0.25]]) P.push(go(P.at(-1), dir(14, -a, z), l * k));
      parts.push(limb(P, [0.0062, 0.005, 0.0038, 0.0008], (j) => mix(pink, rose, j % 2 ? 0.5 : 0.15), { n: 3, steps: 4 }));
      if (q === 1 || q === 2) parts.push(spike(solid, P[3], dir(24, -pit + 20, z), 0.003, 0.02, rose));
    });
    // 腹肢5対：泳ぐための平たいあし
    for (let q = 0; q < 5; q++) { const a = B.place(abd[q] - 0.03, -0.044 + q * 0.004, z * 0.016); const b = [a[0] - 0.012 - q * 0.004, a[1] - 0.062 + q * 0.003, a[2] + z * 0.006]; const c0 = [b[0] - 0.02, b[1] - 0.062, b[2] + z * 0.004]; parts.push(limb([a, b, c0], [[0.003, 0.012], [0.003, 0.01], [0.001, 0.003]], (j) => (j ? mix(glass, rose, 0.3) : pink), { n: 4, steps: 2 })); }
  }
  const fan = (j, i, t) => (t < 0.4 ? mix(rose, red, 0.6) : mix(rose, glass, (t - 0.4) * 1.1));
  parts.push(...tailFan(B, { s: -0.33, up: 0.004, len: 0.1, w: 0.011, thick: 0.007, drop: 0.02, fins: [[12, 0.13, 0.014, 0.01], [27, 0.15, 0.018, 0.014]], hexT: fan, hexU: fan }));
  return { parts: finish(parts), mode: 3 };
}

const KINDS = { otohime, sakuraebi };
export const shrimpSpecies = (c, helpers) => KINDS[c.id]?.(c, helpers) ?? null;
