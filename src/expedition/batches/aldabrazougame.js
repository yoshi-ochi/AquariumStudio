import { body, mix, onSpine, smooth, spine } from '../creatureKit.js';
import { gaitLeg, spikes } from '../creatureHerpKit.js';
import { eyeRings } from '../creatureCephKit.js';
import { backbone, curve, skull, spineBody, trunk } from '../creatureSpineKit.js';
import { V, done, hash3 } from './herp73.js';
import { EDGE, bigScutes, carapace, ring } from './shell73.js';

/**
 * アルダブラゾウガメ Aldabrachelys gigantea（参照なし型）。数値と出典は docs/model/batches/73.md。
 * 口先から尾の先までを1、+X が頭、y = 0 が地面。柱のような脚で胴を持ち上げ、長い首を斜め上へのばした姿勢。
 * ケヅメリクガメとの違い：高く丸いドーム形の甲羅、成長線の段、項甲板がある、長い首と小さくとがり気味の頭、全体が灰〜黒褐色、前後の縁がぎざぎざでない。
 */
const SCL = 0.74; // 直甲長
const [CX, A, B] = [-0.118, SCL / 2, (SCL * 0.76) / 2];
const Y0 = 0.105; // 腹甲の下面
const TOP = Y0 + SCL * 0.555;
const PN = 2.2;
const rimY = (X) => 0.178 + 0.062 * smooth(0.45, 1, X) + 0.022 * smooth(0.5, 1, -X);
const RAD_Q = curve([[0, 0], [0.3, 0.335], [0.55, 0.625], [0.72, 0.815], [0.86, 0.95], [1, 1.015], [1.1, 1.05]]);
const HGT_Q = curve([[0, 1], [0.15, 0.988], [0.3, 0.945], [0.55, 0.79], [0.72, 0.585], [0.86, 0.32], [1, 0], [1.1, -0.06]]);

/** 高く丸いドーム。頂は第3椎甲板 */
function dome(X, Z) {
  const th = Math.atan2(Z, X);
  const rho = Math.pow(Math.abs(Math.cos(th)) ** PN + Math.abs(Math.sin(th)) ** PN, -1 / PN);
  const r = Math.min(1.1, Math.hypot(X, Z));
  const edge = smooth(0.84, 1.02, r);
  const flare = edge * (0.6 * smooth(0.35, 0.85, X) + 0.5 * smooth(0.55, 0.8, -X) * smooth(0.1, 0.35, Math.abs(Z))); // 脚の上で縁がわずかに反る
  const k = rho * (r > 1e-6 ? RAD_Q(r) / r : 1.1) * (1 + 0.035 * flare);
  return V(CX + X * A * k, rimY(X) + (TOP - rimY(X)) * HGT_Q(r) + 0.012 * flare, Z * B * k * (1 - 0.05 * smooth(0.2, 1, X)));
}
/** 縁甲板 左右11・臀甲板1・項甲板1 */
function plates() {
  const out = bigScutes();
  const [p, q] = [ring(0), ring(EDGE[1])];
  const in5 = (s) => [p[0] + (q[0] - p[0]) * 0.45, s * q[1] * 0.45]; // 項甲板の内側の角（第1椎甲板の辺の上に置き、隙間を作らない）
  for (let k = 0; k < 11; k++) {
    const [a0, a1] = [EDGE[k], EDGE[k + 1]];
    const from = k === 0 ? 5 : a0; // 正中に項甲板が入る
    out.push({ kind: 'm', pts: [k === 0 ? in5(1) : ring(a0), ring(from, 1), ring((from + a1) / 2, 1.012), ring(a1, 1), ring(a1)] });
  }
  out.push({ kind: 'm', mid: true, pts: [ring(169), ring(169, 1), ring(180, 1.015), ring(191, 1), ring(191)] });
  out.push({ kind: 'n', mid: true, pts: [in5(-1), ring(-5, 1), ring(0, 1.02), ring(5, 1), in5(1), ring(0)] });
  return out;
}

// 胴：甲羅の中の皮と腹甲。[s, 断面]（1/1000）。高さは y
const TRUNK = [
  [-0.5, trunk(3, 3, 3)], [-0.482, trunk(13, 14, 15)], [-0.445, trunk(28, 30, 42, 0.9)], [-0.41, trunk(40, 60, 105, 0.7)], [-0.33, trunk(50, 92, 200, 0.5)], [-0.12, trunk(60, 95, 262, 0.45)], [0.06, trunk(60, 92, 240, 0.5)], [0.15, trunk(66, 84, 165, 0.65)], [0.2, trunk(60, 62, 90, 0.85)], [0.215, trunk(12, 12, 20)],
];
const TRUNK_H = curve([[-0.5, 0.135], [-0.45, 0.17], [-0.4, 0.19], [-0.1, 0.2], [0.1, 0.2], [0.22, 0.22]]);

/* 首と頭：s は甲羅の中の付け根 0 → 口先 HEAD */
const HEAD = 0.432;
const NECK = spineBody(backbone({ from: 0, to: HEAD, o: [0.13, 0.215, 0], pitch: curve([[0, 6], [0.08, 26], [0.17, 46], [0.25, 44], [0.3, 22], [0.335, 2], [0.432, -8]]) }), [
  [0, trunk(62, 66, 74)], [0.07, trunk(54, 58, 62)], [0.13, trunk(44, 47, 48)], [0.2, trunk(36, 37, 37)], [0.265, trunk(31, 32, 31.5)], [0.3, trunk(29.5, 31, 30.5)],
  [0.325, skull(31, [22, 27], [31.5, 7], [31, -11], [25, -24], -31)], [0.348, skull(34.5, [25, 31], [36, 7], [35, -11.5], [28, -24.5], -30.5)], [0.372, skull(34, [24.5, 30], [33.5, 6], [33, -11.5], [26, -23], -28)],
  [0.394, skull(30, [20.5, 26], [27, 4], [27.5, -11.5], [21.5, -21.5], -25)], [0.412, skull(24, [14.5, 20.5], [20, 1.5], [21, -12.5], [16, -20.5], -23)], [0.424, skull(17.5, [9, 14.5], [12.5, -1], [14, -14], [10, -20], -21.5)], [0.432, skull(8, [5, 5.5], [7, -5], [7.5, -16], [5, -19], -20)],
]);
const NECK_S = [0, 0.05, 0.085, 0.115, 0.145, 0.172, 0.198, 0.223, 0.247, 0.27, 0.292, 0.31, 0.326, 0.342, 0.357, 0.372, 0.386, 0.398, 0.409, 0.418, 0.4255, 0.43, 0.432];

export function aldabrazougame(c) {
  const { belly } = c.colors;
  const hide = mix(c.colors.fin, 0x24221f, 0.22);
  const shell = mix(c.colors.body, 0x1c1b1a, 0.36);
  const seam = mix(shell, 0x12110f, 0.68);
  const [low, high] = [mix(shell, 0x24221f, 0.42), mix(shell, 0x7c786e, 0.3)];
  // 成長線：外の縁から中央へ、せまい壁（暗い）と広い棚（明るい）を交互に置く段
  const big = [[1, 0, seam], [0.945, 0.004, low], [0.925, 0.0085, shell], [0.8, 0.0085, low], [0.782, 0.0125, mix(shell, high, 0.4)], [0.645, 0.0125, low], [0.627, 0.016, mix(shell, high, 0.7)], [0.47, 0.016, low], [0.45, 0.019, high]];
  const rim = [[1, 0, seam], [0.88, 0.004, low], [0.68, 0.0055, shell]];
  const parts = [carapace(plates(), dome, (sc) => (sc.kind === 'v' || sc.kind === 'c' ? big : rim), {
    peak: (sc) => (sc.kind === 'v' || sc.kind === 'c' ? [0, 0.002] : [0, 0.0005]),
    paint: (hex, sc, h) => mix(hex, h < 0.5 ? 0x1a1916 : 0x8c887c, 0.14 * Math.abs(h - 0.5) * 2),
    under: V(CX, 0.21, 0), underHex: seam,
  })];
  const plastron = mix(belly, shell, 0.35);
  const dark = mix(hide, 0x1e1d1a, 0.5);
  const pale = mix(hide, 0x9a968a, 0.3);
  parts.push(spineBody(backbone({ from: -0.5, to: 0.215, height: TRUNK_H }), TRUNK).skin([-0.5, -0.492, -0.475, -0.445, -0.41, -0.36, -0.28, -0.12, 0.02, 0.09, 0.15, 0.185, 0.205, 0.215], (s, t, h) => {
    if (s < -0.42 || s > 0.16) return mix(dark, hide, 0.3 + 0.6 * h);
    return t > 7 ? mix(plastron, 0x2a2824, 0.18 * h) : mix(shell, dark, 0.4);
  }));
  // 首：たるんだ皮のしわ（輪ごとに明暗）。頭：小さい鱗、口先は角質のくちばし
  parts.push(NECK.skin(NECK_S, (s, t, h) => {
    if (s < 0.312) return mix(dark, hide, 0.35 + 0.65 * h);
    if (s > 0.411 && t < 6) return mix(dark, 0x3a3630, 0.4 + 0.3 * h);
    if (t > 7) return mix(hide, pale, 0.5 * h);
    return mix(dark, t < 4 ? hide : pale, 0.45 + 0.5 * h);
  }));
  for (const side of [-1, 1]) {
    const e = NECK.on(0.3905, 3.95, side, -0.0016);
    parts.push(eyeRings(e.p, e.n, [[0.0098, 0, mix(hide, dark, 0.3)], [0.0076, 0.0032, mix(dark, 0x161512, 0.4)], [0.0056, 0.004, 0x15110d]], { k: 10, stretch: 1.18, glint: 0.0012 }));
    const n = NECK.on(0.4265, 1.9, side, 0);
    parts.push(eyeRings(n.p, n.n, [[0.0026, 0, dark], [0.0016, 0.0005, 0x100f0d]], { k: 6, stretch: 0.8 }));
    const ear = NECK.on(0.343, 5.5, side, 0);
    parts.push(eyeRings(ear.p, ear.n, [[0.0078, 0, mix(hide, dark, 0.3)], [0.0055, 0.0008, mix(hide, dark, 0.65)]], { k: 8 }));
    parts.push(...column(side, true), ...column(side, false));
  }
  parts.push(NECK.seam([[0.4312, 6.5], [0.426, 6.5], [0.418, 6.5], [0.407, 6.5], [0.394, 6.5], [0.38, 6.5], [0.366, 6.45], [0.354, 6.3]], 0.0022, mix(dark, 0x14120f, 0.6)));
  return done(parts);

  /** 柱のような脚。前は前面に、後ろは外側と足首に、厚い鱗が重なる。爪は前5本・後ろ4本 */
  function column(side, front) {
    const [root, pts, radii] = front
      ? [[0.13, 0.215, side * 0.13], [[0.13, 0.215, side * 0.13], [0.182, 0.185, side * 0.205], [0.196, 0.095, side * 0.218], [0.2, 0.03, side * 0.218], [0.202, 0, side * 0.218]], [0.07, [0.066, 0.064], [0.053, 0.056], [0.056, 0.059], [0.06, 0.062]]]
      : [[-0.32, 0.215, side * 0.13], [[-0.32, 0.215, side * 0.13], [-0.348, 0.17, side * 0.188], [-0.352, 0.09, side * 0.196], [-0.35, 0.03, side * 0.196], [-0.348, 0, side * 0.196]], [0.078, 0.07, 0.057, 0.058, 0.061]];
    const sp = spine(pts, radii, 9);
    const list = [];
    const angles = front ? [-75, -38, 0, 38, 75] : [-70, -30, 10, 50, 90];
    for (let k = 3; k <= 6; k++) for (const a of angles) {
      const q = onSpine(sp, k, ((a + (k % 2) * 18) * side * Math.PI) / 180, -0.004);
      const s = 0.8 + 0.35 * hash3(k, a, 1);
      list.push({ p: q.p, n: q.n, long: V(0, 1, 0), len: 0.0225 * s, w: 0.0205 * s, h: 0.0062 * s, lean: -0.5, hex: mix(dark, pale, 0.25 + 0.65 * hash3(k * 1.7, a, 3)) });
    }
    const n = front ? 5 : 4;
    const [fx, fz] = [pts[4][0], pts[4][2]];
    for (let k = 0; k < n; k++) {
      const a = ((k - (n - 1) / 2) * 31 * Math.PI) / 180 + side * 0.12;
      const [ca, sa] = [Math.cos(a), Math.sin(a)];
      list.push({ p: V(fx + ca * 0.052, 0.0165, fz + sa * 0.054), n: V(ca, 0, sa), long: V(0, 1, 0), len: 0.0155, w: 0.0135, h: 0.019, lean: -0.85, hex: mix(dark, 0x6a6456, 0.45) });
    }
    return gaitLeg([body(sp, (j, i) => mix(dark, hide, 0.25 + 0.65 * hash3(j, i, 2)), 9), spikes(list)], root, pts[4]);
  }
}
