import { mix, smooth } from '../creatureKit.js';
import { hash, dir, go, table, limb, spike, stalkEye, finish, legTag } from '../creatureArthro.js';
import { backbone, segBody, walker, whip } from '../creatureLobsterKit.js';
import { sideLegs } from '../creatureCrabKit.js';
import { orient } from '../creaturePaint.js';
import { claw, reach, joint, stripe } from './kit75.js';
import { reliefBody, bump, lineDist } from './kit76.js';

/**
 * ヤシガニ Birgus latro（第76弾。参照なし型）。体長（額角の先 → 曲げた腹の後ろの端）を 1 とし、+X が頭、地面が y = 0。
 *
 * | 項目 | 値 | 出典（推＝推定、△＝Gemini の調査だけ） |
 * | 大きさ | 体長 40cm まで、甲幅 20cm まで、脚を広げて 0.91m 以上（1 : 0.5 : 2.3） | en.wikipedia |
 * | はさみ | 左が右より大きい | en.wikipedia |
 * | 第2・第3脚 | 大きく力強く、先がとがる。第2脚が最も長い△ | en.wikipedia |
 * | 第4脚 | 小さく、先が小さなはさみ | en.wikipedia |
 * | 第5脚 | とても小さく、甲の下に隠れる（モデルは作らない） | en.wikipedia |
 * | 腹 | 背板が硬くなり、体の下へ曲がる。中間の4節の幅広い背板と、脇の小さな板。下の面は柔らかい膜△ | en.wikipedia・△（McLaughlin & Lemaitre 1997） |
 * | 甲 | 前は狭く、後ろの鰓域が大きくふくらむ。額角は小さな三角形 | △（Drew ら 2010） |
 * | 眼 | 側扁した眼柄。第1触角は眼より前へ長く伸びる | △（Drew ら 2010・Krieger ら 2010） |
 * | 色 | 橙赤〜青紫。青が多い | en.wikipedia |
 * | はさみの長さ（左 0.4・右 0.32）と高さ、甲の前後の幅の比（0.28 : 0.48）、脚の節の比、淡い斑 | ― | 推 |
 */
const VIOLET = 0x403f68; const DEEP = 0x201f38; const BLUE = 0x525d8c; const RUST = 0xa4583a; const SKIN = 0x8a5648; const PALE = 0xd9a887; const TIP = 0x1f1a24; const TOOTH = 0xe9dcc6;

// 左（大きい側）：高く厚い掌、短い指
const BIG = [[0, -0.08, 0.08, 0.07], [0.07, -0.17, 0.18, 0.12], [0.2, -0.25, 0.27, 0.17], [0.36, -0.28, 0.29, 0.18], [0.5, -0.27, 0.22, 0.165], [0.58, -0.25, 0.03, 0.14], [0.72, -0.205, -0.02, 0.105], [0.87, -0.12, -0.012, 0.066], [1, 0.0, 0.035, 0.014]];
const BIG_D = [[-0.05, -0.085, 0.085, 0.1], [0.07, -0.1, 0.105, 0.105], [0.22, -0.085, 0.09, 0.088], [0.37, -0.075, 0.045, 0.058], [0.49, -0.075, -0.03, 0.012]];
// 右：細め
const SMALL = [[0, -0.075, 0.075, 0.065], [0.07, -0.14, 0.15, 0.1], [0.2, -0.195, 0.205, 0.135], [0.35, -0.21, 0.21, 0.14], [0.47, -0.205, 0.15, 0.125], [0.54, -0.19, 0.015, 0.105], [0.7, -0.15, -0.02, 0.078], [0.87, -0.088, -0.008, 0.048], [1, 0.0, 0.025, 0.01]];
const SMALL_D = [[-0.05, -0.07, 0.07, 0.08], [0.07, -0.078, 0.08, 0.082], [0.24, -0.064, 0.068, 0.066], [0.41, -0.058, 0.032, 0.042], [0.54, -0.06, -0.025, 0.009]];

export function yashigani(c, { solid }) {
  const Y = 0.337;
  const parts = [];
  const tags = [];

  // ---- 頭胸甲：前の盾は狭く、頸溝の後ろで鰓域が左右へふくらむ ----
  const CERV = [[0.215, 0], [0.225, 0.06], [0.262, 0.115], [0.3, 0.16]]; // 頸溝
  const CARD = [[0.2, 0.052], [0.1, 0.036], [-0.02, 0.046], [-0.08, 0.06]]; // 鰓域と心域の境
  const groove = (x, z) => Math.max(Math.exp(-((lineDist(x, Math.abs(z), CERV) / 0.017) ** 2)), 0.85 * Math.exp(-((lineDist(x, Math.abs(z), CARD) / 0.014) ** 2)));
  const relief = (x, z) => 0.03 * bump(x, Math.abs(z), 0.07, 0.135, 0.11, 0.07) + 0.014 * bump(x, z, 0.34, 0, 0.07, 0.07) + 0.008 * bump(x, z, 0.1, 0, 0.07, 0.03) - 0.02 * groove(x, z);
  const shell = reliefBody([
    [0.5, Y + 0.022, 0.004, 0.004, 0.004], [0.475, Y + 0.018, 0.02, 0.014, 0.02], [0.448, Y + 0.01, 0.036, 0.03, 0.05], [0.436, Y + 0.005, 0.05, 0.045, 0.1], [0.405, Y, 0.07, 0.07, 0.124], [0.36, Y, 0.088, 0.09, 0.136], [0.31, Y, 0.097, 0.105, 0.14],
    [0.268, Y, 0.1, 0.112, 0.142], [0.235, Y, 0.1, 0.115, 0.15], [0.205, Y, 0.103, 0.118, 0.176], [0.16, Y, 0.108, 0.12, 0.21], [0.105, Y, 0.112, 0.122, 0.234], [0.045, Y, 0.112, 0.122, 0.24], [-0.015, Y, 0.106, 0.118, 0.228], [-0.06, Y, 0.094, 0.11, 0.2], [-0.09, Y, 0.075, 0.1, 0.16],
  ], { N: 24, relief, hexFn: (x, z, up, i, j) => {
    if (up < -0.25) return mix(SKIN, PALE, 0.25 + 0.2 * hash(i, j));
    if (up < 0.05) return mix(VIOLET, RUST, 0.6);
    const base = mix(mix(VIOLET, BLUE, 0.55 * bump(x, Math.abs(z), 0.08, 0.13, 0.1, 0.07) + 0.2 * hash(i, j)), RUST, x > 0.3 ? 0.18 : 0.06);
    return base;
  } });
  // 溝の線：頸溝（横）と、鰓域と心域の境（縦）
  const [cx, cz] = [table(CERV.map(([x, z]) => [z, x])), table([...CARD].reverse())];
  const line = stripe(shell.g, (p) => p.x - cx(Math.abs(p.z))[0], 0.0048, DEEP, (p) => p.y > Y + 0.02 && Math.abs(p.z) < 0.15, 0);
  parts.push(stripe(line, (p) => Math.abs(p.z) - cz(p.x)[0], 0.0042, DEEP, (p) => p.y > Y + 0.03 && p.x < 0.205 && p.x > -0.085, 0));
  // 淡い小さないぼ：鰓域と盾の上
  for (const s of [-1, 1]) for (const [x, deg, r] of [[0.15, 48, 1], [0.12, 34, 1.1], [0.09, 60, 1.1], [0.06, 42, 1.2], [0.03, 56, 1.1], [0.01, 36, 1], [-0.03, 50, 1], [0.37, 34, 0.9], [0.33, 52, 0.9], [0.3, 26, 0.9]]) {
    const { p, n } = shell.at(x, deg, s);
    parts.push(spike(solid, go(p, n, -0.003), n, 0.0075 * r, 0.009 * r, mix(VIOLET, PALE, 0.62), 5));
  }

  // ---- 腹：幅の広い背板4枚を重ね、下へ曲げる ----
  const B = backbone(-0.03, -0.56, Y + 0.004, (s) => 6 + 162 * smooth(-0.06, -0.55, s));
  const W = (s) => { const t = (-0.03 - s) / 0.53; return [0.19 + 0.034 * Math.sin(Math.PI * Math.min(1, t * 1.25)) - 0.1 * smooth(0.55, 1, t), 0.108 + 0.02 * Math.sin(Math.PI * Math.min(1, t * 1.3)) - 0.05 * smooth(0.55, 1, t), 0.11 - 0.055 * smooth(0.3, 1, t)]; };
  const edge = [-0.055, -0.1, -0.19, -0.28, -0.365, -0.44, -0.5];
  const st = [[-0.03, 0.15, 0.08, 0.1, 'soft']];
  edge.slice(0, -1).forEach((a, q) => {
    const d = a - edge[q + 1];
    const [w, t, b] = W(a - d / 2);
    st.push([a, w * 0.95, t * 0.9, b, `p${q}`], [a - d * 0.12, w * 1.0, t, b * 1.02, `p${q}`], [a - d * 0.72, w * 1.03, t * 1.05, b * 1.02, 'lip'], [a - d * 0.8, w * 0.95, t * 0.91, b, 'soft']);
  });
  st.push([-0.5, 0.1, 0.06, 0.05, 'end'], [-0.55, 0.06, 0.035, 0.03, 'end']);
  parts.push(segBody(B, st, (k, i, s, tag, j) => {
    if (k >= 6) return mix(SKIN, PALE, 0.15 + 0.25 * hash(i, j)); // 下の面は柔らかい膜
    if (tag === 'soft' || tag === 'lip') return mix(SKIN, RUST, 0.45);
    if (k === 5) return mix(SKIN, VIOLET, 0.3);
    return mix(mix(VIOLET, BLUE, 0.2 + 0.3 * hash(j, k)), DEEP, k === 0 ? 0 : 0.12);
  }, { N: 18, pow: 0.8 }));

  // ---- 眼・触角 ----
  for (const s of [-1, 1]) {
    parts.push(...stalkEye(solid, [0.425, Y + 0.02, s * 0.05], [0.482, Y + 0.05, s * 0.062], 0.0165, 0x1a0f10, 0xb0503a));
    // 第1触角：長い柄が前へ伸び、先で曲がって下を向く
    const E = [0.63, Y + 0.075, s * 0.05];
    parts.push(limb([[0.43, Y - 0.012, s * 0.03], [0.53, Y + 0.06, s * 0.04], E], [0.0095, 0.007, 0.006], () => mix(VIOLET, RUST, 0.5), { n: 4, steps: 5 }));
    parts.push(limb([E, [E[0] + 0.035, E[1] - 0.012, E[2] + s * 0.004], [E[0] + 0.045, E[1] - 0.05, E[2] + s * 0.006]], [[0.006, 0.0075], [0.007, 0.01], [0.002, 0.002]], () => RUST, { n: 4, steps: 4 }));
    // 第2触角：太い柄と長い鞭
    const T = [0.535, Y + 0.005, s * 0.105];
    parts.push(limb([[0.415, Y - 0.012, s * 0.085], [0.48, Y - 0.006, s * 0.1], T], [0.019, 0.017, 0.011], (j) => mix(VIOLET, RUST, 0.25 + 0.15 * j), { n: 5, steps: 4 }));
    parts.push(whip([T, [0.62, Y + 0.075, s * 0.15], [0.64, Y + 0.17, s * 0.25], [0.55, Y + 0.23, s * 0.37]], 0.0075, 0.0018, (t) => mix(RUST, PALE, 0.4 * t), { n: 4, steps: 10 }));
    // 口のふた（第3顎脚）
    parts.push(limb([[0.33, Y - 0.1, s * 0.045], [0.42, Y - 0.095, s * 0.05], [0.465, Y - 0.05, s * 0.032]], [[0.026, 0.024], [0.024, 0.022], [0.01, 0.01]], () => mix(SKIN, VIOLET, 0.35), { n: 5, steps: 4 }));
  }

  // ---- 第2・第3脚：太く長い。関節は赤褐色、先は黒い ----
  const skin = (m, t, low, i, key, j) => {
    if (m === 4 && t > 0.62) return TIP;
    if (low) return mix(SKIN, VIOLET, 0.35);
    if (m > 0 && (t > 0.86 || t < 0.1)) return mix(RUST, VIOLET, 0.2);
    return mix(mix(VIOLET, BLUE, 0.6 * hash(key + j, i)), RUST, 0.12);
  };
  const walk = sideLegs({
    legs: [[0.24, 0.135, 52, 27, 1.04], [0.13, 0.185, 88, 27, 1]], y: Y - 0.07, reach: 0.72, n: 6,
    seg: [0.075, 0.26, 0.14, 0.235, 0.155], rings: [2, 5, 4, 5, 4],
    thick: [[[0.044, 0.052], [0.044, 0.058]], [[0.04, 0.054], [0.048, 0.077], [0.044, 0.062]], [[0.039, 0.048], [0.048, 0.063], [0.043, 0.055]], [[0.038, 0.046], [0.041, 0.052], [0.03, 0.036]], [[0.028, 0.033], [0.021, 0.024], [0.0025, 0.0025]]],
    hexFn: skin, dactyl: -10,
  });
  parts.push(...walk.parts);
  tags.push(...walk.tags);
  // ---- 第4脚：短く細い。先は小さなはさみ ----
  for (const s of [-1, 1]) {
    const hip = [0.02, Y - 0.085, s * 0.185];
    const { P, parts: g } = walker(hip, [[116, 0, 0.05], [118, 12, 0.15], [122, -14, 0.085], [124, 0, 0.18], [124, 0, 0.095]], [0.029, 0.028, 0.026, 0.024, 0.019, 0.003], s, (m, t, i) => skin(m, t * (m === 4 ? 0.7 : 1), i === 4, i, 60 + m, 1), { n: 5, steps: 4 });
    g.push(limb([go(P[4], [0, 1, 0], 0.006), go(P[4], [P[5][0] - P[4][0] + 0.02, P[5][1] - P[4][1] + 0.022, P[5][2] - P[4][2]], 0.92)], [0.014, 0.002], () => RUST, { n: 4 }));
    parts.push(...g);
    for (const p of g) tags.push(legTag(p, s > 0 ? 2 : 3, hip, 0.36));
  }

  // ---- はさみ脚：左（−Z）が大きい ----
  for (const s of [-1, 1]) {
    const big = s < 0;
    const k = big ? 1 : 0.8;
    const A = reach([0.33, Y - 0.06, s * 0.105], [[58, -4, 0.07], [40, 14, 0.185 * (big ? 1 : 0.96)], [6, -10, 0.11 * (big ? 1 : 0.92)]], s);
    const arm = (key) => (j, i, t) => (t > 0.82 ? mix(RUST, VIOLET, 0.15) : i >= 3 && i <= 4 ? mix(SKIN, VIOLET, 0.4) : mix(mix(VIOLET, BLUE, 0.5 * hash(i + key, j)), RUST, 0.14));
    parts.push(joint(A[0], A[1], 0.046 * k, 0.046 * k, arm(1), 7), joint(A[1], A[2], 0.046 * k, 0.07 * k, arm(5), 7), joint(A[2], A[3], 0.06 * k, 0.078 * k, arm(9), 7));
    const K = claw(A[3], dir(-24, big ? -27 : -30, s), [0.25, 1, -s * 0.75], { len: big ? 0.4 : 0.32, palm: big ? BIG : SMALL, dact: big ? BIG_D : SMALL_D, hinge: big ? [0.54, 0.185] : [0.48, 0.14], gape: big ? 14 : 12, n: 10,
      hexFn: (d, t, i, j) => {
        if (d ? t > 0.4 : t > 0.9) return TIP;
        if (i >= 4 && i <= 5) return mix(VIOLET, RUST, 0.6);
        return mix(mix(VIOLET, BLUE, 0.15 + 0.5 * hash(i, j + (big ? 3 : 8))), RUST, t < 0.06 ? 0.7 : d ? 0.3 : 0.12);
      } });
    parts.push(...K.parts);
    // かみ合わせの丸い歯
    const [lo, hi, down] = [big ? BIG_D : SMALL_D, big ? BIG : SMALL, K.u.map((v) => -v)];
    const pick = (tb, l, n) => { const i = tb.findIndex((q) => q[0] >= l); const [a, b] = [tb[i - 1], tb[i]]; return a[n] + ((b[n] - a[n]) * (l - a[0])) / (b[0] - a[0]); };
    for (const [l, r] of [[0.64, 0.016], [0.73, 0.02], [0.82, 0.014]]) parts.push(spike(solid, K.at(l, pick(hi, l, 2) - 0.008), K.u, r * k, 0.018 * k, TOOTH, 5));
    for (const [l, r] of [[0.14, 0.018], [0.25, 0.015]]) parts.push(spike(solid, K.dactAt(l, pick(lo, l, 1) + 0.008), down, r * k, 0.018 * k, TOOTH, 5));
    // 掌の外の面の淡いいぼ
    const out = Math.sign(K.f[2]) === s ? 1 : -1;
    for (const [l, e] of [[0.16, 0.08], [0.26, -0.06], [0.28, 0.14], [0.38, 0.03], [0.4, -0.15], [0.48, 0.1], [0.52, -0.08], [0.17, -0.1]]) {
      const th = pick(hi, l, 3) * (1 - ((e - (pick(hi, l, 1) + pick(hi, l, 2)) / 2) / ((pick(hi, l, 2) - pick(hi, l, 1)) / 2)) ** 2) ** 0.45;
      parts.push(spike(solid, K.at(l, e, out * (th - 0.012)), K.f.map((v, q) => v * out + K.u[q] * e), 0.0085 * k, 0.012 * k, mix(VIOLET, PALE, 0.55), 5));
    }
  }
  return finish(parts, [() => orient(parts), ...tags]);
}
