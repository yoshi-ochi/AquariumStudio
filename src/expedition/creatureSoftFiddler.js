import * as THREE from 'three';
import { mix, basis } from './creatureKit.js';
import { V, hash, dir, go, limb, spike, shellPlate, finish } from './creatureArthro.js';
import { sideLegs, foldedTail } from './creatureCrabKit.js';
import { cutPaint, orient } from './creaturePaint.js';

/**
 * シオマネキ Tubuca arcuata（オス。第54弾。参照なし型）。歩脚を広げた幅を約 1 とし、+X が頭、海底が y = 0。
 *
 * | 項目 | 値 | 出典（推＝推定、△＝Gemini の調査だけ） |
 * | 大きさ | 甲長 20mm・甲幅 35mm（比 0.57）。甲幅の95%は 13.9〜36.8mm | ja.wikipedia・en.wikipedia |
 * | 甲の形 | 逆台形（前が広く後ろが狭い）。眼柄の付け根は中央に寄る（狭額型） | ja.wikipedia・fiddlercrab.info（台湾のガイド） |
 * | 大鉗 | 片方だけ巨大。とても頑丈で、外面に顆粒。赤く、指は白い。指は曲がり、先が合う。下の指の中ほどに歯 | 同上 |
 * | 大鉗の長さ | 甲幅の 2.3〜2.5 倍まで△。可動指は掌部より長い（最大2倍）△ | 論文の本文は確かめられず |
 * | 小さいはさみ | 砂泥をすくう形 | ja.wikipedia |
 * | 眼柄 | 黄色みで長く、眼は黒。地表では立てる。甲幅の 0.45〜0.5 倍△ | fiddlercrab.info・ja.wikipedia |
 * | 甲の色 | 白と黒のまだら。黒は中央と後ろ寄りの太い横帯になり、中に地色の点 | fiddlercrab.info |
 * | 歩脚 | がっちりして、多くは赤 | ja.wikipedia・fiddlercrab.info |
 * 推定：大鉗の長さは甲幅の 1.75 倍（動ける大きさに抑えた）、後縁の幅は前縁の半分、脚の節の長さ、横帯の形
 */
const RED = 0xb8452f;
const DEEP = 0x7f2b22;
const CLAW = 0xcc4e2e;
const PALE = 0xf0e6d8;
const INK = 0x26262a;
const BONE = 0xe6e2d6;
const STALK = 0xcdb465;
const UNDER = 0xd8d0c0;
const Y = 0.19; // 甲のふちの高さ

const HALF = [[0.112, 0], [0.108, 0.016], [0.088, 0.032], [0.098, 0.085], [0.1, 0.145], [0.088, 0.205], [0.045, 0.19], [-0.01, 0.165], [-0.06, 0.14], [-0.105, 0.112], [-0.122, 0.06], [-0.124, 0]];
const bump = (x, z, cx, cz, rx, rz) => Math.exp(-(((x - cx) / rx) ** 2) - ((z - cz) / rz) ** 2);

/** 大きいはさみ：掌部（外面に顆粒）、下の動かない指と、弓なりの動く指。外面は face の向き */
function majorClaw(solid, base, hand, face) {
  const h = V(hand).normalize();
  const f = V(face).addScaledVector(h, -V(face).dot(h)).normalize();
  const u = new THREE.Vector3().crossVectors(f, h).normalize();
  if (u.y < 0) u.negate();
  const P = (l, e, o = 0) => V(base).addScaledVector(h, l).addScaledVector(u, e).addScaledVector(f, o).toArray();
  const S = f.toArray();
  const parts = [];
  // 掌部：[長さの位置, 中心の高さ, 厚み, 高さ]
  const palm = [[0, 0, 0.026, 0.034], [0.05, 0.004, 0.044, 0.072], [0.13, 0.004, 0.052, 0.094], [0.21, 0, 0.046, 0.094], [0.262, -0.002, 0.032, 0.082]];
  parts.push(limb(palm.map(([l, e]) => P(l, e)), palm.map(([, , a, b]) => [a, b]), (j, i) => mix(mix(CLAW, DEEP, 0.3 * hash(i, j)), PALE, j === 3 ? 0.18 : 0), { side: S, n: 10, steps: 5 }));
  for (let q = 0; q < 30; q++) { // 外面の顆粒：掌部の外側に、下ほど小さく
    const l = 0.035 + ((q * 0.7549) % 1) * 0.195;
    const e = -0.066 + ((q * 0.5698 + 0.13) % 1) * 0.142;
    const [a, b] = [0.05, 0.092];
    const k = 1 - (e / b) ** 2;
    if (k < 0.1) continue;
    const r = 0.0062 + 0.0034 * ((e + 0.07) / 0.14);
    parts.push(spike(solid, P(l, e, a * Math.sqrt(k) * (l < 0.07 ? 0.8 : 0.97)), [0, 1, 2].map((m) => S[m] + u.getComponent(m) * (e / b) * 0.6), r * 1.1, r * 1.1, mix(CLAW, PALE, 0.42), 4));
  }
  const tip = (t) => mix(CLAW, PALE, Math.min(1, t * 2.6));
  // 動かない指：下のふちに沿い、先が上へ反る
  parts.push(limb([P(0.235, -0.042), P(0.33, -0.066), P(0.43, -0.068), P(0.525, -0.036), P(0.555, -0.006)], [[0.027, 0.036], [0.022, 0.024], [0.018, 0.019], [0.012, 0.013], [0.002, 0.002]], (j, i, t) => tip(t), { side: S, n: 6, steps: 7 }));
  // 動く指：弓なりに上へふくらみ、先が下の指に合う
  parts.push(limb([P(0.23, 0.052), P(0.3, 0.102), P(0.4, 0.118), P(0.5, 0.07), P(0.562, 0.008)], [[0.025, 0.03], [0.022, 0.023], [0.017, 0.018], [0.011, 0.013], [0.002, 0.002]], (j, i, t) => tip(t), { side: S, n: 6, steps: 7 }));
  // かみ合わせの歯：下の指の中ほどに大きな1つ、ほかは小さい
  const U = u.toArray();
  for (const [l, e, r, k] of [[0.3, -0.04, 0.007, 1], [0.35, -0.046, 0.008, 1], [0.41, -0.05, 0.014, 1], [0.46, -0.044, 0.007, 1], [0.34, 0.088, 0.007, -1], [0.41, 0.099, 0.01, -1], [0.46, 0.082, 0.007, -1]]) parts.push(spike(solid, P(l, e), U.map((v) => v * k), r, r * 1.9, PALE, 4));
  return parts;
}

export function fiddler(solid) {
  const parts = [];
  // ---- 甲：前が広い逆台形で、背が強く丸い。白地に黒の横帯 ----
  const topY = (x, z, r) => Y + 0.062 * Math.max(0, 1 - r ** 2.6) ** 0.62 + (0.012 * bump(x, Math.abs(z), 0.02, 0.095, 0.05, 0.05) - 0.008 * bump(x, Math.abs(z), -0.005, 0.045, 0.06, 0.014)) * (1 - r ** 5);
  const lowY = (r) => Y - 0.022 - 0.092 * Math.sqrt(Math.max(0, 1 - r * r));
  const shell = shellPlate(HALF, -0.005, topY, lowY, (x, z, r, low, i, j) => (low ? mix(UNDER, 0x8a7f74, r > 0.93 ? 0.45 : 0.2 * hash(i, j)) : BONE), { top: [0.2, 0.42, 0.64, 0.83, 1], low: [0.93, 0.62, 0.3] });
  /** 黒い横帯（正が黒）：中央と後ろ寄りの2本。正中でつながる */
  const black = ({ x, y, z }) => {
    if (y < Y - 0.012) return -1;
    const w = Math.abs(z);
    const front = Math.min(x - 0.004 - 0.05 * w, 0.054 + 0.012 * Math.sin(w * 34 + 0.6) - x, 0.178 - w);
    const rear = Math.min(-0.05 + 0.12 * w - x, x + 0.096 - 0.008 * Math.sin(w * 46), 0.108 - w);
    return Math.max(front, rear, Math.min(0.02 - w, x + 0.06, 0.02 - x));
  };
  const dots = [[0.034, 0.05, 0.0085], [0.022, 0.092, 0.0075], [0.046, 0.118, 0.008], [0.028, 0.15, 0.0085], [0.04, 0.018, 0.0065], [-0.074, 0.03, 0.0075], [-0.066, 0.076, 0.008], [-0.084, 0.056, 0.006]];
  const spot = ({ x, y, z }) => (y < Y ? -1 : Math.max(...dots.map(([a, b, r]) => r - Math.hypot(x - a, Math.abs(z) - b))));
  parts.push(cutPaint(cutPaint(shell.g, black, INK, 0), spot, 0xc2bcae, 1));
  // 眼窩の外の角：前へ向いてとがる
  for (const s of [-1, 1]) parts.push(spike(solid, [0.088, Y + 0.002, s * 0.196], [0.75, 0.05, s * 0.8], 0.012, 0.03, BONE, 4));
  // 額：眼柄の間のせまい板が下へ折れる
  parts.push(limb([[0.1, Y + 0.012, 0], [0.122, Y - 0.002, 0], [0.12, Y - 0.032, 0]], [[0.017, 0.007], [0.015, 0.007], [0.008, 0.005]], () => mix(BONE, INK, 0.25), { n: 6, steps: 3 }));
  parts.push(foldedTail(-0.118, 0.04, Y - 0.012, 0.098, 0.034, UNDER));
  for (const s of [-1, 1]) {
    // 長い眼柄：中央寄りの付け根から立つ
    const [a, b] = [[0.098, Y + 0.004, s * 0.024], [0.118, Y + 0.172, s * 0.062]];
    parts.push(limb([a, [0.112, Y + 0.08, s * 0.038], b], [0.0088, 0.0078, 0.0092], () => STALK, { n: 6, steps: 4 }));
    parts.push(solid(new THREE.IcosahedronGeometry(0.0165, 1).scale(1, 1.4, 1), 0x15120f, basis([b[0], b[1] + 0.017, b[2]], [0.06, 1, s * 0.2])));
    parts.push(solid(new THREE.TetrahedronGeometry(0.0048), 0xf6f6f2, new THREE.Matrix4().setPosition(b[0] + 0.012, b[1] + 0.028, b[2] + s * 0.01)));
    // 口のふた（第3顎脚）と短い触角
    parts.push(limb([[0.075, Y - 0.095, s * 0.022], [0.108, Y - 0.07, s * 0.026], [0.108, Y - 0.028, s * 0.024]], [[0.018, 0.01], [0.022, 0.012], [0.016, 0.008]], () => mix(UNDER, STALK, 0.2), { n: 5, steps: 3 }));
    parts.push(limb([[0.1, Y - 0.006, s * 0.046], [0.125, Y + 0.004, s * 0.058], [0.146, Y + 0.018, s * 0.068]], [0.0035, 0.0025, 0.0008], () => STALK, { n: 3, steps: 3 }));
  }

  // ---- 歩脚4対：平たく太い長節 ----
  const walk = sideLegs({
    legs: [[0.062, 0.145, 50, 26, 0.94], [0.018, 0.15, 77, 29, 1.04], [-0.032, 0.135, 104, 27, 1.0], [-0.076, 0.112, 134, 22, 0.86]],
    y: Y - 0.062, seg: [0.042, 0.165, 0.07, 0.132, 0.086], rings: [2, 4, 3, 4, 3],
    thick: [[[0.018, 0.02], [0.019, 0.024]], [[0.018, 0.026], [0.02, 0.036], [0.017, 0.025]], [[0.016, 0.02], [0.018, 0.023]], [[0.016, 0.02], [0.014, 0.017], [0.01, 0.012]], [[0.0095, 0.011], [0.0075, 0.008], [0.0012, 0.0012]]],
    hexFn: (m, t, low, i, key, j) => (m === 4 && t > 0.6 ? 0x5a2a20 : low ? mix(RED, UNDER, 0.55) : mix(mix(RED, DEEP, 0.45 * hash(key + j, i)), PALE, m > 0 && t > 0.88 ? 0.35 : 0)),
  });
  parts.push(...walk.parts);

  // ---- 大きいはさみ（+Z の側）：腕を外へ出し、掌を顔の前へ振り上げる ----
  const arm = [[0.075, Y - 0.052, 0.1]];
  for (const [yaw, pitch, l] of [[42, -6, 0.05], [34, 10, 0.155], [4, 24, 0.075]]) arm.push(go(arm.at(-1), dir(yaw, pitch, 1), l));
  const aR = [[[0.024, 0.026], [0.026, 0.03]], [[0.026, 0.03], [0.032, 0.042], [0.03, 0.038]], [[0.03, 0.036], [0.038, 0.046], [0.03, 0.038]]];
  aR.forEach((r, m) => parts.push(limb([arm[m], arm[m + 1]], r, (j, i) => mix(CLAW, DEEP, 0.4 * hash(i, j + m)), { side: [0, 0, 1], n: 6, steps: m ? 4 : 2 })));
  parts.push(...majorClaw(solid, arm[3], dir(-46, 17, 1), [0.64, 0.12, 0.74]));

  // ---- 小さいはさみ（-Z の側）：先がさじの形。口の前へ下ろす ----
  const small = [[0.08, Y - 0.056, -0.085]];
  for (const [yaw, pitch, l] of [[34, -8, 0.03], [36, -4, 0.082], [-6, -28, 0.038], [-34, -42, 0.05]]) small.push(go(small.at(-1), dir(yaw, pitch, -1), l));
  [[0.012, 0.013], [0.012, 0.015], [0.012, 0.013], [0.013, 0.016]].forEach((r, m) => parts.push(limb([small[m], small[m + 1]], [r, r.map((v) => v * 0.95)], () => mix(RED, UNDER, m > 1 ? 0.45 : 0.15), { n: 5, steps: 2 })));
  for (const k of [-1, 1]) {
    const w = small[4];
    const d = dir(-34, -42 + k * 12, -1);
    parts.push(limb([w, go(w, d, 0.03), go(w, dir(-34, -42 + k * 3, -1), 0.056)], [[0.009, 0.006], [0.0085, 0.005], [0.006, 0.003]], () => PALE, { side: [0, 0, 1], n: 4, steps: 3 }));
  }
  return finish(parts, [() => orient(parts), ...walk.tags]);
}
