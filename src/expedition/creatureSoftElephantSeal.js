import * as THREE from 'three';
import { body, mix, rod, spine } from './creatureKit.js';
import { curve, finish } from './creatureHerpKit.js';
import { eye, line, onSurf, oval, surfOf, zoned } from './creatureZone.js';
import { X, add, at, foreFlipper, hindFlipper, rows, unit, whiskers } from './creatureSoftPinniped.js';

/**
 * キタゾウアザラシ（おとなのオス）。参照なし型：写真をなぞらず、記載の数値と文から作る。
 * 全長（鼻の先〜後ろあしの先）を1、+X が頭、原点は体軸。s は鼻の先からの距離、角度は背の正中 0°〜腹の正中 180°。
 * 長い鼻は胴と同じ1枚の皮。鼻は輪切りを寝かせて口の前へ垂らす。口と下あごは、その下の別の皮。
 *
 * | 項目 | 値（モデル） | 元の記載 | 出典 |
 * |---|---|---|---|
 * | 全長・体重 | 4.5 m（データの len） | オスは約 5 m まで、1.8〜2.2 t | FAO「Marine Mammals of the World」p.284 |
 * | 体つき | 胴回りは全長の約 70%（推定） | 長く太い。首がとても太く、頭・吻・下あごは幅広い | 同上 |
 * | 鼻 | 口の先の前に約 0.09 垂れ、横じわ2本（長さ・しわの数は推定） | ふくらむ鼻。力を抜くと口の前に垂れる。下唇より約 20 cm 下がる | 同上・NOAA Fisheries |
 * | 胸の厚い皮 | 首を一周し、のどから胸で最も広い。桃色で深いしわと傷 | 角質化して傷としわの多い厚い皮。老いたオスでは首を一周する。桃色のことが多い | FAO |
 * | 目 | 半径 0.0125（推定） | とても大きい | FAO |
 * | ひげ | 短く黒い。鼻の脇と目の上にも | 短く黒い数珠状のひげ。鼻の脇に1〜2本、目の上に数本 | FAO |
 * | 前あし | 長さ約 0.13（推定）、黒褐色の大きな爪5本 | 指ごとに大きな黒褐色の爪 | FAO |
 * | 後ろあし | 2つに分かれる扇（中の指が短い） | 2葉に分かれる | ADW Mirounga angustirostris |
 * | 色 | 灰褐色、腹はやや淡い。顔と鼻は淡い | 一様な灰〜黄褐〜茶。老いると顔と鼻が淡くなる | FAO・ADW |
 */
// 輪切り：[s, 背の点の x・y, 腹の点の x・y, 半幅]。鼻の先は輪切りを寝かせて、口の前へ垂らす（背の点が鼻の前の面）
const NOSE_SEC = [
  [0, 0.501, -0.09, 0.467, -0.094, 0.028], [0.004, 0.506, -0.076, 0.458, -0.084, 0.039], [0.012, 0.506, -0.047, 0.45, -0.068, 0.047], [0.023, 0.496, -0.008, 0.445, -0.055, 0.049],
  [0.034, 0.48, 0.032, 0.441, -0.049, 0.049], [0.046, 0.458, 0.07, 0.437, -0.042, 0.057], [0.059, 0.441, 0.057, 0.432, -0.039, 0.054],
];
// 頭から後ろは立てた輪切り：[s, 背の高さ, 腹の高さ, 半幅]
const BODY_SEC = [
  [0.074, 0.066, -0.048, 0.065], [0.093, 0.072, -0.061, 0.078], [0.115, 0.075, -0.073, 0.084], [0.14, 0.081, -0.09, 0.089], [0.18, 0.097, -0.11, 0.105], [0.23, 0.108, -0.121, 0.116], [0.3, 0.116, -0.121, 0.122],
  [0.38, 0.116, -0.118, 0.123], [0.46, 0.11, -0.11, 0.117], [0.54, 0.098, -0.097, 0.104], [0.62, 0.082, -0.08, 0.087], [0.7, 0.063, -0.062, 0.067], [0.77, 0.045, -0.045, 0.051], [0.83, 0.028, -0.028, 0.037], [0.87, 0.015, -0.015, 0.025],
];
const SEC = [...NOSE_SEC, ...BODY_SEC.map(([u, by, fy, w]) => [u, X(u), by, X(u), fy, w])];
const [BX, BY, FX, FY, W] = [1, 2, 3, 4, 5].map((k) => curve(SEC.map((r) => [r[0], r[k]])));
/** 体の面。u は X(s)、角度は背（鼻では前）の正中 0°〜腹の正中 180° */
const surface = (shape) => (u, deg, side = 1) => {
  const s = 0.5 - u;
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const [bx, by, fx, fy] = [BX(s), BY(s), FX(s), FY(s)];
  const [cx, cy] = [(bx + fx) / 2, (by + fy) / 2];
  const [ex, ey] = c >= 0 ? [bx, by] : [fx, fy];
  return shape(new THREE.Vector3(cx + (ex - cx) * Math.abs(c), cy + (ey - cy) * Math.abs(c), side * W(s) * Math.sin(a)), u, deg);
};
/** 口と下あご：上の部分は頭の中に埋まる */
const JAW = rows([[0.042, -0.04, 0.012, 0.008, 0.012], [0.05, -0.038, 0.02, 0.019, 0.031], [0.064, -0.034, 0.025, 0.028, 0.043], [0.08, -0.028, 0.026, 0.036, 0.051], [0.098, -0.022, 0.026, 0.041, 0.055], [0.118, -0.018, 0.022, 0.045, 0.054], [0.14, -0.014, 0.016, 0.042, 0.046]]);
const US = [0, 0.004, 0.012, 0.023, 0.034, 0.046, 0.059, 0.074, 0.093, 0.112, 0.13, 0.147, 0.167, 0.187, 0.208, 0.233, 0.258, 0.287, 0.316, 0.345, 0.38, 0.43, 0.49, 0.55, 0.61, 0.67, 0.73, 0.78, 0.83, 0.87].map(X);
const JAW_US = [0.042, 0.05, 0.064, 0.08, 0.098, 0.118, 0.14].map(X);
/** 首から胸の深いしわ */
const FOLDS = [0.13, 0.167, 0.208, 0.258, 0.316]; // 輪切りの位置（US）にそろえる
/** 胸の厚い皮の上の端（角度）。のどから胸で高くまで上がり、首を一周する手前まで */
const SHIELD = at([[0, 180], [0.1, 180], [0.118, 92], [0.142, 54], [0.18, 34], [0.23, 40], [0.276, 64], [0.32, 102], [0.355, 140], [0.38, 180], [1, 180]]);

function bull(c, { solid }) {
  const { body: base, belly, fin } = c.colors;
  const HIDE = mix(base, 0x5a544e, 0.45);
  const PALE = mix(belly, 0x8a8078, 0.25);
  const NOSE = 0x977a6c;
  const PINK = 0xac7c74;
  const DEEP = 0x70463f;
  const BLK = 0x17110f;
  const nearFold = (s) => Math.min(...FOLDS.map((f) => Math.abs(s - f)));
  const S = surface((q, x, deg) => {
    const s = 0.5 - x;
    let k = 1;
    const under = 0.45 + 0.55 * Math.min(1, Math.abs(deg) / 90);
    for (const f of FOLDS) k -= 0.065 * under * Math.exp(-(((s - f - 0.006 * Math.sin(deg * 0.045 + f * 70)) / 0.0075) ** 2));
    q.y *= k;
    q.z *= k;
    return q;
  });
  const hide = (x, deg, h) => {
    const s = 0.5 - x;
    const tone = mix(HIDE, PALE, Math.min(1, Math.max(0, (deg - 55) / 100)) + (h - 0.5) * 0.14);
    return s < 0.11 ? mix(tone, NOSE, Math.min(1, (0.11 - s) / 0.06)) : tone; // 顔と鼻は淡い
  };
  const shield = (x, deg, h) => {
    const s = 0.5 - x;
    const m = Math.sin(x * 190 + deg * 0.11) * Math.sin(x * 87 - deg * 0.067);
    const tone = m > 0.3 ? mix(PINK, 0xc49a90, 0.6) : m < -0.45 ? mix(PINK, HIDE, 0.4) : PINK;
    return mix(tone, DEEP, nearFold(s) < 0.009 ? 0.55 : h * 0.14);
  };
  const edge = (x) => Math.min(180, SHIELD(x) + Math.sin(x * 210) * 6);
  const parts = [zoned(S, US, [
    { n: 5, to: edge, hex: hide },
    { n: 2, to: (x) => (SHIELD(x) >= 180 ? 180 : edge(x) + 15), hex: (x, deg, h) => mix(hide(x, deg, h), shield(x, deg, h), h > 0.5 ? 0.65 : 0.4) },
    { n: 4, hex: (x, deg, h) => (SHIELD(x) >= 180 ? hide(x, deg, h) : shield(x, deg, h)) },
  ])];
  const J = surfOf(JAW);
  parts.push(zoned(J, JAW_US, [
    { n: 4, to: () => 106, hex: (x, deg, h) => mix(NOSE, HIDE, 0.25 + h * 0.2) },
    { n: 3, hex: (x, deg, h) => mix(HIDE, PALE, 0.35 + h * 0.2) },
  ]));
  for (const s of [1, -1]) {
    parts.push(line(J, [[X(0.046), 116], [X(0.06), 112], [X(0.076), 107], [X(0.092), 101], [X(0.104), 94]], [0.0035, 0.004, 0.0038, 0.003, 0.0012], { hex: 0x2e1d1a, side: s, eps: 0.002 })); // 口
    parts.push(...eye(solid, S, X(0.093), 56, 0.0125, { hex: BLK, rim: { w: 0.065, hex: mix(HIDE, 0x3a2a24, 0.5) }, side: s, sink: 0.4 }));
    parts.push(oval(S, { u: X(0.135), deg: 57, ru: 0.0035, rd: 3.4, hex: 0x2c201c, side: s, n: 6 })); // 耳の穴（耳たぶは無い）
    parts.push(solid(new THREE.IcosahedronGeometry(1, 0).scale(0.0085, 0.0035, 0.0065), BLK, new THREE.Matrix4().setPosition(0.486, -0.0925, s * 0.0115))); // 鼻の穴は垂れた鼻の先で下を向く
    for (const [u, deg, w] of [[0.02, 46, 0.0046], [0.036, 44, 0.004]]) parts.push(line(S, [[X(u + 0.004), 0], [X(u + 0.001), deg * 0.5], [X(u), deg], [X(u - 0.004), deg * 1.7]], [w, w, w * 0.8, 0.0008], { hex: mix(NOSE, DEEP, 0.6), side: s, eps: 0.0015 })); // 鼻の横じわ
    // ひげ：上くちびる・鼻の脇・目の上
    parts.push(whiskers(J, [[0.054, 82, 0.03], [0.056, 96, 0.032], [0.064, 74, 0.032], [0.066, 90, 0.036], [0.068, 103, 0.03], [0.078, 82, 0.03], [0.08, 96, 0.032], [0.09, 89, 0.028]], BLK, s, 0.0012, [-0.45, -0.6, 0]));
    parts.push(whiskers(S, [[0.05, 72, 0.022], [0.081, 34, 0.018], [0.09, 30, 0.02], [0.099, 33, 0.016]], BLK, s, 0.001, [-0.3, 0.2, 0]));
    // 胸の厚い皮の傷
    for (const [a, da, b, db] of [[0.15, 92, 0.2, 108], [0.158, 100, 0.198, 114], [0.22, 132, 0.262, 118], [0.175, 68, 0.19, 88], [0.265, 146, 0.29, 160]]) {
      const d = s > 0 ? 0 : 9;
      parts.push(line(S, [[X(a), da + d], [X((a + b) / 2), (da + db) / 2 + d + 3], [X(b), db + d]], [0.0008, 0.0034, 0.0006], { hex: 0xcfaaa0, side: s, lift: 0.0022 }));
    }
    // 前あし：体の脇に沿わせ、指先を後ろ下へ。指ごとに大きな黒褐色の爪
    const flip = mix(fin, 0x3c322c, 0.5);
    const secs = [[-0.14, 0.028, 0.028, 0.048, -0.024], [0.1, 0.033, 0.032, 0.032, 0.004], [0.4, 0.035, 0.035, 0.021, 0.014], [0.7, 0.031, 0.034, 0.015, 0.019], [0.92, 0.021, 0.028, 0.01, 0.02], [1, 0.012, 0.018, 0.006, 0.02]];
    const end = onSurf(S, X(0.405), 131, s, 0.014).p;
    const limb = { from: [0.295, 118], to: [0.405, end.y, Math.abs(end.z)], secs, hex: (j) => (j < 1 ? mix(flip, HIDE, 0.5) : flip), chord: [0.55, 0.8, 0.15] };
    parts.push(foreFlipper(S, s, limb));
    const edgeDir = unit([0.55, 0.8, s * 0.15]); // 指先の縁の向き
    const tip = [end.x, end.y, end.z + s * 0.02];
    for (let k = 0; k < 5; k++) {
      const b = add(tip, edgeDir, -0.015 + k * 0.0064);
      parts.push(rod(solid, 0.0036, 0.0008, add(b, [0.004, 0, 0], 1), add(b, unit([-0.9, -0.32, s * 0.08]), 0.016), 0x241813, 4));
    }
    parts.push(...hindFlipper(solid, s, { s0: 0.83, s1: 0.905, z: 0.015, thick: 0.0078, r: 0.022, spread: 0.064, tips: [1, 0.972, 0.945, 0.966, 0.992], hex: flip, web: mix(flip, 0x000000, 0.18) }));
  }
  parts.push(body(spine([[X(0.855), 0.008, 0], [X(0.885), 0.006, 0], [X(0.91), 0.003, 0]], [[0.01, 0.013], [0.007, 0.01], [0.002, 0.003]], 4), () => HIDE, 6)); // 短い尾
  return parts;
}

/** 該当する種なら { parts, mode } を返す（mode 0 = 体と後ろあしを左右に振る） */
export function elephantSealKind(c, helpers) {
  if (c.id !== 'elephantseal') return null;
  const parts = finish(bull(c, helpers));
  parts.forEach((g) => { g.userData.photo = true; });
  return { parts, mode: 0 };
}
