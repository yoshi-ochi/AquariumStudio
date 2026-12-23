import { mix, smooth } from './creatureKit.js';
import { hash, dir, go, limb, spike, stalkEye, finish } from './creatureArthro.js';
import { backbone, segBody, onSeg, pleuron, tailFan, whip } from './creatureLobsterKit.js';
import { paint, spots, orient } from './creaturePaint.js';
import { shortLegs } from './creatureSlipperKit.js';
import { POSE_MODE } from './creaturePose.js';

/**
 * ゴシキエビ Panulirus versicolor（第53弾。参照なし型）。体長（額 → 尾扇の端）を 1 とし、+X が頭、海底が y = 0。
 *
 * | 項目 | 値 | 出典（推＝推定） |
 * | 全長 | 40cm まで、多くは30cm以下 | en.wikipedia（Panulirus versicolor） |
 * | 体形 | 円筒形の甲、眼の上の1対の角、触角板の4本のとげ、はさみは無い | en.wikipedia・FAO t0411e（△Gemini） |
 * | 第2触角 | 体長と同じくらい。付け根は桃色で黒いとげ、鞭は白 | en.wikipedia・Smithsonian NEMESIS（△Gemini） |
 * | 第1触角 | 2本に分かれる。白黒 | en.wikipedia |
 * | 甲 | 青緑の地に、白くふちどられた濃紺〜黒の斑 | en.wikipedia・FAO（△） |
 * | 腹 | 横溝が無い。各節の後ろに、黒い線にはさまれた白い帯 | en.wikipedia・FAO（△） |
 * | 歩脚 | 暗い青〜黒に白い縦じま | en.wikipedia |
 * | 尾扇 | 青緑、付け根は黄色がかり、先は青で白いふち | en.wikipedia |
 * 推定：甲長（体長の37%）、脚の節の長さ、斑の位置と数、とげの数
 */
const TEAL = 0x2f8c84;
const DEEP = 0x1f6470;
const NAVY = 0x16243e;
const INK = 0x10141c;
const WHITE = 0xeef3f0;
const PINK = 0xd8909a;
const BLUE = 0x2b66aa;
const YELLOW = 0xd8c468;
const LOW = 0xc4d4cc;

/** 腹節の輪。後ろから「黒・白・黒」の帯を重ねる（横溝は無い） */
const somites = (edges, at) => edges.slice(0, -1).flatMap((a, q) => {
  const d = a - edges[q + 1];
  const [w, t, b] = at((a + edges[q + 1]) / 2);
  return [[a, w * 0.95, t * 0.93, b, 'teal'], [a - d * 0.6, w, t * 1.01, b, 'ink'], [a - d * 0.68, w, t * 1.01, b, 'white'], [a - d * 0.86, w * 1.01, t * 1.02, b, 'ink'], [a - d * 0.985, w * 1.01, t * 1.03, b, 'edge']];
});

function goshiki(solid) {
  const tags = [];
  const B = backbone(0.45, -0.33, 0.125, (s) => 16 * smooth(0.02, -0.3, s) - 4 * smooth(0.1, 0.45, s));
  const head = [[0.45, 0.044, 0.036, 0.034], [0.405, 0.064, 0.058, 0.05], [0.34, 0.08, 0.077, 0.059], [0.285, 0.082, 0.077, 0.06], [0.22, 0.092, 0.088, 0.06], [0.15, 0.092, 0.087, 0.058], [0.1, 0.087, 0.082, 0.056], [0.08, 0.079, 0.074, 0.054]];
  const abd = [0.075, 0.005, -0.065, -0.133, -0.198, -0.258, -0.32];
  const size = (s) => { const t = (0.075 - s) / 0.4; return [0.08 - 0.022 * t, 0.07 - 0.02 * t, 0.044 - 0.012 * t]; };
  const carapace = segBody(B, head, (k, i, s, tag, j) => (k >= 5 ? mix(LOW, TEAL, 0.25) : mix(mix(TEAL, DEEP, 0.7 * hash(i, j)), WHITE, 0.12 * hash(j, i + 2))), { N: 12 });
  // 甲の斑：白くふちどられた濃紺の斑（左右対称）
  const dot = (s, deg, z, r) => [onSeg(B, head, s, deg, z).p, r];
  const marks = [dot(0.385, 0, 1, 0.03), dot(0.235, 0, 1, 0.042)];
  for (const z of [-1, 1]) marks.push(dot(0.33, 46, z, 0.036), dot(0.17, 44, z, 0.04), dot(0.27, 84, z, 0.036));
  const parts = [paint(carapace, spots(marks, NAVY, WHITE, 0.68), 2)];
  parts.push(segBody(B, [head.at(-1).concat('ink'), ...somites(abd, size)], (k, i, s, tag, j) => {
    if (k >= 5) return mix(LOW, TEAL, 0.3);
    if (tag === 'white') return WHITE;
    if (tag === 'ink' || tag === 'edge') return INK;
    return mix(TEAL, DEEP, 0.5 * hash(i, j));
  }, { N: 12 }));
  // とげ：黒い根元に淡い先は作らず、紺と白を交互に
  const thorn = (s, deg, side, r, h, hex) => { const { p, n } = onSeg(B, head, s, deg, side); parts.push(spike(solid, p, [n[0] + 0.55 * Math.hypot(...n), n[1], n[2]], r, h, hex)); };
  [[0.39, 24, 0.007, 0.026], [0.36, 52, 0.007, 0.022], [0.335, 18, 0.0065, 0.022], [0.3, 36, 0.0065, 0.022], [0.268, 12, 0.007, 0.022], [0.255, 62, 0.006, 0.018], [0.22, 24, 0.0065, 0.02], [0.185, 58, 0.006, 0.016], [0.165, 14, 0.006, 0.016], [0.125, 34, 0.0055, 0.014]]
    .forEach(([s, deg, r, h], q) => { for (const z of [-1, 1]) thorn(s, deg, z, r, h, q % 3 === 1 ? WHITE : q % 3 === 2 ? BLUE : NAVY); });
  for (const z of [-1, 1]) {
    abd.slice(0, -1).forEach((a, q) => parts.push(pleuron(solid, B, a - 0.034, -0.014, 0.074 - q * 0.0035, z, 0.052 - q * 0.003, 0.021, q % 2 ? DEEP : TEAL, 0.45)));
    // 眼の上の大きな角（白と紺の輪）と眼
    const H = B.place(0.425, 0.045, z * 0.03);
    parts.push(limb([H, [H[0] + 0.03, H[1] + 0.036, H[2] + z * 0.008], [H[0] + 0.082, H[1] + 0.052, H[2] + z * 0.006]], [0.0135, 0.0095, 0.001], (j) => [NAVY, WHITE, NAVY, WHITE][j], { n: 5, steps: 5 }));
    parts.push(...stalkEye(solid, B.place(0.43, 0.018, z * 0.028), B.place(0.455, 0.032, z * 0.052), 0.0145, 0x141014, mix(TEAL, WHITE, 0.3)));
    // 触角板の4本のとげ（正方形に並ぶ）
    for (const [s, up] of [[0.447, 0.022], [0.474, 0.008]]) parts.push(spike(solid, B.place(s, up, z * 0.015), [0.45, 1, z * 0.15], 0.0055, 0.028, WHITE, 4));
    // 第2触角：桃色の太い3節に黒いとげ、白い長い鞭
    const A = [B.place(0.435, -0.01, z * 0.046)];
    for (const [yaw, pit, l] of [[26, 6, 0.045], [12, 18, 0.045], [22, 20, 0.05]]) A.push(go(A.at(-1), dir(yaw, pit, z), l));
    [[0.023, 0.0215], [0.0215, 0.0195], [0.019, 0.0145]].forEach(([a, b], q) => {
      parts.push(limb([A[q], A[q + 1]], [a, b], (j, i) => mix(PINK, i % 3 === 0 ? WHITE : 0xb86a7c, 0.45 * hash(i, q)), { n: 6, steps: 2 }));
      for (const an of [30, 110]) { const m = go(A[q], dir(18, 14, z), 0.032); const n = [0.55, Math.sin((an * Math.PI) / 180), z * Math.cos((an * Math.PI) / 180)]; parts.push(spike(solid, go(m, [0, n[1], n[2]], b * 0.85), n, 0.006, 0.02, INK)); }
    });
    const T = A.at(-1);
    parts.push(whip([T, [T[0] + 0.11, T[1] + 0.06, z * 0.17], [T[0] + 0.19, T[1] + 0.13, z * 0.33], [T[0] + 0.17, T[1] + 0.18, z * 0.56], [T[0] - 0.08, T[1] + 0.19, z * 0.72]], 0.012, 0.002, (t, j) => (j % 6 === 5 ? mix(WHITE, PINK, 0.6) : WHITE), { n: 4, steps: 12 }));
    // 第1触角：白黒の細い柄が2本に分かれる
    const S = B.place(0.45, 0.002, z * 0.012);
    const F = [S[0] + 0.115, S[1] + 0.035, z * 0.034];
    parts.push(limb([S, F], [0.0058, 0.0045], (j) => (j % 2 ? WHITE : INK), { n: 4, steps: 5 }));
    for (const [dx, dy, dz] of [[0.14, 0.065, 0.028], [0.12, 0.02, 0.07]]) parts.push(limb([F, [F[0] + dx, F[1] + dy, F[2] + z * dz]], [0.0034, 0.0012], (j) => (j % 2 ? INK : WHITE), { n: 3, steps: 5 }));
    parts.push(limb([B.place(0.38, -0.05, z * 0.02), B.place(0.44, -0.05, z * 0.026), B.place(0.47, -0.03, z * 0.02)], [0.011, 0.01, 0.004], () => mix(TEAL, WHITE, 0.45), { n: 4 })); // 顎脚
  }
  // 歩脚5対：紺の地に白い縦じま
  const leg = (s, t, i) => (i === 1 || i === 3 ? WHITE : s === 4 ? mix(INK, WHITE, 0.25 * t) : mix(NAVY, BLUE, 0.3 * (s % 2)));
  parts.push(...shortLegs([[0.345, 48, 1.0], [0.29, 66, 1.12], [0.235, 88, 1.15], [0.18, 112, 1.05], [0.125, 134, 0.95]], { hz: 0.052, hy: 0.084, lens: [0.045, 0.125, 0.056, 0.1, 0.055], radii: [0.0135, 0.0135, 0.0125, 0.011, 0.0085, 0.0015], hexFn: leg }, tags));
  // 尾扇：付け根は黄色がかり、中ほどは青緑、先は青に白いふち
  const fan = (j, i, t) => (t < 0.26 ? mix(YELLOW, TEAL, 0.25) : t < 0.55 ? mix(TEAL, DEEP, i % 2 ? 0.5 : 0) : t < 0.76 ? BLUE : mix(WHITE, BLUE, 0.12));
  parts.push(...tailFan(B, { s: -0.318, up: 0.012, len: 0.17, w: 0.032, thick: 0.009, drop: -0.04, fins: [[26, 0.168, 0.034, 0.03], [50, 0.162, 0.038, 0.036]], hexT: fan, hexU: fan }));
  return finish(parts, [...tags, () => orient(parts)]);
}

export const goshikiSpecies = (c, { solid }) => (c.id === 'gosikiebi' ? { parts: goshiki(solid), mode: POSE_MODE.stilt } : null);
