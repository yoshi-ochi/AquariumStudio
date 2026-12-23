import { mix, smooth } from '../creatureKit.js';
import { hash, dir, go, lerp3, table, limb, leaf, spike, standLeg, finish } from '../creatureArthro.js';
import { backbone, segBody, whip } from '../creatureLobsterKit.js';
import { sideLegs } from '../creatureCrabKit.js';
import { orient } from '../creaturePaint.js';
import { LIMB, tagLimb } from '../creaturePose.js';
import { claw, reach, joint } from './kit75.js';
import { reliefBody, bump, tuft } from './kit76.js';

/**
 * ゴエモンコシオリエビ Shinkaia crosnieri（第76弾。参照なし型）。腹を伸ばした全長を 1 とし（姿は腹を折りたたむ）、+X が頭、海底が y = 0。
 *
 * | 項目 | 値 | 出典（推＝推定、△＝Gemini の調査だけ） |
 * | 全長に対する比（完模式標本。全長 60.0mm） | 甲長（額角を含む）0.62、額角を除く甲長 0.43、甲幅 0.437、はさみの長さ 右 0.415・左 0.44 | Baba & Williams 1998 の表1 |
 * | 甲 | 上から見て縦長の卵形。背はほぼ平らで溝が無い。側縁はわずかに反り、小さなとげが 25〜30 本並ぶ（モデルは11本） | 同 本文 |
 * | 額角 | 平たい帯の形で、先の 1/3 が三角。縁に小さなとげ 5〜8 本 | 同 |
 * | 眼 | 眼柄は平たい三角の板で、額角の三角の部分の付け根まで届く。角膜は色の無い細い帯だけ | 同 |
 * | はさみ脚 | 強く、左右ほぼ同じ。掌の内側に 7〜8 本、外側に約 17 本（モデルは9本）のとげ。指はまっすぐ | 同 |
 * | 第2〜4脚 | 形はほぼ同じ。背の稜にとげが並ぶ | 同 |
 * | 第5脚 | ずっと細く、折りたたむ。先は小さなはさみ | 同 |
 * | 毛 | 頭胸部の腹側、頬の板（甲の縁の下）、第1〜4脚の付け根〜長節に、長い羽毛状の毛が密生する | 同 |
 * | 触角 | はさみを伸ばした先まで届く | 同 |
 * | 色 | 白。とげの先は黄色い△ | JAMSTEC の紹介・△ |
 * 推定：はさみ脚の全長は額角込みの甲長の 1.6 倍（△は「2倍強」）、歩脚は 1.15 倍、甲と脚の厚み、毛の長さ（甲幅の 1/4）と淡い黄の色
 */
const WHITE = 0xe4e1d8; const SHADE = 0xbdb8ab; const WARM = 0xd8ceb4; const THORN = 0xd6bd80; const HAIR = 0xd6c79a; const HAIR2 = 0xb7a673;
const Y = 0.215;

const PALM = [[0, -0.075, 0.075, 0.06], [0.07, -0.13, 0.13, 0.09], [0.2, -0.165, 0.18, 0.115], [0.36, -0.175, 0.185, 0.115], [0.47, -0.17, 0.12, 0.1], [0.54, -0.162, 0.0, 0.085], [0.72, -0.12, -0.018, 0.062], [0.88, -0.07, -0.012, 0.042], [1, 0, 0.022, 0.01]];
const DACT = [[-0.05, -0.07, 0.07, 0.075], [0.08, -0.07, 0.072, 0.072], [0.26, -0.055, 0.055, 0.055], [0.42, -0.05, 0.03, 0.036], [0.54, -0.055, -0.02, 0.009]];

export function goemonkoshioriebi(c, { solid }) {
  const parts = [];
  const tags = [];
  const hair = (q) => mix(HAIR, HAIR2, 0.2 + 0.6 * hash(q, parts.length));

  // ---- 甲：縦長の卵形。まん中（胃域〜心域）がゆるく高く、縁は平たい ----
  const W = table([[-0.29, 0.13], [-0.262, 0.168], [-0.21, 0.2], [-0.14, 0.2165], [-0.07, 0.2185], [0, 0.21], [0.06, 0.192], [0.105, 0.168], [0.135, 0.145], [0.15, 0.125]]);
  const relief = (x, z) => 0.026 * bump(x, z, 0.04, 0, 0.1, 0.09) + 0.02 * bump(x, z, -0.13, 0, 0.1, 0.075) + 0.012 * smooth(0.8, 0.96, Math.abs(z) / W(x)[0]);
  const shell = reliefBody([0.15, 0.135, 0.105, 0.06, 0.02, -0.025, -0.07, -0.115, -0.16, -0.21, -0.262, -0.29].map((x) => {
    const t = Math.abs(x + 0.07) / 0.22;
    return [x, Y, 0.05 - 0.02 * t * t, 0.085 - 0.03 * t * t, W(x)[0]];
  }), { N: 22, pw: 0.72, ph: 0.75, relief, hexFn: (x, z, up, i, j) => {
    if (up < 0) return mix(SHADE, WARM, hash(i, j));
    const e = Math.abs(z) / W(x)[0];
    return mix(WHITE, e > 0.82 ? WARM : SHADE, e > 0.82 ? 0.55 : 0.12 + 0.25 * hash(i, j) * (1 - bump(x, z, -0.03, 0, 0.16, 0.09)));
  } });
  parts.push(shell.g);

  // ---- 額角と、両脇の平たい眼柄 ----
  const R = [[0.13, Y + 0.042, 0], [0.34, Y + 0.036, 0]];
  parts.push(leaf(R[0], R[1], [[0.066, 0.066], [0.061, 0.061], [0.053, 0.053], [0.045, 0.045], [0.03, 0.03], [0.002, 0.002]], [0, 0, 1], 0.016, (j) => mix(WHITE, WARM, 0.12 + 0.05 * j)));
  for (const s of [-1, 1]) {
    for (const [x, z] of [[0.262, 0.044], [0.287, 0.033], [0.31, 0.02]]) parts.push(spike(solid, [x, Y + 0.037, s * z], [1, 0, s * 0.7], 0.0055, 0.016, THORN));
    parts.push(leaf([0.125, Y + 0.018, s * 0.082], [0.268, Y + 0.02, s * 0.07], [[0.034, 0.034], [0.034, 0.034], [0.025, 0.025], [0.002, 0.002]], [0, 0, 1], 0.012, (j) => mix(WHITE, WARM, 0.35 + 0.1 * j)));
    parts.push(leaf([0.152, Y + 0.031, s * 0.074], [0.166, Y + 0.031, s * 0.108], [[0.003, 0.003], [0.0062, 0.0062], [0.003, 0.003]], [1, 0, 0], 0.004, () => 0xa08f88)); // 名残りの角膜（細い帯）
    parts.push(spike(solid, [0.215, Y + 0.02, s * 0.1], [1, 0, s * 0.9], 0.0065, 0.02, THORN));
    // 甲の前の角のとげと、側縁に並ぶ小さなとげ
    parts.push(spike(solid, [0.128, Y + 0.006, s * 0.14], [1, 0.1, s * 0.5], 0.0125, 0.042, WHITE, 4));
    for (let q = 0; q < 11; q++) { const x = 0.1 - q * 0.029; parts.push(spike(solid, [x, Y + 0.008, s * (W(x)[0] - 0.004)], [0.9, 0.35, s], 0.0068, q === 2 ? 0.026 : 0.019, THORN)); }
    // 触角
    const T = [0.2, Y - 0.018, s * 0.118];
    parts.push(limb([[0.11, Y - 0.02, s * 0.11], T], [[0.02, 0.014], [0.012, 0.009]], () => WARM, { n: 5, steps: 3 }));
    parts.push(whip([T, [0.36, Y + 0.05, s * 0.2], [0.52, Y + 0.1, s * 0.36], [0.68, Y + 0.09, s * 0.52]], 0.0048, 0.0014, () => WARM, { n: 3, steps: 9 }));
    parts.push(limb([[0.13, Y - 0.026, s * 0.04], [0.235, Y - 0.005, s * 0.046], [0.27, Y + 0.004, s * 0.05]], [0.01, 0.006, 0.0015], () => WARM, { n: 4, steps: 4 }));
    // 口のふた（第3顎脚）
    parts.push(limb([[0.04, Y - 0.075, s * 0.045], [0.14, Y - 0.07, s * 0.05], [0.19, Y - 0.035, s * 0.034]], [[0.024, 0.016], [0.022, 0.015], [0.008, 0.008]], () => WARM, { n: 5, steps: 4 }));
  }

  // ---- 腹：後ろで折れて、体の下へ前向きにたたむ ----
  const B = backbone(-0.262, -0.62, Y - 0.002, (s) => 12 + 170 * smooth(-0.272, -0.45, s));
  const seg = [-0.262, -0.3, -0.34, -0.38, -0.425, -0.475, -0.53];
  const st = seg.slice(0, -1).flatMap((a, q) => {
    const d = a - seg[q + 1];
    const w = 0.165 - 0.011 * q;
    return [[a, w * 0.95, 0.03, 0.022, 'gap'], [a - d * 0.25, w, 0.036, 0.022, ''], [a - d * 0.9, w * 0.99, 0.036, 0.022, '']];
  });
  parts.push(segBody(B, [...st, [-0.53, 0.1, 0.02, 0.014, ''], [-0.56, 0.075, 0.01, 0.01, '']], (k, i, s, tag) => (k > 3 ? WARM : mix(WHITE, SHADE, tag === 'gap' ? 0.8 : 0.1 + 0.2 * hash(i, s))), { N: 12, pow: 0.7 }));
  for (const s of [-1, 1]) for (const [z, yaw] of [[0.035, 8], [0.08, 32]]) { // 尾扇：体の下で前を向く
    const a = B.place(-0.54, 0, s * z);
    parts.push(leaf(a, go(a, dir(yaw, -2, s), 0.105), [[0.022, 0.022], [0.034, 0.034], [0.02, 0.02]], [0, 0, 1], 0.007, () => WARM));
  }

  // ---- 第2〜4脚 ----
  const legs = [[0.045, 0.165, 58, 24, 1.02], [-0.045, 0.175, 88, 24, 1], [-0.135, 0.165, 120, 21, 0.94]];
  const L = { seg: [0.05, 0.235, 0.115, 0.195, 0.11], y: Y - 0.052, wrist: -8, dactyl: -14, sweep: 6, reach: 0.5 };
  const skin = (m, t, low, i, key, j) => (m === 4 && t > 0.66 ? THORN : low ? mix(SHADE, WARM, 0.5) : mix(WHITE, SHADE, (m > 0 && (t < 0.1 || t > 0.9) ? 0.55 : 0.08) + 0.22 * hash(key + j, i)));
  const walk = sideLegs({ ...L, legs, rings: [2, 5, 3, 4, 3], n: 6, hexFn: skin,
    thick: [[[0.026, 0.032], [0.026, 0.035]], [[0.023, 0.034], [0.026, 0.044], [0.024, 0.038]], [[0.022, 0.03], [0.027, 0.037], [0.023, 0.032]], [[0.021, 0.028], [0.021, 0.028], [0.016, 0.02]], [[0.014, 0.018], [0.011, 0.013], [0.0015, 0.0015]]] });
  parts.push(...walk.parts);
  tags.push(...walk.tags);
  legs.forEach(([rx, rz, yaw, up, k], q) => {
    for (const s of [-1, 1]) {
      const hip = [rx, L.y, s * rz];
      const l = L.seg.map((v) => v * k);
      const P = standLeg(hip, [[yaw, 4, l[0]], [yaw, up, l[1]], [yaw + 3, L.wrist, l[2]], [yaw + L.sweep, 0, l[3]], [yaw + L.sweep, 0, l[4]]], s, { drop: 3, dactyl: L.dactyl });
      const mine = [];
      const along = dir(yaw, 0, s);
      const flat = dir(yaw + 90, 0, s);
      // 長節の下と両脇から垂れる毛、背の稜のとげ
      for (let m = 0; m < 5; m++) {
        const p = lerp3(P[1], P[2], 0.04 + m * 0.215);
        const e = m % 2 ? 1 : -1;
        mine.push(...tuft(go([p[0], p[1] - 0.022, p[2]], flat, e * 0.012), go([0, -1, 0], flat, e * 0.45), 0.085 - 0.006 * m, { k: 3, r: 0.0085, across: along, hex: hair, sag: 0.1 }));
      }
      for (const [a, ts] of [[1, [0.5, 0.75, 0.97]], [2, [0.35, 0.92]], [3, [0.2, 0.5, 0.8]]]) for (const t of ts) mine.push(spike(solid, go(lerp3(P[a], P[a + 1], t), [0, 1, 0], a === 1 ? 0.034 : a === 2 ? 0.03 : 0.022), go([0, 1, 0], along, 0.9), 0.0062, 0.019, THORN));
      parts.push(...mine);
      for (const g of mine) tags.push(() => tagLimb(g, (q + (s > 0 ? 0 : 1)) % 2 ? LIMB.LEG : LIMB.LEG_R, (p) => Math.min(1, Math.max(0, Math.hypot(p.x - hip[0], p.z - hip[2]) - 0.02) / L.reach)));
    }
  });

  // 口の下〜胸の正中の毛
  for (let q = 0; q < 5; q++) for (const z of q % 2 ? [-0.055, 0, 0.055] : [-0.03, 0.03]) parts.push(...tuft([0.145 - q * 0.035, Y - 0.07, z], [0.2 - 0.05 * q, -1, z * 2], 0.09, { k: 3, r: 0.0115, across: [0, 0, 1], hex: hair, sag: 0.05 }));
  for (const s of [-1, 1]) {
    // ---- 頭胸部の腹側の毛：頬の板（甲の縁の下）の列と、胸の下の列 ----
    for (let q = 0; q < 9; q++) {
      const x = 0.125 - q * 0.043;
      parts.push(...tuft([x, Y - 0.038, s * (W(x)[0] - 0.028)], [0.15, -1, s * 0.42], 0.098 + 0.016 * hash(q, s), { k: 4, r: 0.0095, hex: hair, sag: 0.08 }));
    }
    for (let q = 0; q < 6; q++) parts.push(...tuft([0.13 - q * 0.045, Y - 0.066, s * (0.1 - 0.012 * (q % 2))], [0.12, -1, s * 0.15], 0.092, { k: 3, r: 0.0105, hex: hair, sag: 0.05 }));

    // ---- はさみ脚：長く、平たい。前へ伸ばして内へ向ける ----
    const A = reach([0.09, Y - 0.05, s * 0.125], [[44, -2, 0.06], [36, 8, 0.29], [10, -4, 0.175]], s);
    const arm = (j, i, t) => mix(WHITE, SHADE, (t > 0.8 ? 0.45 : 0.06) + 0.22 * hash(i, j));
    parts.push(joint(A[0], A[1], 0.029, 0.03, arm, 6), joint(A[1], A[2], 0.029, 0.045, arm, 7), joint(A[2], A[3], 0.038, 0.046, arm, 7));
    const K = claw(A[3], dir(-13, -7, s), [0, 0.5, -s], { len: s > 0 ? 0.415 : 0.44, palm: PALM, dact: DACT, hinge: [0.46, 0.115], gape: 9, n: 8,
      hexFn: (d, t, i, j) => ((d ? t > 0.44 : t > 0.92) ? THORN : mix(WHITE, SHADE, 0.04 + 0.22 * hash(i, j + d))) });
    parts.push(...K.parts);
    const [lo, hi] = [table(PALM.map((q) => [q[0], q[1]])), table(PALM.map((q) => [q[0], q[2]]))];
    const lean = (u, k) => u.map((v, i) => v + K.h[i] * k);
    for (let q = 0; q < 5; q++) { const l = 0.08 + q * 0.085; parts.push(spike(solid, K.at(l, hi(l)[0] - 0.012), lean(K.u, 0.7), 0.0085, 0.028, THORN)); }
    for (let q = 0; q < 9; q++) { const l = 0.1 + q * 0.093; parts.push(spike(solid, K.at(l, lo(l)[0] + 0.012), lean(K.u.map((v) => -v), 0.8), 0.0065, 0.02, THORN)); }
    for (let q = 0; q < 4; q++) parts.push(spike(solid, K.dactAt(0.04 + q * 0.1, 0.064 - q * 0.008), lean(K.u, 0.8), 0.006, 0.019, THORN));
    for (const [a, t, r] of [[1, 0.62, 0.036], [1, 0.95, 0.042], [2, 0.25, 0.042], [2, 0.55, 0.045], [2, 0.88, 0.042]]) {
      const p = lerp3(A[a], A[a + 1], t);
      for (const u of [[0, 1, 0], K.u]) parts.push(spike(solid, go(p, u, r), lean(u, 0.8), 0.0075, 0.026, THORN));
    }
    for (let q = 0; q < 6; q++) { // 長節の下の毛
      const p = lerp3(A[1], A[2], q * 0.185);
      const e = q % 2 ? 1 : -1;
      parts.push(...tuft([p[0], p[1] - 0.026, p[2] + e * 0.014], [0, -1, e * 0.4], 0.09 - 0.004 * q, { k: 3, r: 0.0095, across: dir(36, 0, s), hex: hair, sag: 0.08 }));
    }
    // ---- 第5脚：細く、体の脇で折りたたむ ----
    const Q = [[-0.235, Y - 0.03, s * 0.15], [-0.275, Y + 0.022, s * 0.215], [-0.2, Y + 0.012, s * 0.268], [-0.15, Y - 0.002, s * 0.262]];
    parts.push(limb([Q[0], Q[1]], [0.011, 0.01], () => SHADE, { n: 4, steps: 3 }), limb([Q[1], Q[2], Q[3]], [0.0095, 0.0085, 0.003], () => WARM, { n: 4, steps: 4 }));
  }
  return finish(parts, [() => orient(parts), ...tags]);
}
