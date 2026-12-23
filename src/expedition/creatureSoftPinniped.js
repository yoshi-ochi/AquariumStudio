import * as THREE from 'three';
import { body, mix, rod, spine, wound } from './creatureKit.js';
import { curve, finish, profile, spikes } from './creatureHerpKit.js';
import { both, eye, foil, line, onSurf, oval, surfOf, zoned } from './creatureZone.js';
import { FIN, tagFin } from './finTag.js';

/**
 * 鰭脚類（ワモンアザラシ・トド・セイウチ）。参照なし型：写真をなぞらず、記載の数値と文から作る。
 * 泳ぐ姿勢。ひれの印（tagFin）は、面の向きをそろえた（wound）後に付ける（先に付けると、向きを直すときに印だけ入れ替わらず面が割れる）。全長（鼻先〜後ろあしの先）を1、+X が頭、原点は体軸。s は鼻先からの距離、角度は背の正中 0°〜腹の正中 180°。
 *
 * | 種 | 項目 | 値 | 出典 |
 * |---|---|---|---|
 * | ワモンアザラシ | 太さ・模様 | 腋の胴回りが体長の 80% に達することがある。背に淡い輪、前あしは小さい。1.65 m まで | FAO「Marine Mammals of the World」1993 |
 * | トド（オス） | 体つき | 頭が幅広く、首と肩が太くてたてがみがある。ひれは黒く長い。3.3 m まで | 同上 |
 * | セイウチ（オス） | 体つき | 吻は短く幅広く、ひげの盤がある。前ひれは四角い。牙は最大 1 m。3.6 m まで | 同上 |
 *
 * 推定（数値の出典が見つからない）：体の太さの移り変わり、頭の長さ、ひれの長さと幅、輪の数と並び、しわ・いぼの位置。
 * セイウチの牙は 0.55 m ほどの成獣にした（牙 17〜65 cm・胴回り 2〜3 m は Gemini の調べで、出典は未確認）。
 */
export const rows = (list) => profile(list.map(([s, ...r]) => [0.5 - s, ...r]).reverse());
export const X = (s) => 0.5 - s;
export const at = (pts) => { const f = curve(pts); return (x) => f(0.5 - x); };
export const add = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
export const unit = (v) => { const m = Math.hypot(...v) || 1; return v.map((c) => c / m); };

/** ひげ：頬のふくらみから生える細い毛。list：[s, 角度, 長さ] */
export function whiskers(S, list, hex, side, r = 0.0013, sweep = [-0.75, -0.35, 0]) {
  return spikes(list.map(([s, deg, len]) => {
    const { p, n } = onSurf(S, X(s), deg, side, -0.002);
    const d = new THREE.Vector3(sweep[0], sweep[1], side * 0.4 + sweep[2]).addScaledVector(n, 0.9).normalize();
    return { p, n: d, len: r, w: r, h: len, hex };
  }));
}

/**
 * アザラシ科・セイウチの後ろあし：前へ曲げられず後ろへ伸ばし、左右の足の裏を向かい合わせて指を上下の扇形に開く（縦の面）。
 * 外側の2本（第1・第5指）が長く、指の間は水かき。s0 足首、s1 指の付け根、spread 扇の半分の高さ、tips 指先の s（上 → 下）
 */
export function hindFlipper(solid, side, { s0, s1, z, thick, r, spread, tips, hex, web, claw, y = 0 }) {
  const n = tips.length;
  const root = [X(s1), y, side * (z + thick * 0.3)];
  const parts = [body(spine([[X(s0), y, side * z * 0.55], [X((s0 + s1) / 2), y, side * z * 0.95], root], [[r * 1.1, r * 0.9], [r, r * 0.6], [spread * 0.42, thick]], 5), () => hex, 8)];
  const ray = tips.map((t, k) => {
    const f = (k / (n - 1)) * 2 - 1; // 上 -1 → 下 1
    const a = [X(s1 - 0.012), y - f * spread * 0.34, root[2]];
    const b = [X(t), y - f * spread, side * (z + thick * 0.9)];
    return [a, [(a[0] + b[0]) / 2, a[1] + (b[1] - a[1]) * 0.42, (a[2] + b[2]) / 2], b];
  });
  ray.forEach((p, k) => {
    parts.push(body(spine(p, [thick * 0.95, thick * 0.8, thick * 0.35], 4), () => hex, 5));
    if (claw) parts.push(rod(solid, thick * 0.3, thick * 0.05, add(p[2], [0.006, 0, 0], 1), add(p[2], unit([-1, (p[2][1] - p[1][1]) * 4, 0]), claw.len), claw.hex, 4));
    if (!k) return;
    const q = ray[k - 1];
    const tip = (u) => [u[1][0] + (u[2][0] - u[1][0]) * 0.72, u[1][1] + (u[2][1] - u[1][1]) * 0.72, u[1][2] + (u[2][2] - u[1][2]) * 0.72];
    parts.push(foil([{ a: q[0], b: p[0], t: thick * 0.7 }, { a: q[1], b: p[1], t: thick * 0.6 }, { a: tip(q), b: tip(p), t: thick * 0.35 }], web, [[0, 0], [0.5, 1], [1, 0], [0.5, -1]]));
  });
  return parts;
}

/** 前あし：体の面の点 [s, 角度] から、先の点へ。secs：[付け根からの割合, 前の縁までの幅, 後ろの縁までの幅, 厚み, 体の面から離す量] */
export function foreFlipper(S, side, { from, to, secs, hex, chord }) {
  const c = unit([chord[0], chord[1], side * chord[2]]);
  const A = onSurf(S, X(from[0]), from[1], side, 0).p.toArray();
  const B = Array.isArray(to[0]) ? null : to;
  return foil(secs.map(([f, a, b, t, out = 0]) => {
    const q = [A[0] + (X(B[0]) - A[0]) * f, A[1] + (B[1] - A[1]) * f - Math.sin(f * Math.PI) * 0.006, A[2] + (side * B[2] - A[2]) * f + side * out];
    return { a: add(q, c, a), b: add(q, c, -b), t };
  }), hex);
}

// ---- ワモンアザラシ -----------------------------------------------------------------------------------------------
// ほかのアザラシよりずっと丸い。頭は小さくて丸く、首は短く太い。吻は短く、幅が高さより少し広い
const RINGED = rows([
  [0, -0.002, 0.008, 0.01, 0.012], [0.005, -0.002, 0.018, 0.019, 0.026], [0.014, -0.001, 0.027, 0.027, 0.037], [0.028, 0, 0.037, 0.035, 0.046], [0.046, 0.001, 0.047, 0.043, 0.055], [0.068, 0.002, 0.056, 0.05, 0.062], [0.095, 0.001, 0.064, 0.059, 0.07],
  [0.13, 0, 0.076, 0.073, 0.082], [0.17, 0, 0.092, 0.091, 0.1], [0.22, 0, 0.11, 0.11, 0.119], [0.28, 0, 0.123, 0.122, 0.131], [0.35, 0, 0.134, 0.132, 0.141], [0.43, 0, 0.135, 0.133, 0.142], [0.51, 0, 0.127, 0.126, 0.133],
  [0.59, 0, 0.109, 0.109, 0.114], [0.67, 0, 0.083, 0.083, 0.087], [0.74, 0, 0.058, 0.058, 0.062], [0.8, 0, 0.038, 0.038, 0.043], [0.85, 0, 0.024, 0.024, 0.032], [0.88, 0, 0.014, 0.014, 0.024],
]);
/** 背と脇の輪（淡い輪の中は地色）。正中をまたがず、頭と腹には付けない。[s, 角度, 大きさ] */
const RINGS = [
  [0.16, 22, 0.8], [0.165, 62, 0.75], [0.195, 40, 0.95], [0.2, 84, 0.85], [0.225, 14, 0.95], [0.235, 60, 1.05], [0.262, 34, 1.1], [0.265, 88, 0.95], [0.29, 12, 1.05], [0.298, 60, 1.15], [0.318, 106, 0.85],
  [0.328, 34, 1.15], [0.338, 80, 1.05], [0.362, 13, 1.1], [0.368, 56, 1.2], [0.385, 101, 0.95], [0.402, 33, 1.1], [0.41, 76, 1.15], [0.436, 12, 1.1], [0.443, 54, 1.15], [0.458, 98, 0.95], [0.476, 32, 1.15], [0.484, 75, 1.1],
  [0.51, 12, 1.05], [0.517, 54, 1.15], [0.53, 96, 0.9], [0.55, 32, 1.05], [0.558, 74, 1.05], [0.583, 13, 1], [0.59, 54, 1.05], [0.604, 94, 0.85], [0.622, 33, 0.95], [0.63, 75, 0.9], [0.655, 15, 0.9], [0.664, 56, 0.9], [0.692, 34, 0.8], [0.7, 80, 0.75], [0.728, 60, 0.7],
];
const SEAL_S = [0, 0.005, 0.014, 0.027, 0.044, 0.064, 0.088, 0.115, 0.145, 0.18, 0.22, 0.265, 0.315, 0.37, 0.43, 0.49, 0.55, 0.61, 0.67, 0.725, 0.775, 0.82, 0.855, 0.88].map(X);
function wamonazarashi(c, { solid }) {
  const { body: base, belly } = c.colors;
  const back = mix(base, 0x2e3032, 0.45);
  const ring = [0xb4b2a8, 0xa6a49b, 0xc0beb3];
  const S = surfOf(RINGED);
  const low = at([[0, 92], [0.05, 100], [0.12, 112], [0.2, 118], [0.45, 118], [0.7, 112], [0.88, 100]]);
  const parts = [zoned(S, SEAL_S, [
    { n: 5, to: low, hex: (u, deg, h) => mix(back, base, Math.min(1, deg / 95) * 0.8 + (h - 0.5) * 0.25) },
    { n: 1, to: (x) => low(x) + 16, hex: (u, deg, h) => mix(base, belly, 0.5 + (h - 0.5) * 0.2) },
    { n: 3, hex: (u, deg, h) => mix(belly, 0xd2cfc4, h * 0.4) },
  ])];
  for (const s of [1, -1]) {
    for (const [u, deg, k] of RINGS) {
      const r = 0.0155 * k * (0.92 + ((u * 97 + deg) % 1) * 0.16);
      const w = RINGED(X(u)).w;
      parts.push(oval(S, { u: X(u + (s > 0 ? 0 : 0.006)), deg: deg + (s > 0 ? 0 : 3), ru: r * 1.12, rd: (r / w) * 57.3, rot: (deg % 7) / 9, hex: ring[Math.round(u * 1000 + deg) % 3], side: s, n: 8, hole: 0.64, wob: 0.16, seed: u * 91 + deg + s, lift: 0.0014 }));
    }
    parts.push(...eye(solid, S, X(0.05), 57, 0.0128, { hex: 0x14100e, side: s, sink: 0.45 }));
    parts.push(line(S, [[X(0.004), 118], [X(0.02), 116], [X(0.042), 106]], 0.0026, { hex: 0x2c2a28, side: s })); // 口
    parts.push(oval(S, { u: X(0.0045), deg: 40, ru: 0.0035, rd: 15, hex: 0x141212, side: s, n: 6 })); // 鼻孔
    parts.push(oval(S, { u: X(0.103), deg: 62, ru: 0.0035, rd: 3.2, hex: 0x2c2b2a, side: s, n: 6 })); // 耳の穴（耳たぶは無い）
    parts.push(whiskers(S, [[0.012, 84, 0.042], [0.013, 96, 0.046], [0.018, 78, 0.045], [0.019, 90, 0.05], [0.02, 102, 0.045], [0.026, 84, 0.042], [0.027, 96, 0.044]], 0xe2dfd4, s));
    // 前あし：小さく、先が少しとがる。手のひらを体に向けて側面に沿わせ、指先を後ろ下へ
    const flip = mix(back, base, 0.35);
    const secs = [[-0.12, 0.018, 0.016, 0.03, -0.02], [0.1, 0.022, 0.021, 0.022, 0.004], [0.4, 0.024, 0.024, 0.014, 0.01], [0.7, 0.021, 0.022, 0.01, 0.012], [0.92, 0.012, 0.015, 0.007, 0.012], [1, 0.005, 0.006, 0.004, 0.012]];
    const end = onSurf(S, X(0.355), 127, s, 0.012).p;
    const limb = { from: [0.255, 112], to: [0.355, end.y, Math.abs(end.z)], secs, hex: flip, chord: [0.5, 0.8, 0.15] };
    parts.push(foreFlipper(S, s, limb));
    for (let k = 0; k < 5; k++) { // 氷に呼吸穴をあける丈夫な爪
      const f = (k - 2) / 2;
      const b = [end.x + 0.012 + f * 0.007 - Math.abs(f) * -0.004, end.y + 0.004 + f * 0.0125, end.z];
      parts.push(rod(solid, 0.0032, 0.0006, b, add(b, unit([-0.9, -0.32, s * 0.05]), 0.023), 0x1d1a18, 4));
    }
    parts.push(...hindFlipper(solid, s, { s0: 0.83, s1: 0.905, z: 0.013, thick: 0.0062, r: 0.017, spread: 0.046, tips: [1, 0.984, 0.975, 0.984, 1], hex: flip, web: mix(flip, 0x000000, 0.18), claw: { hex: 0x1d1a18, len: 0.008 } }));
  }
  parts.push(body(spine([[X(0.865), 0.006, 0], [X(0.895), 0.004, 0], [X(0.915), 0.002, 0]], [[0.01, 0.013], [0.007, 0.01], [0.002, 0.003]], 4), () => back, 6)); // 短い尾
  return { parts, mode: 0 };
}

// ---- トド（おとなのオス） -----------------------------------------------------------------------------------------
// 頭と吻は大きく幅広い。首から肩にかけてがいちばん太く、たてがみのような長い毛が生える。腰へ向かって細くなる
const STELLER = rows([
  [0, -0.004, 0.012, 0.014, 0.016], [0.004, -0.004, 0.022, 0.022, 0.028], [0.013, -0.002, 0.029, 0.029, 0.037], [0.028, 0, 0.033, 0.034, 0.042], [0.045, 0.002, 0.037, 0.038, 0.045], [0.062, 0.004, 0.047, 0.041, 0.051], [0.085, 0.005, 0.06, 0.045, 0.06],
  [0.115, 0.004, 0.07, 0.058, 0.071], [0.15, 0.002, 0.08, 0.076, 0.082], [0.19, 0, 0.095, 0.094, 0.097], [0.24, 0, 0.108, 0.11, 0.111], [0.3, 0, 0.114, 0.117, 0.118], [0.36, 0, 0.114, 0.118, 0.12], [0.43, 0, 0.106, 0.109, 0.112],
  [0.51, 0, 0.092, 0.095, 0.097], [0.59, 0, 0.076, 0.078, 0.081], [0.67, 0, 0.058, 0.059, 0.065], [0.74, 0, 0.041, 0.041, 0.051], [0.79, 0, 0.028, 0.027, 0.04], [0.82, 0, 0.016, 0.015, 0.03],
]);
const LION_S = [0, 0.004, 0.012, 0.024, 0.036, 0.048, 0.06, 0.073, 0.087, 0.102, 0.118, 0.135, 0.153, 0.172, 0.192, 0.213, 0.235, 0.258, 0.282, 0.307, 0.333, 0.36, 0.39, 0.422, 0.456, 0.492, 0.53, 0.568, 0.606, 0.644, 0.682, 0.718, 0.752, 0.782, 0.82].map(X);
function todo(c, { solid }) {
  const { body: tan, belly, fin } = c.colors;
  const pale = mix(tan, 0xd0b488, 0.45);
  const brown = mix(fin, 0x4a2e1e, 0.25);
  const BLK = 0x1d1a19;
  const S = surfOf(STELLER, (q, x, deg) => { // たてがみ：首から胸の毛のふぞろいな段
    const s = 0.5 - x;
    if (s > 0.12 && s < 0.34 && deg > 8) { const k = 1 + 0.035 * (0.6 + Math.sin(deg * 0.35 + s * 160)) * Math.sin(((s - 0.12) / 0.22) * Math.PI); q.y *= k; q.z *= k; }
    return q;
  });
  const parts = [zoned(S, LION_S, [
    { n: 6, to: () => 84, hex: (u, deg, h) => mix(pale, tan, 0.15 + deg / 130 + (h - 0.5) * 0.35) },
    { n: 3, to: () => 138, hex: (u, deg, h) => mix(tan, brown, (deg - 84) / 75 + (h - 0.5) * 0.3) },
    { n: 2, hex: (u, deg, h) => mix(brown, 0x5a3826, h * 0.5) },
  ])];
  for (const s of [1, -1]) {
    parts.push(...eye(solid, S, X(0.066), 55, 0.0078, { hex: 0x15100d, side: s, sink: 0.35 }));
    // 耳：小さくとがった耳たぶが後ろ下を向く
    const e = onSurf(S, X(0.112), 66, s, -0.003);
    parts.push(rod(solid, 0.0058, 0.0012, e.p.toArray(), add(e.p.toArray(), unit([-0.85, -0.25, s * 0.6]), 0.022), brown, 5));
    parts.push(line(S, [[X(0.002), 124], [X(0.02), 122], [X(0.045), 114], [X(0.062), 106]], 0.0032, { hex: BLK, side: s }));
    parts.push(oval(S, { u: X(0.004), deg: 30, ru: 0.0045, rd: 28, hex: BLK, side: s, n: 8 })); // 鼻
    parts.push(whiskers(S, [[0.012, 88, 0.06], [0.012, 102, 0.066], [0.018, 80, 0.062], [0.019, 94, 0.072], [0.02, 108, 0.064], [0.027, 86, 0.06], [0.028, 100, 0.066]], 0xe6ddc8, s));
    // 前あし：とても長く幅広い翼。毛のない黒い皮膚で、水を左右へかく。爪は痕だけ
    const secs = [[-0.1, 0.03, 0.045, 0.05, -0.014], [0.08, 0.037, 0.05, 0.036], [0.3, 0.04, 0.052, 0.024], [0.52, 0.037, 0.051, 0.017], [0.72, 0.029, 0.047, 0.012], [0.88, 0.016, 0.038, 0.008], [0.97, 0.002, 0.022, 0.005], [1, -0.004, 0.011, 0.003]];
    const [g] = wound([foreFlipper(S, s, { from: [0.305, 122], to: [0.425, -0.2, 0.27], secs, hex: (j) => (j < 1 ? brown : BLK), chord: [0.88, -0.1, 0.46] })]);
    const root = onSurf(S, X(0.305), 122, s).p.toArray();
    parts.push(tagFin(g, FIN.PAIRED, [root, add(root, [0.03, 0, 0], 1), add(root, [-0.04, 0, 0], 1)]));
    // 後ろあし：長く幅広い。泳ぐときは左右をそろえて後ろへ伸ばし、かじにする。指先の先まで軟骨の皮ひもが伸びる
    const z = 0.026;
    parts.push(body(spine([[X(0.775), 0, s * z * 0.8], [X(0.815), -0.003, s * z], [X(0.85), -0.006, s * (z + 0.005)]], [[0.02, 0.022], [0.014, 0.019], [0.009, 0.02]], 5), (j) => (j < 2 ? brown : BLK), 8));
    const pad = [[0.84, 0.018, 0.017, 0.016], [0.875, 0.024, 0.022, 0.012], [0.91, 0.029, 0.027, 0.009], [0.94, 0.031, 0.029, 0.007]];
    parts.push(foil(pad.map(([u, a, b, t]) => ({ a: [X(u), -0.008, s * (z + 0.008 + a)], b: [X(u), -0.004, s * (z + 0.006 - b * 0.75)], t })), BLK));
    for (let k = 0; k < 5; k++) {
      const f = k / 4;
      const len = [0.062, 0.052, 0.048, 0.05, 0.056][k];
      const zz = z + 0.006 + 0.031 - f * 0.052;
      const dz = 0.009 - f * 0.012;
      parts.push(foil([{ a: [X(0.932), -0.007, s * (zz + 0.0065)], b: [X(0.932), -0.006, s * (zz - 0.0065)], t: 0.007 }, { a: [X(0.932 + len * 0.6), -0.008, s * (zz + 0.0055 + dz * 0.7)], b: [X(0.932 + len * 0.6), -0.007, s * (zz - 0.0055 + dz * 0.7)], t: 0.005 }, { a: [X(0.932 + len), -0.009, s * (zz + 0.003 + dz)], b: [X(0.932 + len), -0.008, s * (zz - 0.003 + dz)], t: 0.003 }], BLK, [[0, 0], [0.5, 1], [1, 0], [0.5, -1]]));
    }
  }
  parts.push(body(spine([[X(0.8), 0.006, 0], [X(0.825), 0.005, 0], [X(0.845), 0.003, 0]], [0.011, 0.008, 0.002], 4), () => tan, 6)); // 短い尾
  return { parts, mode: 0 };
}

// ---- セイウチ（おとなのオス） -------------------------------------------------------------------------------------
// 首・胸・肩がとても太く、尾へ向かって細くなる。頭は小さめで、吻は短くとても幅広い
const WALRUS = rows([
  [0, -0.012, 0.026, 0.03, 0.044], [0.004, -0.012, 0.038, 0.04, 0.058], [0.013, -0.011, 0.047, 0.046, 0.067], [0.028, -0.008, 0.054, 0.05, 0.07], [0.046, -0.003, 0.061, 0.054, 0.069], [0.066, 0.001, 0.067, 0.061, 0.071], [0.09, 0.002, 0.073, 0.073, 0.079],
  [0.12, 0, 0.087, 0.091, 0.095], [0.155, 0, 0.102, 0.107, 0.111], [0.2, 0, 0.126, 0.131, 0.136], [0.26, 0, 0.143, 0.149, 0.154], [0.33, 0, 0.148, 0.155, 0.16], [0.41, 0, 0.143, 0.15, 0.156], [0.49, 0, 0.13, 0.136, 0.143],
  [0.57, 0, 0.111, 0.116, 0.124], [0.65, 0, 0.087, 0.09, 0.1], [0.72, 0, 0.063, 0.064, 0.076], [0.78, 0, 0.042, 0.042, 0.055], [0.83, 0, 0.025, 0.025, 0.04], [0.86, 0, 0.014, 0.014, 0.028],
]);
const FOLDS = [0.098, 0.128, 0.16, 0.195, 0.235, 0.28, 0.33, 0.385, 0.44]; // 首から胸の深いしわ
const WAL_S = [0, 0.004, 0.013, 0.027, 0.044, 0.062, 0.08, 0.098, 0.112, 0.128, 0.143, 0.16, 0.177, 0.195, 0.214, 0.235, 0.257, 0.28, 0.305, 0.33, 0.357, 0.385, 0.412, 0.44, 0.48, 0.53, 0.58, 0.63, 0.68, 0.73, 0.78, 0.825, 0.86].map(X);
/** 首と胸のいぼ（年をとったオスだけ）。[s, 角度] */
const KNOBS = [[0.138, 70], [0.15, 98], [0.168, 54], [0.172, 84], [0.178, 116], [0.2, 68], [0.208, 100], [0.222, 128], [0.232, 82], [0.25, 110], [0.262, 60], [0.272, 94], [0.295, 120], [0.308, 78], [0.335, 104]];
function seiuchi(c, { solid }) {
  const { belly, fin } = c.colors;
  const skinC = mix(c.colors.body, 0x84705e, 0.45);
  const deep = mix(fin, 0x4a3026, 0.35);
  const S = surfOf(WALRUS, (q, x, deg) => {
    const s = 0.5 - x;
    let k = 1;
    for (const f of FOLDS) k -= 0.05 * Math.exp(-(((s - f) / 0.006) ** 2)) * (0.55 + 0.45 * Math.sin(deg * 0.05 + f * 40));
    q.y = (q.y) * k;
    q.z *= k;
    return q;
  });
  const fold = (u) => FOLDS.some((f) => Math.abs(0.5 - u - f) < 0.0085);
  const parts = [zoned(S, WAL_S, [
    { n: 5, to: () => 86, hex: (u, deg, h) => mix(mix(skinC, deep, 0.28 - deg / 400 + (h - 0.5) * 0.3), deep, fold(u) ? 0.35 : 0) },
    { n: 5, hex: (u, deg, h) => mix(mix(skinC, belly, 0.35 + (h - 0.5) * 0.4), deep, fold(u) ? 0.4 : 0) },
  ])];
  const IVORY = 0xd9d2bb;
  for (const s of [1, -1]) {
    // ひげの生える肉のパッド：吻の前の面に左右1つずつ張り出す。短く硬い毛が何列も並ぶ
    const pad = new THREE.Vector3(X(0.008), -0.026, s * 0.031);
    const R = [0.026, 0.037, 0.034];
    const PAD = mix(skinC, 0xc4a48c, 0.4);
    const g = solid(new THREE.IcosahedronGeometry(1, 2).scale(...R), PAD, new THREE.Matrix4().setPosition(pad));
    parts.push(g);
    const hairs = [];
    for (let r = 0; r < 5; r++) for (let k = 0; k < 6; k++) {
      const a = (-0.95 + r * 0.4);
      const b = (-0.75 + (k + (r % 2) * 0.5) * 0.36);
      const n = new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(a), s * Math.cos(a) * Math.sin(b)).normalize();
      hairs.push({ p: pad.clone().add(new THREE.Vector3(n.x * R[0], n.y * R[1], n.z * R[2])), n: n.clone().add(new THREE.Vector3(-0.1, -1.25, 0)).normalize(), len: 0.0016, w: 0.0016, h: 0.012 + 0.008 * Math.max(0, b), hex: 0xcabf9f });
    }
    parts.push(spikes(hairs));
    parts.push(...eye(solid, S, X(0.056), 56, 0.0062, { hex: 0x1c100e, side: s, sink: 0.05 }));
    parts.push(oval(S, { u: X(0.058), deg: 56, ru: 0.0115, rd: 12, hex: mix(deep, 0x6a3a30, 0.4), side: s, n: 9, hole: 0.5 })); // 赤みのある目のふち
    parts.push(oval(S, { u: X(0.005), deg: 24, ru: 0.005, rd: 9, hex: 0x201512, side: s, n: 7 })); // 鼻孔は吻の上
    parts.push(oval(S, { u: X(0.092), deg: 66, ru: 0.004, rd: 3.6, hex: 0x3a221a, side: s, n: 6 })); // 耳たぶは無い
    // 牙：上あごの犬歯。オスは太くまっすぐぎみで、先へ少し開く
    parts.push(body(spine([[X(0.02), -0.036, s * 0.032], [X(0.015), -0.088, s * 0.037], [X(0.02), -0.142, s * 0.043], [X(0.031), -0.19, s * 0.048]], [[0.0105, 0.0085], [0.0098, 0.0078], [0.0078, 0.0062], [0.0022, 0.002]], 8), (j) => (j > 4 ? IVORY : mix(IVORY, 0xb8a888, 0.35)), 7));
    for (const [u, deg] of KNOBS) parts.push(oval(S, { u: X(u + (s > 0 ? 0 : 0.007)), deg: deg + (s > 0 ? 0 : 5), ru: 0.0085, rd: 3.6, hex: mix(skinC, 0xc8a890, 0.22), side: s, n: 6, lift: 0.003 }));
    // 前あし：短く四角い。アシカの前あしに似るが、小さな爪が5本ある
    const secs = [[-0.12, 0.036, 0.034, 0.05, -0.02], [0.1, 0.04, 0.038, 0.034], [0.35, 0.043, 0.041, 0.022], [0.62, 0.043, 0.043, 0.015], [0.86, 0.036, 0.042, 0.01], [1, 0.02, 0.034, 0.005]];
    const F = { from: [0.305, 126], to: [0.385, -0.215, 0.15], secs, hex: (j) => (j < 1 ? mix(skinC, deep, 0.3) : deep), chord: [0.8, -0.3, 0.5] };
    const root = onSurf(S, X(0.305), 126, s).p.toArray();
    parts.push(tagFin(wound([foreFlipper(S, s, F)])[0], FIN.PAIRED, [root, add(root, [0.03, 0, 0], 1), add(root, [-0.03, 0, 0], 1)]));
    parts.push(...hindFlipper(solid, s, { s0: 0.8, s1: 0.885, z: 0.018, thick: 0.0082, r: 0.024, spread: 0.058, tips: [1, 0.98, 0.97, 0.98, 1], hex: deep, web: mix(deep, 0x000000, 0.16), claw: { hex: 0x2a1c18, len: 0.006 } }));
  }
  parts.push(line(S, [[X(0.003), 168], [X(0.003), 180]], 0.004, { hex: 0x24120e }));
  return { parts, mode: 0 };
}

const PINNIPED = { wamonazarashi, todo, seiuchi };
/** 該当する種なら { parts, mode } を返す（mode 0 = 体と後ろあしを左右に振る。トドは前あしも羽ばたかせる。swimStyles.js） */
export function pinnipedKind(c, helpers) {
  const build = PINNIPED[c.id];
  if (!build) return null;
  const { parts, mode } = build(c, helpers);
  finish(parts).forEach((g) => { g.userData.photo = true; });
  return { parts, mode };
}
