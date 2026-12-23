import * as THREE from 'three';
import { body, spine } from '../creatureKit.js';
import { line, onSurf, oval } from '../creatureZone.js';
import { whiskers } from '../creatureSoftPinniped.js';
import { V, X, paw } from './sea72.js';

/** アザラシ3種で共有する顔とあし。寸法は全長（鼻先〜後ろあしの先）を1 */

/** 頭と首の断面：[s, 背の高さ, 腹の高さ, 幅の半分] で書き、rows の形に直す（横の輪郭をそのまま決められる） */
export const headRows = (list) => list.map(([s, hi, lo, w]) => [s, (hi + lo) / 2, (hi - lo) / 2, (hi - lo) / 2, w]);

/** 顔の起伏：ひげの生える左右の頬のふくらみ、目のくぼみ。eyeS・eyeDeg は目の位置（頬はその手前に置く） */
export const muzzle = (eyeS, eyeDeg, { pad = 0.1, socket = 0.05 } = {}) => (q, x, deg) => {
  const s = 0.5 - x;
  const a = Math.exp(-(((s - eyeS * 0.36) / (eyeS * 0.26)) ** 2)) * Math.exp(-(((deg - 98) / 30) ** 2)); // 頬のふくらみ
  const e = Math.exp(-(((s - eyeS) / (eyeS * 0.3)) ** 2)) * Math.exp(-(((deg - eyeDeg) / 16) ** 2)); // 目のまわりのくぼみ
  q.z *= 1 + pad * a - socket * e;
  q.y -= 0.12 * pad * a * eyeS * 0.3;
  return q;
};

/** 顔の部品。eye [s, 角度, 半径]、mouth 口の線の点、nose 鼻孔、hairs ひげ、ear 耳の穴 */
export function face(solid, S, { eye, rim, mouth, lip, nose, noseHex = 0x100e0e, ear, hairs, hair = 0xe2dfd4, lid = null }) {
  const parts = [];
  for (const s of [1, -1]) {
    const { p, n } = onSurf(S, X(eye[0]), eye[1], s, -eye[2] * 0.42);
    parts.push(solid(new THREE.IcosahedronGeometry(eye[2], 1), 0x0d0a09, new THREE.Matrix4().setPosition(p)));
    parts.push(solid(new THREE.IcosahedronGeometry(eye[2] * 0.2, 0), 0xf4f4f2, new THREE.Matrix4().setPosition(p.clone().addScaledVector(V(0.45, 0.8, s * 0.15).addScaledVector(n, 1).normalize(), eye[2] * 0.95))));
    const perDeg = S(X(eye[0]), eye[1] + 3, s).distanceTo(S(X(eye[0]), eye[1] - 3, s)) / 6; // 角度1度あたりの長さ
    parts.push(oval(S, { u: X(eye[0] + 0.0008), deg: eye[1], ru: eye[2] * 1.22, rd: (eye[2] * 1.22) / perDeg, hex: rim, side: s, n: 10, lift: 0.0009, eps: 0.002 }));
    if (lid) parts.push(oval(S, { u: X(eye[0] + 0.004), deg: eye[1] - lid.up, ru: 0.004, rd: 5, hex: lid.hex, side: s, n: 6, eps: 0.002 })); // 目の上の毛の生える斑
    parts.push(line(S, mouth.map(([u, d]) => [X(u), d]), mouth.map(([, , t]) => t), { hex: lip, side: s, eps: 0.0015 }));
    parts.push(oval(S, { u: X(nose[0]), deg: nose[1], ru: nose[2], rd: nose[3], rot: 0.5, hex: noseHex, side: s, n: 7, eps: 0.001 }));
    parts.push(oval(S, { u: X(ear[0]), deg: ear[1], ru: 0.0032, rd: 3, hex: lip, side: s, n: 6 }));
    parts.push(whiskers(S, hairs, hair, s, 0.0011));
  }
  return parts;
}

/** ひげの並び：頬のふくらみに3列。k は吻の長さの倍率、len は長さ */
export const hairRows = (k, len) => [[0.011, 88, 0.9], [0.011, 103, 1], [0.017, 80, 0.95], [0.018, 94, 1.1], [0.019, 108, 1], [0.025, 87, 0.95], [0.026, 101, 1]].map(([u, d, l]) => [u * k, d, l * len]);

/**
 * 前あし：手のひらを体に向けて体の下寄りの側面に沿わせ、指先を後ろ下へ。親指（前・下の縁）がいちばん長い。
 * from・to は [s, 角度]、w 手のひらの幅の半分、len 指の長さ
 */
export function foreFlipper(S, side, { from, to, w, len, thick = 0.012, lift = 0.008, hex, web, claw, lens = [1, 0.94, 0.84, 0.72, 0.58] }) {
  const A = onSurf(S, X(from[0]), from[1], side, -0.022);
  const B = onSurf(S, X(to[0]), to[1], side, lift);
  const n = B.n.clone().lerp(A.n, 0.3).normalize();
  const d = B.p.clone().sub(A.p).normalize();
  n.addScaledVector(d, -n.dot(d)).normalize();
  const c = V().crossVectors(d, n).normalize();
  if (c.y > 0) c.negate(); // 親指の縁を下（前）へ
  const arm = [[0, 0.62, 0.8, 1.5], [0.36, 0.78, 0.92, 1.25], [0.7, 0.92, 1, 0.85], [1, 1, 1, 0.55]].map(([f, a, b, t]) => [A.p.clone().lerp(B.p, f), w * a, w * b, thick * t]);
  const tips = lens.map((l, i) => {
    const v = 1 - i / 2;
    return B.p.clone().addScaledVector(c, v * w * (0.98 - 0.1 * i / 4) - w * 0.1).addScaledVector(d, len * l).addScaledVector(n, 0.002);
  });
  return paw({ arm, c, n, tips, thick: 0.0032, web: 0.09, hex: (kind) => (kind === 'web' ? web : hex), claw: { hex: claw, len: 0.0105, r: 0.0024 } });
}

/**
 * 後ろあし：後ろへ伸ばし、左右の足の裏を向かい合わせて指を上下の扇形に開く（縦の面）。外側の2本が長い。
 * s0 足首の始まり、s1 指の付け根、root 足首の [高さの半分, 厚みの半分]、spread 扇の高さの半分
 */
export function hindFlipper(side, { s0, s1, z, root, palm, spread, hex, web, claw, end = 1, y = 0 }) {
  const [c, n] = [V(0, 1, 0), V(0.1, 0, side).normalize()];
  const O = (u, k) => V(X(u), y, side * z * k);
  const arm = [[O(s0, 0.62), root[0], root[0], root[1]], [O((s0 * 2 + s1) / 3, 0.85), root[0] * 0.92, root[0] * 0.92, root[1] * 0.8], [O((s0 + s1 * 2) / 3, 1), (root[0] + palm) * 0.47, (root[0] + palm) * 0.47, root[1] * 0.58], [O(s1, 1.1), palm, palm, root[1] * 0.42]];
  const reach = [1, 0.84, 0.77, 0.84, 1].map((k) => s1 + (end - s1) * k);
  const tips = reach.map((u, i) => V(X(u), y + (1 - i / 2) * spread * (i % 4 ? 1.08 : 1), side * (z * 1.25 + 0.002)));
  return paw({ arm, c, n, tips, thick: 0.003, web: 0.24, hex: (kind) => (kind === 'web' ? web : hex), claw: { hex: claw, len: 0.006, r: 0.0018 } });
}

/** 短い尾 */
export const stub = (hex, s = 0.862, r = 0.011) => body(spine([[X(s), 0.006, 0], [X(s + 0.03), 0.005, 0], [X(s + 0.052), 0.003, 0]], [[r, r * 1.3], [r * 0.7, r], [r * 0.2, r * 0.3]], 4), () => hex, 6);

/** 面の上の小さな斑（ふぞろいな丸）。list：[s, 角度, 半径, 色]。w(s) は体の半幅 */
export const spots = (S, w, list, side, n = 6) => list.map(([s, deg, r, hex], i) => oval(S, { u: X(s), deg, ru: r * 1.2, rd: Math.min(13.5, (r / w(s)) * 57.3), rot: (deg % 7) / 3, hex, side, n, wob: 0.2, seed: s * 90 + deg + i, lift: 0.0013 }));
