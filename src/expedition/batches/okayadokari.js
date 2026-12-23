import * as THREE from 'three';
import { mix, loft, smooth } from '../creatureKit.js';
import { hash, dir, go, lerp3, table, limb, spike, finish, legTag } from '../creatureArthro.js';
import { walker, whip } from '../creatureLobsterKit.js';
import { orient } from '../creaturePaint.js';
import { claw, reach, joint } from './kit75.js';
import { reliefBody, tuft } from './kit76.js';

/**
 * オカヤドカリ Coenobita cavipes（第76弾。参照なし型）。貝殻を含む長さを約 1（8cm）とし、+X が頭、地面が y = 0。
 *
 * | 項目 | 値 | 出典（推＝推定、△＝Gemini の調査だけ） |
 * | 前甲長 | 16〜20mm まで（モデルは 0.2 ＝ 16mm）。やや細長く、長さは幅の約 1.7 倍△ | 陸寄居蟹研究室・△（Rahayu ら 2016） |
 * | 眼柄 | 左右に平たい。全体が黒いか、下の面だけ黒い | 陸寄居蟹研究室 |
 * | 触角 | 第2触角の根元は橙〜赤褐色、第1触角は褐色 | 同 |
 * | はさみ | 左が大きい。斜めの隆起の列（ムラサキ・ナキにある）が無い。掌の下の縁の中ほどが鈍い角、下の外面に青みの褐色の斑と少しのいぼ、指は白い。上の縁に毛の房 | 同 |
 * | 左の第3脚 | 前節の外の面と上の面が、はっきりした縦の稜で分かれる | 同・△ |
 * | 色 | 褐色〜灰褐色で、濃い褐色の顆粒。歩脚の節に濃い帯△ | 同 |
 * | 貝殻 | 背の高い巻貝やサザエの仲間（Turbo）を使う | en.wikipedia（検索結果の要旨）・△（Nakasone 2001） |
 * | 殻の向き | 右巻き。殻の口は前の下を向き、殻の頂は後ろ・右・上を向く | 右巻きの形からの計算（下の shellFrame） |
 * 推定：殻はサザエの仲間の形（殻高と殻径がほぼ同じ・4巻き）と大きさ・縞、眼柄の長さ（前甲長の半分）、脚の節の比、はさみの紫み（ユーザーの指定）
 * 出典：陸寄居蟹研究室 https://tonycoenobita.com/coenobita_cavipes_eng.htm
 */
const BROWN = 0x84604a; const DARK = 0x46302a; const SAND = 0xc7a283; const PURPLE = 0x6b4f72; const PATCH = 0x453750; const IVORY = 0xefe3d2; const ORANGE = 0xc4623a;
const ALL = 1.15;
const SHELL = 0xcfb48e; const FLAME = 0x7a5238; const PEARL = 0xe9e2d6;

// 左のはさみ：高さのある掌。下の縁の中ほどに鈍い角
const BIG = [[0, -0.11, 0.11, 0.1], [0.07, -0.21, 0.22, 0.16], [0.2, -0.31, 0.33, 0.21], [0.34, -0.375, 0.37, 0.22], [0.46, -0.365, 0.31, 0.205], [0.55, -0.32, 0.06, 0.18], [0.7, -0.24, -0.01, 0.135], [0.86, -0.135, 0, 0.085], [1, 0.02, 0.055, 0.02]];
const BIG_D = [[-0.05, -0.12, 0.12, 0.13], [0.09, -0.135, 0.13, 0.135], [0.25, -0.12, 0.1, 0.11], [0.4, -0.11, 0.03, 0.07], [0.52, -0.115, -0.065, 0.015]];
const SMALL = [[0, -0.1, 0.1, 0.09], [0.08, -0.17, 0.17, 0.13], [0.24, -0.21, 0.21, 0.15], [0.4, -0.2, 0.19, 0.14], [0.5, -0.185, 0.02, 0.115], [0.75, -0.125, -0.01, 0.08], [1, 0, 0.03, 0.012]];
const SMALL_D = [[-0.05, -0.08, 0.08, 0.09], [0.12, -0.08, 0.08, 0.085], [0.35, -0.065, 0.045, 0.055], [0.57, -0.075, -0.035, 0.01]];

/**
 * 右巻きの殻の向き。A：殻の頂の向き、R：軸から口の向き、F：口が伸びていく向き（F = R × A。頂から見て時計回りに育つ ＝ 右巻き）。
 * 前へ歩くヤドカリでは、頂が後ろ・右・上、口が前の下になる
 */
function shellFrame() {
  const A = new THREE.Vector3(-0.5, 0.45, 0.74).normalize();
  const R = new THREE.Vector3(0.65, 0.75, -0.02);
  R.addScaledVector(A, -R.dot(A)).normalize();
  return { A, R, F: new THREE.Vector3().crossVectors(R, A), N: new THREE.Vector3(0.84, -0.5, 0.22).normalize() };
}

/** 巻貝：対数らせんの管。口は N の向きへ開き、内側は真珠色から奥へ暗くなる。{ g, mouth, a }（口の中心と半径） */
function turbo(r0, turns = 4.1) {
  const { A, R, F, N } = shellFrame();
  const [W, T, K, n, per] = [2.05, 2.1, 0.87, 16, 13];
  const ring = (phi, k = 1, open = 1 - smooth(0, 1.3, phi), push = 0) => {
    const r = r0 * W ** (-phi / (Math.PI * 2));
    const out = R.clone().multiplyScalar(Math.cos(phi)).addScaledVector(F, -Math.sin(phi));
    const fwd = R.clone().multiplyScalar(Math.sin(phi)).addScaledVector(F, Math.cos(phi)).lerp(N, open).normalize();
    const e1 = out.clone().addScaledVector(fwd, -out.dot(fwd)).normalize();
    const e2 = new THREE.Vector3().crossVectors(fwd, e1).normalize();
    if (e2.dot(A) < 0) e2.negate();
    const m = out.multiplyScalar(r).addScaledVector(A, T * (r0 - r)).addScaledVector(fwd, push);
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const cord = i % 2 ? 0.975 : 1.03; // らせんの肋
      return m.clone().addScaledVector(e1, Math.cos(a) * r * K * k * cord).addScaledVector(e2, Math.sin(a) * r * K * k * cord);
    });
  };
  const rings = [];
  const steps = Math.round(turns * per);
  for (let j = steps; j >= 0; j--) rings.push(ring((j / per) * Math.PI * 2));
  const outer = rings.length;
  rings.push(ring(0, 1.03, 1, 0.012), ring(0, 0.88, 1, 0.012), ring(0.18, 0.84, 1, 0), ring(0.5, 0.7));
  const low = Math.min(...rings.flat().map((p) => p.y));
  const mouth = rings[outer].reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(n);
  const g = loft(rings.map((q) => q.map((p) => p.toArray())), (j, i) => {
    if (j >= outer) return j === outer ? PEARL : j === outer + 1 ? mix(PEARL, 0x9a8678, 0.4) : 0x2c211d;
    if (j === outer - 1) return PEARL;
    const back = outer - 1 - j; // 口からの段
    const band = [1, 5, 12].includes(i) ? 0.5 : 0.04; // 巻きに沿う褐色の帯
    const flame = [2, 3, 4].includes(i) && back % 5 < 2 ? 0.26 : 0; // 肩の淡いまだら
    const old = back > per * 2.4 ? 0.35 : 0; // 古い巻きは色あせる
    return mix(mix(SHELL, FLAME, Math.max(band, flame) + 0.12 * hash(j)), IVORY, old);
  });
  return { g, mouth, low, a: r0 * K, N };
}

export function okayadokari(c, { solid }) {
  const parts = [];
  const tags = [];
  const house = turbo(0.158);
  // 口の中心を (0.02, ?, 0) へ、殻の底を地面のすぐ上へ
  const move = [0.02 - house.mouth.x, 0.012 - house.low, -house.mouth.z];
  house.g.translate(...move);
  parts.push(house.g);
  const Y = house.mouth.y + move[1] - 0.008; // 体の芯の高さ

  // ---- 前甲と、口の中へ続く体 ----
  const shield = reliefBody([
    [0.2, Y + 0.012, 0.012, 0.012, 0.022], [0.188, Y + 0.008, 0.03, 0.03, 0.048], [0.155, Y + 0.004, 0.042, 0.045, 0.057], [0.105, Y, 0.05, 0.055, 0.061], [0.05, Y - 0.002, 0.052, 0.06, 0.063], [0.018, Y - 0.004, 0.047, 0.06, 0.064], [-0.04, Y - 0.004, 0.06, 0.07, 0.078], [-0.1, Y + 0.004, 0.055, 0.065, 0.075],
  ], { N: 14, hexFn: (x, z, up, i, j) => (x < 0.015 ? mix(DARK, BROWN, 0.3) : up < -0.2 ? mix(SAND, BROWN, 0.45) : mix(BROWN, DARK, 0.1 + 0.3 * hash(i, j) + (Math.abs(z) < 0.02 ? 0.2 : 0))) });
  parts.push(shield.g);

  for (const s of [-1, 1]) {
    // 眼：左右に平たい長い柄。黒く、根元は淡い
    const [a, b] = [[0.178, Y + 0.022, s * 0.019], [0.285, Y + 0.078, s * 0.036]];
    parts.push(limb([a, lerp3(a, b, 0.5), b], [[0.009, 0.016], [0.0085, 0.0165], [0.0085, 0.0145]], (j) => (j === 0 ? SAND : j === 3 ? 0x5a4640 : 0x2a2120), { side: [0, 0, 1], n: 6, steps: 5 }));
    parts.push(limb([go(b, [-0.88, -0.46, 0], 0.004), go(b, [0.88, 0.46, s * 0.1], 0.012), go(b, [0.88, 0.46, s * 0.1], 0.026)], [[0.0105, 0.0175], [0.011, 0.018], [0.004, 0.007]], () => 0x0e0b0c, { side: [0, 0, 1], n: 6, steps: 3 }));
    parts.push(solid(new THREE.TetrahedronGeometry(0.004), 0xf6f6f2, new THREE.Matrix4().setPosition(b[0] + 0.015, b[1] + 0.0145, b[2] + s * 0.0055)));
    parts.push(spike(solid, [0.186, Y + 0.018, s * 0.034], [1, 0.25, s * 0.2], 0.0085, 0.03, SAND, 4)); // 眼の根元の棘
    // 第1触角：褐色。ひじを張って先を下ろす
    const E = [0.33, Y + 0.052, s * 0.018];
    parts.push(limb([[0.185, Y - 0.006, s * 0.014], [0.262, Y + 0.036, s * 0.013], E], [0.0065, 0.0048, 0.0042], () => BROWN, { n: 4, steps: 5 }));
    parts.push(limb([E, [E[0] + 0.024, E[1] - 0.006, E[2]], [E[0] + 0.031, E[1] - 0.034, E[2]]], [[0.0036, 0.005], [0.0045, 0.0062], [0.0012, 0.0012]], () => DARK, { n: 4, steps: 4 }));
    // 第2触角：橙の太い根元と長い鞭
    const Q = [0.285, Y + 0.022, s * 0.066];
    parts.push(limb([[0.178, Y - 0.008, s * 0.045], [0.235, Y + 0.004, s * 0.058], Q], [[0.0125, 0.0145], [0.0115, 0.013], [0.0075, 0.008]], (j) => mix(ORANGE, BROWN, 0.35 - 0.15 * j), { n: 5, steps: 4 }));
    parts.push(whip([Q, [0.37, Y + 0.085, s * 0.095], [0.41, Y + 0.17, s * 0.16], [0.37, Y + 0.235, s * 0.25]], 0.0058, 0.0014, () => ORANGE, { n: 4, steps: 10 }));
    // 口のふた（第3顎脚）
    parts.push(limb([[0.1, Y - 0.055, s * 0.022], [0.172, Y - 0.055, s * 0.024], [0.205, Y - 0.024, s * 0.016]], [[0.014, 0.012], [0.013, 0.012], [0.005, 0.005]], () => mix(SAND, BROWN, 0.4), { n: 5, steps: 4 }));
  }

  // ---- 第2・第3脚：濃い帯。左の第3脚は前節が太く、上に稜 ----
  const band = (m, t, i, key) => {
    if (m === 4 && t > 0.7) return DARK;
    if (i === 3) return mix(SAND, BROWN, 0.45); // 下の面
    if (m > 0 && t > 0.3 && t < 0.72) return mix(DARK, m === 4 ? PURPLE : BROWN, 0.25 + 0.15 * hash(i, key));
    return mix(BROWN, SAND, 0.3 + 0.25 * hash(i, key + m));
  };
  for (const s of [-1, 1]) [[0.09, 46, 24, 1.04], [0.045, 80, 24, 1]].forEach(([x, yaw, up, k], q) => {
    const hip = [x, Y - 0.04, s * 0.052];
    const wide = s < 0 && q === 1; // 左の第3脚
    const { P, parts: g } = walker(hip, [[yaw, 0, 0.045 * k], [yaw, up, 0.135 * k], [yaw + 2, -10, 0.085 * k], [yaw - 4, 0, 0.12 * k], [yaw - 8, 0, 0.125 * k]], [0.021, 0.022, 0.0225, wide ? 0.026 : 0.021, wide ? 0.022 : 0.0165, 0.0018], s, (m, t, i) => band(m, t, i, q * 5 + (s > 0 ? 1 : 9)), { n: 6, steps: 5 });
    parts.push(...g);
    const mine = [];
    if (wide) mine.push(limb([go(P[3], [0, 1, 0], 0.02), go(lerp3(P[3], P[4], 0.5), [0, 1, 0], 0.024), go(P[4], [0, 1, 0], 0.014)], [0.007, 0.0075, 0.004], () => SAND, { n: 4, steps: 4 }));
    for (const [a, t] of [[1, 0.55], [2, 0.5], [3, 0.35], [3, 0.8]]) mine.push(spike(solid, go(lerp3(P[a], P[a + 1], t), [0, 1, 0], a === 3 ? 0.015 : 0.019), [0.3, 1, s * 0.2], 0.0055, 0.011, DARK, 4)); // 濃い顆粒
    parts.push(...mine);
    for (const p of [...g, ...mine]) tags.push(legTag(p, q + (s > 0 ? 0 : 1), hip.map((v) => v * ALL), 0.32 * ALL));
  });

  // ---- はさみ脚：左（−Z）は大きく、口の前に構えて蓋になる ----
  for (const s of [-1, 1]) {
    const big = s < 0;
    const A = big ? reach([0.1, Y - 0.045, -0.045], [[42, -6, 0.04], [36, 2, 0.1], [-20, -4, 0.075]], s) : reach([0.1, Y - 0.045, 0.045], [[36, -10, 0.035], [30, -10, 0.085], [-6, -18, 0.055]], s);
    const skin = (j, i, t) => mix(mix(BROWN, PURPLE, 0.35 + 0.3 * hash(i, j)), SAND, t > 0.8 ? 0.4 : i % 6 >= 3 ? 0.35 : 0.05);
    const w = big ? 1 : 0.68;
    parts.push(joint(A[0], A[1], 0.024 * w, 0.025 * w, skin), joint(A[1], A[2], 0.026 * w, 0.037 * w, skin), joint(A[2], A[3], 0.032 * w, 0.041 * w, skin, 7));
    const K = big
      ? claw(A[3], dir(-34, -34, s), [0.24, 0.77, 0.58], { len: 0.225, palm: BIG, dact: BIG_D, hinge: [0.5, 0.24], gape: 7, n: 12, hexFn: (d, t, i, j) => tint(d, t, i, j, 0.42) })
      : claw(A[3], dir(-22, -40, s), [0.4, 1, 0.3], { len: 0.14, palm: SMALL, dact: SMALL_D, hinge: [0.45, 0.11], gape: 10, n: 8, hexFn: (d, t, i, j) => tint(d, t, i, j, 0.5) });
    parts.push(...K.parts);
    // 上の縁の毛の房と、外の面のいぼ
    const T = big ? BIG : SMALL;
    const [hi, lo, th] = [2, 1, 3].map((k) => table(T.map((q) => [q[0], q[k]])));
    for (let q = 0; q < (big ? 5 : 3); q++) { const l = 0.1 + q * 0.085; parts.push(...tuft(K.at(l, hi(l)[0] - 0.02), K.u.map((v, m) => v + K.h[m] * 0.6), 0.02 * (big ? 1 : 0.8), { k: 3, r: 0.0032, across: K.f, hex: () => mix(DARK, SAND, 0.25), sag: 0 })); }
    if (!big) continue;
    const out = K.f[0] - K.f[2] > 0 ? 1 : -1; // 外の面（前・左を向く側）
    for (const [l, e] of [[0.14, 0.08], [0.2, 0.2], [0.22, 0.04], [0.3, 0.26], [0.31, 0.12], [0.4, 0.2], [0.39, 0.04], [0.2, -0.14], [0.34, -0.2], [0.48, -0.12]]) {
      const [m, r] = [(hi(l)[0] + lo(l)[0]) / 2, (hi(l)[0] - lo(l)[0]) / 2];
      parts.push(spike(solid, K.at(l, e, out * (th(l)[0] * (1 - Math.min(1, Math.abs((e - m) / r)) ** 2.2) ** 0.45 - 0.012)), K.f.map((v, q) => v * out + K.u[q] * (e - m) * 1.5), 0.0052, 0.008, e < 0 ? PATCH : DARK, 5));
    }
  }
  for (const g of parts) g.scale(ALL, ALL, ALL); // 触角を除く長さをほぼ1にそろえる
  return finish(parts, [() => orient(parts), ...tags]);

  /** 掌の色：上は紫がかった褐色、下の外面に濃い斑、指は白い */
  function tint(d, t, i, j, white) {
    const n = 12;
    if (d ? t > 0.08 : t > white + 0.16) return mix(IVORY, SAND, 0.15 * hash(i, j));
    const e = Math.cos(((i + 0.5) / n) * Math.PI * 2);
    const base = mix(mix(PURPLE, BROWN, 0.25 + 0.3 * hash(i, j)), SAND, t < 0.05 ? 0.4 : 0.1);
    return e < -0.2 && t > 0.1 && t < 0.52 ? mix(PATCH, base, 0.25) : base;
  }
}
