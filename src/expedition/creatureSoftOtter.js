import * as THREE from 'three';
import { mix, smooth, wound } from './creatureKit.js';
import { setPose } from './creaturePose.js';
import { eyeRings } from './creatureCephKit.js';
import { limb } from './creatureArthro.js';
import { ARM } from './lifeSnack.js';
import { backbone, spineBody, trunk, skull, thorns, curve, hash3, Faces, V } from './creatureSpineKit.js';

/**
 * ラッコ Enhydra lutris（c.kind = 'otter'。第49弾で一から作り直した。参照なし型）。背骨に沿った全長を1、+X が頭、y=0 が水面。仰向けで浮く（+Y が腹）。
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | 体長・尾長 | 100〜130 cm・25〜37 cm → 尾は全長の約 0.22 | Wikipedia「ラッコ」（本文を確認） |
 * | 尾 | 短く、太く、少し平たい | Wikipedia「Sea otter」（本文を確認） |
 * | 後ろ足 | 長く、広く平たい。指の間は全部水かき。第5趾（外側）がいちばん長い | 同上 |
 * | 前足 | 短く、指の境目ははっきりしない | 両方 |
 * | 鼻 | 毛のない部分はひし形。耳は小さい | Wikipedia「ラッコ」 |
 * | 色 | 赤褐色〜濃褐色・黒。頭・のど・胸は淡い | 同上 |
 * 推定：頭の幅と長さ、胴の太さ、あしの長さ、水かきの開き、毛の房。
 *
 * 尾の先から鼻先までを1枚の皮で作る（creatureSpineKit.js）。s は骨盤 0・鼻先 NOSE・尾の先 -TAIL。t は 0 が背、11 が腹。
 */
const NOSE = 0.77;
const TAIL = 0.23;
const O = [-0.262, -0.014, 0];
const FLOAT = backbone({ from: -TAIL, to: NOSE, o: O, belly: true, pitch: curve([[-0.23, -7], [-0.08, -3], [0.05, 3], [0.25, 0], [0.46, 0], [0.52, 14], [0.57, 42], [0.62, 70], [0.66, 90], [0.77, 97]]) });
/** 潜る姿勢：首を伸ばして、鼻先を進む向き（+X）へ */
const DIVE = backbone({ from: -TAIL, to: NOSE, o: O, belly: true, pitch: curve([[-0.23, -7], [-0.08, -3], [0.05, 3], [0.25, 0], [0.46, 0], [0.6, 4], [0.77, 2]]) });

const KEYS = [
  [-0.23, trunk(3, 3, 7)], [-0.218, trunk(8, 8, 17)], [-0.17, trunk(13, 13, 27)], [-0.1, trunk(18, 18, 33)], [-0.045, trunk(29, 28, 43)], [0, trunk(47, 45, 62)],
  [0.06, trunk(68, 66, 86, 0.95)], [0.14, trunk(82, 80, 103, 0.92)], [0.24, trunk(88, 86, 109, 0.9)], [0.34, trunk(86, 84, 106, 0.9)], [0.43, trunk(80, 79, 98, 0.92)],
  [0.5, trunk(72, 73, 89)], [0.555, trunk(64, 65, 80)], [0.595, trunk(59, 59, 73)],
  [0.622, skull(56, [45, 39], [69, 6], [68, -17], [58, -38], -55)], [0.65, skull(56, [45, 41], [72, 9], [71, -15], [61, -35], -52)],
  [0.675, skull(53, [43, 40], [70, 10], [70, -14], [59, -32], -47)], [0.699, skull(47, [38, 35], [62, 9], [64, -13], [53, -28], -41)],
  [0.718, skull(41, [33, 31], [56, 7], [61, -12], [50, -26], -37)], [0.735, skull(34, [28, 26.5], [51, 5], [58, -12], [46, -24], -33)],
  [0.75, skull(30, [24, 23.5], [47, 3], [53, -11], [41, -21.5], -28)], [0.761, skull(25, [19, 19], [38, 1], [43, -10], [31, -18], -22)], [0.77, skull(16, [11, 11], [21, -1], [24, -8], [16, -12], -14)],
];
const RINGS = [-0.23, -0.218, -0.19, -0.155, -0.12, -0.085, -0.05, -0.015, 0.02, 0.06, 0.1, 0.145, 0.19, 0.235, 0.28, 0.325, 0.37, 0.415, 0.46, 0.5, 0.535, 0.565, 0.592, 0.616, 0.638, 0.66, 0.681, 0.7, 0.717, 0.732, 0.746, 0.757, 0.765, 0.77];

function otter(c) {
  const { body: brown, belly: pale, fin } = c.colors;
  const cream = mix(pale, 0xefe4d2, 0.55);
  const deep = mix(brown, 0x1c1410, 0.42);
  const { S, on, skin, seam } = spineBody(FLOAT, KEYS);
  const vary = (hex, h, k = 0.16) => mix(hex, h > 0.5 ? pale : deep, Math.abs(h - 0.5) * 2 * k);
  const coat = (s, t) => {
    const back = smooth(8, 2, t);
    const fur = mix(brown, deep, 0.15 + 0.5 * back + 0.35 * smooth(0, -0.12, s));
    const face = mix(mix(pale, brown, 0.28), cream, smooth(0.6, 0.7, s)); // 首から顔へ、だんだん淡く
    const f = smooth(0.44, 0.62, s + (t - 5) * 0.008); // のどと胸の側が、先に淡くなる
    const hex = mix(fur, face, f);
    if (s > 0.63 && t < 3.2) return mix(hex, brown, 0.2 * smooth(0.74, 0.66, s)); // 頭頂は少し濃い
    return s > 0.728 && t > 4 && t < 8 ? mix(hex, 0xf6eee2, 0.4) : hex; // ひげの生える、ふくらんだ上唇
  };
  const parts = [skin(RINGS, (s, t, h) => vary(coat(s, t), h, s > 0.6 ? 0.1 : 0.16))];
  // 毛の房：濡れてまとまった毛先が、輪郭にわずかに出る
  const list = [];
  for (let i = 0; i < 42; i++) for (const q of [1, -1]) {
    const [a, b] = [hash3(i, 3, 1), hash3(i, 5, 2)];
    const s = 0.02 + 0.6 * ((i + a) / 42);
    const t = 1 + 9 * b;
    const { p, n, f } = on(s, t, q, -0.002);
    list.push({ p, n, dir: f.multiplyScalar(-1).addScaledVector(n, 0.2), len: 0.026 + 0.012 * a, w: 0.0075, hex: vary(mix(coat(s, t), pale, 0.1), a, 0.2), flat: 0.6 });
  }
  // 頬のうしろの毛
  for (let i = 0; i < 7; i++) for (const q of [1, -1]) {
    const { p, n, f } = on(0.632 + 0.008 * (i % 2), 5 + i * 0.75, q, -0.002);
    list.push({ p, n, dir: f.multiplyScalar(-1).addScaledVector(n, 0.4), len: 0.024, w: 0.008, hex: mix(coat(0.63, 6), cream, 0.25 * (i % 3)), flat: 0.6 });
  }
  // ひげ：上唇のふくらみから、横と下へ
  for (const q of [1, -1]) for (let i = 0; i < 9; i++) {
    const { p, n, f } = on(0.738 + 0.007 * (i % 3), 5.2 + 0.55 * Math.floor(i / 3), q, -0.001);
    list.push({ p, n: f, dir: n.clone().addScaledVector(f, -0.25 + 0.2 * (i % 3)).addScaledVector(FLOAT(0.74).n, -0.25 - 0.12 * Math.floor(i / 3)), len: 0.05 + 0.012 * hash3(i, 1, 4), w: 0.0011, hex: 0xe6dccb });
  }
  parts.push(thorns(list));
  for (const q of [1, -1]) {
    const e = on(0.7075, 3.75, q, -0.0018); // 目：小さく、鼻のすぐ後ろ
    parts.push(eyeRings(e.p, e.n, [[0.0108, 0, mix(brown, pale, 0.45)], [0.0082, 0.0026, 0x2a1d16], [0.0056, 0.0044, 0x0e0b0a]], { k: 9, glint: 0.0012 }));
    const r = on(0.657, 4.9, q, -0.003); // 耳：頭の脇の低い所に、小さく丸く
    parts.push(eyeRings(r.p, r.n.addScaledVector(r.f, -0.5).normalize(), [[0.0155, 0, mix(brown, pale, 0.4)], [0.0135, 0.0105, mix(brown, pale, 0.55)], [0.0075, 0.0085, mix(brown, deep, 0.4)]], { k: 8, stretch: 0.7 }));
  }
  parts.push(seam([[0.7695, 6.5], [0.765, 6.5], [0.757, 6.5], [0.747, 6.55], [0.735, 6.75], [0.72, 6.9]], 0.0026, mix(brown, deep, 0.5)));
  parts.push(nose(on, FLOAT));
  const arms = new Set(); // 前足は胸に付いたまま（首を伸ばしても動かさない）
  const at = (s, l, up, q) => { const f = FLOAT(s); return f.o.addScaledVector(f.n, -up).addScaledVector(f.b, q * l).toArray(); };
  for (const q of [1, -1]) {
    // 前足：短い前腕を胸の上でたたむ。指の境目がはっきりしない、丸い手
    const from = parts.length;
    parts.push(limb([at(0.51, 0.058, 0.028, q), at(0.462, 0.088, 0.052, q), at(0.428, 0.083, 0.08, q), at(0.448, 0.05, 0.096, q), at(0.474, 0.031, 0.1, q)], [0.034, 0.032, 0.0285, 0.021, 0.0185],
      (j, i) => vary(mix(brown, pale, 0.3 - 0.07 * j), hash3(j, i, 3), 0.18), { n: 8, steps: 8, capEnd: true }));
    parts.push(limb([at(0.466, 0.037, 0.1, q), at(0.486, 0.0265, 0.102, q), at(0.503, 0.021, 0.0985, q), at(0.51, 0.02, 0.095, q)], [[0.018, 0.0145], [0.0215, 0.014], [0.018, 0.011], [0.008, 0.005]], (j, i) => vary(mix(fin, deep, 0.35), hash3(j, i, 8), 0.12), { n: 8, steps: 5 }));
    parts.slice(from).forEach((g) => arms.add(g));
    // 後ろあし：腿は胴の皮の中。脛が尾の付け根の脇から出る
    const ankle = at(-0.062, 0.098, 0.018, q);
    parts.push(limb([at(0.09, 0.05, 0.005, q), at(0.03, 0.074, 0.014, q), at(-0.02, 0.09, 0.02, q), ankle], [0.06, 0.05, 0.034, 0.021], (j, i) => vary(mix(brown, deep, 0.2 + 0.08 * j), hash3(j, i, 6), 0.16), { n: 8, steps: 7 }));
    parts.push(...flipper(V(...ankle), q, mix(fin, deep, 0.3), mix(fin, pale, 0.16)));
  }
  wound(parts);
  parts.forEach((g) => {
    setPose(g, 'aPoseA', arms.has(g) ? () => {} : straighten);
    // 前足を上げる（貝を石に打ちつける・口へ運ぶ。lifeSnack.js）：肩は胴に付いたまま、手先ほど大きく上がる
    setPose(g, 'aPoseB', arms.has(g) ? (p) => { const w = smooth(0.022, 0.082, p.y); p.y += ARM.y * w; p.x += ARM.x * w; } : () => {});
    g.userData.photo = true; // 毛の色が、陰影で橙や紫に動かないように
  });
  return parts;
}

/** 鼻：毛のない、ひし形の大きな鼻先 */
function nose(on, frame) {
  const f = new Faces();
  const T = frame(NOSE);
  const M = on(0.7655, 0, 1, 0.0085).p;
  const low = T.o.clone().addScaledVector(T.t, 0.006).addScaledVector(T.n, -0.0025);
  const edge = [on(0.7555, 0, 1, 0.002).p, on(0.759, 2, 1, 0.003).p, on(0.766, 2.9, 1, 0.0038).p, low, on(0.766, 2.9, -1, 0.0038).p, on(0.759, 2, -1, 0.003).p];
  const tone = [0x3a2c28, 0x2c211f, 0x1f1716, 0x1f1716, 0x2c211f, 0x3a2c28];
  edge.forEach((p, i) => f.tri(M, p, edge[(i + 1) % 6], tone[i], T.t.clone().add(T.n)));
  return f.build(true);
}

/** 後ろ足のひれ：5本の指を水かきでつなぐ。外側の指ほど長い。root は足首、q は左右 */
function flipper(root, q, top, web) {
  const f = new Faces();
  const LEN = [0.108, 0.126, 0.143, 0.157, 0.166];
  const DEG = [-6, 7, 20, 33, 46]; // 真後ろから外への向き
  const lift = (r) => 0.24 * r + 0.5 * r * r; // 先ほど水面から起きる
  const ray = (deg, len, r, h) => { const a = (deg * Math.PI) / 180; const l = len * r; return root.clone().add(V(-Math.cos(a) * l, lift(l) + h, q * Math.sin(a) * l)); };
  const R = [0, 0.34, 0.66, 0.9, 1];
  const cols = [];
  for (let i = 0; i < 9; i++) {
    const k = i / 2;
    const toe = i % 2 === 0;
    const [a, b] = [Math.floor(k), Math.ceil(k)];
    const len = ((LEN[a] + LEN[b]) / 2) * (toe ? 1 : 0.93);
    const deg = (DEG[a] + DEG[b]) / 2;
    const side = (i / 8 - 0.5) * 0.034; // 足首の幅
    cols.push([1, -1].map((u) => R.map((r) => ray(deg, len, r, u * ((toe ? 0.0066 : 0.0022) * (1 - 0.72 * r) + 0.006 * (1 - r) ** 2)).add(V(0, 0, q * side * (1 - r))))));
  }
  const tone = (i, j, u) => mix(i % 2 ? web : top, u ? 0x241a16 : 0x8a7260, 0.1 + 0.12 * hash3(i, j, 2));
  for (const u of [0, 1]) for (let i = 0; i < 8; i++) for (let j = 0; j < R.length - 1; j++) {
    const [a, b, c, d] = [cols[i][u][j], cols[i][u][j + 1], cols[i + 1][u][j], cols[i + 1][u][j + 1]];
    const out = V(0.2, u ? -1 : 1, 0);
    f.tri(a, b, c, tone(i, j, u), out); f.tri(c, b, d, tone(i, j, u), out);
  }
  const rim = (A, B, out) => { for (let j = 0; j < A.length - 1; j++) { f.tri(A[j], A[j + 1], B[j], top, out); f.tri(B[j], A[j + 1], B[j + 1], top, out); } };
  rim(cols[0][0], cols[0][1], V(0, 0, -q)); rim(cols[8][0], cols[8][1], V(0, 0, q));
  rim(cols.map((k) => k[0][4]), cols.map((k) => k[1][4]), V(-1, 0, 0));
  // 爪
  const claws = LEN.map((l, i) => { const p = ray(DEG[i], l, 0.97, 0); return { p, n: V(0, 1, 0), dir: p.clone().sub(root), len: 0.011, w: 0.0022, hex: 0x2a201b }; });
  return [f.build(true), thorns(claws)];
}

/** 浮かぶ姿勢の点を、背骨の同じ所に付けたまま、首を伸ばした姿勢へ移す */
const NECK = Array.from({ length: 131 }, (_, i) => 0.45 + (i / 130) * (NOSE - 0.45)).map((s) => ({ a: FLOAT(s), b: DIVE(s) }));
const TMP = new THREE.Vector3();
function straighten(p) {
  if (p.x < NECK[0].a.o.x) return;
  let best = null;
  let near = Infinity;
  for (const k of NECK) {
    const along = Math.abs(TMP.copy(p).sub(k.a.o).dot(k.a.t));
    const d = TMP.length() + along * 14;
    if (d < near) (near = d), (best = k);
  }
  const v = p.clone().sub(best.a.o);
  p.copy(best.b.o).addScaledVector(best.b.t, v.dot(best.a.t)).addScaledVector(best.b.n, v.dot(best.a.n)).addScaledVector(best.b.b, v.dot(best.a.b));
}

export const otterKind = (c) => (c.kind === 'otter' ? otter(c) : null);
